// The flight game's runway: Gatwick's 26L (decided 20 Nov 2026, the user:
// the real Gatwick, flown in full; the plan's "Flight game world on Metal:
// Gatwick" row). The A350 and its scenarios keep the default runway
// (ils.ts's defaultILS), so their output stays bit for bit the same.
//
// The frame: the threshold at the origin, x north and y east of it (the
// integrator's NED frame), as the terrain's grids are baked (x east, y
// north there: scripts/terrain/bake.py, from OurAirports' runway ends).
// The course is true (the chart's 257° is magnetic, the variation under a
// degree east): the PFD and the FCU read 258.
import { EGKK_TERRAIN } from "./egkkTerrain.data";
import type { RunwayILS } from "./ils";
import { gridTerrain } from "./terrain";

const FT = 0.3048;

// Jeppesen 21-2 (docs/extracts/charts/egkk-approaches.md): ILS DME 26L,
// course 257° (M), glide path 3.00°, TCH 52 ft, threshold 196 ft.
const THRESHOLD_ELEV_M = 196 * FT;
const egkk = gridTerrain(EGKK_TERRAIN, THRESHOLD_ELEV_M);

export const GATWICK_26L: RunwayILS = {
  thresholdX_m: 0,
  thresholdY_m: 0,
  runwayCourseRad: (257.62 * Math.PI) / 180,
  thresholdElevation_m: THRESHOLD_ELEV_M,
  glidePathDeg: 3.0,
  tch_m: 52 * FT,
  ground: (northM, eastM) => egkk(eastM, northM),
};

// The runway as the crew name it, and its length from the threshold to the
// far end (08R's end: OurAirports, 3,320 m with 26L's 427 m displaced).
export const GATWICK_26L_ID = "26L";
export const GATWICK_26L_LDA_M = 2893;

// The flight game's runway.
export const GAME_ILS = GATWICK_26L;
export const GAME_RUNWAY_ID = GATWICK_26L_ID;
