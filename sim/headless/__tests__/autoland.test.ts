// The autoland (FCOM PRO-NOR-SRP-01-70 p.678-681, docs/extracts/systems/
// fmgs-inflight.md): LAND at 400 ft RA, FLARE between 50 and 40 ft, the
// A/THR's IDLE about 30 ft, RETARD at 10 ft, ROLL OUT on the runway with the
// AP steering to the centreline; in calm air and in a crosswind within the
// autoland's limits. And RETARD at 10 ft in an autoland, the Challenge's
// ranking refusing one.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AURAL_INIT, auralStep, type AuralState } from "../../aircraft/aural";
import { mainFreeHeight } from "../../aircraft/gear";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { RECORD_INIT, rankingCheck, type LandingRecord } from "../../game/landing";
import { D2R, FT_TO_M, MS_TO_FPM } from "../../units";
import { groundElevAt } from "../../world/ils";
import { GAME_ILS } from "../../world/runways";
import { runScenario, type ScenarioEvent } from "../runner";
import { gameStartPlan, SCENARIOS } from "../scenarios";

const fly = (id: string) => runScenario(SCENARIOS[id], { sampleEveryS: 1 }).events;
const event = (events: readonly ScenarioEvent[], type: string, f: (e: ScenarioEvent) => boolean = () => true) =>
  events.find((e) => e.type === type && f(e));
const mode = (events: readonly ScenarioEvent[], m: string) => event(events, "modes", (e) => e.data?.vertical === m);

// The game's A350 begins it 15 ft higher (a350-game.ts).
const FLARE_FT = { a320: [40, 50], a350: [55, 65] } as const;
for (const id of ["a320-game-autoland", "a320-game-autoland-crosswind", "a350-game-autoland", "a350-game-autoland-crosswind"]) {
  const [from, to] = FLARE_FT[id.startsWith("a350") ? "a350" : "a320"];
  describe(`autoland: ${id}`, () => {
    const events = fly(id);

    it(`LAND at 400 ft RA, FLARE between ${to} and ${from} ft, IDLE about 30 ft, ROLL OUT at the touchdown`, () => {
      const land = mode(events, "LAND")!;
      const flare = mode(events, "FLARE")!;
      const idle = event(events, "thrust", (e) => e.data?.mode === "IDLE")!;
      const rollout = mode(events, "ROLL OUT")!;
      const ra = (e: ScenarioEvent) => e.data!.raFt as number;
      assert.ok(ra(land) <= 400 && ra(land) > 395, `LAND at ${ra(land)} ft`);
      assert.equal(land.data!.lateral, "LAND");
      assert.ok(ra(flare) <= to && ra(flare) > from - 0.5, `FLARE at ${ra(flare)} ft`);
      assert.ok(ra(idle) <= 30 && ra(idle) > 25, `IDLE at ${ra(idle)} ft`);
      assert.ok(rollout.t >= event(events, "touchdown")!.t, "ROLL OUT on the runway");
      assert.equal(rollout.data!.ap, true, "the AP still engaged");
    });

    it("touches down softly in the touchdown zone on the centreline and rolls out to a stop on it", () => {
      const td = event(events, "touchdown")!.data!;
      assert.ok((td.sinkFpm as number) > 60 && (td.sinkFpm as number) < 360, `${td.sinkFpm} fpm`);
      assert.ok((td.distM as number) > 200 && (td.distM as number) < 600, `${td.distM} m past the threshold`);
      assert.ok(Math.abs(td.centreM as number) < 3, `${td.centreM} m off the centreline`);
      const stop = event(events, "stopped")!.data!;
      assert.ok(Math.abs(stop.centreM as number) < 3, `stopped ${stop.centreM} m off the centreline`);
    });
  });
}

describe("autoland: RETARD and the ranking", () => {
  // Down the last 45 ft at 600 fpm, the levers in CL (the A/THR at IDLE).
  const BASE = gameStartPlan({ distNm: 2, angleDeg: 0, side: "R" }).state;
  function down(autoland: boolean) {
    let a: AuralState = AURAL_INIT;
    const said: { phrase: string; raFt: number }[] = [];
    for (let ft = 45; ft > 0; ft -= 10 / 60) {
      const h = ft * FT_TO_M;
      const along = Math.max(1, (h - GAME_ILS.tch_m) / Math.tan(GAME_ILS.glidePathDeg * D2R));
      const x = GAME_ILS.thresholdX_m - along;
      const s: AircraftState = {
        ...BASE,
        x,
        z: -(h + groundElevAt(GAME_ILS, x, 0) + mainFreeHeight(P.landingGear!, BASE.theta, 0)),
        gamma: Math.asin(-600 / MS_TO_FPM / BASE.vTAS),
        thrustCmd: P.leverCl,
      };
      const out = auralStep(P, s, a, 1 / 60, GAME_ILS, undefined, autoland);
      a = out.state;
      said.push(...out.say.map((x) => ({ phrase: x.phrase, raFt: a.raFt! })));
    }
    return said;
  }

  it("in an autoland TWENTY alone, then RETARD from 10 ft; by hand TWENTY RETARD", () => {
    const auto = down(true);
    assert.ok(auto.some((x) => x.phrase === "20"));
    const retard = auto.find((x) => x.phrase === "RETARD")!;
    assert.ok(retard.raFt < 12 && retard.raFt > 8, `RETARD at ${retard.raFt} ft`);
    assert.ok(!auto.some((x) => x.phrase === "20 RETARD"));
    assert.ok(down(false).some((x) => x.phrase === "20 RETARD"));
  });

  it("an autoland is not for the Challenge's ranking", () => {
    const td = { sinkFpm: 150, distM: 400, centreM: 0, casKt: 132, vappKt: 136, pitchDeg: 4, bankDeg: 0, floatS: 6, leversIdle: true, crashed: false };
    const r: LandingRecord = { ...RECORD_INIT, t: 20, tdT: 5, peakG: 1.2, touchdown: td };
    assert.equal(rankingCheck(r).why, null);
    assert.equal(rankingCheck({ ...r, touchdown: { ...td, ap: true } }).why, "an autoland");
  });
});
