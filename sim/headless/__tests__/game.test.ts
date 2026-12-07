// The flight game's A320, flown from the game's start to a full stop as a
// pilot would (scenario a320-game-approach). Checks that the approach
// behaves like the aircraft: configuration slows it down, the stabilised
// final needs thrust, and the landing roll stops it.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { confIndex } from "../../aircraft/aero";
import { step } from "../../aircraft/integrator";
import { FLAPS_LEVER_CONF } from "../../aircraft/profile";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { M_TO_FT, R2D } from "../../units";
import type { AircraftState } from "../../aircraft/state";
import { computeILSAndBird, groundElevAt, runwayFrame } from "../../world/ils";
import { GAME_ILS } from "../../world/runways";
import { windAt, windInit, type WindSetting } from "../../world/wind";
import { runScenario, type ScenarioEvent } from "../runner";
import { SCENARIOS, gameStartPlan } from "../scenarios";

const { events } = runScenario(SCENARIOS["a320-game-approach"]);
const firstOf = (evs: readonly ScenarioEvent[]) => (type: string) => {
  const e = evs.find((x) => x.type === type);
  assert.ok(e, `no ${type} event`);
  return e.data ?? {};
};
const first = firstOf(events);
const num = (v: unknown) => v as number;
// The game's runway, Malé's 36: its course (true), its threshold's
// height (ft), and a wind from `rel`° right of the course.
const RWY = GAME_ILS.runwayCourseRad * R2D;
const THR_FT = GAME_ILS.thresholdElevation_m * M_TO_FT;
const fromRel = (rel: number) => (RWY + rel + 360) % 360;
// A trace row's place in the runway's frame.
const frameOf = (r: { northM: number; eastM: number }) => runwayFrame({ x: r.northM, y: r.eastM } as AircraftState, GAME_ILS);

describe("flight game: A320 approach from the game start", () => {
  it("selects the flaps one position at a time, each below its VFE", () => {
    const flaps = events.filter((e) => e.type === "flaps");
    assert.deepEqual(
      flaps.map((e) => e.data?.lever),
      [1, 2, 3, 4]
    );
    for (const e of flaps) {
      const id = FLAPS_LEVER_CONF[num(e.data?.lever)];
      const vfe = P.highLift!.configs[confIndex(P, id) - 1].vfeKt;
      assert.ok(num(e.data?.casKt) < vfe, `CONF ${id} at ${e.data?.casKt} kt (VFE ${vfe})`);
    }
  });

  it("is stabilised at 1,000 ft: CONF FULL, gear down, VAPP, thrust about half-way to CL", () => {
    const gate = first("1000ft");
    assert.equal(gate.confPos, confIndex(P, "FULL"));
    assert.equal(gate.gearPos, 1);
    assert.ok(Math.abs(num(gate.casKt) - 136) <= 5, `${gate.casKt} kt`);
    const share = num(gate.lever) / P.leverCl;
    assert.ok(share > 0.4 && share < 0.65, `levers ${(share * 100).toFixed(0)} % of IDLE–CL`);
    assert.ok(num(gate.n1Pct) > 50 && num(gate.n1Pct) < 60, `N1 ${gate.n1Pct} %`);
  });

  it("lands in the touchdown zone and stops with MAX REV and autobrake LO", () => {
    assert.equal(events.some((e) => e.type === "crash"), false);
    const td = first("touchdown");
    assert.ok(num(td.sinkFpm) < 600, `sink ${td.sinkFpm} fpm`);
    assert.ok(num(td.fromThresholdM) > 150 && num(td.fromThresholdM) < 900, `${td.fromThresholdM} m past the threshold`);
    first("reverse-deployed");
    first("autobrake-decel");
    // The game's LO, firmer than the aircraft's (20 Nov 2026): 4.4 m/s².
    const roll = num(first("stopped").rollM);
    assert.ok(roll > 350 && roll < 800, `stopped in ${roll} m`);
  });
});

describe("flight game: A320 approach in a gusty crosswind with light turbulence", () => {
  const sc = SCENARIOS["a320-game-crosswind"];
  const run = runScenario(sc, { sampleEveryS: 0.5 });
  const get = firstOf(run.events);

  it("is stabilised at 1,000 ft at VAPP with the wind correction", () => {
    const gate = get("1000ft");
    assert.equal(gate.confPos, confIndex(P, "FULL"));
    assert.ok(Math.abs(num(gate.casKt) - 136) <= 5, `${gate.casKt} kt`);
  });

  it("tracks the localizer crabbed into the wind: within half a dot to 200 ft, a few metres below", () => {
    // The game's localizer is measured from the threshold (1 dot = 1.25°),
    // so close in its dots are metres: 5 m at 200 ft.
    let maxLoc = 0;
    let maxOffM = 0;
    let maxCrab = 0;
    for (const r of run.trace) {
      const h = r.altFt - THR_FT;
      if (r.onGround || h > 1_000) continue;
      const f = frameOf(r);
      if (h >= 200) maxLoc = Math.max(maxLoc, Math.abs(Math.atan2(f.cross_m, f.along_m) * (180 / Math.PI)) / 1.25);
      else maxOffM = Math.max(maxOffM, Math.abs(f.cross_m));
      maxCrab = Math.max(maxCrab, Math.abs(((r.headingDeg - r.trackDeg + 540) % 360) - 180));
    }
    assert.ok(maxLoc < 0.5, `LOC ${maxLoc.toFixed(2)} dot`);
    assert.ok(maxOffM < 6, `${maxOffM.toFixed(1)} m off the centreline below 200 ft`);
    assert.ok(maxCrab > 4 && maxCrab < 15, `crab up to ${maxCrab.toFixed(1)}°`);
  });

  it("lands on the centreline in the touchdown zone, lined up, and stops", () => {
    assert.equal(run.events.some((e) => e.type === "crash"), false);
    const td = get("touchdown");
    assert.ok(num(td.sinkFpm) < 600, `sink ${td.sinkFpm} fpm`);
    assert.ok(num(td.fromThresholdM) > 150 && num(td.fromThresholdM) < 900, `${td.fromThresholdM} m past the threshold`);
    assert.ok(Math.abs(num(td.offCentrelineM)) < 3, `${td.offCentrelineM} m off the centreline`);
    // Decrabbed with the rudder in the flare (7 Dec 2026; the FCTM allows up
    // to about 5° left, NO-170 p.202).
    assert.ok(Math.abs(num(td.crabDeg)) < 2, `crab ${td.crabDeg}°`);
    const off = Math.atan2(Math.sin(run.final.psi - GAME_ILS.runwayCourseRad), Math.cos(run.final.psi - GAME_ILS.runwayCourseRad));
    // Within a third of a degree: seeds 1 to 8 stop between 0.28° left and
    // 0.04° right of the course (the gusts' field turned with the runway,
    // so 09's 0.2° was one draw's).
    assert.ok(Math.abs(off) < 0.35 * (Math.PI / 180), `rolling along the runway: ${(off * R2D).toFixed(2)}° off`);
    get("stopped");
  });
});

describe("flight game: hands off", () => {
  // The start established at 5 NM, the stick and the levers left alone.
  const handsOff = (wind?: WindSetting, seed = 1) => {
    const plan = gameStartPlan({ distNm: 5, angleDeg: 0, side: "R", wind });
    let s = plan.state;
    let ws = windInit(seed);
    let maxLoc = 0;
    for (let k = 0; k < 600 * 60 && !s.onGround && !s.crashed; k++) {
      const groundElevM = groundElevAt(GAME_ILS, s.x, s.y);
      const w = wind ? windAt(wind, ws, s, 1 / 60, groundElevM) : undefined;
      if (w) ws = w.state;
      const h = (-s.z - groundElevM) * M_TO_FT;
      const thrust = h < 20 ? 0 : plan.state.thrustCmd;
      s = step(P, s, { stickX: 0, stickY: 0, thrust }, 1 / 60, { groundElevM, wind: w?.air });
      const ils = computeILSAndBird(s, GAME_ILS, RWY);
      if (h > 50 && ils.gsValid) maxLoc = Math.max(maxLoc, Math.abs(ils.locNorm) * 2);
    }
    return { maxLoc, offM: Math.abs(runwayFrame(s, GAME_ILS).cross_m) };
  };

  it("in still air the aircraft flies the localizer by itself", () => {
    const r = handsOff();
    assert.ok(r.maxLoc < 0.01 && r.offM < 1, `${r.maxLoc} dot, ${r.offM} m`);
  });

  it("in a gusty crosswind with light turbulence it does not: the pilot has to fly it", () => {
    for (const seed of [1, 2, 3]) {
      const r = handsOff({ fromDeg: fromRel(40), speedKt: 15, gustKt: 25, turbulence: "LIGHT" }, seed);
      assert.ok(r.maxLoc > 1, `seed ${seed}: LOC ${r.maxLoc.toFixed(2)} dot`);
      assert.ok(r.offM > 100, `seed ${seed}: ${r.offM.toFixed(0)} m off the centreline`);
    }
  });
});
