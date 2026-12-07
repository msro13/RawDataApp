// The A320 flight model in the wind: drift, the inertia that turns a change
// of wind into a change of airspeed or angle of attack, the gradient near
// the ground, rolling gusts, the landing roll and the touchdown in a crab.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { D2R, KT_TO_MS, MS_TO_FPM, MS_TO_KT, R2D } from "../../units";
import { STILL_AIR, windAt, windInit, windVector, type AirMotion, type WindSetting } from "../../world/wind";
import { step, trimState, type Inputs } from "../integrator";
import { driftAngle, flightPathAngle, groundSpeed, groundTrack, noseHeading, verticalSpeed } from "../kinematics";
import { A350_900 } from "../profiles/a350-900";
import { A320CEO_CFM56 as P } from "../profiles/a320ceo-cfm56";
import type { AircraftState } from "../state";
import { DT, casKt } from "./sim";

const near = (actual: number, expected: number, tol: number, what = "") =>
  assert.ok(Math.abs(actual - expected) <= tol, `${what} ${actual} vs ${expected} (±${tol})`);

const hands = (thrust: number): Inputs => ({ stickX: 0, stickY: 0, thrust });
const air = (n: number, e: number, u = 0, p = 0): AirMotion => ({ n, e, u, p });
// Carrying a wind: the state's wind is the one it already flies in.
const inWind = (s: AircraftState, a: AirMotion): AircraftState => ({ ...s, windN: a.n, windE: a.e, windU: a.u });

// Flies with a fixed air motion, or with a wind setting stepped as the game does.
function fly(s0: AircraftState, seconds: number, a: AirMotion | WindSetting, i: (s: AircraftState) => Inputs, seed = 1) {
  let s = s0;
  let ws = windInit(seed);
  const trace = [s];
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    let motion: AirMotion;
    if ("n" in a) motion = a;
    else {
      const r = windAt(a, ws, s, DT);
      ws = r.state;
      motion = r.air;
    }
    s = step(P, s, i(s), DT, { groundElevM: 0, wind: motion });
    trace.push(s);
  }
  return trace;
}

// Level at 3,000 ft heading east, CONF FULL at 136 kt.
const approach = () => trimState(P, { altFt: 3_000, casKt: 136, conf: "FULL", gearDown: true, headingDeg: 90 });

describe("flight model in the wind", () => {
  it("still air given as a wind changes nothing, for either aircraft", () => {
    for (const p of [P, A350_900]) {
      let a = trimState(p, { altFt: 3_000, casKt: 200 }).state;
      let b = a;
      for (let k = 0; k < 600; k++) {
        const i = { stickX: 0.3 * Math.sin(k / 50), stickY: 0.2 * Math.sin(k / 70), thrust: 0.6 };
        a = step(p, a, i, DT);
        b = step(p, b, i, DT, { groundElevM: 0, wind: STILL_AIR });
      }
      assert.deepEqual(b, a);
    }
  });

  it("a steady crosswind drifts it: same airspeed, the track off the heading", () => {
    const { state, lever } = approach();
    const wind = air(-20 * KT_TO_MS, 0); // 20 kt from the north, from the left
    const end = fly(inWind(state, wind), 30, wind, () => hands(lever)).at(-1)!;
    near(casKt(end), 136, 0.5, "airspeed");
    near(end.psi * R2D, 90, 0.1, "heading");
    const drift = Math.atan2(20, end.vTAS * MS_TO_KT) * R2D;
    near(driftAngle(end) * R2D, drift, 0.1, "drifts right, downwind");
    near(groundTrack(end) * R2D, 90 + drift, 0.1, "track");
    near(groundSpeed(end), Math.hypot(end.vTAS, 20 * KT_TO_MS), 0.05, "ground speed");
    near(end.x - state.x, -20 * KT_TO_MS * 30, 2, "carried south of its line");
  });

  it("a gust on the nose adds airspeed at once and keeps the ground speed", () => {
    const { state, lever } = approach();
    const gs0 = groundSpeed(state);
    const after = fly(state, DT, air(0, -10 * KT_TO_MS), () => hands(lever)).at(-1)!;
    near(casKt(after) - casKt(state), 10 * (casKt(state) / (state.vTAS * MS_TO_KT)), 0.3, "airspeed");
    near(groundSpeed(after), gs0, 0.05, "ground speed");
  });

  it("an updraft raises α, not the pitch, and lifts the aircraft until the law takes it back", () => {
    const { state, lever } = approach();
    const up = air(0, 0, 2); // 2 m/s
    const trace = fly(state, 8, up, () => hands(lever));
    const first = trace[1];
    near((first.theta - state.theta) * R2D, 0, 0.01, "pitch at the gust");
    near((first.alpha - state.alpha) * R2D, (2 / state.vTAS) * R2D, 0.02, "α at the gust");
    const peakVs = Math.max(...trace.map((s) => verticalSpeed(s) * MS_TO_FPM));
    assert.ok(peakVs > 40 && peakVs < 400, `lifted at ${peakVs.toFixed(0)} fpm`);
    // The law holds the path over the ground: back to level, nose lower in
    // the rising air.
    const end = trace.at(-1)!;
    near(flightPathAngle(end) * R2D, 0, 0.1, "path");
    assert.ok(end.theta < state.theta - 0.5 * D2R, "pitch lower in the updraft");
  });

  it("descending into a headwind that dies away near the ground costs airspeed", () => {
    // On a 3° path from 1,500 ft at fixed thrust: the gradient takes knots
    // that still air keeps.
    const r = trimState(P, { altFt: 1_500, casKt: 136, conf: "FULL", gearDown: true, gammaDeg: -3, headingDeg: 90 });
    const headwind: WindSetting = { fromDeg: 90, speedKt: 20 };
    const startWind = windVector(110, 20 * Math.pow(1500 / 33, 1 / 7)); // the profile at 1,500 ft, roughly
    const seconds = 90;
    const calm = fly(r.state, seconds, STILL_AIR, () => hands(r.lever)).at(-1)!;
    const windy = fly(inWind(r.state, air(startWind.n, startWind.e)), seconds, headwind, () => hands(r.lever)).at(-1)!;
    assert.ok(casKt(windy) < casKt(calm) - 4, `${casKt(windy).toFixed(1)} kt against ${casKt(calm).toFixed(1)} kt`);
  });

  it("rolling gusts move the bank and the law holds it where they leave it", () => {
    const { state, lever } = approach();
    const bank = fly(state, 2, air(0, 0, 0, 2 * D2R), () => hands(lever));
    near(bank.at(-1)!.phi * R2D, 2, 0.1, "half of 2°/s for 2 s");
    const held = fly(bank.at(-1)!, 10, STILL_AIR, () => hands(lever)).at(-1)!;
    near(held.phi * R2D, 2, 0.05, "held with the stick neutral");
  });

  it("rolls out shorter into a headwind and stops with the wind still blowing", () => {
    const r = trimState(P, { altFt: 30, casKt: 130, conf: "FULL", gearDown: true, gammaDeg: -1, headingDeg: 90 });
    const landing = (a: AirMotion) => {
      const trace = fly(inWind({ ...r.state, spoilersArmed: true, autobrake: "LO", autobrakeSel: "LO" }, a), 90, a, (s) =>
        hands(s.onGround ? (casKt(s) > 70 ? -1 : 0) : 0)
      );
      const td = trace.findIndex((s) => s.onGround);
      const end = trace.at(-1)!;
      return { roll: end.y - trace[td].y, end };
    };
    const calm = landing(STILL_AIR);
    const head = landing(air(0, -15 * KT_TO_MS));
    assert.ok(head.roll < calm.roll - 50, `${head.roll.toFixed(0)} m against ${calm.roll.toFixed(0)} m`);
    near(groundSpeed(head.end), 0, 1e-9, "stopped");
    near(head.end.vTAS * MS_TO_KT, 15, 0.1, "the headwind's airspeed");
  });

  // The rudder (7 Dec 2026): the A320 touches down where its nose points,
  // with whatever crab is left; decrabbed with the rudder in the flare it
  // touches down lined up. A profile without a rudder (the A350) still
  // touches down lined up with its track.
  const crosswind = () => {
    const wind = air(-15 * KT_TO_MS, 0); // from the north
    const r = trimState(P, { altFt: 20, casKt: 130, conf: "FULL", gearDown: true, gammaDeg: -1, headingDeg: 90 });
    // Crabbed into the wind, left of east, so the track is east.
    const crab = Math.asin(15 / (r.state.vTAS * Math.cos(r.state.gamma) * MS_TO_KT));
    return { wind, crab, s0: inWind({ ...r.state, psi: Math.PI / 2 - crab }, wind) };
  };

  it("touches down crabbed without the rudder, rolling on where the nose points", () => {
    const { wind, crab, s0 } = crosswind();
    near(groundTrack(s0) * R2D, 90, 0.01, "tracking east");
    const trace = fly(s0, 15, wind, () => hands(0));
    const td = trace.findIndex((s) => s.onGround);
    assert.ok(td > 0 && !trace.at(-1)!.crashed, "landed");
    const before = trace[td - 1];
    const after = trace[td];
    assert.ok(driftAngle(before) * R2D > 0.8 * crab * R2D, `still crabbed: ${(driftAngle(before) * R2D).toFixed(1)}°`);
    near(after.psi * R2D, noseHeading(before) * R2D, 0.01, "rolls where the nose points");
    near(groundTrack(trace.at(-1)!) * R2D, after.psi * R2D, 1e-9, "rolls straight on");
  });

  it("decrabs with the rudder in the flare and touches down lined up", () => {
    const { wind, s0 } = crosswind();
    const rs = P.rudder!;
    const trace = fly(s0, 15, wind, (s) => ({
      ...hands(0),
      // The nose onto the track (east), and a little bank into the wind.
      rudder: s.onGround ? 0 : Math.max(-1, Math.min(1, ((Math.PI / 2 - s.psi) * R2D) / rs.maxSideslipDeg)),
    }));
    const td = trace.findIndex((s) => s.onGround);
    assert.ok(td > 0 && !trace.at(-1)!.crashed, "landed");
    const before = trace[td - 1];
    assert.ok(Math.abs(driftAngle(before) * R2D) < 1, `crab ${(driftAngle(before) * R2D).toFixed(2)}°`);
    near(noseHeading(before) * R2D, 90, 1, "nose on the runway's heading");
    assert.ok((before.beta ?? 0) > 2 * D2R, "the sideslip holds it, nose right of the path");
  });

  it("touches down lined up with its track in a crosswind on a profile without a rudder", () => {
    const wind = air(-15 * KT_TO_MS, 0);
    const r = trimState(A350_900, { altFt: 20, casKt: 140, gammaDeg: -1, headingDeg: 90 });
    const crab = Math.asin(15 / (r.state.vTAS * Math.cos(r.state.gamma) * MS_TO_KT));
    let s = inWind({ ...r.state, psi: Math.PI / 2 - crab }, wind);
    let before = s;
    for (let k = 0; k < Math.round(15 / DT) && !s.onGround; k++) {
      before = s;
      s = step(A350_900, s, hands(0), DT, { groundElevM: 0, wind });
    }
    assert.ok(s.onGround && !s.crashed, "landed");
    near(s.psi * R2D, groundTrack(before) * R2D, 0.01, "nose on the track");
    near(groundSpeed(s), groundSpeed(before), 0.05, "ground speed kept");
    assert.equal(s.beta, undefined, "no sideslip state");
  });
});
