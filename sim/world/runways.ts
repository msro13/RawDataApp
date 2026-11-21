// The flight game's runway: Malé's Velana (VRMM), runway 36 (decided 21 Nov
// 2026, the user: Malé in Gatwick's place, as in their pictures, landing
// north over the sea; Gatwick's 26L from 20 Nov). The A350 and its
// scenarios keep the default runway (ils.ts's defaultILS), so their output
// stays bit for bit the same.
//
// The frame: the threshold at the origin, x north and y east of it (the
// integrator's NED frame), as the terrain's grids are baked (x east, y
// north there: scripts/terrain/bake.py, from OurAirports' runway ends:
// 3,396 m on 179.94/359.94 true, 36's threshold displaced 952 ft, 5 ft high).
// The glide path and the threshold crossing height are the usual ILS's
// (3.00°, 50 ft): Malé's charts are not among the extracts.
import type { RunwayILS } from "./ils";
import { gridTerrain } from "./terrain";
import { VRMM_TERRAIN } from "./vrmmTerrain.data";

const FT = 0.3048;

const THRESHOLD_ELEV_M = 5 * FT;
const vrmm = gridTerrain(VRMM_TERRAIN, 0); // beyond the grids: the sea

export const MALE_36: RunwayILS = {
  thresholdX_m: 0,
  thresholdY_m: 0,
  runwayCourseRad: (359.94 * Math.PI) / 180,
  thresholdElevation_m: THRESHOLD_ELEV_M,
  glidePathDeg: 3.0,
  tch_m: 50 * FT,
  ground: (northM, eastM) => vrmm(eastM, northM),
};

// The runway as the crew name it, the far end's, and the length from the
// threshold to the far end (3,396 m less 36's 290 m displaced).
export const MALE_36_ID = "36";
export const MALE_18_ID = "18";
export const MALE_36_LDA_M = 3106;

// The flight game's runway.
export const GAME_ILS = MALE_36;
export const GAME_RUNWAY_ID = MALE_36_ID;
export const GAME_RUNWAY_ENDS: [string, string] = [MALE_36_ID, MALE_18_ID];
