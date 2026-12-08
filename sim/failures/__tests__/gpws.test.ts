// The GPWS caution drills on final (SINK RATE, GLIDE SLOPE, TOO LOW GEAR;
// PRO-ABN-34 p.278-279, QRH p.78), flown through the game's own step with
// scripted crews: each caution, what is done about it and the debrief.
//
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { verticalSpeed } from "../../aircraft/kinematics";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { AF_CONTROLS } from "../../autoflight/autoflight";
import type { Command } from "../../content/schema";
import { D2R, MS_TO_FPM, PHYS } from "../../units";
import { DRILLS, drillPlan, surprisePlan } from "../catalog";
import { cautionOn, gpwsNow } from "../gpws";
import type { CalloutId, FailureId } from "../types";
import { fly, type Crew, type CrewView } from "./fly";

// Hands off: the AP and the A/THR fly what the start set, the levers in
// CL, the speedbrake lever left where it was.
const handsOff = (v: CrewView) => ({
  stickX: 0,
  stickY: 0,
  thrust: P.leverCl,
  flapsLever: v.s.flapsLever,
  gearDown: v.s.gearDown,
  speedbrakeLever: v.s.speedbrakeLever,
  spoilersArmed: v.s.spoilersArmed,
});
const carryOn: Crew = (v) => ({ controls: handsOff(v) });

const flyDrill = (id: FailureId, crew: Crew, seconds = 200) => fly(DRILLS[id].start, drillPlan(id, { seed: 5 }), crew, seconds);

// A GPWS caution answered `reactS` after it: the AP off and the path
// flown by hand (`gammaDeg`, through the AP's inputs as the twins fly), or
// a go-around (TOGA, the callout, flaps one step; the AP, if on, flies it).
function cautionAnswer(o: { reactS?: number; how: "path" | "goAround"; gammaDeg?: (v: CrewView) => number }): Crew {
  const { reactS = 1.5, how } = o;
  let alertT: number | null = null;
  let pressed = false;
  let called = false;
  let gaFlaps: number | null = null;
  return (v) => {
    const run = v.world.failure;
    if (alertT === null && run?.onsetT != null) alertT = v.t;
    if (alertT === null || v.t - alertT < reactS) return { controls: handsOff(v) };
    const s = v.s;
    if (how === "goAround") {
      const taps: CalloutId[] = [];
      if (!called && v.out?.chips) {
        taps.push("GO_AROUND_FLAPS");
        called = true;
      }
      if (gaFlaps === null) gaFlaps = Math.max(0, s.flapsLever - 1);
      return { taps, controls: { ...handsOff(v), thrust: 1, flapsLever: gaFlaps } };
    }
    const commands: Command[] = pressed ? [] : [{ press: AF_CONTROLS.AP_DISC }];
    pressed = true;
    const gammaCmd = (o.gammaDeg ? o.gammaDeg(v) : -3) * D2R;
    const nz = Math.cos(s.gamma) + (s.vTAS / PHYS.g) * 0.6 * (gammaCmd - s.gamma);
    return { commands, controls: { ...handsOff(v), ap: { nz, rollRate: -0.5 * s.phi } } };
  };
}

describe("GPWS caution drills", () => {
  it("each gives its own caution when the crew carries on", () => {
    for (const id of ["GPWS_SINK_RATE", "GPWS_GLIDE_SLOPE", "GPWS_TOO_LOW_GEAR"] as const) {
      const f = flyDrill(id, carryOn, 120);
      assert.ok(f.run!.onsetT !== null, `${id}: no caution`);
      assert.ok(f.run!.onsetT! < 35, `${id}: caution at ${f.run!.onsetT}`);
      assert.equal(f.run!.onsetBy, id);
    }
  });
  it("mode 5: GLIDE SLOPE 1.3 dots low below 1,000 ft with the gear down, hard at 2 dots under 300 ft", () => {
    const base = { airborne: true, vsFpm: -800, casKt: 140, gearDownLocked: true, locDots: 0 };
    assert.equal(gpwsNow({ ...base, raFt: 800, gsDots: 1.4 }).glideSlope, "SOFT");
    assert.equal(gpwsNow({ ...base, raFt: 800, gsDots: 1.2 }).glideSlope, null);
    assert.equal(gpwsNow({ ...base, raFt: 1200, gsDots: 2.5 }).glideSlope, null);
    assert.equal(gpwsNow({ ...base, raFt: 250, gsDots: 2.1 }).glideSlope, "HARD");
    assert.equal(gpwsNow({ ...base, raFt: 800, gsDots: 1.4, gearDownLocked: false }).glideSlope, null);
    assert.ok(cautionOn("TOO LOW GEAR", gpwsNow({ ...base, raFt: 400, gsDots: 0, gearDownLocked: false })));
  });
  it("SINK RATE: the descent eased at once silences it, no PULL UP", () => {
    const f = flyDrill(
      "GPWS_SINK_RATE",
      cautionAnswer({ how: "path", gammaDeg: () => -3 }),
      150
    );
    const r = f.report!;
    const silence = r.items.find((i) => i.label.startsWith('"SINK RATE"'))!;
    assert.equal(silence.verdict, "good", silence.value);
    assert.equal(r.items.find((i) => i.label.startsWith('"PULL UP"'))!.verdict, "good");
  });
  it("SINK RATE ignored: not silenced in time, scored poor", () => {
    const f = flyDrill("GPWS_SINK_RATE", carryOn, 150);
    const silence = f.report!.items.find((i) => i.label.startsWith('"SINK RATE"'))!;
    assert.notEqual(silence.verdict, "good");
  });
  it("GLIDE SLOPE: levelled until back on the beam, then down it", () => {
    let back = false;
    const f = flyDrill(
      "GPWS_GLIDE_SLOPE",
      cautionAnswer({
        how: "path",
        gammaDeg: (v) => {
          const tr = v.world.failure?.gpws;
          if (tr?.onBeamT != null) back = true;
          return back ? -3 : 0.5;
        },
      }),
      150
    );
    const r = f.report!;
    assert.equal(r.items.find((i) => i.label.startsWith('"GLIDE SLOPE"'))!.verdict, "good");
    assert.notEqual(r.items.find((i) => i.label.startsWith("GLIDESLOPE"))!.verdict, "poor");
    assert.equal(r.items.find((i) => i.label.startsWith("G/S MODE"))!.verdict, "info");
  });
  it("TOO LOW GEAR: the go-around flown, climbing, the callout made", () => {
    const f = flyDrill("GPWS_TOO_LOW_GEAR", cautionAnswer({ how: "goAround" }), 120);
    const r = f.report!;
    assert.ok(!f.run!.crashed);
    assert.equal(r.items.find((i) => i.label === '"GO AROUND – FLAPS"')!.verdict, "good");
    assert.equal(r.items.find((i) => i.label.startsWith('"TOO LOW GEAR"'))!.verdict, "good");
    assert.equal(r.items.find((i) => i.label.startsWith("GO-AROUND"))!.verdict, "good");
    assert.ok(r.score >= 90, `score ${r.score}`);
    assert.ok(verticalSpeed(f.samples[f.samples.length - 1].s) * MS_TO_FPM > 0);
  });
  it("is never a surprise", () => {
    for (let seed = 1; seed < 40; seed++) {
      const p = surprisePlan({ distNm: 15, angleDeg: 0, side: "R" }, seed);
      assert.ok(p === null || !p.gpws);
    }
  });
  it("TOO LOW GEAR ignored: landed with the gear up, a crash", () => {
    const f = flyDrill("GPWS_TOO_LOW_GEAR", carryOn, 120);
    assert.ok(f.run!.crashed);
    assert.equal(f.report!.score, 0);
  });
});
