// The ILS as the PFD and the ND show it (components/flightgame/pfd/
// lsDisplay.ts): as the simulation's beyond 0.5 NM, and steady on down to
// the ground below 200 ft (30 Nov 2026, the user).
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { LOC_RUNWAY_M, LS_STEADY_M, lsDisplay } from "../flightgame/pfd/lsDisplay";
import { landingGameStart } from "../../sim/game/landing";
import type { AircraftState } from "../../sim/aircraft/state";
import { computeILSAndBird } from "../../sim/world/ils";
import { GAME_ILS } from "../../sim/world/runways";

const ILS = GAME_ILS;
const TAN = Math.tan((ILS.glidePathDeg * Math.PI) / 180);
const c = Math.cos(ILS.runwayCourseRad);
const e = Math.sin(ILS.runwayCourseRad);

// The aircraft `along` m before the threshold (negative: past it), `right`
// m right of the centreline, `aboveM` over the threshold's height.
function at(along: number, aboveM: number, right = 0, onGround = false): AircraftState {
  const s = landingGameStart();
  return {
    ...s,
    x: ILS.thresholdX_m - along * c - right * e,
    y: ILS.thresholdY_m - along * e + right * c,
    z: -(ILS.thresholdElevation_m + aboveM),
    onGround,
  };
}
const onPath = (along: number) => TAN * along + ILS.tch_m;

describe("the ILS on the displays", () => {
  it("is the simulation's beyond 0.5 NM", () => {
    for (const [along, dz, right] of [
      [5 * 1852, 20, 60],
      [2 * 1852, -15, -40],
      [LS_STEADY_M + 1, 8, 10],
    ]) {
      const s = at(along, onPath(along) + dz, right);
      const sim = computeILSAndBird(s, ILS, 0);
      const shown = lsDisplay(s, ILS);
      assert.ok(Math.abs(shown.locNorm - sim.locNorm) < 1e-9, `loc at ${along} m`);
      assert.ok(Math.abs(shown.gsNorm - sim.gsNorm) < 1e-9, `gs at ${along} m`);
      assert.equal(shown.locValid, sim.locValid);
      assert.equal(shown.gsValid, sim.gsValid);
    }
  });

  it("keeps both below 200 ft, centred on the path, and steady off it", () => {
    for (const along of [800, 400, 150, 0]) {
      const s = at(along, onPath(along));
      const shown = lsDisplay(s, ILS);
      assert.equal(shown.gsValid, true, `glideslope at ${along} m`);
      assert.equal(shown.locValid, true, `localizer at ${along} m`);
      assert.ok(Math.abs(shown.gsNorm) < 1e-9 && Math.abs(shown.locNorm) < 1e-9);
      // The simulation had given the glideslope up here.
      assert.equal(computeILSAndBird(s, ILS, 0).gsValid, false);
    }
    // 3 m low and 5 m right, 300 m out: a fraction of the scale, not its end.
    const off = lsDisplay(at(300, onPath(300) - 3, 5), ILS);
    assert.ok(off.gsNorm > 0.1 && off.gsNorm < 0.5, `glideslope ${off.gsNorm}`);
    assert.ok(off.locNorm < -0.05 && off.locNorm > -0.3, `localizer ${off.locNorm}`);
  });

  it("gives the glideslope up on the ground, the localizer past the runway's end", () => {
    // Past the threshold, still flying above the path's end: shown.
    assert.equal(lsDisplay(at(-100, 12), ILS).gsValid, true);
    // On the runway: no glideslope; the localizer for the rollout.
    const rolling = lsDisplay(at(-900, 0, 3, true), ILS);
    assert.equal(rolling.gsValid, false);
    assert.equal(rolling.locValid, true);
    assert.equal(lsDisplay(at(-LOC_RUNWAY_M - 10, 0, 0, true), ILS).locValid, false);
  });
});
