// The A320's autobrake as the flight game uses it: the AUTO BRK
// pushbuttons (a press arms a mode, or disarms the armed one), the FCOM's
// rule that it brakes only once the ground spoilers are out (the game's
// rule of 18 Nov 2026, braking after every touchdown, dropped on 1 Dec
// 2026), and the DECEL light.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FT_TO_M } from "../../units";
import { radioHeightOr } from "../gear";
import * as fm from "../integrator";
import { A320CEO_CFM56 as P } from "../profiles/a320ceo-cfm56";
import type { AircraftState } from "../state";
import { autobrakeDecelLit, systemsStep } from "../systems";
import { casKt, fly, type Pilot } from "./sim";

const VAPP = 136;

// Stabilised in CONF FULL with the gear down on a 3° path, the ground
// spoilers as given, LO armed.
function final(heightFt: number, spoilersArmed: boolean) {
  const { state, lever } = fm.trimState(P, {
    altFt: heightFt,
    casKt: VAPP,
    mass: 64_000,
    conf: "FULL",
    gearDown: true,
    gammaDeg: -3,
  });
  return { state: { ...state, spoilersArmed, autobrake: "LO" as const, autobrakeSel: "LO" as const }, lever };
}

// Down the path on its trim thrust; at 20 ft the levers go to `after` (a
// pilot who does not retard keeps some thrust on), and stay there.
const landing =
  (lever: number, after: number, extra: Partial<fm.Inputs> = {}): Pilot =>
  (_t, s) => ({
    stickX: 0,
    stickY: 0,
    thrust: s.onGround || radioHeightOr(P, s, 0) <= 20 ? after : lever,
    ...extra,
  });

const firstIndex = <T>(xs: T[], f: (x: T) => boolean) => xs.findIndex(f);

describe("the AUTO BRK pushbuttons", () => {
  const ctx = { onGround: false, casKt: 140, lever: 0, speedbrakeInhibit: false };
  const press = (s: AircraftState, pb: fm.Inputs["autobrakePb"]) =>
    systemsStep(P, s, { stickX: 0, stickY: 0, thrust: 0, autobrakePb: pb }, 1 / 60, ctx);
  const base = final(1000, true).state;

  it("arm a mode, move to another, and disarm the armed one", () => {
    const med = { ...base, ...press(base, "MED") };
    assert.equal(med.autobrake, "MED");
    const max = { ...med, ...press(med, "MAX") };
    assert.equal(max.autobrake, "MAX");
    const off = { ...max, ...press(max, "MAX") };
    assert.equal(off.autobrake, "OFF");
    // The next step without a press keeps it off.
    const still = systemsStep(P, off, { stickX: 0, stickY: 0, thrust: 0 }, 1 / 60, ctx);
    assert.equal(still.autobrake, "OFF");
    // And a press arms it again, the same mode as before too.
    assert.equal(press(off, "MAX").autobrake, "MAX");
  });
});

describe("the autobrake: only with the ground spoilers (FCOM PRO-NOR-SOP-19 p.565-566)", () => {
  const stopAfter = (spoilersArmed: boolean, after: number) => {
    const { state, lever } = final(60, spoilersArmed);
    const trace = fly(P, state, landing(lever, after), 40);
    const td = firstIndex(trace, (p) => p.s.onGround);
    return { trace, td };
  };

  it("brakes from its delay once the armed ground spoilers extend, the levers at idle", () => {
    const { trace, td } = stopAfter(true, 0);
    assert.ok(td > 0, "touched down");
    const out = firstIndex(trace, (p) => p.s.groundSpoilerPos > 0);
    const active = firstIndex(trace, (p) => p.s.autobrakeActive);
    assert.ok(out >= td && active > out, "spoilers, then the brakes");
    const delayS = (active - out) / 60;
    assert.ok(Math.abs(delayS - P.brakes!.autobrakeDelayS.LO) < 0.1, `LO after ${delayS.toFixed(2)} s`);
  });

  it("no ground spoilers, no autobrake: not armed and no reverse", () => {
    const { trace, td } = stopAfter(false, 0);
    assert.ok(td > 0);
    assert.equal(firstIndex(trace, (p) => p.s.groundSpoilerPos > 0), -1, "no ground spoilers");
    assert.equal(firstIndex(trace, (p) => p.s.autobrakeActive), -1, "no autobrake");
  });

  it("armed but a lever above idle: the extension is inhibited, and so is the autobrake", () => {
    const { trace, td } = stopAfter(true, 0.15);
    assert.ok(td > 0);
    assert.equal(firstIndex(trace, (p) => p.s.groundSpoilerPos > 0), -1, "inhibited above idle");
    assert.equal(firstIndex(trace, (p) => p.s.autobrakeActive), -1);
  });

  it("not armed: reverse selection extends them, and the autobrake then brakes", () => {
    const { state, lever } = final(60, false);
    const trace = fly(
      P,
      state,
      (t, s) => ({ ...landing(lever, 0)(t, s), thrust: s.onGround ? -1 : radioHeightOr(P, s, 0) <= 20 ? 0 : lever }),
      40
    );
    const out = firstIndex(trace, (p) => p.s.groundSpoilerPos > 0);
    assert.ok(out > 0, "extended at reverse selection");
    assert.ok(firstIndex(trace, (p) => p.s.autobrakeActive) > out, "then the autobrake");
  });
});

describe("the DECEL light", () => {
  it("lights on the ground at 80 % of the armed mode's rate, not before the touchdown", () => {
    const { state } = final(60, true);
    const ground = { ...state, onGround: true, landed: true, z: -0 * FT_TO_M };
    const { LO, MED } = P.brakes!.autobrakeDecel; // 4.4 and 5.2 m/s²
    assert.equal(autobrakeDecelLit(P, { ...ground, vDot: -0.75 * LO }), false);
    assert.equal(autobrakeDecelLit(P, { ...ground, vDot: -0.85 * LO }), true);
    assert.equal(autobrakeDecelLit(P, { ...ground, autobrake: "MED", vDot: -0.75 * MED }), false);
    assert.equal(autobrakeDecelLit(P, { ...ground, autobrake: "MED", vDot: -0.85 * MED }), true);
    // MAX: all the friction there is.
    assert.equal(autobrakeDecelLit(P, { ...ground, autobrake: "MAX", vDot: -0.85 * MED }), false);
    assert.equal(autobrakeDecelLit(P, { ...ground, autobrake: "MAX", vDot: -0.85 * P.brakes!.muMax * 9.80665 }), true);
    assert.equal(autobrakeDecelLit(P, { ...ground, autobrake: "OFF", vDot: -6 }), false);
    assert.equal(autobrakeDecelLit(P, { ...state, vDot: -6 }), false, "in flight");
  });
});
