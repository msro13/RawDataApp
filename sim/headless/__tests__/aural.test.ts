// The flight game's aural alerts: the callouts of a normal approach and
// manual landing, RETARD, and each warning with what sets it off.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AURAL_INIT, auralStep, type AuralState, type Say } from "../../aircraft/aural";
import { step } from "../../aircraft/integrator";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { D2R, FT_TO_M, KT_TO_MS, MS_TO_FPM } from "../../units";
import { casToTas } from "../../world/atmosphere";
import { defaultILS, gsAntennaM } from "../../world/ils";
import { SCENARIOS, gameStartPlan } from "../scenarios";

const DT = 1 / 60;
// CONF FULL, gear down, VAPP: the start 2 NM out.
const BASE = gameStartPlan({ distNm: 2, angleDeg: 0, side: "R" }).state;

// On the final approach course at a height, by default on the glideslope;
// dotsLow puts it that many dots below.
function at(
  ft: number,
  o: { vsFpm?: number; dotsLow?: number; casKt?: number } & Partial<AircraftState> = {}
): AircraftState {
  const { vsFpm = -700, dotsLow = 0, casKt, ...rest } = o;
  const h = ft * FT_TO_M;
  // Seen from the glideslope antenna, the elevation is dots × 0.35° below
  // the glide path; below the threshold crossing height, past the threshold.
  const elevation = (defaultILS.glidePathDeg - dotsLow * 0.35) * D2R;
  const along = h / Math.tan(elevation) - gsAntennaM(defaultILS);
  const vTAS = casKt === undefined ? BASE.vTAS : casKt * KT_TO_MS;
  return {
    ...BASE,
    x: defaultILS.thresholdX_m,
    y: defaultILS.thresholdY_m - along,
    z: -h,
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

// Level at a height, flying at a calibrated airspeed.
const cruise = (ft: number, casKt: number) => at(ft, { vsFpm: 0, vTAS: casToTas(casKt * KT_TO_MS, ft * FT_TO_M) });

// A descent at a steady rate, one state per step.
function descent(fromFt: number, toFt: number, vsFpm: number, o: Partial<AircraftState> = {}) {
  const legs: [AircraftState, number][] = [];
  for (let ft = fromFt; ft > toFt; ft += (vsFpm / 60) * DT) legs.push([at(ft, { vsFpm, ...o }), DT]);
  return legs;
}

describe("flight game aural alerts", () => {
  it("a normal approach and manual landing: the height callouts, RETARD in place of TWENTY, nothing else", () => {
    const sc = SCENARIOS["a320-game-approach"];
    let s = sc.initial();
    let a: AuralState = AURAL_INIT;
    const said: string[] = [];
    let crc = false;
    for (let i = 0; i * DT < sc.durationS; i++) {
      s = step(sc.profile, s, sc.pilot(i * DT, s), DT);
      const out = auralStep(sc.profile, s, a, DT);
      a = out.state;
      said.push(...out.say.map((x) => x.phrase));
      crc ||= out.crc;
    }
    assert.ok(s.landed && !s.crashed);
    assert.deepEqual(said, ["2500", "1000", "500", "100", "50", "40", "30", "RETARD", "10"]);
    assert.equal(crc, false);
  });

  it("RETARD repeats until the thrust levers reach IDLE; none with them at IDLE or TOGA", () => {
    const late = hear(...descent(45, 0, -600, { thrustCmd: 0.3 }), [at(0, { vsFpm: 0, onGround: true, thrustCmd: 0.3 }), 3]);
    assert.deepEqual(late.phrases.filter((p) => p !== "RETARD"), ["40", "30"]);
    assert.ok(late.phrases.filter((p) => p === "RETARD").length >= 4, late.phrases.join(" "));
    const retarded = hear(...descent(45, 15, -600, { thrustCmd: 0.3 }), ...descent(15, 0, -600, { thrustCmd: 0 }));
    assert.deepEqual(retarded.phrases, ["40", "30", "RETARD", "10"]);
    for (const thrustCmd of [0, 1]) {
      assert.deepEqual(hear(...descent(45, 0, -600, { thrustCmd })).phrases, ["40", "30", "20", "10"]);
    }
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

  it("mode 5: GLIDESLOPE soft past 1.3 dots low, hard and faster below 300 ft past 2 dots", () => {
    assert.deepEqual(hear([at(600, { dotsLow: 0.8 }), 6]).phrases, []);
    const soft = hear([at(600, { dotsLow: 1.5 }), 6]);
    assert.ok(soft.said.length >= 2 && soft.said.every((x) => x.phrase === "GLIDESLOPE" && x.soft), JSON.stringify(soft.said));
    const hard = hear([at(250, { dotsLow: 2.5 }), 3]);
    assert.equal(hard.said.length, 3);
    assert.ok(hard.said.every((x) => x.phrase === "GLIDESLOPE" && !x.soft));
    // Only with the gear down.
    const gearUp = { gearDown: false, gearPos: 0, dotsLow: 1.5, casKt: 200 };
    assert.deepEqual(hear([at(600, gearUp), 6]).phrases, []);
  });

  it("SPEED SPEED SPEED every 5 s while the energy is low", () => {
    const low = hear([at(800, { lowEnergy: true, vsFpm: 0 }), 11]);
    assert.deepEqual(low.said.map((x) => [x.phrase, Math.round(x.t)]), [
      ["SPEED SPEED SPEED", 0],
      ["SPEED SPEED SPEED", 5],
      ["SPEED SPEED SPEED", 10],
    ]);
  });

  it("OVERSPEED above VMO + 5 kt; it stops below VMO + 4 kt", () => {
    const vmo = P.vmoKt;
    assert.deepEqual(hear([cruise(3000, vmo + 4.5), 1]).overspeed, [false]);
    assert.deepEqual(
      hear([cruise(3000, vmo + 5.5), 1], [cruise(3000, vmo + 4.5), 1], [cruise(3000, vmo + 3.5), 1], [cruise(3000, vmo + 4.5), 1]).overspeed,
      [true, true, false, false]
    );
    // CAS, not TAS: the same true airspeed is below VMO + 5 kt higher up.
    const tas = casToTas((vmo + 6) * KT_TO_MS, 1000 * FT_TO_M);
    assert.deepEqual(hear([at(1000, { vsFpm: 0, vTAS: tas }), 1]).overspeed, [true]);
    assert.deepEqual(hear([at(4000, { vsFpm: 0, vTAS: tas }), 1]).overspeed, [false]);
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
