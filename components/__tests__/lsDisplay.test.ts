// The ILS as the PFD and the ND show it (components/flightgame/pfd/
// lsDisplay.ts, sim/world/ils.ts's ilsReceiver): measured from the
// localizer's and the glide path's antennas (the Maldives AIP's sites for
// VRMM 36, the game's 35), with the aircraft's sensitivity, down to the ground (30 Nov and
// 1 Dec 2026, the user).
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { lsDisplay } from "../flightgame/pfd/lsDisplay";
import { landingGameStart } from "../../sim/game/landing";
import type { AircraftState } from "../../sim/aircraft/state";
import { GS_DOT_DEG, ilsReceiver, LOC_FULL_SCALE_AT_THR_M } from "../../sim/world/ils";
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
  it("the AIP's ILS: IMM on 109.9 MHz, the localizer 3,354 m past the threshold", () => {
    assert.equal(ILS.ident, "IMM");
    assert.equal(ILS.freqMhz, 109.9);
    assert.equal(ILS.llzAlongM, 3354);
  });

  it("centred on the path from 10 NM to the threshold, the RDH 50 ft", () => {
    for (const along of [10 * 1852, 5 * 1852, 1852, 400, 0]) {
      const rx = ilsReceiver(at(along, onPath(along)), ILS);
      assert.ok(Math.abs(rx.locDots) < 1e-9, `loc at ${along} m`);
      assert.ok(Math.abs(rx.gsDots) < 1e-9, `gs ${rx.gsDots.toFixed(3)} at ${along} m`);
      assert.ok(rx.locValid && rx.gsValid);
    }
  });

  it("the FCOM's glideslope: at 50 ft, one dot below is 7 ft below (PRO-NOR-SOP-18-C p.544)", () => {
    const rx = ilsReceiver(at(0, onPath(0) - 7 * 0.3048), ILS);
    assert.ok(Math.abs(rx.gsDots - 1) < 0.1, `${rx.gsDots.toFixed(2)} dots`);
    assert.equal(GS_DOT_DEG, 0.4);
  });

  it("the localizer's full scale (2 dots) 106.9 m off the centreline at the threshold", () => {
    // Right of the centreline: the runway to the left, negative.
    const rx = ilsReceiver(at(0, onPath(0), LOC_FULL_SCALE_AT_THR_M), ILS);
    assert.ok(Math.abs(rx.locDots + 2) < 0.01, `${rx.locDots.toFixed(3)} dots`);
    // The same angle from the antenna 10 km out.
    const far = ilsReceiver(at(10_000, onPath(10_000), (LOC_FULL_SCALE_AT_THR_M * (10_000 + 3354)) / 3354), ILS);
    assert.ok(Math.abs(far.locDots + 2) < 0.01);
  });

  it("on the displays: two dots is the scale's end, a little more stops the index", () => {
    const s = at(1852, onPath(1852) - 30, 40);
    const rx = ilsReceiver(s, ILS);
    const shown = lsDisplay(s, ILS);
    assert.ok(Math.abs(shown.gsNorm - Math.min(1.1, rx.gsDots / 2)) < 1e-9);
    assert.ok(Math.abs(shown.locNorm - Math.max(-1.1, rx.locDots / 2)) < 1e-9);
    assert.equal(lsDisplay(at(1852, onPath(1852) - 200), ILS).gsNorm, 1.1);
  });

  it("the glideslope until the wheels are on the ground, the localizer to its antenna", () => {
    assert.equal(lsDisplay(at(-100, 12), ILS).gsValid, true, "flying past the threshold");
    const rolling = lsDisplay(at(-900, 0, 3, true), ILS);
    assert.equal(rolling.gsValid, false);
    assert.equal(rolling.locValid, true);
    assert.equal(lsDisplay(at(-3400, 0, 0, true), ILS).locValid, false, "past the antenna");
  });
});
