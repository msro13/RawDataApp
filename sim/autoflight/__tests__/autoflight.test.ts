// Autoflight (AP/FD and A/THR) scenarios: the A320 flown at 60 Hz by the
// flight guidance, with a scripted crew pressing buttons and moving levers,
// flaps and gear as the SOPs do. Checks mode sequences (FMA), tracking and
// the limits the laws respect.
//
// Run with: npm run test:sim
//
import { radioHeightOr } from "../../aircraft/gear";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import * as fm from "../../aircraft/integrator";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { CONTROL_ID, type Command } from "../../content/schema";
import { D2R, FT_TO_M, M_TO_FT, MS_TO_FPM, MS_TO_KT, R2D } from "../../units";
import { tasToCas } from "../../world/atmosphere";
import type { RunwayILS } from "../../world/ils";
import {
  AF_CONTROLS,
  activateApproach,
  applyCommand,
  autoflightStep,
  initialAutoflight,
  type AutoflightContext,
} from "../autoflight";
import { fma } from "../fma";
import { ilsGeometry, wrap180 } from "../laws";
import type { AutoflightState, PerfData } from "../types";
import { flyWithAutoflight, once, type AfSample, type Crew } from "./harness";

const PERF: PerfData = {
  v2Kt: 152,
  vappKt: 136,
  flexTempC: 60,
  thrRedAglFt: 1500,
  accAglFt: 1500,
  gaThrRedAglFt: 1500,
  gaAccAglFt: 1500,
  speedLimitKt: 250,
  speedLimitAltFt: 10_000,
  climbKt: 290,
  climbMach: 0.78,
  cruiseAltFt: 30_000,
  cruiseMach: 0.78,
  descentKt: 290,
  descentMach: 0.78,
};

const casKt = (s: AircraftState) => tasToCas(s.vTAS, -s.z) * MS_TO_KT;
const altFt = (s: AircraftState) => -s.z * M_TO_FT;
const vsFpm = (s: AircraftState) => s.vTAS * Math.sin(s.gamma) * MS_TO_FPM;
const headingDeg = (s: AircraftState) => ((s.psi * R2D) % 360 + 360) % 360;
const deg = (rad: number) => rad * R2D;
const at = (trace: AfSample[], t: number) =>
  trace[Math.min(trace.length - 1, Math.max(0, Math.round(t * 60)))];
const between = (trace: AfSample[], from: number, to: number) =>
  trace.filter((p) => p.t >= from && p.t <= to);
const first = (trace: AfSample[], f: (p: AfSample) => boolean) => trace.find(f);
const maxOf = (trace: AfSample[], f: (p: AfSample) => number) =>
  trace.reduce((m, p) => Math.max(m, f(p)), -Infinity);
const minOf = (trace: AfSample[], f: (p: AfSample) => number) =>
  trace.reduce((m, p) => Math.min(m, f(p)), Infinity);
const fmaOf = (p: AfSample) => fma(p.af, p.s, PERF);

// Levers in CL and commands at given times: the A/THR flies the speed.
function scripted(commands: [number, Command][], extra: Partial<fm.Inputs> = {}): Crew {
  const pending = [...commands];
  return (t) => {
    const due: Command[] = [];
    while (pending.length && pending[0][0] <= t + 1e-9) due.push(pending.shift()![1]);
    return { controls: { thrust: P.leverCl, ...extra }, commands: due };
  };
}

// Level at an altitude with AP1 in ALT and HDG and the A/THR in SPEED.
function cruising(
  alt: number,
  cas: number,
  fcu: Partial<AutoflightState["fcu"]> = {}
): { s0: AircraftState; af0: AutoflightState } {
  const { state } = fm.trimState(P, { altFt: alt, casKt: cas, mass: 64_000, headingDeg: 90 });
  const af = initialAutoflight({
    altitudeFt: alt,
    headingDeg: 90,
    speedManaged: false,
    speedKt: cas,
    ...fcu,
  });
  return {
    s0: { ...state, thrustCmd: P.leverCl },
    af0: { ...af, ap1: true, athr: "ARMED", vertical: "ALT", lateral: "HDG", phase: "CLIMB" },
  };
}

const SEA: AutoflightContext = { perf: PERF, env: fm.SEA_LEVEL };

describe("autoflight: take-off and climb", () => {
  const elevFt = 202; // EGKK
  const ctx: AutoflightContext = { perf: PERF, env: { groundElevM: elevFt * FT_TO_M } };

  // FLEX take-off: rotation at VR following the FD after lift-off, AP1 at
  // 100 ft once allowed, gear up with a positive climb, CL at LVR CLB,
  // flaps 0 at S.
  function takeoff(apAtFt = 100, seconds = 330) {
    const s0 = fm.groundState(P, {
      mass: 70_000,
      conf: "1+F",
      flexFrac: 0.85,
      spoilersArmed: true,
      autobrake: "MAX",
      elevM: elevFt * FT_TO_M,
      headingDeg: 257,
    });
    const af0 = initialAutoflight({ altitudeFt: 6_000, headingDeg: 257 });
    const go = once();
    let gearUp = false;
    let lever = P.leverMct;
    let flaps = 1;
    let prevTheta = 0;
    const crew: Crew = (_t, s, af, fd) => {
      const theta = deg(s.theta);
      const q = (theta - prevTheta) * 60;
      prevTheta = theta;
      const h = radioHeightOr(P, s, elevFt * FT_TO_M);
      let stickY = 0;
      if (s.onGround) stickY = casKt(s) >= 147 ? 10 / P.rotationMaxDeg : 0;
      else if (!af.ap1 && fd) stickY = Math.max(-1, Math.min(1, 0.3 * (fd.pitchDeg - theta) - 0.3 * q));
      if (!s.onGround && vsFpm(s) > 300) gearUp = true;
      if (af.lvrClb) lever = P.leverCl;
      const sKt = fm.characteristicSpeeds(P, s).sKt ?? Infinity;
      if (!s.onGround && s.flapsLever === 1 && casKt(s) > sKt) flaps = 0;
      const commands: Command[] = go("ap", !s.onGround && h > apAtFt) ? [{ press: AF_CONTROLS.AP1 }] : [];
      return { controls: { stickY, thrust: lever, gearDown: !gearUp, flapsLever: flaps }, commands };
    };
    return flyWithAutoflight(P, s0, af0, ctx, crew, seconds);
  }

  it("flies SRS and RWY, then RWY TRK, LVR CLB, THR CLB, OP CLB (no NAV), ALT* and ALT", () => {
    const trace = takeoff();
    const start = fmaOf(trace[0]);
    assert.deepEqual(start.thrust, ["MAN", "FLX +60"]);
    assert.equal(start.vertical, "SRS");
    assert.equal(start.lateral, "RWY");
    assert.ok(start.athr === "A/THR" && !start.athrActive, "A/THR armed");
    const seq: string[] = [];
    for (const p of trace) {
      const f = fmaOf(p);
      const v = `${f.thrust.join(" ")}/${f.vertical}/${f.lateral}`;
      if (seq[seq.length - 1] !== v) seq.push(v);
    }
    assert.deepEqual(seq, [
      "MAN FLX +60/SRS/RWY",
      "MAN FLX +60/SRS/RWY TRK",
      "MAN FLX +60/OP CLB/RWY TRK",
      "THR CLB/OP CLB/RWY TRK",
      "SPEED/ALT*/RWY TRK",
      "SPEED/ALT/RWY TRK",
    ]);
    const rwyTrk = first(trace, (p) => p.af.lateral === "RWY TRK")!;
    assert.ok(Math.abs(radioHeightOr(P, rwyTrk.s, elevFt * FT_TO_M) - 30) < 2, "RWY TRK at 30 ft RA");
    const lvrClb = first(trace, (p) => p.af.lvrClb)!;
    assert.ok(Math.abs(altFt(lvrClb.s) - elevFt - 1500) < 5, "LVR CLB at the thrust reduction height");
    assert.equal(fmaOf(lvrClb).thrustMessage, "LVR CLB");
  });

  it("holds V2 + 10 in SRS and levels at the FCU altitude at 250 kt", () => {
    const trace = takeoff();
    const lof = first(trace, (p) => !p.s.onGround)!;
    const clb = first(trace, (p) => p.af.vertical === "OP CLB")!;
    const srs = between(trace, lof.t + 15, clb.t);
    const v = (p: AfSample) => casKt(p.s);
    assert.ok(minOf(srs, v) > PERF.v2Kt + 7 && maxOf(srs, v) < PERF.v2Kt + 13, `SRS ${minOf(srs, v).toFixed(1)}–${maxOf(srs, v).toFixed(1)} kt`);
    const peak = maxOf(trace, (p) => altFt(p.s));
    assert.ok(peak < 6_000 + 30, `peak ${peak.toFixed(0)} ft`);
    const end = trace[trace.length - 1].s;
    assert.ok(Math.abs(altFt(end) - 6_000) < 5, `level at ${altFt(end).toFixed(0)} ft`);
    assert.ok(Math.abs(casKt(end) - 250) < 2, `${casKt(end).toFixed(1)} kt`);
  });

  it("engages the AP only 5 s after lift-off and above 100 ft", () => {
    const trace = takeoff(20, 90);
    const lof = first(trace, (p) => !p.s.onGround)!;
    const ap = first(trace, (p) => p.af.ap1);
    // The press at 20 ft is refused; nothing engages it later.
    assert.equal(ap, undefined, `AP engaged ${(ap?.t ?? 0) - lof.t} s after lift-off`);
  });
});

describe("autoflight: lateral modes", () => {
  it("HDG turns at no more than 25° of bank and 5°/s, and rolls out on the heading", () => {
    const { s0, af0 } = cruising(5_000, 250);
    const trace = flyWithAutoflight(P, s0, af0, SEA, scripted([[1, { fcu: "HDG", action: "set", value: 180 }]]), 75);
    const bank = maxOf(trace, (p) => Math.abs(deg(p.s.phi)));
    const rate = maxOf(trace, (p) => Math.abs(deg(p.s.rollRate)));
    assert.ok(bank <= 25.3, `bank ${bank.toFixed(1)}°`);
    assert.ok(rate <= 5.5, `roll rate ${rate.toFixed(1)}°/s`);
    const overshoot = maxOf(trace, (p) => wrap180(headingDeg(p.s) - 180));
    assert.ok(overshoot < 1.5, `overshoot ${overshoot.toFixed(1)}°`);
    const end = trace[trace.length - 1].s;
    assert.ok(Math.abs(wrap180(headingDeg(end) - 180)) < 0.5, `heading ${headingDeg(end).toFixed(1)}`);
    const alt = maxOf(trace, (p) => Math.abs(altFt(p.s) - 5_000));
    assert.ok(alt < 30, `altitude held within ${alt.toFixed(0)} ft in the turn`);
  });
});

describe("autoflight: vertical modes", () => {
  it("V/S descends at the selected rate and captures the FCU altitude", () => {
    const { s0, af0 } = cruising(6_000, 250);
    const trace = flyWithAutoflight(
      P,
      s0,
      af0,
      SEA,
      scripted([
        [1, { fcu: "ALT", action: "set", value: 3_000 }],
        [2, { fcu: "VS", action: "pull", value: -1_000 }],
      ]),
      260
    );
    const descent = between(trace, 20, 150);
    const vs = (p: AfSample) => Math.abs(vsFpm(p.s) + 1_000);
    const spd = (p: AfSample) => Math.abs(casKt(p.s) - 250);
    assert.ok(maxOf(descent, vs) < 50, `V/S within ${maxOf(descent, vs).toFixed(0)} fpm`);
    assert.ok(maxOf(descent, spd) < 3, `A/THR holds 250 kt within ${maxOf(descent, spd).toFixed(1)} kt`);
    assert.equal(fmaOf(at(trace, 30)).vertical, "V/S -1000");
    const low = minOf(trace, (p) => altFt(p.s));
    assert.ok(low > 3_000 - 30, `undershoot to ${low.toFixed(0)} ft`);
    const end = trace[trace.length - 1];
    assert.equal(end.af.vertical, "ALT");
    assert.ok(Math.abs(altFt(end.s) - 3_000) < 5, `${altFt(end.s).toFixed(0)} ft`);
  });

  it("OP DES descends at idle with the speed on the elevator", () => {
    const { s0, af0 } = cruising(8_000, 250);
    const trace = flyWithAutoflight(
      P,
      s0,
      af0,
      SEA,
      scripted([[1, { fcu: "ALT", action: "pull", value: 4_000 }]]),
      240
    );
    const des = between(trace, 20, 90);
    assert.ok(des.every((p) => p.af.vertical === "OP DES" && p.af.thrustMode === "THR IDLE"), "OP DES / THR IDLE");
    assert.ok(des.every((p) => Math.abs(casKt(p.s) - 250) < 4), "250 kt on the elevator");
    const vs = des.reduce((m, p) => m + vsFpm(p.s), 0) / des.length;
    assert.ok(vs < -1_200 && vs > -2_500, `idle descent ${vs.toFixed(0)} fpm`);
    assert.ok(Math.abs(at(trace, 60).s.n1 - P.n1Idle) < 0.01, "engines at idle");
    const end = trace[trace.length - 1];
    assert.equal(end.af.vertical, "ALT");
    assert.equal(end.af.thrustMode, "SPEED");
  });

  it("a new FCU altitude during ALT* reverts to V/S at the current rate", () => {
    const { s0, af0 } = cruising(6_000, 250);
    let changed: AfSample | undefined;
    const go = once();
    const crew: Crew = (_t, _s, af) => {
      const commands: Command[] = [];
      if (go("dive", true)) commands.push({ fcu: "ALT", action: "set", value: 4_000 }, { fcu: "VS", action: "pull", value: -2_000 });
      if (go("new", af.vertical === "ALT*")) commands.push({ fcu: "ALT", action: "set", value: 3_000 });
      return { controls: { thrust: P.leverCl }, commands };
    };
    const trace = flyWithAutoflight(P, s0, af0, SEA, crew, 160);
    changed = first(trace, (p) => p.af.fcu.altitudeFt === 3_000);
    assert.ok(changed, "altitude changed during ALT*");
    assert.equal(changed!.af.vertical, "V/S");
    assert.ok(Math.abs(changed!.af.fcu.vsFpm - vsFpm(changed!.s)) <= 50, `V/S ${changed!.af.fcu.vsFpm} at ${vsFpm(changed!.s).toFixed(0)} fpm`);
    const end = trace[trace.length - 1];
    assert.ok(end.af.vertical === "ALT" && Math.abs(altFt(end.s) - 3_000) < 10, "then captures the new altitude");
  });

  it("the A/THR changes speed at about 1 kt/s and holds the new target", () => {
    const { s0, af0 } = cruising(5_000, 250);
    const trace = flyWithAutoflight(P, s0, af0, SEA, scripted([[1, { fcu: "SPD", action: "set", value: 210 }]]), 120);
    const mid = between(trace, 10, 30);
    const rate = (casKt(mid[0].s) - casKt(mid[mid.length - 1].s)) / 20;
    assert.ok(rate > 0.7 && rate < 1.3, `${rate.toFixed(2)} kt/s`);
    const end = trace[trace.length - 1].s;
    assert.ok(Math.abs(casKt(end) - 210) < 1, `${casKt(end).toFixed(1)} kt`);
    assert.ok(Math.abs(altFt(end) - 5_000) < 20, "level");
  });

  it("a selected speed below VLS is flown at VLS", () => {
    const { s0, af0 } = cruising(5_000, 220);
    const trace = flyWithAutoflight(P, s0, af0, SEA, scripted([[1, { fcu: "SPD", action: "set", value: 150 }]]), 150);
    const end = trace[trace.length - 1].s;
    const vls = fm.characteristicSpeeds(P, end).vlsKt;
    assert.ok(Math.abs(casKt(end) - vls) < 1.5, `${casKt(end).toFixed(1)} kt, VLS ${vls.toFixed(1)}`);
  });
});

describe("autoflight: ILS approach and go-around", () => {
  const elevFt = 348; // EGSS
  const course = 220;
  const NM = 1852;
  const ils: RunwayILS = {
    thresholdX_m: 0,
    thresholdY_m: 0,
    runwayCourseRad: course * D2R,
    thresholdElevation_m: elevFt * FT_TO_M,
    glidePathDeg: 3,
    tch_m: 15,
  };
  const ctx: AutoflightContext = { perf: PERF, env: { groundElevM: elevFt * FT_TO_M }, ils };

  // Level at 3,000 ft and 210 kt, 16 NM out and 3 NM right of the
  // centreline on a 30° intercept heading, approach phase active. The crew
  // arms APPR, configures on the way in and goes around at 200 ft if asked.
  function approach(goAround: boolean, seconds: number) {
    const c = course * D2R;
    const { state } = fm.trimState(P, { altFt: 3_000, casKt: 210, mass: 64_000, headingDeg: course - 30 });
    const s0: AircraftState = {
      ...state,
      x: -16 * NM * Math.cos(c) - 3 * NM * Math.sin(c),
      y: -16 * NM * Math.sin(c) + 3 * NM * Math.cos(c),
      spoilersArmed: true,
      autobrake: "MED",
      autobrakeSel: "MED",
    };
    const af0 = activateApproach(initialAutoflight({ altitudeFt: 3_000, headingDeg: course - 30 }));
    const go = once();
    let flaps = 0;
    let gear = false;
    let lever = P.leverCl;
    let ga = false;
    const crew: Crew = (_t, s, af) => {
      const commands: Command[] = [];
      if (go("setup", true)) {
        commands.push(
          { press: AF_CONTROLS.AP1 },
          { press: AF_CONTROLS.ATHR },
          { fcu: "HDG", action: "pull", value: course - 30 },
          { press: AF_CONTROLS.APPR }
        );
      }
      const sp = fm.characteristicSpeeds(P, s);
      const h = altFt(s) - elevFt;
      const distNm = ilsGeometry(s, ils).alongM / NM;
      if (!ga) {
        if (flaps === 0 && distNm < 13) flaps = 1;
        if (flaps === 1 && distNm < 11 && casKt(s) < 200) flaps = 2;
        if (af.vertical === "G/S*" || af.vertical === "G/S") gear = true;
        if (flaps === 2 && gear && casKt(s) < 185) flaps = 3;
        if (flaps === 3 && h < 1_900 && casKt(s) < 177) flaps = 4;
        if (go("missed", af.vertical === "G/S")) commands.push({ fcu: "ALT", action: "set", value: 5_000 });
        if (goAround && go("ga", gear && h < 200)) {
          ga = true;
          lever = 1;
          flaps = 3;
        }
      } else {
        if (gear && vsFpm(s) > 300) gear = false;
        if (af.lvrClb) lever = P.leverCl;
        if (af.vertical !== "SRS") {
          if (flaps === 3 && casKt(s) > (sp.fKt ?? Infinity)) flaps = 1;
          if (flaps === 1 && casKt(s) > (sp.sKt ?? Infinity)) flaps = 0;
        }
      }
      return { controls: { thrust: lever, flapsLever: flaps, gearDown: gear }, commands };
    };
    return flyWithAutoflight(P, s0, af0, ctx, crew, seconds);
  }

  it("captures LOC then G/S from below, LAND at 400 ft, and tracks both to 200 ft at VAPP", () => {
    const trace = approach(false, 345);
    const seq: string[] = [];
    for (const p of trace) {
      const f = fmaOf(p);
      const v = f.common ?? `${f.vertical}/${f.lateral}`;
      if (seq[seq.length - 1] !== v) seq.push(v);
    }
    assert.deepEqual(seq, ["V/S +0/HDG", "V/S +0/LOC*", "V/S +0/LOC", "G/S*/LOC", "G/S/LOC", "LAND"]);
    const land = first(trace, (p) => p.af.vertical === "LAND")!;
    assert.ok(Math.abs(radioHeightOr(P, land.s, elevFt * FT_TO_M) - 400) < 2, "LAND at 400 ft RA");
    const g = (p: AfSample) => ilsGeometry(p.s, ils);
    const tracked = trace.filter((p) => (p.af.vertical === "G/S" || p.af.vertical === "LAND") && altFt(p.s) - elevFt > 200);
    assert.ok(tracked.length > 60 * 60, "a minute and more on the glideslope");
    const loc = maxOf(tracked, (p) => Math.abs(g(p).locDeg));
    const gs = maxOf(tracked, (p) => Math.abs(g(p).gsDeg));
    assert.ok(loc < 0.1, `LOC within ${loc.toFixed(3)}°`);
    assert.ok(gs < 0.15, `G/S within ${gs.toFixed(3)}°`);
    const end = trace[trace.length - 1].s;
    assert.ok(end.flapsLever === 4 && end.gearPos === 1, "landing configuration");
    assert.ok(Math.abs(casKt(end) - PERF.vappKt) < 1.5, `${casKt(end).toFixed(1)} kt at VAPP`);
    assert.ok(Math.abs(vsFpm(end) + 727) < 60, `${vsFpm(end).toFixed(0)} fpm`);
  });

  it("goes around at 200 ft: SRS / GA TRK at TOGA, then THR CLB / OP CLB and the missed approach altitude", () => {
    const trace = approach(true, 560);
    const ga = first(trace, (p) => p.af.phase === "GO AROUND")!;
    const f = fmaOf(ga);
    assert.deepEqual([f.thrust.join(" "), f.vertical, f.lateral], ["MAN TOGA", "SRS", "GA TRK"]);
    assert.ok(ga.af.ap1, "AP stays engaged");
    const srs = between(trace, ga.t, ga.t + 25);
    const pitch = maxOf(srs, (p) => deg(p.s.theta));
    assert.ok(pitch > 14 && pitch < 18.5, `pitch ${pitch.toFixed(1)}°`);
    const sink = minOf(srs, (p) => altFt(p.s)) - elevFt;
    assert.ok(sink > 120, `lowest ${sink.toFixed(0)} ft after the go-around`);
    const vls = (p: AfSample) => casKt(p.s) - fm.characteristicSpeeds(P, p.s).vlsKt;
    assert.ok(minOf(between(trace, ga.t, trace[trace.length - 1].t), vls) > -2, "never below VLS");
    const clb = first(trace, (p) => p.t > ga.t && p.af.thrustMode === "THR CLB")!;
    assert.equal(clb.af.vertical, "OP CLB");
    const end = trace[trace.length - 1];
    assert.equal(end.af.vertical, "ALT");
    assert.ok(Math.abs(altFt(end.s) - 5_000) < 10, `${altFt(end.s).toFixed(0)} ft`);
    assert.ok(end.s.flapsLever === 0 && end.s.gearPos === 0, "cleaned up");
  });
});

describe("autoflight: engagement and the FMA", () => {
  it("a firm sidestick input disconnects the autopilot", () => {
    const { s0, af0 } = cruising(5_000, 250);
    const trace = flyWithAutoflight(P, s0, af0, SEA, (t) => ({ controls: { thrust: P.leverCl, stickY: t > 2 && t < 3 ? 0.8 : 0 } }), 5);
    assert.ok(at(trace, 1).af.ap1, "engaged");
    assert.ok(!trace[trace.length - 1].af.ap1, "disconnected");
    // FD still shows the modes.
    assert.equal(fmaOf(trace[trace.length - 1]).fd, "1 FD 2");
  });

  it("the levers at idle or the instinctive pushbutton disconnect the A/THR", () => {
    const { s0, af0 } = cruising(5_000, 250);
    const idle = flyWithAutoflight(P, s0, af0, SEA, (t) => ({ controls: { thrust: t < 2 ? P.leverCl : 0 } }), 4);
    assert.equal(at(idle, 1).af.athr, "ACTIVE");
    assert.equal(idle[idle.length - 1].af.athr, "OFF");
    const pb = flyWithAutoflight(P, s0, af0, SEA, scripted([[2, { press: AF_CONTROLS.ATHR_DISC }]]), 4);
    assert.equal(pb[pb.length - 1].af.athr, "OFF");
    assert.equal(pb[pb.length - 1].out.athr, undefined, "no thrust demand");
  });

  it("α-floor shows A.FLOOR, then TOGA LK", () => {
    const { s0, af0 } = cruising(5_000, 250);
    const manual = { ...af0, ap1: false, fd1: false, fd2: false, vertical: null, lateral: null };
    const trace = flyWithAutoflight(P, s0, manual, SEA, (t) => ({ controls: { thrust: 0.2, stickY: t < 40 ? 1 : -0.6 } }), 60);
    const floor = first(trace, (p) => p.af.thrustMode === "A.FLOOR");
    assert.ok(floor, "A.FLOOR");
    assert.equal(fmaOf(floor!).athrActive, true);
    assert.ok(first(trace, (p) => p.t > floor!.t && p.af.thrustMode === "TOGA LK"), "TOGA LK");
  });

  it("without AP or FD there is no guidance; the FD gives pitch and bank targets", () => {
    const { s0, af0 } = cruising(5_000, 250);
    const off = { ...af0, ap1: false, fd1: false, fd2: false };
    const none = flyWithAutoflight(P, s0, off, SEA, scripted([]), 1);
    assert.equal(none[none.length - 1].af.vertical, null);
    assert.equal(none[none.length - 1].out.fd, undefined);
    const fdOnly = flyWithAutoflight(P, s0, { ...af0, ap1: false }, SEA, scripted([[0, { fcu: "HDG", action: "set", value: 120 }]]), 1);
    const fd = fdOnly[fdOnly.length - 1].out.fd!;
    assert.ok(fd.bankDeg > 5 && fd.bankDeg <= 25, `FD bank ${fd.bankDeg.toFixed(1)}°`);
    assert.ok(Math.abs(fd.pitchDeg - deg(s0.theta)) < 1, `FD pitch ${fd.pitchDeg.toFixed(1)}°`);
    assert.equal(fdOnly[fdOnly.length - 1].out.ap, undefined, "no AP orders");
  });

  it("names its pushbuttons as the panel maps do", () => {
    for (const id of Object.values(AF_CONTROLS)) assert.match(id, CONTROL_ID);
  });

  it("writes the FMA the way the A320 shows it", () => {
    const { s0, af0 } = cruising(5_000, 250);
    const af: AutoflightState = {
      ...af0,
      ap2: true,
      fd2: false,
      vertical: "FPA",
      fcu: { ...af0.fcu, fpaDeg: -3, altitudeFt: 3_000 },
      athr: "ACTIVE",
      thrustMode: "SPEED",
      gsArmed: true,
      locArmed: true,
    };
    const f = fma(af, s0, PERF);
    assert.equal(f.vertical, "FPA -3.0°");
    assert.deepEqual(f.verticalArmed, ["ALT", "G/S"]);
    assert.deepEqual(f.lateralArmed, ["LOC"]);
    assert.equal(f.ap, "AP1+2");
    assert.equal(f.fd, "1 FD -");
    assert.deepEqual(f.thrust, ["SPEED"]);
  });
});

describe("autoflight: FCOM rules of 1 Dec 2026", () => {
  const crew = (lever: number) => ({ lever, stickX: 0, stickY: 0 });

  it("TOGA LK stays when the lever moves and ends only when the A/THR is disconnected", () => {
    const { s0, af0 } = cruising(3_000, 180);
    const locked: AircraftState = { ...s0, thrustLock: "TOGA LK", thrustLockLever: P.leverCl };
    // The flight model: moving the lever no longer cancels it.
    const moved = fm.step(P, locked, { stickX: 0, stickY: 0, thrust: P.leverCl - 0.2 }, 1 / 60, fm.SEA_LEVEL);
    assert.equal(moved.thrustLock, "TOGA LK", "lever moved");
    // The autoflight: TOGA LK on the FMA, the A/THR active, until the
    // instinctive disconnect is pressed.
    const lk = autoflightStep(P, af0, locked, crew(P.leverCl), SEA, 1 / 60);
    assert.equal(fma(lk.af, locked, PERF).thrust.join(" "), "TOGA LK");
    assert.equal(lk.athrOff, undefined);
    const disc = applyCommand(P, lk.af, locked, { press: AF_CONTROLS.ATHR_DISC }, SEA);
    const out = autoflightStep(P, disc, locked, crew(P.leverCl), SEA, 1 / 60);
    assert.equal(out.athrOff, true);
    assert.equal(out.af.athr, "OFF");
    const freed = fm.step(P, locked, { stickX: 0, stickY: 0, thrust: P.leverCl, athrOff: out.athrOff }, 1 / 60, fm.SEA_LEVEL);
    assert.equal(freed.thrustLock, "NONE");
    // The levers to IDLE disconnect the A/THR too.
    assert.equal(autoflightStep(P, lk.af, locked, crew(0), SEA, 1 / 60).athrOff, true);
  });

  it("at TOGA a selected speed reverts to managed (FCOM DSC-22_30)", () => {
    const { state } = fm.trimState(P, { altFt: 1_000, casKt: 150, mass: 64_000, conf: "FULL", gearDown: true, gammaDeg: -3 });
    const af = activateApproach(initialAutoflight({ speedManaged: false, speedKt: 150, altitudeFt: 3_000 }));
    const ga = autoflightStep(P, af, state, crew(1), SEA, 1 / 60);
    assert.equal(ga.af.phase, "GO AROUND");
    assert.equal(ga.af.fcu.speedManaged, true);
    assert.equal(ga.speed?.managed, true);
  });

  it("pushing the ALT knob engages nothing without NAV (CLB needs the flight plan)", () => {
    const { s0, af0 } = cruising(3_000, 200, { altitudeFt: 8_000 });
    const pushed = applyCommand(P, { ...af0, vertical: "V/S" }, s0, { fcu: "ALT", action: "push" }, SEA);
    assert.equal(pushed.vertical, "V/S");
    const pulled = applyCommand(P, { ...af0, vertical: "V/S" }, s0, { fcu: "ALT", action: "pull" }, SEA);
    assert.equal(pulled.vertical, "OP CLB");
  });
});
