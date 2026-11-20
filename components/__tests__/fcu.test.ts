// The FCU's logic (components/flightgame/fcu/display.ts): what its windows
// show for the autoflight's state, and the commands its knobs and
// pushbuttons give, checked through the autoflight itself.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fcuLights, fcuPress, fcuPull, fcuPush, fcuTurn, fcuView, type FcuPresets, type Now } from "@/components/flightgame/fcu/display";
import { A320CEO_CFM56 as P } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import { applyCommand } from "@/sim/autoflight/autoflight";
import type { AutoflightState } from "@/sim/autoflight/types";
import type { Command } from "@/sim/content/schema";
import { flightGameStart, gameAutoflight } from "@/sim/headless/scenarios";

const start = { distNm: 8, angleDeg: 0, side: "R" as const };
const s = flightGameStart(start);
const g = gameAutoflight(start);
const AF: AutoflightState = g.af;
const NOW: Now = { t: 100, speedTargetKt: 140, machNow: 0.22, vsFpm: -730, fpaDeg: -3 };
const run = (af: AutoflightState, cmds: Command[]) => cmds.reduce((a, c) => applyCommand(P, a, s, c, g.ctx), af);
const withFcu = (patch: Partial<AutoflightState["fcu"]>, more: Partial<AutoflightState> = {}): AutoflightState => ({
  ...AF,
  ...more,
  fcu: { ...AF.fcu, ...patch },
});

describe("the FCU's windows", () => {
  it("show dashes and the dot for a managed speed, the speed or the Mach number selected", () => {
    assert.deepEqual(fcuView(withFcu({ speedManaged: true }), {}, 0).spd, { mach: false, text: "---", dot: true });
    assert.deepEqual(fcuView(withFcu({ speedManaged: false, speedKt: 145 }), {}, 0).spd, { mach: false, text: "145", dot: false });
    const m = fcuView(withFcu({ speedManaged: false, machMode: true, mach: 0.78 }), {}, 0).spd;
    assert.equal(m.text, ".78");
    assert.ok(m.mach);
  });

  it("show the heading, or dashes and the dot when the localizer is flown", () => {
    assert.equal(fcuView(withFcu({ headingDeg: 90 }, { lateral: "HDG" }), {}, 0).hdg.text, "090");
    assert.equal(fcuView(withFcu({ headingDeg: 0 }, { lateral: "HDG" }), {}, 0).hdg.text, "360");
    assert.deepEqual(fcuView(AF.lateral === "LOC" ? AF : { ...AF, lateral: "LOC" }, {}, 0).hdg, { text: "---", dot: true });
  });

  it("show the altitude in five digits, the V/S in hundreds or the FPA in tenths, else dashes", () => {
    const v = fcuView(withFcu({ altitudeFt: 3000, vsFpm: -700, trkFpa: false }, { vertical: "V/S" }), {}, 0);
    assert.equal(v.alt.text, "03000");
    assert.equal(v.vs.text, "-07oo");
    assert.equal(fcuView(withFcu({ vsFpm: 1500, trkFpa: false }, { vertical: "V/S" }), {}, 0).vs.text, "+15oo");
    assert.equal(fcuView(withFcu({ fpaDeg: -3, trkFpa: true }, { vertical: "FPA" }), {}, 0).vs.text, "-3.0");
    assert.equal(fcuView(withFcu({}, { vertical: "G/S" }), {}, 0).vs.text, "-----");
  });

  it("light APPR with the glideslope armed or flown, LOC with the localizer alone, AP1, AP2 and A/THR as engaged", () => {
    assert.equal(fcuLights({ ...AF, locArmed: true, gsArmed: true }).APPR, true);
    assert.equal(fcuLights({ ...AF, locArmed: true, gsArmed: true }).LOC, false);
    assert.equal(fcuLights({ ...AF, lateral: "LOC", vertical: "G/S" }).APPR, true);
    assert.equal(fcuLights({ ...AF, locArmed: true, gsArmed: false }).LOC, true);
    const l = fcuLights({ ...AF, ap1: true, ap2: false, athr: "ACTIVE" });
    assert.ok(l.AP1 && !l.AP2 && l.ATHR && !l.EXPED && !l.METRIC);
  });
});

describe("the FCU's knobs", () => {
  it("speed, managed: a turn pre-selects from the target, shown for 10 s; a pull engages it", () => {
    const af = withFcu({ speedManaged: true });
    const r = fcuTurn("SPD", af, {}, 5, NOW, 100);
    assert.equal(r.command, null);
    assert.equal(r.preset.value, 145);
    const presets: FcuPresets = { SPD: r.preset };
    assert.equal(fcuView(af, presets, NOW.t + 9).spd.text, "145");
    assert.equal(fcuView(af, presets, NOW.t + 11).spd.text, "---");
    const after = run(af, fcuPull("SPD", af, presets, NOW.t + 2));
    assert.equal(after.fcu.speedManaged, false);
    assert.equal(after.fcu.speedKt, 145);
    // Pushed again: managed.
    assert.equal(run(after, fcuPush("SPD", after)).fcu.speedManaged, true);
  });

  it("speed, selected: a turn sets it at once, within 100 to 399 kt", () => {
    const af = withFcu({ speedManaged: false, speedKt: 150 });
    const r = fcuTurn("SPD", af, {}, -3, NOW, 100);
    assert.deepEqual(r.command, { fcu: "SPD", action: "set", value: 147 });
    assert.equal(run(af, [r.command!]).fcu.speedKt, 147);
    assert.equal(fcuTurn("SPD", withFcu({ speedManaged: false, speedKt: 395 }), {}, 10, NOW, 100).preset.value, 399);
  });

  it("heading: in HDG a turn sets it, round through 360; with the localizer it pre-selects, and a pull flies it", () => {
    const hdg = withFcu({ headingDeg: 358, trkFpa: false }, { lateral: "HDG" });
    assert.deepEqual(fcuTurn("HDG", hdg, {}, 5, NOW, 100).command, { fcu: "HDG", action: "set", value: 3 });
    const loc = withFcu({ headingDeg: 90, trkFpa: false }, { lateral: "LOC", fd1: true, fd2: true });
    const r = fcuTurn("HDG", loc, {}, -20, NOW, 100);
    assert.equal(r.command, null);
    assert.equal(r.preset.value, 70);
    const after = run(loc, fcuPull("HDG", loc, { HDG: r.preset }, NOW.t + 1));
    assert.equal(after.lateral, "HDG");
    assert.equal(after.fcu.headingDeg, 70);
    // NAV needs the FMS: a push does nothing yet.
    assert.deepEqual(fcuPush("HDG", loc), []);
  });

  it("altitude: steps of 100 or 1,000 ft, between 100 and 49,000, set at once; pulled, an open climb or descent", () => {
    const af = withFcu({ altitudeFt: 3000 });
    assert.deepEqual(fcuTurn("ALT", af, {}, 2, NOW, 100).command, { fcu: "ALT", action: "set", value: 3200 });
    assert.equal(fcuTurn("ALT", af, {}, 2, NOW, 1000).preset.value, 5000);
    assert.equal(fcuTurn("ALT", af, {}, -10, NOW, 1000).preset.value, 100);
    const high = { ...withFcu({ altitudeFt: 5000 }), fd1: true, fd2: true, vertical: "V/S" as const };
    assert.equal(run(high, fcuPull("ALT", high, {}, NOW.t)).vertical, "OP CLB");
  });

  it("V/S: not flown, a turn pre-selects from the moment's rate and a pull engages it; flown, a turn sets it; a push levels off", () => {
    const af = withFcu({ trkFpa: false }, { vertical: "G/S", fd1: true, fd2: true });
    const r = fcuTurn("VS", af, {}, -2, NOW, 100);
    assert.equal(r.command, null);
    assert.equal(r.preset.value, -900);
    const vs = run(af, fcuPull("VS", af, { VS: r.preset }, NOW.t + 1));
    assert.equal(vs.vertical, "V/S");
    assert.equal(vs.fcu.vsFpm, -900);
    assert.deepEqual(fcuTurn("VS", vs, {}, 3, NOW, 100).command, { fcu: "VS", action: "set", value: -600 });
    const level = run(vs, fcuPush("VS", vs));
    assert.equal(level.vertical, "V/S");
    assert.equal(level.fcu.vsFpm, 0);
  });

  it("FPA in TRK-FPA, in tenths of a degree", () => {
    const af = withFcu({ trkFpa: true, fpaDeg: -3 }, { vertical: "FPA", fd1: true, fd2: true });
    assert.deepEqual(fcuTurn("VS", af, {}, 2, NOW, 100).command, { fcu: "FPA", action: "set", value: -2.8 });
  });
});

describe("the FCU's pushbuttons", () => {
  it("give the autoflight's presses; EXPED and METRIC ALT nothing yet", () => {
    const appr = run({ ...AF, fd1: true, fd2: true, vertical: "V/S", lateral: "HDG" }, fcuPress("APPR"));
    assert.ok(appr.locArmed && appr.gsArmed);
    const loc = run({ ...AF, fd1: true, fd2: true, vertical: "V/S", lateral: "HDG" }, fcuPress("LOC"));
    assert.ok(loc.locArmed && !loc.gsArmed);
    assert.equal(run(AF, fcuPress("ATHR")).athr, "ARMED");
    assert.equal(run(AF, fcuPress("TRK_FPA")).fcu.trkFpa, !AF.fcu.trkFpa);
    assert.equal(run(AF, fcuPress("SPD_MACH")).fcu.machMode, !AF.fcu.machMode);
    assert.deepEqual(fcuPress("EXPED"), []);
    assert.deepEqual(fcuPress("METRIC"), []);
  });
});
