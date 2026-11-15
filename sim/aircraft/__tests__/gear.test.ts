// The A320's landing gear, radio altimeters, ground effect and flare law:
// the geometry against the FCOM and FlyByWire's A32NX, the touchdown's
// load factor by sink rate, the de-rotation onto the nose wheel, tail
// strikes and bounces.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { D2R, FT_TO_M, M_TO_FT, MS_TO_FPM, PHYS, R2D } from "../../units";
import {
  eyeUpM,
  groundEffect,
  ilsAntennaUpM,
  mainFreeHeight,
  noseDownPitch,
  radioAltimeters,
  radioHeightOr,
  staticCgHeight,
  tailStrikePitch,
} from "../gear";
import * as fm from "../integrator";
import { A320CEO_CFM56 as P } from "../profiles/a320ceo-cfm56";
import type { AircraftState } from "../state";
import { DT, fly, type Pilot, type Sample } from "./sim";

const G = P.landingGear!;
const VAPP = 136;

// Wheels about 1 ft above the runway on a path that touches down at sinkFpm,
// idle, ground spoilers armed (the flare law takes over at once, as it does
// below 50 ft).
function shortFinal(sinkFpm: number, o: { spoilersArmed?: boolean } = {}): AircraftState {
  const vTasMs = VAPP / 1.943844;
  const gammaDeg = -Math.asin(sinkFpm / MS_TO_FPM / vTasMs) * R2D;
  const { state } = fm.trimState(P, { altFt: 11, casKt: VAPP, mass: 64_000, conf: "FULL", gearDown: true, gammaDeg });
  return { ...state, spoilersArmed: o.spoilersArmed ?? true, thrustCmd: 0 };
}

const idle: Pilot = () => ({ stickX: 0, stickY: 0, thrust: 0 });

// The CG's load factor from its vertical acceleration on the wheels, peak
// over the first two seconds after touchdown.
function touchdown(trace: Sample[]) {
  const td = trace.findIndex((p) => p.s.onGround || p.s.crashed);
  assert.ok(td > 0, "touched down");
  let peak = 1;
  for (let k = td + 1; k < Math.min(trace.length, td + 120); k++) {
    const a = trace[k].s.gear!;
    const b = trace[k - 1].s.gear!;
    if (trace[k].s.onGround && trace[k - 1].s.onGround) peak = Math.max(peak, 1 + (a.vz - b.vz) / DT / PHYS.g);
  }
  return { td, s: trace[td].s, peakNz: peak };
}

describe("A320 landing gear and radio altimeters", () => {
  it("rests on its shock absorbers 8.9 ft up, nose 0.2° down, the radio altimeters reading about 0", () => {
    const s = fm.groundState(P, { mass: 64_000 });
    assert.ok(Math.abs(staticCgHeight(G) * M_TO_FT - 8.89) < 0.01, "CG at rest (A32NX static_cg_height)");
    assert.ok(Math.abs(s.theta * R2D + 0.2) < 0.01, `pitch ${(s.theta * R2D).toFixed(2)}°`);
    const [ra1, ra2] = radioAltimeters(G, staticCgHeight(G), s.theta, 0);
    assert.ok(ra1 !== null && Math.abs(ra1) < 0.5, `RA 1 ${ra1} ft`);
    assert.ok(ra2 !== null && ra2 < 0 && ra2 > -1.5, `RA 2 ${ra2} ft (A32NX: about −1)`);
    // A few seconds on the runway leave it where it is.
    const end = fly(P, s, idle, 5).at(-1)!.s;
    assert.ok(Math.abs(end.gear!.strut - G.strut.staticM) < 0.01, `strut ${end.gear!.strut.toFixed(3)} m`);
  });

  it("reads the main gear's height on the approach (FCOM: 34 ft over the threshold at 4° of pitch)", () => {
    const theta = 4 * D2R;
    const hCg = 34 * FT_TO_M + mainFreeHeight(G, theta, 0);
    const [ra1] = radioAltimeters(G, hCg, theta, 0);
    assert.ok(ra1 !== null && Math.abs(ra1 - 34) < 1.5, `RA ${ra1} ft`);
    // 1/8 ft steps; nothing beyond 45° of pitch.
    assert.equal(ra1! * 8, Math.round(ra1! * 8));
    assert.deepEqual(radioAltimeters(G, hCg, 50 * D2R, 0), [null, null]);
  });

  it("over the threshold on the glideslope: ILS antenna 50 ft, main gear 37 ft, eyes 56 ft (FCOM, 4° of pitch)", () => {
    const pose = { theta: 4 * D2R, phi: 0 };
    const hCg = 50 * FT_TO_M - ilsAntennaUpM(P, pose);
    const wheels = (hCg - mainFreeHeight(G, pose.theta, 0)) * M_TO_FT;
    const eyes = (hCg + eyeUpM(P, pose)!) * M_TO_FT;
    assert.ok(Math.abs(wheels - 37) < 0.5, `main gear ${wheels.toFixed(1)} ft`);
    assert.ok(Math.abs(eyes - 56) < 0.5, `eyes ${eyes.toFixed(1)} ft`);
  });

  it("strikes its tail at 13.5° with the shock absorbers extended, 11.7° compressed (FCOM)", () => {
    const extended = tailStrikePitch(G, mainFreeHeight(G, 13.5 * D2R, 0)) * R2D;
    const compressed = tailStrikePitch(G, mainFreeHeight(G, 11.7 * D2R, 0) - G.strut.strokeM) * R2D;
    assert.ok(Math.abs(extended - 13.5) < 0.1, `${extended.toFixed(2)}°`);
    assert.ok(Math.abs(compressed - 11.7) < 0.15, `${compressed.toFixed(2)}°`);
    assert.ok(Math.abs(noseDownPitch(G, staticCgHeight(G)) * R2D + 0.2) < 0.01);
  });

  it("ground effect: about 7 % more lift at touchdown, under 1 % by 30 ft, none above the span", () => {
    const conf = P.highLift!.configs.at(-1)!;
    const at = (ft: number) => groundEffect(G, ft * FT_TO_M + 3, conf.CLalpha, conf.k);
    assert.ok(Math.abs(at(0).lift - 1.07) < 0.01, `${at(0).lift.toFixed(3)}`);
    assert.ok(at(30).lift < 1.01 && at(30).lift > 1);
    assert.equal(at(200).lift, 1);
    assert.ok(at(0).inducedDrag < 0.75, "less induced drag");
  });
});

describe("A320 touchdown", () => {
  it("the harder the touchdown, the higher the load: 1.3 g at 200 fpm, the 2.6 g inspection threshold near 600 fpm", () => {
    const nz = (fpm: number) => {
      const r = touchdown(fly(P, shortFinal(fpm), idle, 6));
      assert.ok(!r.s.crashed, `${fpm} fpm landed`);
      assert.ok(Math.abs(r.s.gear!.sinkFpm - fpm) < 60, `${fpm}: sink at the wheels ${r.s.gear!.sinkFpm.toFixed(0)} fpm`);
      return r.peakNz;
    };
    const ladder = [200, 360, 600].map(nz);
    for (let k = 1; k < ladder.length; k++) assert.ok(ladder[k] > ladder[k - 1], `${ladder.map((g) => g.toFixed(2))}`);
    assert.ok(ladder[0] > 1.1 && ladder[0] < 1.45, `200 fpm: ${ladder[0].toFixed(2)} g`);
    assert.ok(ladder[2] > 2.2 && ladder[2] < 2.9, `600 fpm: ${ladder[2].toFixed(2)} g`);
  });

  it("over 1,000 fpm at the wheels is a crash", () => {
    const end = fly(P, shortFinal(1_100), idle, 3).at(-1)!.s;
    assert.ok(end.crashed);
  });

  it("main wheels first, then the nose comes down about 1.5°/s with the stick at neutral", () => {
    const trace = fly(P, shortFinal(200), idle, 12);
    const { td, s } = touchdown(trace);
    assert.ok(!s.gear!.noseDown && s.theta > 3 * D2R, "on the main wheels, nose up");
    const nose = trace.findIndex((p, k) => k > td && p.s.gear!.noseDown);
    const t = trace[nose].t - trace[td].t;
    assert.ok(t > 2 && t < 5, `nose wheel ${t.toFixed(1)} s after the main wheels`);
    assert.ok(trace.slice(td).every((p) => p.s.onGround), "no bounce with the ground spoilers armed");
  });

  it("holding the stick back on the ground keeps the nose up; too far drags the tail", () => {
    const pull = (stickY: number): Pilot => (_t, s) => ({ stickX: 0, stickY: s.onGround ? stickY : 0.3, thrust: 0 });
    const held = fly(P, shortFinal(200), pull(0.35), 6).at(-1)!.s;
    assert.ok(!held.gear!.noseDown && held.theta > 4.5 * D2R, `held at ${(held.theta * R2D).toFixed(1)}°`);
    assert.ok(!held.gear!.tailStrike);
    const dragged = fly(P, shortFinal(200), pull(1), 6).at(-1)!.s;
    assert.ok(dragged.gear!.tailStrike, "tail strike");
    assert.ok(dragged.theta * R2D < 13.5 && dragged.theta * R2D > 11, `stopped at ${(dragged.theta * R2D).toFixed(1)}°`);
  });

  it("without ground spoilers, a firm touchdown with thrust on bounces", () => {
    const trace = fly(P, shortFinal(500, { spoilersArmed: false }), () => ({ stickX: 0, stickY: 0.2, thrust: 0.3 }), 6);
    const td = touchdown(trace).td;
    const lifted = trace.findIndex((p, k) => k > td && !p.s.onGround);
    assert.ok(lifted > td, "airborne again");
    assert.ok(trace[lifted].s.landed, "still landing (a bounce)");
  });
});

describe("A320 flare law (A32NX)", () => {
  it("memorises the attitude filtered over 20 s at 50 ft RA and ramps it to −2° in 8 s from 30 ft", () => {
    const { state, lever } = fm.trimState(P, { altFt: 160, casKt: VAPP, mass: 64_000, conf: "FULL", gearDown: true, gammaDeg: -3 });
    const trace = fly(P, state, () => ({ stickX: 0, stickY: 0, thrust: lever }), 30);
    const ra = (s: AircraftState) => radioHeightOr(P, s, 0);
    const k50 = trace.findIndex((p) => p.s.flareLaw!.mode === "FLARE");
    assert.ok(ra(trace[k50 - 1].s) <= 50 && ra(trace[k50 - 2].s) > 50, "at 50 ft RA");
    const law = trace[k50].s.flareLaw!;
    assert.ok(Math.abs(law.refDeg - law.thetaFilt * R2D) < 1e-9, "the filtered attitude");
    assert.ok(Math.abs(law.rampDegS - (law.refDeg + 2) / 8) < 1e-9, "(θ + 2)/8 °/s");
    // Fades in over 1 s.
    const w = (t: number) => trace.find((p) => p.t >= trace[k50].t + t)!.s.flareLaw!.weight;
    assert.ok(Math.abs(w(0.5) - 0.5) < 0.05 && w(1.1) === 1, `weight ${w(0.5).toFixed(2)}, ${w(1.1)}`);
    // Above 30 ft the reference holds; below it, it sinks.
    const k30 = trace.findIndex((p) => ra(p.s) <= 30);
    assert.equal(trace[k30 - 1].s.flareTheta, trace[k50].s.flareTheta);
    const td = trace.findIndex((p) => p.s.onGround);
    assert.ok(trace[td - 1].s.flareTheta! < trace[k30].s.flareTheta!, "lowered");
    assert.equal(trace[td].s.flareLaw!.mode, "GROUND");
  });

  it("a go-around above 50 ft returns to the flight law and fades the flare law out over 5 s", () => {
    const { state, lever } = fm.trimState(P, { altFt: 80, casKt: VAPP, mass: 64_000, conf: "FULL", gearDown: true, gammaDeg: -3 });
    let ga = false;
    const trace = fly(
      P,
      state,
      (_t, s) => {
        if (radioHeightOr(P, s, 0) < 35) ga = true;
        return { stickX: 0, stickY: ga ? 0.5 : 0, thrust: ga ? 1 : lever };
      },
      20
    );
    const flare = trace.findIndex((p) => p.s.flareLaw!.mode === "FLARE");
    const back = trace.findIndex((p, k) => k > flare && p.s.flareLaw!.mode === "FLIGHT");
    assert.ok(flare > 0 && back > flare, "flare, then flight");
    assert.ok(trace.every((p) => !p.s.onGround), "never touched");
    const w = trace.find((p) => p.t >= trace[back].t + 2.5)!.s.flareLaw!.weight;
    assert.ok(w > 0.4 && w < 0.6, `weight ${w.toFixed(2)} 2.5 s later`);
  });
});
