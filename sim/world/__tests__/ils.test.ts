// Tests for the ILS receivers: the localizer and glideslope deviations seen
// from their antennas, their sensitivity close in, and where each is valid.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { initialState } from "../../aircraft/integrator";
import { A320CEO_CFM56 } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { D2R, FT_TO_M, NM_TO_M, R2D } from "../../units";
import {
  LOC_BEYOND_STOP_END_M,
  computeILSAndBird,
  defaultILS,
  gsAntennaM,
  locHalfSectorDeg,
  type RunwayILS,
} from "../ils";

const near = (actual: number, expected: number, tol: number, what = "") =>
  assert.ok(Math.abs(actual - expected) <= tol, `${what} ${actual} vs ${expected} (±${tol})`);

const S0 = initialState(A320CEO_CFM56);

// The aircraft alongM before the threshold (negative: past it), crossM
// left of the centreline seen inbound (the course to its right), heightM
// above the threshold.
function at(alongM: number, crossM: number, heightM: number, ils: RunwayILS = defaultILS): AircraftState {
  const c = ils.runwayCourseRad;
  return {
    ...S0,
    x: ils.thresholdX_m - (alongM * Math.cos(c) - crossM * Math.sin(c)),
    y: ils.thresholdY_m - (alongM * Math.sin(c) + crossM * Math.cos(c)),
    z: -(ils.thresholdElevation_m + heightM),
  };
}
const ilsAt = (s: AircraftState, ils: RunwayILS = defaultILS) => computeILSAndBird(s, ils, ils.runwayCourseRad * R2D);
const locDots = (s: AircraftState, ils: RunwayILS = defaultILS) => ilsAt(s, ils).locNorm * 2;
const gsDots = (s: AircraftState) => ilsAt(s).gsNorm * 2;
// The glide path's height alongM before the threshold.
const pathM = (alongM: number) => Math.tan(defaultILS.glidePathDeg * D2R) * alongM + defaultILS.tch_m;
// Metres off the centreline for one dot, alongM before the threshold.
const locMetresPerDot = (alongM: number) => 1 / locDots(at(alongM, 1, pathM(Math.max(alongM, 0))));

describe("ILS localizer", () => {
  it("the antenna stands 300 m beyond the stop end of the game's 3,000 m runway", () => {
    assert.equal(defaultILS.runwayLength_m, 3000);
    assert.equal(defaultILS.locAntenna_m, defaultILS.runwayLength_m + LOC_BEYOND_STOP_END_M);
    near(locHalfSectorDeg(defaultILS), 1.822, 0.001, "half sector");
  });

  it("full scale is ±105 m at the threshold: the course width of 210 m", () => {
    near(locDots(at(0, 105, 15)), 2, 1e-9, "105 m left");
    near(locDots(at(0, -105, 15)), -2, 1e-9, "105 m right");
    near(locMetresPerDot(0), 52.5, 0.05, "one dot");
  });

  it("nearly linear: ten times the offset, ten times the dots", () => {
    for (const along of [0, 2 * NM_TO_M, 10 * NM_TO_M]) {
      const ratio = locDots(at(along, 100, 30)) / locDots(at(along, 10, 30));
      near(ratio, 10, 0.01, `${along} m out`);
    }
  });

  it("close in a dot stays tens of metres, where from the threshold it shrank to nothing", () => {
    // 300 m out the threshold apex made half a dot 3.3 m.
    near(locMetresPerDot(300) / 2, 28.6, 0.1, "half a dot 300 m out");
    near(locMetresPerDot(-1000), 36.6, 0.1, "one dot 1,000 m down the runway");
    near(locMetresPerDot(5 * NM_TO_M), 200, 1, "one dot at 5 NM");
  });

  it("valid in front of the antenna: on the approach, over the threshold, down the runway", () => {
    for (const along of [15 * NM_TO_M, 300, 0, -500, -defaultILS.runwayLength_m]) {
      assert.equal(ilsAt(at(along, 0, 0)).locValid, true, `${along} m`);
    }
    assert.equal(ilsAt(at(-defaultILS.locAntenna_m - 1, 0, 0)).locValid, false, "past the antenna");
  });

  it("a short runway: the sector angle is held to 6°", () => {
    const short: RunwayILS = { ...defaultILS, runwayLength_m: 1000, locAntenna_m: 1000 + LOC_BEYOND_STOP_END_M };
    near(locHalfSectorDeg(short), 3, 1e-12, "half sector");
    near(locDots(at(0, 1300 * Math.tan(3 * D2R), 15, short), short), 2, 1e-9, "full scale at the threshold");
  });
});

describe("ILS glideslope", () => {
  it("the path crosses the threshold at the TCH and meets the ground at the antenna, 286 m past it", () => {
    near(gsAntennaM(defaultILS), 286.2, 0.1, "antenna");
    for (const along of [5 * NM_TO_M, 1000, 0, -200]) near(gsDots(at(along, 0, pathM(along))), 0, 1e-9, `${along} m`);
    assert.ok(gsDots(at(2 * NM_TO_M, 0, pathM(2 * NM_TO_M) - 10)) > 0, "fly up below the path");
  });

  it("close in a dot is feet: about 6 ft at 50 ft (FCOM: 7 ft)", () => {
    // From the threshold, it was a tenth of a foot.
    const along = 50 * FT_TO_M / Math.tan(defaultILS.glidePathDeg * D2R) - gsAntennaM(defaultILS);
    const ftPerDot = 1 / gsDots(at(along, 0, 50 * FT_TO_M - 1 * FT_TO_M));
    assert.ok(ftPerDot > 5 && ftPerDot < 7.5, `${ftPerDot.toFixed(2)} ft`);
  });

  it("valid from 15 NM down to the antenna, abeam the touchdown zone", () => {
    for (const along of [14.9 * NM_TO_M, 1000, 0, -280]) assert.equal(ilsAt(at(along, 0, 10)).gsValid, true, `${along} m`);
    for (const along of [15.1 * NM_TO_M, -290]) assert.equal(ilsAt(at(along, 0, 10)).gsValid, false, `${along} m`);
  });
});
