// The A320's autobrake as the flight game uses it: the AUTO BRK
// pushbuttons (a press arms a mode, or disarms the armed one), the game's
// rule that the armed mode brakes after every touchdown (decided 18 Nov
// 2026, the user), and the DECEL light.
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

describe("the game's autobrake: at every touchdown", () => {
  const stopAfter = (spoilersArmed: boolean, after: number, game: boolean) => {
    const { state, lever } = final(60, spoilersArmed);
    const trace = fly(P, state, landing(lever, after, game ? { autobrakeAtTouchdown: true } : {}), 40);
    const td = firstIndex(trace, (p) => p.s.onGround);
    return { trace, td };
  };

  it("brakes without the ground spoilers armed and with the levers above idle, from its delay", () => {
    const { trace, td } = stopAfter(false, 0.15, true);
    assert.ok(td > 0, "touched down");
    const active = firstIndex(trace, (p) => p.s.autobrakeActive);
    // From the last touchdown (no flare: it bounces once, and the delay
    // starts again).
    let last = active;
    while (last > 0 && trace[last - 1].s.onGround) last--;
    const delayS = (active - last) / 60;
    assert.ok(Math.abs(delayS - P.brakes!.autobrakeDelayS.LO) < 0.1, `LO after ${delayS.toFixed(2)} s`);
    assert.equal(trace[active].s.groundSpoilerPos, 0, "no ground spoilers");
    // It slows the aircraft as the A320's own logic would not.
    const real = stopAfter(false, 0.15, false);
    assert.equal(firstIndex(real.trace, (p) => p.s.autobrakeActive), -1, "A320 logic: no spoilers, no autobrake");
    const at = td + 20 * 60;
    assert.ok(casKt(trace[at].s) < casKt(real.trace[at].s) - 20, `${casKt(trace[at].s)} vs ${casKt(real.trace[at].s)} kt`);
  });

  it("disarms with the levers at FLX/MCT or TOGA on the ground (a touch and go)", () => {
    const { trace, td } = stopAfter(true, 1, true);
    assert.ok(td > 0);
    const later = trace[td + 6 * 60].s;
    assert.equal(later.autobrake, "OFF");
    assert.equal(later.autobrakeActive, false);
  });

  it("the A320's own logic is unchanged without the game's rule", () => {
    // Spoilers armed and the levers at idle: braking from the spoilers'
    // extension, as before.
    const { trace } = stopAfter(true, 0, false);
    assert.ok(firstIndex(trace, (p) => p.s.autobrakeActive) > 0);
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
