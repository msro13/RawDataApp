// The approach speed target: the ground speed mini (FCOM PRO-SUP-10 p.802,
// FCTM NO-110 p.166-167), its 700 ft memorisation (FCOM DSC-22_30), the
// go-around SRS speed (FCOM DSC-22_30, GO AROUND) and the VLS rules it
// rests on (FCOM PRO-SUP-10 p.799).
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import * as fm from "../../aircraft/integrator";
import { groundSpeed } from "../../aircraft/kinematics";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { systemsStep } from "../../aircraft/systems";
import { D2R, MS_TO_KT } from "../../units";
import { tasToCas } from "../../world/atmosphere";
import type { RunwayILS } from "../../world/ils";
import { windVector } from "../../world/wind";
import { activateApproach, applyCommand, autoflightStep, initialAutoflight, type AutoflightContext, type AutoflightOutput } from "../autoflight";
import { vappTargetKt } from "../laws";
import type { AutoflightState, PerfData } from "../types";
import { flyWithAutoflight } from "./harness";

const VAPP = 137;
const PERF: PerfData = {
  v2Kt: 152,
  vappKt: VAPP,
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
  approachWind: { fromDeg: 90, speedKt: 20 }, // 20 kt on the nose
};
// Runway 09 at sea level, far ahead: the approach is flown toward it.
const ILS: RunwayILS = {
  thresholdX_m: 0,
  thresholdY_m: 200_000,
  runwayCourseRad: 90 * D2R,
  thresholdElevation_m: 0,
  glidePathDeg: 3,
  tch_m: 15,
};
const ctxWith = (perf: PerfData = PERF): AutoflightContext => ({ perf, env: { groundElevM: 0 }, ils: ILS });
const casKt = (s: AircraftState) => tasToCas(s.vTAS, -s.z) * MS_TO_KT;
const near = (actual: number, expected: number, tol: number, what = "") =>
  assert.ok(Math.abs(actual - expected) <= tol, `${what} ${actual.toFixed(2)} vs ${expected} (±${tol})`);

// CONF FULL, gear down, heading 090 at a height, in a steady wind from
// fromDeg (the state's wind, as the ADIRS measures it).
function landingConf(altFt: number, cas: number, wind?: { fromDeg: number; speedKt: number }): AircraftState {
  const { state } = fm.trimState(P, { altFt, casKt: cas, mass: 64_000, headingDeg: 90, conf: "FULL", gearDown: true });
  const w = wind ? windVector(wind.fromDeg, wind.speedKt) : { n: 0, e: 0 };
  return { ...state, windN: w.n, windE: w.e, thrustCmd: P.leverCl };
}

const approachAf = (fcu: Partial<AutoflightState["fcu"]> = {}): AutoflightState =>
  activateApproach(initialAutoflight({ altitudeFt: 3000, headingDeg: 90, ...fcu }));

// The autoflight run on one state for some seconds: its headwind settles.
function settle(s: AircraftState, af: AutoflightState, ctx = ctxWith(), seconds = 8, lever = P.leverCl): AutoflightOutput {
  let out: AutoflightOutput = { af };
  for (let k = 0; k < seconds * 60; k++) out = autoflightStep(P, out.af, s, { lever, stickX: 0, stickY: 0 }, ctx, 1 / 60);
  return out;
}

describe("ground speed mini", () => {
  it("the FCTM's example: VLS 130, tower headwind 20, VAPP 137, GS mini 117", () => {
    near(vappTargetKt(137, 20, 20), 137, 1e-9, "(a) the tower's wind");
    near(vappTargetKt(137, 20, 40), 157, 1e-9, "(b) a 40 kt headwind gust");
    near(vappTargetKt(137, 20, -10), 137, 1e-9, "(c) a 10 kt tailwind: VAPP");
    near(vappTargetKt(137, 20, 80, 177), 172, 1e-9, "at most VFE - 5");
    near(vappTargetKt(137, 0, 0), 137, 1e-9, "still air");
    near(vappTargetKt(137, -10, 5), 142, 1e-9, "a tower tailwind counts as none");
  });

  it("CONF FULL, managed: the magenta target is GS mini plus the headwind the aircraft meets", () => {
    for (const [wind, want] of [
      [20, 137],
      [40, 157],
      [-10, 137],
      [80, 172],
    ] as const) {
      const s = landingConf(1500, 140, { fromDeg: wind >= 0 ? 90 : 270, speedKt: Math.abs(wind) });
      const out = settle(s, approachAf());
      assert.ok(out.speed?.managed, "managed");
      near(out.speed!.kt, want, 0.1, `${wind} kt headwind`);
    }
  });

  it("follows a gust within seconds and keeps the energy: the ground speed stays at GS mini", () => {
    const s = landingConf(1500, 140, { fromDeg: 90, speedKt: 20 });
    const steady = settle(s, approachAf());
    near(steady.speed!.kt, VAPP, 0.1);
    const gust = { ...s, ...(({ n, e }) => ({ windN: n, windE: e }))(windVector(90, 35)) };
    const after1 = settle(gust, steady.af, ctxWith(), 1);
    const after4 = settle(gust, steady.af, ctxWith(), 4);
    assert.ok(after1.speed!.kt > VAPP + 8 && after1.speed!.kt < VAPP + 11, `${after1.speed!.kt.toFixed(1)} kt after 1 s`);
    near(after4.speed!.kt, VAPP + 15, 0.5, "after 4 s");
  });

  it("flown with the A/THR in a steady 40 kt headwind: the speed rises to 157 and the ground speed holds GS mini", () => {
    const w = windVector(90, 40);
    const s0 = landingConf(1500, VAPP, { fromDeg: 90, speedKt: 40 });
    const af0: AutoflightState = { ...approachAf({ altitudeFt: 1500 }), ap1: true, athr: "ARMED", vertical: "ALT", lateral: "HDG" };
    const ctx: AutoflightContext = { ...ctxWith(), env: { groundElevM: 0, wind: { n: w.n, e: w.e, u: 0, p: 0 } } };
    const trace = flyWithAutoflight(P, s0, af0, ctx, () => ({ controls: { thrust: P.leverCl } }), 90);
    const end = trace[trace.length - 1].s;
    near(casKt(end), 157, 1.5, "CAS");
    // GS mini (117 kt) in indicated terms: the ground speed is that plus
    // TAS - CAS at 1,500 ft.
    near(groundSpeed(end) * MS_TO_KT, 117 + (end.vTAS * MS_TO_KT - casKt(end)), 1.5, "ground speed");
  });

  it("only in the landing configuration with managed speed: F in CONF 3, the FCU speed when selected", () => {
    const strong = { fromDeg: 90, speedKt: 40 };
    const conf3 = { ...landingConf(1500, 150, strong), flapsLever: 3 };
    const f = fm.characteristicSpeeds(P, conf3).fKt!;
    near(settle(conf3, approachAf()).speed!.kt, f, 1e-6, "CONF 3: F");
    const selected = settle(landingConf(1500, 140, strong), approachAf({ speedManaged: false, speedKt: 145 }));
    assert.deepEqual(selected.speed, { kt: 145, managed: false });
  });

  it("below 700 ft the VAPP and wind entries are memorised; above, new entries count", () => {
    const wind = { fromDeg: 90, speedKt: 30 };
    const low = landingConf(600, 140, wind);
    const before = settle(low, approachAf());
    near(before.speed!.kt, VAPP + 10, 0.1, "30 kt against a 20 kt tower wind");
    const changed = ctxWith({ ...PERF, vappKt: 145, approachWind: { fromDeg: 90, speedKt: 30 } });
    near(settle(low, before.af, changed).speed!.kt, VAPP + 10, 0.1, "new entries ignored below 700 ft");
    const high = landingConf(1000, 140, wind);
    near(settle(high, before.af, changed).speed!.kt, 145, 0.1, "above 700 ft: the new VAPP and wind");
  });
});

describe("go-around speed", () => {
  it("SRS: the speed at engagement or VAPP, whichever is higher, at most VLS + 25 kt", () => {
    for (const [cas, want] of [
      [130, () => VAPP],
      [145, () => 145],
      [172, (vls: number) => vls + 25],
    ] as const) {
      const s = landingConf(500, cas);
      const flying = autoflightStep(P, approachAf(), s, { lever: P.leverCl, stickX: 0, stickY: 0 }, ctxWith(), 1 / 60);
      const ga = autoflightStep(P, flying.af, s, { lever: 1, stickX: 0, stickY: 0 }, ctxWith(), 1 / 60);
      assert.equal(ga.af.vertical, "SRS");
      const vls = fm.characteristicSpeeds(P, s, PERF.v2Kt).vlsKt;
      assert.ok(vls + 25 < 172, `VLS ${vls.toFixed(1)}`);
      near(ga.speed!.kt, want(vls), 1e-6, `GA at ${cas} kt`);
      assert.equal(ga.speed!.managed, true);
    }
  });

  it("a speed pulled on the FCU shows cyan", () => {
    const s = landingConf(1500, 140);
    const pulled = applyCommand(P, approachAf(), s, { fcu: "SPD", action: "pull", value: 150 }, ctxWith());
    assert.deepEqual(settle(s, pulled, ctxWith(), 0.1).speed, { kt: 150, managed: false });
    const managed = applyCommand(P, pulled, s, { fcu: "SPD", action: "push" }, ctxWith());
    assert.equal(settle(s, managed, ctxWith(), 0.1).speed!.managed, true);
  });
});

describe("VLS", () => {
  const CTX = { onGround: false, casKt: 150, lever: 0.6, speedbrakeInhibit: false };
  const takeoff = (mass: number) => ({
    ...fm.trimState(P, { altFt: 1000, casKt: 150, mass, conf: "1+F", gearDown: true }).state,
    takeoffConf: true,
  });

  it("1.13 VS1g from take-off until one step of flaps is retracted, then 1.23 VS1g; 1.28 VS1g clean", () => {
    const s = takeoff(64_000);
    const c = fm.characteristicSpeeds(P, s);
    near(c.vlsKt / c.vs1gKt, 1.13, 0.002, "take-off");
    // Extending a step keeps the take-off VLS; retracting one ends it.
    const extended = systemsStep(P, s, { stickX: 0, stickY: 0, thrust: 0.6, flapsLever: 2 }, 1 / 60, CTX);
    assert.equal(extended.takeoffConf, true, "CONF 2 after CONF 1+F");
    const retracted = systemsStep(P, { ...s, ...extended }, { stickX: 0, stickY: 0, thrust: 0.6, flapsLever: 1 }, 1 / 60, CTX);
    assert.equal(retracted.takeoffConf, false, "back to CONF 1+F");
    const later = { ...s, takeoffConf: false };
    const c2 = fm.characteristicSpeeds(P, later);
    near(c2.vlsKt / c2.vs1gKt, 1.23, 0.002, "after a flap step");
    const clean = fm.trimState(P, { altFt: 5000, casKt: 230, mass: 64_000 }).state;
    const c0 = fm.characteristicSpeeds(P, clean);
    near(c0.vlsKt / c0.vs1gKt, 1.28, 0.002, "clean");
  });

  it("at take-off at least the lower of V2/1.05 and 1.05 VMCA (112 kt)", () => {
    const light = takeoff(42_000);
    const vs = fm.characteristicSpeeds(P, light).vs1gKt;
    assert.ok(1.13 * vs < 112, `1.13 VS1g ${(1.13 * vs).toFixed(1)} kt`);
    near(fm.characteristicSpeeds(P, light, 125).vlsKt, 1.05 * 112, 1e-6, "V2 125: 1.05 VMCA");
    near(fm.characteristicSpeeds(P, light, 120).vlsKt, 120 / 1.05, 1e-6, "V2 120: V2/1.05");
    near(fm.characteristicSpeeds(P, light).vlsKt, 1.05 * 112, 1e-6, "no V2: 1.05 VMCA");
    // Not once a flap step is retracted, nor at the usual weights.
    near(fm.characteristicSpeeds(P, { ...light, takeoffConf: false }, 120).vlsKt, 1.23 * vs, 0.3, "after retraction");
    const heavy = takeoff(64_000);
    near(fm.characteristicSpeeds(P, heavy, 150).vlsKt, 1.13 * fm.characteristicSpeeds(P, heavy).vs1gKt, 0.05, "64 t");
  });

  it("rises with the speedbrakes out", () => {
    const s = fm.trimState(P, { altFt: 5000, casKt: 230, mass: 64_000 }).state;
    const out = { ...s, speedbrakePos: 1 };
    const rise = fm.characteristicSpeeds(P, out).vlsKt - fm.characteristicSpeeds(P, s).vlsKt;
    assert.ok(rise > 2 && rise < 15, `+${rise.toFixed(1)} kt`);
  });
});
