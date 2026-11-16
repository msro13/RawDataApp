// The easy difficulty's help (sim/game/assist.ts), flown headless on the
// game's own starts: hands off it keeps the localizer and the glideslope,
// a firm sidestick is flown exactly as in Realistic, and the flare, the
// go-around and the protections stay the pilot's.
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ilsAntennaUpM, radioHeightOr } from "../../aircraft/gear";
import { initialState, step, type Inputs } from "../../aircraft/integrator";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { A350_900 } from "../../aircraft/profiles/a350-900";
import type { AircraftState } from "../../aircraft/state";
import { flightGameStart, gameStartPlan, gameVappKt, type GameStart } from "../../headless/scenarios";
import { ilsGeometry } from "../../autoflight/laws";
import { M_TO_FT, MS_TO_KT, R2D } from "../../units";
import { tasToCas } from "../../world/atmosphere";
import { computeILSAndBird, defaultILS, runwayFrame } from "../../world/ils";
import { windAt, windInit, type WindSetting } from "../../world/wind";
import { ASSIST_INIT, assistStep, PITCH_FADE_END_FT, STICK_FULL, stickFade, type AssistState } from "../assist";

const DT = 1 / 60;
const CTX = { ils: defaultILS, groundElevM: 0, goAround: false };
const COURSE_DEG = defaultILS.runwayCourseRad * R2D;

// The deviations in dots (full scale is two), and the beam's height over
// the glideslope antenna in metres: near the ground a dot is a metre or two.
type Sample = { t: number; raFt: number; altFt: number; locDot: number; gsDot: number; gsM: number; bankDeg: number; crossM: number };

// Flies a start down to `untilRaFt` with the stick as `stick` gives it
// (neutral by default): the crew holds the speed with the thrust levers
// and configures on the schedule (flaps below their speeds, the gear with
// FLAPS 2), as the game's headless twin does. `easy`: with the help.
function fly(o: {
  start?: GameStart;
  state?: AircraftState;
  easy: boolean;
  wind?: WindSetting;
  seed?: number;
  stick?: (t: number, s: AircraftState) => { stickX: number; stickY: number };
  untilRaFt?: number;
  seconds?: number;
}) {
  let s = o.state ?? (o.start ? gameStartPlan(o.start).state : flightGameStart());
  const wind = o.wind ?? o.start?.wind;
  const vapp = gameVappKt(wind);
  const targets = [210, 190, 170, 155, vapp];
  let a: AssistState = ASSIST_INIT;
  let weather = windInit(o.seed ?? 7);
  let lever = s.thrustCmd;
  let flaps = s.flapsLever;
  let gear = s.gearDown;
  let prevCas = tasToCas(s.vTAS, -s.z) * MS_TO_KT;
  const samples: Sample[] = [];
  let t = 0;
  for (let k = 0; k < (o.seconds ?? 400) / DT; k++, t += DT) {
    const raFt = radioHeightOr(P, s, 0);
    if (s.onGround || s.crashed || raFt < (o.untilRaFt ?? 120)) break;
    const cas = tasToCas(s.vTAS, -s.z) * MS_TO_KT;
    const casRate = (cas - prevCas) / DT;
    prevCas = cas;
    if (s.confPos === s.confTarget) {
      if (flaps === 0 && cas < 225) flaps = 1;
      else if (flaps === 1 && cas < 195) flaps = 2;
      else if (flaps === 2 && cas < 180) flaps = 3;
      else if (flaps === 3 && s.gearPos >= 1 && cas < 172) flaps = 4;
    }
    if (flaps >= 2) gear = true;
    lever = Math.max(0, Math.min(P.leverCl, lever + DT * (0.02 * (targets[flaps] - cas) - 0.08 * casRate)));
    const stick = o.stick ? o.stick(t, s) : { stickX: 0, stickY: 0 };
    let assist: Inputs["assist"];
    if (o.easy) {
      const out = assistStep(P, a, s, stick, CTX);
      a = out.state;
      assist = out.order;
    }
    let env = { groundElevM: 0 } as Parameters<typeof step>[4];
    if (wind) {
      const w = windAt(wind, weather, s, DT);
      weather = w.state;
      env = { groundElevM: 0, wind: w.air };
    }
    s = step(P, s, { ...stick, thrust: lever, flapsLever: flaps, gearDown: gear, spoilersArmed: gear, assist }, DT, env);
    if (k % 30 === 0) {
      const ils = computeILSAndBird(s, defaultILS, COURSE_DEG);
      samples.push({
        t,
        raFt,
        altFt: -s.z * M_TO_FT,
        locDot: ils.locNorm * 2,
        gsDot: ils.gsNorm * 2,
        gsM: ilsGeometry(s, defaultILS, ilsAntennaUpM(P, s)).heightErrM,
        bankDeg: s.phi * R2D,
        crossM: runwayFrame(s, defaultILS).cross_m,
      });
    }
  }
  return { s, a, samples, t };
}

const worst = (rows: Sample[], key: "locDot" | "gsDot" | "gsM") => Math.max(...rows.map((r) => Math.abs(r[key])));

describe("easy difficulty: the help", () => {
  it("hands off in a gusty crosswind, keeps the localizer and the glideslope to 120 ft", () => {
    const start: GameStart = { distNm: 8, angleDeg: 0, side: "R", wind: { fromDeg: 130, speedKt: 15, gustKt: 25, turbulence: "LIGHT" } };
    const easy = fly({ start, easy: true });
    assert.ok(easy.samples.length > 100, "flew the approach");
    assert.ok(radioHeightOr(P, easy.s, 0) < 125, `down to ${radioHeightOr(P, easy.s, 0)} ft`);
    assert.ok(worst(easy.samples, "locDot") < 0.5, `localizer within half a dot: ${worst(easy.samples, "locDot")}`);
    const above = easy.samples.filter((r) => r.raFt > 300);
    assert.ok(worst(above, "gsDot") < 0.5, `glideslope within half a dot above 300 ft: ${worst(above, "gsDot")}`);
    assert.ok(worst(easy.samples, "gsM") < 8, `and within 8 m of the beam all the way: ${worst(easy.samples, "gsM")}`);
    // Realistic, hands off: the wind takes the aircraft off the ILS.
    const real = fly({ start, easy: false });
    assert.ok(
      Math.max(worst(real.samples, "locDot"), worst(real.samples, "gsDot")) > 1,
      `realistic leaves the ILS: ${worst(real.samples, "locDot")}, ${worst(real.samples, "gsDot")}`
    );
  });

  it("level below the glideslope, holds the height and then follows the beam down, never climbing", () => {
    const easy = fly({ easy: true }); // the game's default: 3,000 ft on the localizer, 12 NM out, clean
    const level = easy.samples.filter((r) => r.gsDot > 1.5); // well below the beam
    assert.ok(level.length > 20, "started below the beam");
    for (const r of level) assert.ok(Math.abs(r.altFt - 3000) < 60, `level at ${r.altFt} ft, t=${r.t}`);
    for (let k = 1; k < easy.samples.length; k++) {
      assert.ok(easy.samples[k].altFt < easy.samples[k - 1].altFt + 15, `no climb at t=${easy.samples[k].t}`);
    }
    const final = easy.samples.filter((r) => r.raFt < 2000);
    assert.ok(final.length > 50 && worst(final, "gsDot") < 0.4, `on the beam below 2,000 ft: ${worst(final, "gsDot")}`);
    assert.ok(worst(easy.samples, "locDot") < 0.2, "on the localizer");
  });

  it("joins the localizer from a 30° intercept and settles on it", () => {
    const easy = fly({ start: { distNm: 10, angleDeg: 30, side: "L" }, easy: true });
    assert.equal(easy.a.joined, true);
    const first = easy.samples[0];
    assert.ok(Math.abs(first.crossM) > 2000, `starts ${first.crossM} m off`);
    // Wings level until the localizer is alive.
    const before = easy.samples.filter((r) => Math.abs(r.locDot) >= 2 && r.t < 30);
    for (const r of before) assert.ok(Math.abs(r.bankDeg) < 1, `bank ${r.bankDeg}° before the localizer`);
    const settled = easy.samples.filter((r) => r.raFt < 1500);
    assert.ok(settled.length > 30 && worst(settled, "locDot") < 0.3, `settled: ${worst(settled, "locDot")} dot`);
    assert.ok(worst(settled, "gsDot") < 0.5, `and on the glideslope: ${worst(settled, "gsDot")}`);
  });

  it("comes back from a dot off the localizer and above the glideslope", () => {
    const plan = gameStartPlan({ distNm: 7, angleDeg: 0, side: "R" }).state;
    // 250 m to the left of the centreline (course 090: north of it), 250 ft high.
    const off: AircraftState = { ...plan, x: plan.x + 250, z: plan.z - 250 / M_TO_FT };
    const easy = fly({ state: off, easy: true });
    assert.ok(Math.abs(easy.samples[0].locDot) > 0.8 && Math.abs(easy.samples[0].gsDot) > 0.8, "starts off both");
    const later = easy.samples.filter((r) => r.t > 75);
    assert.ok(later.length > 20 && worst(later, "locDot") < 0.25, `localizer: ${worst(later, "locDot")}`);
    assert.ok(worst(later, "gsDot") < 0.3, `glideslope: ${worst(later, "gsDot")}`);
    for (const r of easy.samples) assert.ok(Math.abs(r.bankDeg) <= 15.5, `bank ${r.bankDeg}°`);
  });

  it("fades with the sidestick: a firm input is flown exactly as in Realistic", () => {
    assert.equal(stickFade(P, 0), 1);
    assert.equal(stickFade(P, P.stickDeadband), 1);
    assert.equal(stickFade(P, STICK_FULL), 0);
    assert.equal(stickFade(P, -1), 0);
    const mid = stickFade(P, (P.stickDeadband + STICK_FULL) / 2);
    assert.ok(Math.abs(mid - 0.5) < 1e-9, `half way: ${mid}`);
    // A climbing turn held on the stick, from a start off the ILS.
    const plan = gameStartPlan({ distNm: 7, angleDeg: 0, side: "R" }).state;
    const off: AircraftState = { ...plan, x: plan.x + 250 };
    const stick = () => ({ stickX: 0.6, stickY: 0.5 });
    const easy = fly({ state: off, easy: true, stick, seconds: 6 });
    const real = fly({ state: off, easy: false, stick, seconds: 6 });
    assert.deepEqual(easy.s, real.s);
  });

  it("leaves the flare, the go-around and the protections to the pilot", () => {
    const s = gameStartPlan({ distNm: 3, angleDeg: 0, side: "R" }).state;
    const neutral = { stickX: 0, stickY: 0 };
    const high = assistStep(P, ASSIST_INIT, s, neutral, CTX);
    assert.equal(high.order?.weight, 1);
    // At the flare law's height: no pitch help, the wings still kept level.
    const low: AircraftState = { ...s, z: -(PITCH_FADE_END_FT - 5) / M_TO_FT, phi: 0.05 };
    const flare = assistStep(P, { joined: true }, low, neutral, CTX);
    assert.equal(flare.order?.weight, 0);
    assert.ok((flare.order?.rollRate ?? 0) < 0, "rolls back towards the centreline's bank");
    // A go-around: the wings levelled, the pitch the pilot's.
    const ga = assistStep(P, { joined: true }, { ...s, phi: -0.1 }, neutral, { ...CTX, goAround: true });
    assert.equal(ga.order?.weight, 0);
    assert.ok((ga.order?.rollRate ?? 0) > 0);
    assert.equal(ga.state.joined, false);
    // The protections and the runway: nothing.
    assert.equal(assistStep(P, ASSIST_INIT, { ...s, alphaProt: true }, neutral, CTX).order, undefined);
    assert.equal(assistStep(P, ASSIST_INIT, { ...s, hsp: true }, neutral, CTX).order, undefined);
    assert.equal(assistStep(P, ASSIST_INIT, { ...s, onGround: true }, neutral, CTX).order, undefined);
  });

  it("the load-factor law takes it too (A350): the path eases to the order's", () => {
    let s = initialState(A350_900);
    let free = s;
    for (let k = 0; k < 20 / DT; k++) {
      // A gentle push-over held as the help's order, full weight.
      s = step(A350_900, s, { stickX: 0, stickY: 0, thrust: s.thrustCmd, assist: { nz: 0.97, weight: 1, rollRate: 0 } }, DT);
      free = step(A350_900, free, { stickX: 0, stickY: 0, thrust: free.thrustCmd }, DT);
    }
    assert.ok(s.gamma < free.gamma - 0.02, `descends: ${s.gamma * R2D}° against ${free.gamma * R2D}°`);
  });
});
