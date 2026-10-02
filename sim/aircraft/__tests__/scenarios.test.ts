// Flight-model regression tests. Each scenario flies the real physics step at
// 60 Hz with scripted inputs and checks the result against A350-900 targets
// from reports/A350 flight game physics realism.md.
//
// Run with: npm run test:physics
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FT_TO_M, MS_TO_KT, PHYS, R2D } from "../../units";
import { casToTas, isa, tasToCas } from "../../world/atmosphere";
import { computeILSAndBird, defaultILS } from "../../world/ils";
import * as fm from "../integrator";
import { A350_900 } from "../profiles/a350-900";
import type { AircraftState } from "../state";
import {
  altFt,
  at,
  casKt,
  deg,
  fly as flyProfile,
  hands,
  maxOf,
  meanOf,
  minOf,
  pitchDeg,
  speedOnElevator,
  vsFpm,
  window,
  type Pilot,
} from "./sim";

// These are the A350 game's tests: every helper below flies the A350-900.
const C = { ...PHYS, ...A350_900 };
const fly = (s0: AircraftState, pilot: Pilot, seconds: number) =>
  flyProfile(A350_900, s0, pilot, seconds);
const initialState = () => fm.initialState(A350_900);
const trimState = (r: fm.TrimRequest) => fm.trimState(A350_900, r);
const aoaLimits = (mach: number) => fm.aoaLimits(A350_900, mach);
const thrustRatings = (vTAS: number, rho: number) =>
  fm.thrustRatings(A350_900, vTAS, rho);


// Lever position of the CL (max climb) detent. A320 lever angles 0/25/35/45°
// mapped onto 0..1 (A320-derived; the A350 uses the same detent philosophy).
const CL_LEVER = 25 / 45;

const ils = (s: ReturnType<typeof initialState>) =>
  computeILSAndBird(s, defaultILS, defaultILS.runwayCourseRad * R2D);

// Pull until the flight path reaches `gammaDeg`, then release the stick.
function pullTo(gammaDeg: number, thrust: number): Pilot {
  let released = false;
  return (_t, s) => {
    if (!released && deg(s.gamma) >= gammaDeg) released = true;
    return { stickX: 0, stickY: released ? 0 : 0.3, thrust };
  };
}

// Full roll until |bank| reaches `bankDeg`, then release the stick.
function rollTo(bankDeg: number, thrust: number): Pilot {
  let released = false;
  return (_t, s) => {
    if (!released && Math.abs(deg(s.phi)) >= bankDeg) released = true;
    return { stickX: released ? 0 : 1, stickY: 0, thrust };
  };
}

const releaseTime = (trace: ReturnType<typeof fly>) =>
  trace.find((p) => p.i.stickX === 0 && p.i.stickY === 0)?.t ?? NaN;

describe("energy and kinematics (already realistic)", () => {
  it("trimmed level flight stays put for two minutes", () => {
    const { state, lever } = trimState({ altFt: 10_000, casKt: 250 });
    const trace = fly(state, hands(lever), 120);
    const end = trace[trace.length - 1].s;
    assert.ok(Math.abs(casKt(end) - 250) < 1, `CAS ${casKt(end)}`);
    assert.ok(Math.abs(altFt(end) - 10_000) < 20, `alt ${altFt(end)}`);
  });

  it("idle in level flight decelerates about 1 kt/s", () => {
    const { state } = trimState({ altFt: 3_000, casKt: 250 });
    const trace = fly(state, hands(0), 10);
    const decel = (casKt(trace[0].s) - casKt(at(trace, 10).s)) / 10;
    assert.ok(decel > 0.8 && decel < 1.4, `decel ${decel.toFixed(2)} kt/s`);
  });

  it("climbing without power costs ~0.33 kt/s of TAS per degree", () => {
    const { state, lever } = trimState({ altFt: 5_000, casKt: 250 });
    const trace = fly(state, pullTo(6, lever), 20);
    const tr = releaseTime(trace);
    const seg = window(trace, tr + 0.5, tr + 4.5);
    const measured =
      ((seg[0].s.vTAS - seg[seg.length - 1].s.vTAS) * MS_TO_KT) / 4;
    const expected = meanOf(
      seg,
      (p) => C.g * Math.sin(p.s.gamma) * MS_TO_KT
    );
    assert.ok(
      Math.abs(measured / expected - 1) < 0.25,
      `measured ${measured.toFixed(2)} vs expected ${expected.toFixed(2)} kt/s`
    );
  });

  it("turn rate follows g·tan(bank)/V at 30° bank", () => {
    const { state, lever } = trimState({ altFt: 5_000, casKt: 250 });
    const trace = fly(state, rollTo(30, lever), 15);
    const a = at(trace, 8).s;
    const b = at(trace, 13).s;
    const measured = deg(b.psi - a.psi) / 5;
    const expected = deg((C.g * Math.tan(a.phi)) / a.vTAS);
    assert.ok(
      Math.abs(measured / expected - 1) < 0.03,
      `${measured.toFixed(2)} vs ${expected.toFixed(2)} °/s`
    );
  });
});

describe("stage 1: start, ILS and ground", () => {
  it("the start is trimmed: no pitch jump or sag", () => {
    const s0 = initialState();
    const trace = fly(s0, hands(s0.thrustCmd), 2);
    const s2 = at(trace, 2).s;
    assert.ok(
      Math.abs(pitchDeg(s2) - pitchDeg(s0)) < 0.5,
      `pitch ${pitchDeg(s0).toFixed(2)} → ${pitchDeg(s2).toFixed(2)}`
    );
    assert.ok(
      Math.abs(deg(s2.gamma - s0.gamma)) < 0.3,
      `γ ${deg(s0.gamma).toFixed(2)} → ${deg(s2.gamma).toFixed(2)}`
    );
  });

  it("the start is level on the localizer, below the glideslope", () => {
    const s0 = initialState();
    const d = ils(s0);
    assert.ok(Math.abs(d.locNorm) < 0.05, `LOC ${d.locNorm.toFixed(3)} dot`);
    assert.ok(d.gsNorm > 0.5, `G/S ${d.gsNorm.toFixed(2)} dot (fly up)`);
    assert.equal(s0.gamma, 0, "level");
    assert.ok(Math.abs(casKt(s0) - C.initCasKt) < 0.5, `CAS ${casKt(s0)}`);
  });

  it("flown level, the glideslope centres about 9.3 NM out", () => {
    const s0 = initialState();
    const trace = fly(s0, hands(s0.thrustCmd), 120);
    const capture = trace.find((p) => ils(p.s).gsNorm <= 0);
    assert.ok(capture, "glideslope never centred");
    const dme = ils(capture.s).ilsDmeNm;
    assert.ok(Math.abs(dme - 9.3) < 0.3, `centred at ${dme.toFixed(2)} NM`);
  });

  it("thrust to idle from the start slows the aircraft ~1 kt/s", () => {
    const trace = fly(initialState(), hands(0), 30);
    const loss = casKt(trace[0].s) - casKt(at(trace, 30).s);
    assert.ok(loss > 22 && loss < 40, `lost ${loss.toFixed(0)} kt in 30 s`);
  });

  it("hands-off from the start tracks the localizer to the runway", () => {
    const s0 = initialState();
    const trace = fly(s0, hands(s0.thrustCmd), 60);
    const d0 = ils(s0);
    const d60 = ils(at(trace, 60).s);
    assert.ok(Math.abs(d60.locNorm) < 0.2, `LOC ${d60.locNorm.toFixed(2)} dot`);
    assert.ok(
      d60.ilsDmeNm < d0.ilsDmeNm - 2,
      `DME ${d0.ilsDmeNm.toFixed(2)} → ${d60.ilsDmeNm.toFixed(2)} NM`
    );
  });

  it("a hard impact is a crash and freezes the simulation", () => {
    const { state } = trimState({ altFt: 300, casKt: 250, gammaDeg: -6 });
    const trace = fly(state, hands(0), 20);
    const end = trace[trace.length - 1].s;
    assert.ok(end.crashed, "crashed");
    assert.equal(at(trace, 19).s.x, end.x, "frozen after the crash");
  });

  it("a gentle touchdown at idle lands and brakes to a stop", () => {
    const { state } = trimState({ altFt: 50, casKt: 165, gammaDeg: -0.6 });
    const trace = fly(state, hands(0), 120);
    const end = trace[trace.length - 1].s;
    assert.ok(end.onGround && !end.crashed, "landed");
    assert.ok(casKt(end) < 1, `still rolling at ${casKt(end).toFixed(0)} kt`);
  });

  it("full thrust on the runway accelerates, rotates and lifts off", () => {
    const { state } = trimState({ altFt: 0, casKt: 150 });
    const parked = {
      ...state,
      z: 0,
      vTAS: 0,
      gamma: 0,
      theta: 0,
      alpha: 0,
      onGround: true,
    };
    const trace = fly(
      parked,
      (_t, s) => ({ stickX: 0, stickY: casKt(s) > 150 ? 0.7 : 0, thrust: 1 }),
      90
    );
    const end = trace[trace.length - 1].s;
    assert.ok(!end.onGround && !end.crashed, "airborne");
    assert.ok(altFt(end) > 200, `alt ${altFt(end).toFixed(0)} ft`);
  });
});

describe("stage 2: normal-law pitch and roll", () => {
  it("half stick deflection gives about a quarter of the roll rate", () => {
    const { state, lever } = trimState({ altFt: 5_000, casKt: 250 });
    const trace = fly(state, hands(lever, 0.5), 3);
    const rate = deg(at(trace, 3).s.rollRate);
    assert.ok(rate > 2.5 && rate < 4.5, `${rate.toFixed(1)}°/s at half stick`);
  });

  it("grabbing full stick ramps in instead of stepping", () => {
    const { state, lever } = trimState({ altFt: 5_000, casKt: 250 });
    const trace = fly(state, hands(lever, 0, 1), 1);
    const pos = at(trace, 0.1).s.stickY;
    assert.ok(pos <= 0.45, `stick at ${pos.toFixed(2)} after 0.1 s`);
    assert.ok(at(trace, 0.5).s.stickY === 1, "full after 0.5 s");
  });

  it("neutral stick holds the flight path", () => {
    const { state, lever } = trimState({ altFt: 5_000, casKt: 250 });
    const trace = fly(state, pullTo(10, lever), 30);
    const tr = releaseTime(trace);
    const g1 = deg(at(trace, tr + 1).s.gamma);
    const g15 = deg(at(trace, tr + 15).s.gamma);
    assert.ok(Math.abs(g15 - g1) < 0.15, `γ ${g1.toFixed(2)} → ${g15.toFixed(2)}`);
  });

  it("full aft stick stops at +30° pitch and α-max, without a stall", () => {
    const { state, lever } = trimState({ altFt: 5_000, casKt: 250 });
    const trace = fly(state, hands(lever, 0, 1), 90);
    const vs1g =
      Math.sqrt((2 * state.mass * C.g) / (C.rho0 * C.S * C.CLmax)) * MS_TO_KT;
    const eas = (p: (typeof trace)[number]) =>
      p.s.vTAS * Math.sqrt(isa(-p.s.z).rho / C.rho0) * MS_TO_KT;
    const maxPitch = maxOf(trace, (p) => pitchDeg(p.s));
    const maxAlpha = maxOf(trace, (p) => deg(p.s.alpha));
    const alphaMax = deg(aoaLimits(0.3).alphaMax);
    const minEas = minOf(trace, eas);
    assert.ok(maxPitch <= 30.5, `max pitch ${maxPitch.toFixed(1)}°`);
    assert.ok(
      maxAlpha <= alphaMax + 0.1,
      `max α ${maxAlpha.toFixed(2)}° vs α-max ${alphaMax.toFixed(2)}°`
    );
    // The zoom pushover may dip a little below the 1 g stall speed at less
    // than 1 g, but never into the 40 kt hangs of the old model.
    assert.ok(
      minEas >= 0.9 * vs1g,
      `min ${minEas.toFixed(0)} kt vs VS1g ${vs1g.toFixed(0)} kt`
    );
  });

  it("full aft stick at idle triggers alpha floor (TOGA)", () => {
    const { state } = trimState({ altFt: 5_000, casKt: 250 });
    const trace = fly(state, hands(0, 0, 1), 60);
    const maxThrust = maxOf(trace, (p) => p.s.thrustPct);
    assert.ok(maxThrust > 0.9, `max thrust ${(maxThrust * 100).toFixed(0)}%`);
  });

  it("a 30° turn with the stick released holds altitude", () => {
    const { state, lever } = trimState({ altFt: 5_000, casKt: 250 });
    const trace = fly(state, rollTo(30, lever), 60);
    const loss = altFt(state) - minOf(trace, (p) => altFt(p.s));
    const vs = vsFpm(at(trace, 60).s);
    assert.ok(loss < 100, `altitude loss ${loss.toFixed(0)} ft`);
    assert.ok(Math.abs(vs) < 100, `VS ${vs.toFixed(0)} fpm after 60 s`);
  });

  it("released at 45° bank it rolls back to 33° and stops the descent", () => {
    const { state, lever } = trimState({ altFt: 5_000, casKt: 250 });
    const trace = fly(state, rollTo(45, lever), 50);
    const tr = releaseTime(trace);
    const bank = Math.abs(deg(at(trace, tr + 15).s.phi));
    const seg = window(trace, tr, tr + 30);
    const loss = altFt(seg[0].s) - minOf(seg, (p) => altFt(p.s));
    const vsDrift = Math.abs(
      vsFpm(at(trace, tr + 30).s) - vsFpm(at(trace, tr + 15).s)
    );
    assert.ok(bank > 32 && bank < 34, `bank ${bank.toFixed(2)}°`);
    assert.ok(loss < 800, `altitude loss ${loss.toFixed(0)} ft`);
    assert.ok(vsDrift < 300, `VS drift ${vsDrift.toFixed(0)} fpm`);
  });

  it("bank angle never snaps when a protection engages", () => {
    const { state } = trimState({ altFt: 20_000, casKt: 320 });
    // Hold full right roll at the 67° limit and push into an overspeed, so
    // the high-speed protection lowers the bank limit.
    const trace = fly(
      state,
      (t) => ({ stickX: 1, stickY: t < 4 ? 0 : -0.3, thrust: 1 }),
      40
    );
    let maxRate = 0;
    for (let k = 1; k < trace.length; k++) {
      const rate = Math.abs(deg(trace[k].s.phi - trace[k - 1].s.phi)) / (1 / 60);
      maxRate = Math.max(maxRate, rate);
    }
    assert.ok(maxRate < 25, `max roll rate ${maxRate.toFixed(0)}°/s`);
  });

  it("full forward stick at idle stays below VD and −15° pitch", () => {
    const { state } = trimState({ altFt: 20_000, casKt: 300 });
    const trace = fly(state, hands(0, 0, -1), 60);
    const maxCas = maxOf(trace, (p) => casKt(p.s));
    const maxMach = maxOf(trace, (p) => p.s.vTAS / isa(-p.s.z).a);
    const minPitch = minOf(trace, (p) => pitchDeg(p.s));
    assert.ok(maxCas < C.vmoKt + 30, `max CAS ${maxCas.toFixed(0)} kt`);
    assert.ok(maxMach < 0.93, `max Mach ${maxMach.toFixed(3)}`);
    assert.ok(minPitch >= -15.5, `min pitch ${minPitch.toFixed(1)}°`);
  });
});

describe("stage 3: engines and performance", () => {
  it("go-around thrust is slow at first and complete within 8 s", () => {
    const { state } = trimState({ altFt: 2_000, casKt: 220, mass: 220_000 });
    // Settle at idle, then slam the lever to TOGA.
    const trace = fly(state, (t) => hands(t < 20 ? 0 : 1)(t, state), 45);
    const final = at(trace, 45).s.thrustPct;
    const f3 = at(trace, 23).s.thrustPct / final;
    const f8 = at(trace, 28).s.thrustPct / final;
    assert.ok(f3 < 0.35, `${(f3 * 100).toFixed(0)}% after 3 s`);
    assert.ok(f8 >= 0.9, `${(f8 * 100).toFixed(0)}% after 8 s`);
  });

  // Climbs hold a constant CAS, so part of the excess thrust goes into
  // true-airspeed gain: about 10 % less rate than (T − D)·V/W at FL100.
  it("TOGA climb at FL100 / 250 kt is about 3,200 fpm, not 5,000+", () => {
    const { state } = trimState({ altFt: 10_000, casKt: 250, mass: 220_000 });
    const trace = fly(state, speedOnElevator(250, 1), 60);
    const vs = meanOf(window(trace, 40, 60), (p) => vsFpm(p.s));
    assert.ok(vs > 2_700 && vs < 3_700, `VS ${vs.toFixed(0)} fpm`);
  });

  it("CL climb at FL100 / 250 kt matches ~2,300 fpm", () => {
    const { state } = trimState({ altFt: 10_000, casKt: 250, mass: 220_000 });
    const trace = fly(state, speedOnElevator(250, CL_LEVER), 60);
    const vs = meanOf(window(trace, 40, 60), (p) => vsFpm(p.s));
    assert.ok(vs > 1_900 && vs < 2_900, `VS ${vs.toFixed(0)} fpm`);
  });

  it("CL climb near sea level matches ~3,000 fpm", () => {
    const { state } = trimState({ altFt: 1_500, casKt: 250, mass: 220_000 });
    const trace = fly(state, speedOnElevator(250, CL_LEVER), 40);
    const vs = meanOf(window(trace, 20, 40), (p) => vsFpm(p.s));
    assert.ok(vs > 2_300 && vs < 3_500, `VS ${vs.toFixed(0)} fpm`);
  });

  it("max climb thrust at FL350 / M0.85 matches ~159 kN", () => {
    const h = 35_000 * FT_TO_M;
    const { a, rho } = isa(h);
    const clb = thrustRatings(0.85 * a, rho).clb / 1000;
    assert.ok(clb > 140 && clb < 180, `CL thrust ${clb.toFixed(0)} kN`);
  });

  it("cruise at FL350 / M0.85 needs less than climb thrust", () => {
    const h = 35_000 * FT_TO_M;
    const cas = tasToCas(0.85 * isa(h).a, h) * MS_TO_KT;
    const { state, lever } = trimState({ altFt: 35_000, casKt: cas, mass: 220_000 });
    assert.ok(lever < CL_LEVER, `cruise lever ${lever.toFixed(2)}`);
    assert.ok(state.n1 > 0.75 && state.n1 < 0.95, `N1 ${(state.n1 * 100).toFixed(0)}%`);
  });

  it("CAS includes compressibility (~14 kt above EAS at FL300 / M0.78)", () => {
    const h = 30_000 * FT_TO_M;
    const { a, rho } = isa(h);
    const tas = 0.78 * a;
    const diff = (tasToCas(tas, h) - tas * Math.sqrt(rho / C.rho0)) * MS_TO_KT;
    assert.ok(diff > 12 && diff < 17, `CAS − EAS ${diff.toFixed(1)} kt`);
    assert.ok(Math.abs(casToTas(tasToCas(tas, h), h) - tas) < 1e-6, "round trip");
  });
});
