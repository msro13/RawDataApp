// The flight game's aural alerts: the callouts of a normal approach and
// manual landing, RETARD, and each warning with what sets it off.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AURAL_INIT, auralStep, type AuralState, type Say } from "../../aircraft/aural";
import { mainFreeHeight } from "../../aircraft/gear";
import { SEA_LEVEL, step, type Env } from "../../aircraft/integrator";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { overspeedWarning } from "../../aircraft/warnings";
import { D2R, FT_TO_M, KT_TO_MS, MS_TO_FPM } from "../../units";
import { casToTas } from "../../world/atmosphere";
import { groundElevAt } from "../../world/ils";
import { GAME_ILS, GAME_MINIMA, type Minima } from "../../world/runways";
import { windAt, windInit } from "../../world/wind";
import { SCENARIOS, gameStartPlan } from "../scenarios";

const DT = 1 / 60;
// CONF FULL, gear down, VAPP: the start 2 NM out.
const BASE = gameStartPlan({ distNm: 2, angleDeg: 0, side: "R" }).state;

// On the final approach course with the main wheels at a height (what the
// radio altimeter reads, within a foot), by default on the glideslope;
// dotsLow puts it that many dots below.
function at(
  ft: number,
  o: { vsFpm?: number; dotsLow?: number; casKt?: number } & Partial<AircraftState> = {}
): AircraftState {
  const { vsFpm = -700, dotsLow = 0, casKt, ...rest } = o;
  const h = ft * FT_TO_M;
  const gp = GAME_ILS.glidePathDeg * D2R;
  // From the glideslope error formula: atan((desired - h) / along) = dots × 0.35°.
  const along = Math.max(1, (h - GAME_ILS.tch_m) / (Math.tan(gp) - Math.tan(dotsLow * 0.35 * D2R)));
  const vTAS = casKt === undefined ? BASE.vTAS : casKt * KT_TO_MS;
  const x = GAME_ILS.thresholdX_m - Math.cos(GAME_ILS.runwayCourseRad) * along;
  const y = GAME_ILS.thresholdY_m - Math.sin(GAME_ILS.runwayCourseRad) * along;
  return {
    ...BASE,
    x,
    y,
    // Over the ground there (Malé's terrain), as the radio altimeter reads.
    z: -(h + groundElevAt(GAME_ILS, x, y) + mainFreeHeight(P.landingGear!, rest.theta ?? BASE.theta, 0)),
    vTAS,
    gamma: Math.asin(vsFpm / MS_TO_FPM / vTAS),
    ...rest,
  };
}

// Steps the alerts through the states, each held for its seconds.
function hear(...legs: [AircraftState, number][]) {
  let a: AuralState = AURAL_INIT;
  const said: (Say & { t: number })[] = [];
  let crc = false;
  const overspeed: boolean[] = []; // at the end of each leg
  let t = 0;
  for (const [s, seconds] of legs) {
    for (let i = 0; i < Math.round(seconds / DT); i++, t += DT) {
      const out = auralStep(P, s, a, DT);
      a = out.state;
      said.push(...out.say.map((x) => ({ ...x, t })));
      crc ||= out.crc;
    }
    overspeed.push(a.overspeed);
  }
  return { said, phrases: said.map((x) => x.phrase), crc, overspeed };
}

// Flies a scenario, in its wind if it has one (as the runner does), with
// the alerts stepped alongside.
function fly(id: string) {
  const sc = SCENARIOS[id];
  let s = sc.initial();
  let a: AuralState = AURAL_INIT;
  let weather = windInit(sc.seed ?? 1);
  const said: (Say & { t: number })[] = [];
  let crc = false;
  for (let i = 0; i * DT < sc.durationS; i++) {
    const groundElevM = sc.ground ? sc.ground(s.x, s.y) : 0;
    let env: Env = groundElevM === 0 ? SEA_LEVEL : { groundElevM };
    if (sc.wind) {
      const w = windAt(sc.wind, weather, s, DT, groundElevM);
      weather = w.state;
      env = { groundElevM, wind: w.air };
    }
    s = step(sc.profile, s, sc.pilot(i * DT, s), DT, env);
    const out = auralStep(sc.profile, s, a, DT);
    a = out.state;
    said.push(...out.say.map((x) => ({ ...x, t: (i + 1) * DT })));
    crc ||= out.crc;
  }
  return { final: s, said, phrases: said.map((x) => x.phrase), crc };
}

// Level at a height, flying at a calibrated airspeed; clean with the gear
// up unless o says otherwise.
const CLEAN = { flapsLever: 0, confTarget: 0, confPos: 0, gearDown: false, gearPos: 0 };
// (The airspeed's true value at the aircraft's altitude, the ground's
// height over the sea added.)
const cruise = (ft: number, casKt: number, o: Partial<AircraftState> = {}) => {
  const s = at(ft, { vsFpm: 0, ...CLEAN, ...o });
  return { ...s, vTAS: casToTas(casKt * KT_TO_MS, -s.z) };
};

// A descent at a steady rate, one state per step.
function descent(fromFt: number, toFt: number, vsFpm: number, o: Partial<AircraftState> = {}) {
  const legs: [AircraftState, number][] = [];
  for (let ft = fromFt; ft > toFt; ft += (vsFpm / 60) * DT) legs.push([at(ft, { vsFpm, ...o }), DT]);
  return legs;
}

describe("flight game aural alerts", () => {
  it("AUTOBRAKE OFF once when active braking ends on rollout, never for a selection alone", () => {
    const off = at(0, { onGround: true, landed: true, thrustCmd: 0, autobrake: "OFF", autobrakeActive: false });
    const armed = { ...off, autobrake: "LO" as const };
    const braking = { ...armed, autobrakeActive: true };
    assert.deepEqual(hear([armed, 1], [braking, 1], [off, 3]).phrases, ["AUTOBRAKE OFF"]);
    assert.deepEqual(hear([armed, 1], [off, 1]).phrases, []);
    assert.deepEqual(hear([braking, 1], [{ ...off, crashed: true }, 1]).phrases, []);
    assert.deepEqual(hear([at(500, { autobrake: "LO" }), 1], [at(500, { autobrake: "OFF" }), 1]).phrases, []);
  });

  it("a normal approach and manual landing: the Airbus basic callouts and ONE HUNDRED, the minimum, TWENTY RETARD, nothing else", () => {
    const { final, phrases, crc } = fly("a320-game-approach");
    assert.ok(final.landed && !final.crashed);
    assert.deepEqual(phrases, ["2500", "1000", "400", "HUNDRED ABOVE", "MINIMUM", "100", "50", "40", "30", "20 RETARD", "10", "5"]);
    assert.equal(crc, false);
  });

  it("in the gusty crosswind: the same callouts, and SPEED SPEED SPEED no more often than every 5 s", () => {
    // The low-energy condition flickers in the gusts around 850 ft.
    const { final, said, phrases } = fly("a320-game-crosswind");
    assert.ok(final.landed && !final.crashed);
    assert.deepEqual(
      phrases.filter((p) => p !== "SPEED SPEED SPEED"),
      ["2500", "1000", "400", "HUNDRED ABOVE", "MINIMUM", "100", "50", "40", "30", "20 RETARD", "10", "5"]
    );
    const speed = said.filter((x) => x.phrase === "SPEED SPEED SPEED").map((x) => x.t);
    assert.ok(speed.length >= 1);
    for (let i = 1; i < speed.length; i++) assert.ok(speed[i] - speed[i - 1] > 5 - DT / 2, speed.join(" "));
  });

  it("TWENTY RETARD, then RETARD every 1.1 s until the levers reach IDLE, holding back TEN and FIVE", () => {
    const late = hear(...descent(45, 0, -600, { thrustCmd: 0.3 }), [at(0, { vsFpm: 0, onGround: true, landed: true, thrustCmd: 0.3 }), 3]);
    assert.deepEqual(late.phrases.filter((p) => p !== "RETARD"), ["40", "30", "20 RETARD"]);
    const retard = late.said.filter((x) => x.phrase === "RETARD").map((x) => x.t);
    assert.ok(retard.length >= 3, late.phrases.join(" "));
    for (let i = 1; i < retard.length; i++) assert.ok(Math.abs(retard[i] - retard[i - 1] - 1.1) < 0.05, retard.join(" "));
    const retarded = hear(...descent(45, 15, -600, { thrustCmd: 0.3 }), ...descent(15, 0, -600, { thrustCmd: 0 }));
    assert.deepEqual(retarded.phrases, ["40", "30", "20 RETARD", "10", "5"]);
    assert.deepEqual(hear(...descent(45, 0, -600, { thrustCmd: 0 })).phrases, ["40", "30", "20 RETARD", "10", "5"]);
    // In a go-around, TWENTY alone.
    assert.deepEqual(hear(...descent(45, 0, -600, { thrustCmd: 1 })).phrases, ["40", "30", "20"]);
  });

  // Down from 450 ft, what is said with its radio height and altitude.
  function heard(minimum: Minima, toFt = 150) {
    let a: AuralState = AURAL_INIT;
    const said: { phrase: string; raFt: number; altFt: number }[] = [];
    for (const [s, seconds] of descent(450, toFt, -700)) {
      for (let i = 0; i < Math.round(seconds / DT); i++) {
        const out = auralStep(P, s, a, DT, GAME_ILS, minimum);
        a = out.state;
        said.push(...out.say.map((x) => ({ phrase: x.phrase, raFt: a.raFt!, altFt: -s.z / FT_TO_M })));
      }
    }
    return { said, phrases: said.map((x) => x.phrase), at: (p: string) => said.find((x) => x.phrase === p)! };
  }

  it("HUNDRED ABOVE and MINIMUM for the CAT I DA on the altitude (BARO 205), once each; they hold back the height callouts", () => {
    assert.deepEqual(GAME_MINIMA, { ref: "BARO", ft: 205 });
    assert.deepEqual(hear(...descent(450, 150, -700)).phrases, ["400", "HUNDRED ABOVE", "MINIMUM"]);
    // Said a little early (A32NX: + 115 and + 15) to be heard on time.
    const down = heard(GAME_MINIMA);
    assert.ok(Math.abs(down.at("HUNDRED ABOVE").altFt - (205 + 115)) < 1, `${down.at("HUNDRED ABOVE").altFt}`);
    assert.ok(Math.abs(down.at("MINIMUM").altFt - (205 + 15)) < 1, `${down.at("MINIMUM").altFt}`);
  });

  it("a CAT II or III's RADIO DH: HUNDRED ABOVE and MINIMUM on the radio height", () => {
    const down = heard({ ref: "RADIO", ft: 100 }, 60);
    assert.ok(Math.abs(down.at("HUNDRED ABOVE").raFt - 215) < 1, `${down.at("HUNDRED ABOVE").raFt}`);
    assert.ok(Math.abs(down.at("MINIMUM").raFt - 115) < 1, `${down.at("MINIMUM").raFt}`);
  });

  it("no height callouts climbing: a go-around from 300 ft is silent", () => {
    const up: [AircraftState, number][] = [];
    for (let ft = 300; ft < 1_200; ft += (1500 / 60) * DT) up.push([at(ft, { vsFpm: 1500 }), DT]);
    assert.deepEqual(hear(...up).phrases, []);
  });

  it("no PITCH PITCH and no GLIDESLOPE (removed 18 Nov 2026, the user)", () => {
    const flare = hear(...descent(45, 20, -300, { theta: 8 * D2R }), ...descent(20, 10, -300, { theta: 11 * D2R }));
    assert.ok(!flare.phrases.some((p) => (p as string) === "PITCH PITCH"), flare.phrases.join(" "));
    // Low on the glideslope with the gear down: nothing, soft or hard.
    assert.deepEqual(hear([at(600, { dotsLow: 1.5 }), 6]).phrases, []);
    assert.deepEqual(hear([at(250, { dotsLow: 2.5 }), 3]).phrases, []);
  });

  it("each callout once per descent; climbing back above it re-arms it", () => {
    const down = descent(1100, 900, -1000);
    const up: [AircraftState, number][] = [];
    for (let ft = 900; ft < 1150; ft += (1000 / 60) * DT) up.push([at(ft, { vsFpm: 1000 }), DT]);
    const wobble = hear(...down, ...descent(1010, 990, -300), ...descent(1010, 990, -300));
    assert.deepEqual(wobble.phrases, ["1000"]);
    assert.deepEqual(hear(...down, ...up, ...down).phrases, ["1000", "1000"]);
  });

  it("L/G GEAR NOT DOWN: the repetitive chime below 750 ft with the gear up in CONF 3 or FULL", () => {
    const up = { gearDown: false, gearPos: 0, vsFpm: 0 };
    assert.equal(hear([at(700, up), 1]).crc, true);
    assert.equal(hear([at(800, up), 1]).crc, false);
    assert.equal(hear([at(700, { vsFpm: 0 }), 1]).crc, false);
  });

  it("mode 1: SINK RATE, then PULL UP as the descent gets steeper for the height", () => {
    assert.deepEqual(hear([at(1000, { vsFpm: -1500 }), 5]).phrases, []);
    const sink = hear([at(1000, { vsFpm: -3000 }), 5]);
    assert.deepEqual(sink.phrases, ["SINK RATE", "SINK RATE", "SINK RATE"]);
    assert.deepEqual(sink.said.map((x) => Math.round(x.t)), [0, 2, 4]);
    const pull = hear([at(1000, { vsFpm: -5000 }), 2]);
    assert.ok(pull.phrases.length >= 2 && pull.phrases.every((p) => p === "PULL UP"), pull.phrases.join(" "));
  });

  it("mode 4: TOO LOW GEAR below 500 ft, slow, gear not down", () => {
    const up = { gearDown: false, gearPos: 0, vsFpm: 0, casKt: 150 };
    assert.deepEqual(hear([at(400, up), 3]).phrases, ["TOO LOW GEAR", "TOO LOW GEAR"]);
    assert.deepEqual(hear([at(600, up), 3]).phrases, []);
    assert.deepEqual(hear([at(400, { ...up, gearDown: true, gearPos: 1 }), 3]).phrases, []);
  });

  it("SPEED SPEED SPEED every 5 s while the energy is low", () => {
    const low = hear([at(800, { lowEnergy: true, vsFpm: 0 }), 11]);
    assert.deepEqual(low.said.map((x) => [x.phrase, Math.round(x.t)]), [
      ["SPEED SPEED SPEED", 0],
      ["SPEED SPEED SPEED", 5],
      ["SPEED SPEED SPEED", 10],
    ]);
  });

  it("a condition that flickers repeats at its interval; one that comes back after it sounds at once", () => {
    // Low energy for 0.3 s, then not for one step, over 11 s.
    const flicker: [AircraftState, number][] = [];
    const low = at(800, { lowEnergy: true, vsFpm: 0 });
    const notLow = at(800, { vsFpm: 0 });
    for (let t = 0; t < 11; t += 0.3 + DT) flicker.push([low, 0.3], [notLow, DT]);
    assert.deepEqual(hear(...flicker).said.map((x) => [x.phrase, Math.round(x.t)]), [
      ["SPEED SPEED SPEED", 0],
      ["SPEED SPEED SPEED", 5],
      ["SPEED SPEED SPEED", 10],
    ]);
    // The same for the EGPWS: a sink rate around its limit, every 2 s.
    const sinking: [AircraftState, number][] = [];
    for (let t = 0; t < 5; t += 0.3 + DT) sinking.push([at(1000, { vsFpm: -3000 }), 0.3], [at(1000, { vsFpm: -1500 }), DT]);
    assert.deepEqual(hear(...sinking).said.map((x) => [x.phrase, Math.round(x.t)]), [
      ["SINK RATE", 0],
      ["SINK RATE", 2],
      ["SINK RATE", 4],
    ]);
    // Back within its interval: at the end of it; after it: at once.
    const times = (gapS: number) => hear([low, 1], [notLow, gapS], [low, 6 - gapS]).said.map((x) => Math.round(x.t));
    assert.deepEqual(times(2), [0, 5]);
    assert.deepEqual(times(5), [0, 6]);
  });

  it("OVER SPEED above VMO + 4 kt; it stops below VMO + 3 kt", () => {
    const vmo = P.vmoKt;
    assert.deepEqual(hear([cruise(3000, vmo + 3.5), 1]).overspeed, [false]);
    assert.deepEqual(
      hear([cruise(3000, vmo + 4.5), 1], [cruise(3000, vmo + 3.5), 1], [cruise(3000, vmo + 2.5), 1], [cruise(3000, vmo + 3.5), 1]).overspeed,
      [true, true, false, false]
    );
    // CAS, not TAS: the same true airspeed is below VMO + 4 kt higher up.
    const tas = casToTas((vmo + 6) * KT_TO_MS, -at(1000).z);
    assert.deepEqual(hear([at(1000, { vsFpm: 0, vTAS: tas, ...CLEAN }), 1]).overspeed, [true]);
    assert.deepEqual(hear([at(4000, { vsFpm: 0, vTAS: tas, ...CLEAN }), 1]).overspeed, [false]);
  });

  it("OVER SPEED above VFE + 4 kt with the slats or flaps out, VLE + 4 kt with the gear not up", () => {
    const full = { flapsLever: 4, confTarget: 5, confPos: 5, gearDown: true, gearPos: 1 };
    assert.deepEqual(hear([cruise(1500, 177 + 3.5, full), 1]).overspeed, [false]);
    assert.deepEqual(hear([cruise(1500, 177 + 4.5, full), 1]).overspeed, [true]);
    const conf1 = { flapsLever: 1, confTarget: 1, confPos: 1 };
    assert.deepEqual(hear([cruise(3000, 230 + 3.5, conf1), 1]).overspeed, [false]);
    assert.deepEqual(hear([cruise(3000, 230 + 4.5, conf1), 1]).overspeed, [true]);
    // The gear: down, or in transit.
    for (const gearPos of [1, 0.5]) {
      assert.deepEqual(hear([cruise(3000, 280 + 4.5, { gearDown: true, gearPos }), 1]).overspeed, [true]);
    }
    assert.deepEqual(hear([cruise(3000, 280 + 4.5), 1]).overspeed, [false]);
    // The ECAM names the lowest limit exceeded.
    assert.deepEqual(overspeedWarning(P, cruise(1500, 290, full), false), { limit: "VFE", value: "177", kt: 177 });
    assert.deepEqual(overspeedWarning(P, cruise(3000, 290, { gearDown: true, gearPos: 1 }), false), {
      limit: "VLE",
      value: "280/.67",
      kt: 280,
    });
    assert.equal(overspeedWarning(P, cruise(3000, 355), false)?.value, "350/.82");
  });

  it("silent after a crash", () => {
    const crashed = { crashed: true, gearDown: false, gearPos: 0, vsFpm: -3000 };
    const out = hear([at(300, { vsFpm: -700 }), DT], [at(0, crashed), 2]);
    assert.deepEqual(out.phrases, []);
    assert.equal(out.crc, false);
    assert.deepEqual(hear([cruise(3000, P.vmoKt + 10), 1], [{ ...cruise(3000, P.vmoKt + 10), crashed: true }, 1]).overspeed, [true, false]);
  });

  it("established on the glideslope 2 NM out, nothing sounds", () => {
    const quiet = hear([BASE, 3]);
    assert.deepEqual(quiet.phrases, []);
    assert.equal(quiet.crc, false);
  });
});
