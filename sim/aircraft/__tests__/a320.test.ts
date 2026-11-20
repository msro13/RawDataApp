// A320ceo flight-model calibration. Each test flies the real step at 60 Hz
// with scripted inputs, or reads the model's speeds and ratings, and checks
// the result against the A320 targets in research_notes/A350 flight game
// physics realism/real_a320_*.md. Tolerances are wide where the target is a
// statistical mean, a rule of thumb or a computed estimate.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FT_TO_M, MS_TO_KT, PHYS } from "../../units";
import { casToTas, isa, tasToCas } from "../../world/atmosphere";
import { aeroAt, aoaLimitsFor } from "../aero";
import { leverForThrust, leverThrust } from "../engines";
import { radioHeightOr, wheelHeightFt } from "../gear";
import * as fm from "../integrator";
import { A350_900 } from "../profiles/a350-900";
import { A320CEO_CFM56 as P } from "../profiles/a320ceo-cfm56";
import type { AircraftState } from "../state";
import {
  DT,
  altFt,
  at,
  casKt,
  deg,
  fly as flyProfile,
  maxOf,
  meanOf,
  minOf,
  pitchDeg,
  speedOnElevator,
  vsFpm,
  window,
  type Pilot,
  type Sample,
} from "./sim";

const fly = (s0: AircraftState, pilot: Pilot, seconds: number, env?: fm.Env) =>
  flyProfile(P, s0, pilot, seconds, env);
const trim = (r: fm.TrimRequest) => fm.trimState(P, r);
const speeds = (s: AircraftState) => fm.characteristicSpeeds(P, s);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Constant inputs; the extra fields set levers and switches.
const hold =
  (thrust: number, extra: Partial<fm.Inputs> = {}): Pilot =>
  () => ({ stickX: 0, stickY: 0, thrust, ...extra });

const MLW_TYPICAL = 64_000; // kg, landing weight for the approach tests
const TOW = 70_000; // kg, take-off weight
const VAPP = 136; // kt, VLS CONF FULL + 5 at 64 t
// FLEX take-off speeds at 70 t in CONF 1+F (V2 ≈ 1.2·VS1g, a typical
// optimised V2) and the FLEX derate.
const VR = 147;
const V2 = 152;
const FLEX = 0.85;

// Radio height and the main wheels' height above a runway at elevFt.
const raFt = (s: AircraftState, elevFt = 0) => radioHeightOr(P, s, elevFt * FT_TO_M);
const wheelFt = (s: AircraftState, elevFt = 0) => wheelHeightFt(P, s, elevFt * FT_TO_M);

const distanceM = (a: AircraftState, b: AircraftState) => Math.hypot(b.x - a.x, b.y - a.y);
const firstIndex = (trace: Sample[], f: (p: Sample) => boolean) => trace.findIndex(f);

// Brakes released with the levers in FLX/MCT; at VR the stick asks for 10°
// of pitch (rotation at 3°/s); after lift-off the pitch goes to 15° (less
// when slower than V2), gear up with a positive climb and CL at the thrust
// reduction height.
function takeoffPilot(elevFt = 0, thrRedFt = 1500): Pilot {
  let gearUp = false;
  let thrRed = false;
  let prevTheta: number | null = null;
  return (_t, s) => {
    const theta = pitchDeg(s);
    const q = prevTheta === null ? 0 : (theta - prevTheta) / DT;
    prevTheta = theta;
    let stickY = 0;
    if (s.onGround) stickY = casKt(s) >= VR ? 10 / P.rotationMaxDeg : 0;
    else {
      const target = 15 - Math.max(0, V2 - casKt(s)) * 1.5;
      stickY = clamp(0.3 * (target - theta) - 0.3 * q, -1, 1);
    }
    if (!s.onGround && vsFpm(s) > 300) gearUp = true;
    if (raFt(s, elevFt) > thrRedFt) thrRed = true;
    return { stickX: 0, stickY, thrust: thrRed ? P.leverCl : P.leverMct, gearDown: !gearUp };
  };
}

const lineUp = (elevM = 0) =>
  fm.groundState(P, {
    mass: TOW,
    conf: "1+F",
    flexFrac: FLEX,
    spoilersArmed: true,
    autobrake: "MAX",
    elevM,
  });

// Stabilised in CONF FULL with the gear down on a 3° path at VAPP, ground
// spoilers armed and the autobrake set.
function finalApproach(heightFt: number, autobrake: fm.Inputs["autobrake"] = "MED", elevFt = 0) {
  const { state, lever } = trim({
    altFt: elevFt + heightFt,
    casKt: VAPP,
    mass: MLW_TYPICAL,
    conf: "FULL",
    gearDown: true,
    gammaDeg: -3,
  });
  return {
    state: { ...state, spoilersArmed: true, autobrake: autobrake!, autobrakeSel: autobrake! },
    lever,
  };
}

// Speed on thrust down the path (A/THR-like), idle at 20 ft and a pull to
// `flareStick` from 30 ft. On the ground: MAX REV to 70 kt, reverse idle to
// 20 kt, then stowed; `pedals` from the given speed.
function landingPilot(
  lever0: number,
  o: { flareStick?: number; reverse?: boolean; elevFt?: number; pedalsBelowKt?: number } = {}
): Pilot {
  let thr = lever0;
  let flareStart: number | null = null;
  return (t, s) => {
    const h = raFt(s, o.elevFt);
    if (s.onGround) {
      const v = casKt(s);
      const thrust = o.reverse === false ? 0 : v > 70 ? -1 : v > 20 ? -0.05 : 0;
      const brakes = o.pedalsBelowKt !== undefined && v < o.pedalsBelowKt ? 0.5 : 0;
      return { stickX: 0, stickY: 0, thrust, brakes };
    }
    if (h > 50) thr = clamp(thr + 0.002 * (VAPP - casKt(s)), 0, P.leverCl);
    let stickY = 0;
    if (h <= 30 && (o.flareStick ?? 0) > 0) {
      flareStart ??= t;
      stickY = Math.min(o.flareStick!, ((t - flareStart) / 1.5) * o.flareStick!);
    }
    return { stickX: 0, stickY, thrust: h <= 20 ? 0 : thr };
  };
}

type Landing = {
  trace: Sample[];
  td: number; // index of the first sample on the ground
  stop: number; // index of the first sample stopped
};

function land(heightFt: number, pilot: (lever: number) => Pilot, autobrake: fm.Inputs["autobrake"] = "MED", elevFt = 0): Landing {
  const { state, lever } = finalApproach(heightFt, autobrake, elevFt);
  const env = { groundElevM: elevFt * FT_TO_M };
  const trace = fly(state, pilot(lever), 150, env);
  const td = firstIndex(trace, (p) => p.s.onGround || p.s.crashed);
  const stop = firstIndex(trace, (p) => p.s.onGround && p.s.vTAS < 0.1);
  return { trace, td, stop };
}

describe("A320 engines (CFM56-5B4)", () => {
  it("TOGA lapses with speed like the CFM56-5B4 deck", () => {
    const { rho } = isa(0);
    const toga = (kt: number) => fm.thrustRatings(P, kt / MS_TO_KT, rho).toga;
    assert.ok(Math.abs(toga(0) / 1000 - 236) < 2, `static ${(toga(0) / 1000).toFixed(1)} kN`);
    for (const [kt, frac] of [
      [50, 0.922],
      [100, 0.851],
      [150, 0.789],
      [200, 0.734],
    ]) {
      const f = toga(kt) / toga(0);
      assert.ok(Math.abs(f - frac) < 0.01, `${kt} kt: ${f.toFixed(3)} of static`);
    }
  });

  it("max climb thrust is ≈85 kN at FL100 / 250 kt and ≈46 kN at FL350 / M0.78", () => {
    const h10 = 10_000 * FT_TO_M;
    const clb10 =
      fm.thrustRatings(P, casToTas(250 / MS_TO_KT, h10), isa(h10).rho).clb / 1000;
    const h35 = 35_000 * FT_TO_M;
    const { a, rho } = isa(h35);
    const clb35 = fm.thrustRatings(P, 0.78 * a, rho).clb / 1000;
    assert.ok(clb10 > 75 && clb10 < 95, `FL100 ${clb10.toFixed(0)} kN`);
    assert.ok(clb35 > 40 && clb35 < 52, `FL350 ${clb35.toFixed(0)} kN`);
  });

  it("cruise at FL350 / M0.78 needs about 80 % of max climb thrust", () => {
    const h = 35_000 * FT_TO_M;
    const cas = tasToCas(0.78 * isa(h).a, h) * MS_TO_KT;
    const { state, lever } = trim({ altFt: 35_000, casKt: cas, mass: MLW_TYPICAL });
    const r = fm.thrustRatings(P, state.vTAS, isa(h).rho);
    const share = leverThrust(P, lever, r) / r.clb;
    assert.ok(share > 0.65 && share < 0.92, `${(share * 100).toFixed(0)} % of CL thrust`);
  });

  it("the levers command N1: the detents give the ratings, IDLE gives idle", () => {
    for (const [altFtv, kt] of [
      [0, 0],
      [0, 140],
      [10_000, 250],
      [35_000, 460],
    ]) {
      const h = altFtv * FT_TO_M;
      const r = fm.thrustRatings(P, kt / MS_TO_KT, isa(h).rho);
      const near = (a: number, b: number) => Math.abs(a - b) < 1e-6 * r.toga;
      assert.ok(near(leverThrust(P, 0, r), 0), "IDLE");
      assert.ok(near(leverThrust(P, P.leverCl, r), r.clb), "CL");
      assert.ok(near(leverThrust(P, P.leverMct, r), r.mct), "FLX/MCT");
      assert.ok(near(leverThrust(P, 1, r), r.toga), "TOGA");
      for (const lever of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const back = leverForThrust(P, leverThrust(P, lever, r), r);
        assert.ok(Math.abs(back - lever) < 1e-9, `lever ${lever} → ${back}`);
      }
    }
  });

  it("level flight and the final approach need the levers about half-way to CL", () => {
    const level = trim({ altFt: 3_000, casKt: 220, mass: MLW_TYPICAL });
    const approach = finalApproach(1_000);
    for (const [name, t] of [
      ["clean, level at 220 kt", level],
      ["CONF FULL, gear down, 3° path at VAPP", approach],
    ] as const) {
      const share = t.lever / P.leverCl;
      assert.ok(share > 0.4 && share < 0.65, `${name}: ${(share * 100).toFixed(0)} % of the IDLE–CL travel`);
      assert.ok(t.state.n1 > 0.5 && t.state.n1 < 0.62, `${name}: N1 ${(t.state.n1 * 100).toFixed(0)} %`);
    }
  });

  it("clean, idle holds the speed on a 3° path; CONF FULL and the gear slow it", () => {
    const rate = (s0: AircraftState) => {
      const trace = fly(s0, hold(0), 10);
      return (casKt(at(trace, 10).s) - casKt(s0)) / 10;
    };
    const clean = rate(trim({ altFt: 3_000, casKt: 210, mass: MLW_TYPICAL, gammaDeg: -3 }).state);
    const full = rate(finalApproach(2_000).state);
    assert.ok(Math.abs(clean) < 0.3, `clean at idle: ${clean.toFixed(2)} kt/s`);
    assert.ok(full < -0.7, `CONF FULL + gear at idle: ${full.toFixed(2)} kt/s`);
  });

  it("go-around thrust: 95 % within 6 s from approach idle, 8 s from idle", () => {
    const spool = (s0: AircraftState) => {
      // Settle at idle, then the levers to TOGA.
      const trace = fly(s0, (t) => ({ stickX: 0, stickY: 0, thrust: t < 5 ? 0 : 1 }), 25);
      const final = at(trace, 25).s.thrustPct;
      const k = firstIndex(trace, (p) => p.t >= 5 && p.s.thrustPct >= 0.95 * final);
      return { idle: at(trace, 5).s.n1, t95: trace[k].t - 5, at2: at(trace, 7).s.thrustPct / final };
    };
    const approach = spool(finalApproach(3_000).state);
    const clean = spool(trim({ altFt: 3_000, casKt: 250, mass: MLW_TYPICAL }).state);
    assert.ok(Math.abs(approach.idle - (P.n1IdleApproach ?? 0)) < 0.005, `approach idle ${approach.idle.toFixed(3)}`);
    assert.ok(Math.abs(clean.idle - P.n1Idle) < 0.005, `idle ${clean.idle.toFixed(3)}`);
    assert.ok(approach.t95 <= 6, `approach idle → 95 % in ${approach.t95.toFixed(1)} s`);
    assert.ok(clean.t95 <= 8 && clean.t95 > approach.t95, `idle → 95 % in ${clean.t95.toFixed(1)} s`);
    assert.ok(approach.at2 < 0.35, `${(approach.at2 * 100).toFixed(0)} % after 2 s`);
  });
});

describe("A320 speeds", () => {
  const at3000 = (mass: number, conf: fm.TrimRequest["conf"] = "0", gearDown = false) =>
    trim({ altFt: 3_000, casKt: 200, mass, conf, gearDown }).state;

  it("green dot follows the 2·W + 85 kt rule of thumb", () => {
    for (const t of [55, 64, 73]) {
      const gd = speeds(at3000(t * 1000)).greenDotKt;
      assert.ok(Math.abs(gd - (2 * t + 85)) < 6, `${t} t: ${gd.toFixed(0)} kt`);
    }
  });

  it("VLS in CONF FULL is about 131 kt at 64 t, so VAPP ≈ 136 kt", () => {
    const vls = speeds(at3000(MLW_TYPICAL, "FULL", true)).vlsKt;
    assert.ok(vls > 126 && vls < 135, `VLS ${vls.toFixed(1)} kt`);
    assert.ok(Math.abs(vls + 5 - VAPP) < 2, `VAPP ${(vls + 5).toFixed(1)} kt`);
  });

  it("in every configuration α-max < α-prot < VLS < VFE", () => {
    for (const conf of ["0", "1", "1+F", "2", "3", "FULL"] as const) {
      const sp = speeds(at3000(MLW_TYPICAL, conf, conf === "FULL"));
      assert.ok(sp.vAlphaMaxKt < sp.vAlphaProtKt, `CONF ${conf}: α-max ${sp.vAlphaMaxKt.toFixed(0)}`);
      assert.ok(sp.vAlphaProtKt < sp.vlsKt, `CONF ${conf}: α-prot ${sp.vAlphaProtKt.toFixed(0)} vs VLS ${sp.vlsKt.toFixed(0)}`);
      assert.ok(sp.vlsKt < sp.vmaxKt - 20, `CONF ${conf}: VLS ${sp.vlsKt.toFixed(0)} vs VMAX ${sp.vmaxKt.toFixed(0)}`);
    }
  });

  it("after lift-off VLS is 1.13·VS1g until the flaps lever moves", () => {
    const s = { ...trim({ altFt: 1_500, casKt: 160, mass: TOW, conf: "1+F" }).state, takeoffConf: true };
    const before = speeds(s);
    assert.ok(Math.abs(before.vlsKt / before.vs1gKt - 1.13) < 0.005, `VLS/VS1g ${(before.vlsKt / before.vs1gKt).toFixed(3)}`);
    assert.ok(before.vAlphaProtKt < before.vlsKt, "α-prot below the take-off VLS");
    const moved = fly(s, hold(s.thrustCmd, { flapsLever: 0 }), 0.1);
    const after = speeds(moved[moved.length - 1].s);
    assert.ok(Math.abs(after.vlsKt / after.vs1gKt - 1.23) < 0.01, `then ${(after.vlsKt / after.vs1gKt).toFixed(3)}`);
  });

  it("S and F lie inside the speed ranges of the configurations they are flown in", () => {
    const sp = speeds(at3000(MLW_TYPICAL));
    const conf1 = speeds(at3000(MLW_TYPICAL, "1"));
    const conf2 = speeds(at3000(MLW_TYPICAL, "2"));
    const conf3 = speeds(at3000(MLW_TYPICAL, "3"));
    assert.ok(sp.sKt! > conf1.vlsKt + 10 && sp.sKt! < conf1.vfeKt! - 10, `S ${sp.sKt!.toFixed(0)} kt`);
    for (const c of [conf2, conf3]) {
      assert.ok(sp.fKt! > c.vlsKt && sp.fKt! < c.vfeKt! - 10, `F ${sp.fKt!.toFixed(0)} kt, VLS ${c.vlsKt.toFixed(0)}`);
    }
    assert.ok(sp.greenDotKt > sp.sKt! + 15, "green dot above S");
  });

  it("VMAX is the lowest of VMO, MMO, VFE and VLE", () => {
    const h = 35_000 * FT_TO_M;
    const cruise = speeds(trim({ altFt: 35_000, casKt: 260, mass: MLW_TYPICAL }).state);
    const mmoKt = tasToCas(P.mmo * isa(h).a, h) * MS_TO_KT;
    assert.ok(Math.abs(cruise.vmaxKt - mmoKt) < 0.01 && mmoKt < 300, `FL350 VMAX ${cruise.vmaxKt.toFixed(0)}`);
    assert.equal(speeds(at3000(MLW_TYPICAL)).vmaxKt, 350);
    assert.equal(speeds(at3000(MLW_TYPICAL, "3", true)).vmaxKt, 185);
    assert.equal(speeds(at3000(MLW_TYPICAL, "0", true)).vmaxKt, 280);
    assert.equal(speeds(at3000(MLW_TYPICAL, "2")).vfeNextKt, 185);
  });

  it("the speedbrakes raise VLS by a few knots", () => {
    const s = trim({ altFt: 10_000, casKt: 250, mass: MLW_TYPICAL }).state;
    const rise = speeds({ ...s, speedbrakePos: 1 }).vlsKt - speeds(s).vlsKt;
    assert.ok(rise > 2 && rise < 8, `+${rise.toFixed(1)} kt`);
  });

  it("pitch attitudes look like the A320's", () => {
    const h = 35_000 * FT_TO_M;
    const m78 = tasToCas(0.78 * isa(h).a, h) * MS_TO_KT;
    const cases: [string, fm.TrimRequest, number, number][] = [
      ["cruise FL350 M0.78", { altFt: 35_000, casKt: m78, mass: MLW_TYPICAL }, 1.5, 3.5],
      ["FL100 250 kt", { altFt: 10_000, casKt: 250, mass: MLW_TYPICAL }, 2, 5],
      ["green dot", { altFt: 3_000, casKt: 213, mass: MLW_TYPICAL }, 4, 7],
      ["CONF FULL 3° path", { altFt: 1_000, casKt: VAPP, mass: MLW_TYPICAL, conf: "FULL", gearDown: true, gammaDeg: -3 }, 1.5, 4.5],
    ];
    for (const [name, r, lo, hi] of cases) {
      const theta = pitchDeg(trim(r).state);
      assert.ok(theta > lo && theta < hi, `${name}: ${theta.toFixed(1)}°`);
    }
  });
});

describe("A320 performance", () => {
  const decel = (s0: AircraftState, seconds: number, extra: Partial<fm.Inputs> = {}) => {
    const trace = fly(s0, hold(0, extra), seconds);
    return (casKt(s0) - casKt(trace[trace.length - 1].s)) / seconds;
  };

  it("at idle in level flight, clean, it slows about 1 kt/s at 250 kt", () => {
    const d = decel(trim({ altFt: 3_000, casKt: 250, mass: MLW_TYPICAL }).state, 10);
    assert.ok(d > 0.8 && d < 1.3, `${d.toFixed(2)} kt/s`);
  });

  it("full speedbrakes add about 1 kt/s at FL100 / 250 kt", () => {
    const s = trim({ altFt: 10_000, casKt: 250, mass: MLW_TYPICAL }).state;
    const extra = decel(s, 10, { speedbrakeLever: 1 }) - decel(s, 10);
    assert.ok(extra > 0.6 && extra < 1.5, `+${extra.toFixed(2)} kt/s`);
  });

  it("in landing configuration at idle it slows ≈1.7 kt/s level and ≈1 kt/s on a 3° path", () => {
    const r = { altFt: 3_000, casKt: 140, mass: MLW_TYPICAL, conf: "FULL", gearDown: true } as const;
    const level = decel(trim(r).state, 5);
    const path = decel(trim({ ...r, gammaDeg: -3 }).state, 5);
    assert.ok(level > 1.3 && level < 2.3, `level ${level.toFixed(2)} kt/s`);
    assert.ok(path > 0.6 && path < 1.4, `3° path ${path.toFixed(2)} kt/s`);
  });

  it("a 3° approach in landing configuration needs about 50–60 % N1", () => {
    const { state } = finalApproach(1_000);
    assert.ok(state.n1 > 0.45 && state.n1 < 0.62, `N1 ${(state.n1 * 100).toFixed(0)} %`);
  });

  it("CL climb at 250 kt: ≈2,800 fpm near sea level, ≈2,100 fpm at FL100", () => {
    const climb = (altFt: number) => {
      const { state } = trim({ altFt, casKt: 250, mass: MLW_TYPICAL });
      const trace = fly(state, speedOnElevator(250, P.leverCl), 40);
      return meanOf(window(trace, 25, 40), (p) => vsFpm(p.s));
    };
    const low = climb(1_500);
    const fl100 = climb(10_000);
    assert.ok(low > 2_300 && low < 3_300, `near SL ${low.toFixed(0)} fpm`);
    assert.ok(fl100 > 1_700 && fl100 < 2_600, `FL100 ${fl100.toFixed(0)} fpm`);
  });
});

describe("A320 pitch law (C*)", () => {
  // Level at 3,000 ft and 220 kt, clean: the flight game's start. Stick
  // deflections are shares of the travel: 0.15 is about 10 dp of thumb on
  // a phone (67 dp to the stop), 0.45 about 30 dp.
  const start = () => trim({ altFt: 3_000, casKt: 220, mass: MLW_TYPICAL });
  const pitchRate = (trace: Sample[], k: number) =>
    (pitchDeg(trace[k].s) - pitchDeg(trace[k - 1].s)) / DT;
  const aero = (s: AircraftState) => aeroAt(P, s, s.vTAS / isa(-s.z).a);
  const qS = (s: AircraftState) => 0.5 * isa(-s.z).rho * s.vTAS ** 2 * P.S;
  const nz = (s: AircraftState) =>
    ((s.alpha - aero(s).alpha0) * aero(s).cla * qS(s)) / (s.mass * PHYS.g);
  // α that flies the current path at 1 g at the current speed, °.
  const alpha1g = (s: AircraftState) =>
    deg(aero(s).alpha0 + (Math.cos(s.gamma) * s.mass * PHYS.g) / (qS(s) * aero(s).cla));

  it("released after a pull, the attitude stays where the pilot left it", () => {
    const { state, lever } = start();
    const th0 = pitchDeg(state);
    let rel: number | null = null;
    const trace = fly(
      state,
      (t, s) => {
        if (rel === null && pitchDeg(s) >= th0 + 10) rel = t;
        return { stickX: 0, stickY: rel === null ? 0.6 : 0, thrust: lever };
      },
      12
    );
    assert.ok(rel !== null, "never reached +10°");
    const thRel = pitchDeg(at(trace, rel!).s);
    // No dip: the nose only goes on a little while the pitch rate dies away…
    const low = minOf(window(trace, rel!, rel! + 6), (p) => pitchDeg(p.s));
    assert.ok(low > thRel - 0.05, `dipped to ${low.toFixed(2)}° from ${thRel.toFixed(2)}°`);
    const on = pitchDeg(at(trace, rel! + 1).s) - thRel;
    assert.ok(on < 1, `${on.toFixed(2)}° on after the release`);
    // …then rises only as much as the path, held while the speed decays,
    // needs (no speed stability).
    const a = at(trace, rel! + 1).s;
    const b = at(trace, rel! + 6).s;
    const rise = pitchDeg(b) - pitchDeg(a);
    const needed = alpha1g(b) - alpha1g(a);
    assert.ok(Math.abs(rise - needed) < 0.3, `nose up ${rise.toFixed(2)}° for ${needed.toFixed(2)}° of 1 g α`);
    assert.ok(trace.every((p) => !p.s.alphaProt), "an ordinary pull stays out of α-prot");
  });

  it("a short blip keeps its attitude", () => {
    const { state, lever } = start();
    const trace = fly(state, (t) => ({ stickX: 0, stickY: t < 0.4 ? 0.45 : 0, thrust: lever }), 4);
    const th0 = pitchDeg(state);
    const peak = maxOf(window(trace, 0, 1.5), (p) => pitchDeg(p.s)) - th0;
    const kept = pitchDeg(at(trace, 4).s) - th0;
    assert.ok(peak > 0.5, `blip pitched ${peak.toFixed(2)}°`);
    assert.ok(kept > 0.95 * peak, `kept ${kept.toFixed(2)}° of ${peak.toFixed(2)}°`);
  });

  it("near neutral the stick asks for gentle pitch rates, without a jump", () => {
    const { state, lever } = start();
    const held = (stickY: number) => {
      const trace = fly(state, () => ({ stickX: 0, stickY, thrust: lever }), 2);
      let peak = 0;
      for (let k = 1; k < trace.length; k++) peak = Math.max(peak, pitchRate(trace, k));
      return { now: pitchRate(trace, trace.length - 1), peak };
    };
    const [r10, r20, r30] = [0.15, 0.3, 0.45].map(held);
    assert.ok(r10.now > 0.1 && r10.now < 0.4, `10 dp: ${r10.now.toFixed(2)} °/s`);
    assert.ok(r20.now > 0.4 && r20.now < 1, `20 dp: ${r20.now.toFixed(2)} °/s`);
    assert.ok(r30.now > 1 && r30.now < 1.8, `30 dp: ${r30.now.toFixed(2)} °/s`);
    // The load-factor term quickens the onset; the old law jumped to 3–4
    // times the steady rate.
    assert.ok(r30.peak < 1.6 * r30.now, `30 dp: peak ${r30.peak.toFixed(2)} °/s`);
  });

  it("full aft still gives the 2.5 g of the clean limits where the wing has the lift", () => {
    const { state, lever } = trim({ altFt: 10_000, casKt: 320, mass: MLW_TYPICAL });
    const trace = fly(state, () => ({ stickX: 0, stickY: 1, thrust: lever }), 4);
    const peak = maxOf(trace, (p) => nz(p.s));
    assert.ok(peak > 2.35 && peak < 2.55, `${peak.toFixed(2)} g`);
  });

  it("α-prot is entered beyond α-prot, held stick-free and left with a push", () => {
    const { state, lever } = start();
    const lim = (s: AircraftState) => aoaLimitsFor(aero(s));
    const run = (push: number) =>
      fly(state, (t) => ({ stickX: 0, stickY: t < 4 ? 1 : t < 9 ? 0 : push, thrust: lever }), 11);
    const firm = run(-0.6);
    const k = firm.findIndex((p) => p.s.alphaProt);
    assert.ok(k > 0, "full aft enters α-prot");
    // The state at k comes from the step that started at k − 1.
    assert.ok(firm[k - 1].s.alpha > lim(firm[k - 1].s).alphaProt, "only beyond α-prot");
    const over = maxOf(firm, (p) => deg(p.s.alpha - lim(p.s).alphaMax));
    assert.ok(over <= 0.01, `α ${over.toFixed(3)}° beyond α-max`);
    assert.ok(window(firm, 4, 9).every((p) => p.s.alphaProt), "held with the stick free");
    // FCOM: more than half travel forward exits at once, a light push after
    // 0.5 s.
    const exitAfter = (trace: Sample[]) => trace.find((p) => p.t > 9 && !p.s.alphaProt)!.t - 9;
    assert.ok(exitAfter(firm) < 0.2, `half push: out after ${exitAfter(firm).toFixed(2)} s`);
    const light = exitAfter(run(-0.1));
    assert.ok(light >= 0.5 && light < 0.7, `light push: out after ${light.toFixed(2)} s`);
  });

  it("a 30° turn with the stick released holds altitude", () => {
    const { state, lever } = start();
    let rolled = false;
    const trace = fly(
      state,
      (_t, s) => {
        if (Math.abs(deg(s.phi)) >= 30) rolled = true;
        return { stickX: rolled ? 0 : 0.6, stickY: 0, thrust: lever };
      },
      60
    );
    const loss = altFt(state) - minOf(trace, (p) => altFt(p.s));
    const vs = vsFpm(at(trace, 60).s);
    assert.ok(loss < 30, `altitude loss ${loss.toFixed(0)} ft`);
    assert.ok(Math.abs(vs) < 50, `VS ${vs.toFixed(0)} fpm after 60 s`);
  });
});

describe("A320 take-off", () => {
  const takeoff = (elevFt = 0) => {
    const env = { groundElevM: elevFt * FT_TO_M };
    const s0 = lineUp(env.groundElevM);
    const trace = fly(s0, takeoffPilot(elevFt), 90, env);
    const lof = firstIndex(trace, (p) => !p.s.onGround);
    return { s0, trace, lof };
  };

  it("a FLEX take-off at 70 t in CONF 1+F lifts off after about 1,600 m", () => {
    const { s0, trace, lof } = takeoff();
    assert.ok(lof > 0, "never lifted off");
    const roll = distanceM(s0, trace[lof].s);
    const v = casKt(trace[lof].s);
    const ground = trace.slice(0, lof);
    assert.ok(roll > 1_300 && roll < 1_900, `ground roll ${roll.toFixed(0)} m`);
    assert.ok(v > 145 && v < 165, `lift-off at ${v.toFixed(0)} kt`);
    assert.ok(trace[lof].t > 33 && trace[lof].t < 48, `after ${trace[lof].t.toFixed(1)} s`);
    // Tail strike at about 11.7° with the gear compressed.
    assert.ok(maxOf(ground, (p) => pitchDeg(p.s)) < 11, "no tail strike");
    assert.ok(trace.every((p) => !p.s.alphaProt && p.s.thrustLock === "NONE"), "no protection");
  });

  it("the initial climb settles near V2 + 10 at 15° and about 2,300 fpm", () => {
    const { trace, lof } = takeoff();
    const seg = window(trace, trace[lof].t + 15, trace[lof].t + 25);
    const v = meanOf(seg, (p) => casKt(p.s));
    const vs = meanOf(seg, (p) => vsFpm(p.s));
    const theta = meanOf(seg, (p) => pitchDeg(p.s));
    assert.ok(v > V2 + 5 && v < V2 + 20, `${v.toFixed(0)} kt`);
    assert.ok(vs > 1_800 && vs < 3_000, `${vs.toFixed(0)} fpm`);
    assert.ok(theta > 13 && theta < 16.5, `pitch ${theta.toFixed(1)}°`);
    assert.ok(seg.every((p) => p.s.gearPos === 0), "gear up");
  });

  it("from an elevated runway it rolls a little longer and climbs away from it", () => {
    const elevFt = 348; // EGSS
    const high = takeoff(elevFt);
    const low = takeoff();
    assert.ok(Math.abs(wheelFt(high.s0, elevFt) + 0.92) < 0.05, "starts on the runway, struts compressed");
    assert.ok(Math.abs(wheelFt(high.trace[high.lof - 1].s, elevFt)) < 1, "rolls on the runway");
    const rollHigh = distanceM(high.s0, high.trace[high.lof].s);
    const rollLow = distanceM(low.s0, low.trace[low.lof].s);
    assert.ok(rollHigh > rollLow && rollHigh < rollLow * 1.05, `${rollHigh.toFixed(0)} vs ${rollLow.toFixed(0)} m`);
    assert.ok(altFt(high.trace[high.trace.length - 1].s) > elevFt + 1_000, "climbing");
  });

  it("a rejected take-off at 100 kt stops within 600 m with MAX autobrake", () => {
    let rto: number | null = null;
    const trace = fly(
      lineUp(),
      (t, s) => {
        if (rto === null && casKt(s) >= 100) rto = t;
        if (rto === null) return { stickX: 0, stickY: 0, thrust: P.leverMct };
        return { stickX: 0, stickY: 0, thrust: casKt(s) > 70 ? -1 : 0 };
      },
      70
    );
    assert.ok(rto !== null, "never reached 100 kt");
    const k = Math.round(rto! / DT);
    const stop = firstIndex(trace, (p) => p.t > rto! && p.s.vTAS < 0.1);
    assert.ok(stop > 0, "never stopped");
    const spoilers = at(trace, rto! + 1.5).s;
    assert.ok(spoilers.groundSpoilerPos === 1, "ground spoilers out within 1.5 s");
    assert.ok(at(trace, rto! + 0.5).s.autobrakeActive, "MAX autobrake braking at once");
    const dist = distanceM(trace[k].s, trace[stop].s);
    assert.ok(dist < 600, `stopped after ${dist.toFixed(0)} m`);
  });
});

describe("A320 landing", () => {
  // The game's autobrake is firmer than the aircraft's (the profile's
  // brakes, 20 Nov 2026): MED 5.2 m/s², LO 4.4.
  it("a flared landing with autobrake MED stops within about 500 m of the touchdown", () => {
    const { trace, td, stop } = land(300, (lever) => landingPilot(lever, { flareStick: 0.4 }));
    assert.ok(td > 0 && !trace[td].s.crashed, "landed");
    const sink = trace[td].s.gear!.sinkFpm;
    assert.ok(sink > 150 && sink < 600, `touchdown at ${sink.toFixed(0)} fpm`);
    const k50 = firstIndex(trace, (p) => raFt(p.s) <= 50);
    const air = distanceM(trace[k50].s, trace[td].s);
    assert.ok(air > 200 && air < 500, `touchdown ${air.toFixed(0)} m past 50 ft`);
    const tTd = trace[td].t;
    assert.ok(at(trace, tTd + 1.5).s.groundSpoilerPos === 1, "ground spoilers out");
    const braking = window(trace, tTd + 3, tTd + 9);
    const a = meanOf(braking, (p) => -p.s.vDot);
    assert.ok(Math.abs(a - P.brakes!.autobrakeDecel.MED) < 0.2, `MED holds ${a.toFixed(2)} m/s²`);
    assert.ok(stop > 0, "stopped");
    const roll = distanceM(trace[td].s, trace[stop].s);
    assert.ok(roll > 350 && roll < 650, `landing roll ${roll.toFixed(0)} m`);
  });

  it("autobrake LO waits its delay after the spoilers, then holds its rate", () => {
    const { trace, td } = land(300, (lever) => landingPilot(lever, { flareStick: 0.4, reverse: false }), "LO");
    const tTd = trace[td].t;
    const delay = P.brakes!.autobrakeDelayS.LO;
    assert.ok(!at(trace, tTd + delay - 0.5).s.autobrakeActive, "not braking yet");
    assert.ok(at(trace, tTd + delay + 0.5).s.autobrakeActive, "braking");
    const a = meanOf(window(trace, tTd + 3, tTd + 10), (p) => -p.s.vDot);
    assert.ok(Math.abs(a - P.brakes!.autobrakeDecel.LO) < 0.15, `LO holds ${a.toFixed(2)} m/s²`);
  });

  it("pressing the brake pedals disarms the autobrake", () => {
    const { trace, td } = land(300, (lever) => landingPilot(lever, { flareStick: 0.4, pedalsBelowKt: 60 }));
    const k = firstIndex(trace, (p) => p.s.onGround && casKt(p.s) < 59);
    assert.ok(k > td, "slowed below 60 kt");
    assert.ok(trace[k - 60].s.autobrakeActive, "autobrake braking before");
    assert.equal(trace[k].s.autobrake, "OFF");
    assert.ok(!trace[trace.length - 1].s.autobrakeActive, "stays disarmed");
  });

  // The landing pilot, steering with the stick's x while `when` holds on
  // the runway (seconds since the touchdown, the speed).
  const steering =
    (x: number, when: (since: number, kt: number) => boolean) =>
    (lever: number): Pilot => {
      const base = landingPilot(lever, { flareStick: 0.4 });
      let tdT: number | null = null;
      return (t, s) => {
        const i = base(t, s);
        if (s.onGround) tdT ??= t;
        return tdT !== null && s.onGround && when(t - tdT, casKt(s)) ? { ...i, stickX: x } : i;
      };
    };
  const headingDeg = (s: AircraftState) => deg(s.psi);

  it("on the runway the stick's left and right steer, within 0.15 g of side force", () => {
    const right = land(150, steering(1, (since) => since >= 1 && since < 3));
    const left = land(150, steering(-1, (since) => since >= 1 && since < 3));
    const still = land(150, (lever) => landingPilot(lever, { flareStick: 0.4 }));
    const tTd = right.trace[right.td].t;
    const turned = (l: Landing) => headingDeg(at(l.trace, tTd + 4).s) - headingDeg(at(l.trace, tTd + 0.5).s);
    // Right turns right, left the same left; 1.3°/s at about 125 kt with
    // the stick building up, so 2° to 3° in 2 s.
    assert.ok(turned(right) > 2 && turned(right) < 3.2, `right: ${turned(right).toFixed(2)}°`);
    assert.ok(Math.abs(turned(left) + turned(right)) < 0.01, `left: ${turned(left).toFixed(2)}°`);
    assert.equal(turned(still), 0);
    // The side force: the ground speed times the rate of turn.
    let most = 0;
    for (let k = right.td + 1; k < right.trace.length; k++) {
      const [a, b] = [right.trace[k - 1].s, right.trace[k].s];
      if (!a.onGround) continue;
      most = Math.max(most, (Math.abs(b.psi - a.psi) / DT) * b.vTAS);
    }
    assert.ok(most / PHYS.g <= 0.151, `${(most / PHYS.g).toFixed(3)} g`);
  });

  it("steers faster slowing down: 6°/s at 26 kt, then the nose wheel's 6° turn, 5°/s at 20 kt", () => {
    const slow = land(150, steering(1, (since, kt) => since > 5 && kt < 40));
    const rateAt = (kt: number) => {
      const k = firstIndex(slow.trace, (p) => p.s.onGround && p.t > slow.trace[slow.td].t + 5 && casKt(p.s) < kt);
      return (headingDeg(slow.trace[k + 6].s) - headingDeg(slow.trace[k - 6].s)) / (12 * DT);
    };
    assert.ok(Math.abs(rateAt(26) - 6.3) < 0.4, `${rateAt(26).toFixed(2)}°/s at 26 kt`);
    assert.ok(Math.abs(rateAt(20) - 4.9) < 0.4, `${rateAt(20).toFixed(2)}°/s at 20 kt`);
    assert.ok(rateAt(60) < 3, `${rateAt(60).toFixed(2)}°/s at 60 kt`);
  });

  it("the A350 has no steering: its heading holds on the runway, stick over", () => {
    const s0 = fm.groundState(A350_900, {});
    const trace = flyProfile(A350_900, s0, () => ({ stickX: 1, stickY: 0, thrust: 1 }), 10);
    assert.ok(trace[trace.length - 1].s.vTAS > 10, "rolling");
    assert.ok(trace.every((p) => p.s.psi === s0.psi), "heading held");
  });

  it("unarmed ground spoilers stay retracted at idle and extend with reverse", () => {
    const { state, lever } = finalApproach(200);
    const unarmed = { ...state, spoilersArmed: false };
    const idleOnly = fly(unarmed, landingPilot(lever, { flareStick: 0.4, reverse: false }), 60);
    assert.ok(idleOnly.every((p) => p.s.groundSpoilerPos === 0), "no lift dump at idle");
    const withReverse = fly(unarmed, landingPilot(lever, { flareStick: 0.4 }), 60);
    const td = firstIndex(withReverse, (p) => p.s.onGround);
    assert.equal(at(withReverse, withReverse[td].t + 2).s.groundSpoilerPos, 1);
  });

  it("the flare law memorises the attitude at 50 ft and then lowers the nose", () => {
    const { state, lever } = finalApproach(150);
    const trace = fly(state, hold(lever), 30);
    const k50 = firstIndex(trace, (p) => p.s.flareTheta !== null);
    // The state at k50 comes from the step that started at k50 − 1.
    assert.ok(raFt(trace[k50 - 1].s) <= 50 && raFt(trace[k50 - 2].s) > 50, "engaged at 50 ft");
    assert.ok(trace.slice(0, k50).every((p) => p.s.flareTheta === null), "not above 50 ft");
    const td = firstIndex(trace, (p) => p.s.onGround);
    const refDrop = deg(trace[k50].s.flareTheta! - trace[td - 1].s.flareTheta!);
    const lowered = pitchDeg(trace[k50].s) - pitchDeg(trace[td - 1].s);
    assert.ok(refDrop > 1.2, `reference down ${refDrop.toFixed(1)}° by touchdown`);
    // The nose follows the sinking reference gently (the pitch-rate damping),
    // not all the way before the wheels touch.
    assert.ok(lowered > 0.4, `nose lowered ${lowered.toFixed(1)}° with the stick released`);
  });

  it("pulling in the flare softens the touchdown", () => {
    const sinkAt = (flareStick: number) => {
      const { trace, td } = land(150, (lever) => landingPilot(lever, { flareStick }));
      return trace[td].s.gear!.sinkFpm;
    };
    const released = sinkAt(0);
    // Linear in the flare: 0.4 is about 8° (half stick, held, balloons).
    const pulled = sinkAt(0.4);
    assert.ok(released > 600, `stick released: ${released.toFixed(0)} fpm`);
    assert.ok(pulled < 350, `pulled: ${pulled.toFixed(0)} fpm`);
  });

  it("it touches down on an elevated runway at the runway height", () => {
    const elevFt = 348;
    const { trace, td } = land(300, (lever) => landingPilot(lever, { flareStick: 0.4, elevFt }), "MED", elevFt);
    assert.ok(td > 0 && !trace[td].s.crashed, "landed");
    const wheels = wheelFt(trace[td].s, elevFt);
    assert.ok(wheels <= 0 && wheels > -0.5, `main wheels at ${wheels.toFixed(2)} ft`);
    assert.ok(wheelFt(trace[td - 1].s, elevFt) > 0, "airborne until then");
  });

  it("a touchdown with the gear up is a crash", () => {
    const { state, lever } = finalApproach(100);
    const trace = fly({ ...state, gearDown: false, gearPos: 0 }, hold(lever), 30);
    assert.ok(trace[trace.length - 1].s.crashed, "crashed");
  });
});

describe("A320 slats, flaps, gear and spoilers", () => {
  it("lever 1 gives CONF 1+F for take-off; above 210 kt the flaps retract to CONF 1", () => {
    assert.equal(lineUp().confTarget, 2, "1+F on the ground");
    const s0 = { ...trim({ altFt: 2_000, casKt: 200, mass: TOW, conf: "1+F" }).state, takeoffConf: true };
    // Accelerate in a shallow descent at full thrust.
    const trace = fly(s0, () => ({ stickX: 0, stickY: -0.15, thrust: 1, flapsLever: 1 }), 20);
    const k = firstIndex(trace, (p) => p.s.confTarget === 1);
    assert.ok(k > 0, "never retracted");
    // The state at k comes from the step that started at k − 1.
    const v = casKt(trace[k - 1].s);
    assert.ok(v >= 210 && v < 210.2, `retracted at ${v.toFixed(2)} kt`);
    assert.ok(!trace[k].s.takeoffConf, "take-off VLS no longer applies");
    assert.ok(Math.abs(at(trace, trace[k].t + 6.1).s.confPos - 1) < 1e-9, "CONF 1 after 6 s");
    // Slowing down again does not bring the flaps back.
    const s1 = trim({ altFt: 3_000, casKt: 230, mass: TOW, conf: "1" }).state;
    const slow = fly(s1, hold(0, { flapsLever: 1 }), 30);
    assert.ok(casKt(slow[slow.length - 1].s) < 205, "slowed below 210 kt");
    assert.ok(slow.every((p) => p.s.confTarget === 1), "stays CONF 1");
  });

  it("lever 1 from CONF 2 gives 1+F below 210 kt and CONF 1 above", () => {
    const from = (casKt: number) => {
      const s0 = trim({ altFt: 3_000, casKt, mass: MLW_TYPICAL, conf: "2" }).state;
      return fly(s0, hold(s0.thrustCmd, { flapsLever: 1 }), 0.1).pop()!.s.confTarget;
    };
    assert.equal(from(180), 2, "1+F");
    assert.equal(from(215), 1, "CONF 1");
  });

  it("the slats and flaps travel from CONF 0 to FULL in 33 s", () => {
    const s0 = trim({ altFt: 3_000, casKt: 200, mass: MLW_TYPICAL }).state;
    const trace = fly(s0, hold(s0.thrustCmd, { flapsLever: 4 }), 40);
    const full = firstIndex(trace, (p) => p.s.confPos === 5);
    assert.ok(Math.abs(trace[full].t - 33) < 0.05, `FULL after ${trace[full].t.toFixed(2)} s`);
    assert.ok(Math.abs(at(trace, 7).s.confPos - 1) < 0.01, "CONF 1 after 7 s");
    assert.ok(Math.abs(at(trace, 13).s.confPos - 2) < 0.01, "1+F after 13 s");
  });

  it("the gear extends in 12 s, retracts in 10 s and costs about 13 kN at 200 kt", () => {
    const s0 = trim({ altFt: 3_000, casKt: 200, mass: MLW_TYPICAL, conf: "1" }).state;
    const down = fly(s0, hold(s0.thrustCmd, { gearDown: true }), 15);
    const kDown = firstIndex(down, (p) => p.s.gearPos === 1);
    assert.ok(Math.abs(down[kDown].t - 12) < 0.05, `down in ${down[kDown].t.toFixed(2)} s`);
    // Trimmed thrust equals drag, so the difference is the gear's drag.
    const thrust = (gearDown: boolean) => {
      const s = trim({ altFt: 3_000, casKt: 200, mass: MLW_TYPICAL, conf: "1", gearDown }).state;
      return fm.thrustRatings(P, s.vTAS, isa(-s.z).rho).toga * s.thrustPct;
    };
    const dragKn = (thrust(true) - thrust(false)) / 1000;
    assert.ok(dragKn > 10 && dragKn < 16, `gear drag ${dragKn.toFixed(1)} kN`);
    const up = fly(down[down.length - 1].s, hold(s0.thrustCmd, { gearDown: false }), 12);
    const kUp = firstIndex(up, (p) => p.s.gearPos === 0);
    assert.ok(Math.abs(up[kUp].t - 10) < 0.05, `up in ${up[kUp].t.toFixed(2)} s`);
  });

  it("the speedbrakes extend in 2 s, but not in CONF FULL", () => {
    const clean = trim({ altFt: 10_000, casKt: 250, mass: MLW_TYPICAL }).state;
    const out = fly(clean, hold(0, { speedbrakeLever: 1 }), 3);
    const k = firstIndex(out, (p) => p.s.speedbrakePos === 1);
    assert.ok(Math.abs(out[k].t - 2) < 0.05, `full after ${out[k].t.toFixed(2)} s`);
    const { state } = finalApproach(1_000);
    const full = fly({ ...state, flapsLever: 4 }, hold(0, { speedbrakeLever: 1 }), 3);
    assert.ok(full.every((p) => p.s.speedbrakePos === 0), "inhibited in CONF FULL");
  });

  it("FLEX thrust is set on the ground and lost once the levers leave the detent", () => {
    // Held on the brakes in the FLX/MCT detent.
    const ground = fly(lineUp(), hold(P.leverMct, { brakes: 1 }), 15);
    const flx = ground[ground.length - 1].s;
    assert.ok(flx.vTAS === 0, "held by the brakes");
    assert.ok(Math.abs(flx.thrustPct - FLEX) < 0.01, `FLX ${(flx.thrustPct * 100).toFixed(1)} % TOGA`);
    // Airborne: CL, then back to the FLX/MCT detent gives MCT.
    const s0 = { ...trim({ altFt: 2_000, casKt: 180, mass: TOW, conf: "1+F" }).state, flexFrac: FLEX };
    const trace = fly(s0, (t) => ({ stickX: 0, stickY: 0, thrust: t < 2 ? P.leverCl : P.leverMct }), 15);
    const end = trace[trace.length - 1].s;
    assert.equal(end.flexFrac, 0);
    assert.ok(Math.abs(end.thrustPct - P.mctFrac) < 0.01, `MCT ${(end.thrustPct * 100).toFixed(1)} % TOGA`);
  });
});

describe("profiles without the A320 systems", () => {
  it("cannot be set to a configuration they do not have", () => {
    assert.throws(() => fm.trimState(A350_900, { altFt: 3_000, casKt: 200, conf: "FULL" }));
  });
});
