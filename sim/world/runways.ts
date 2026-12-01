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
// (3.00°, 50 ft), as the Maldives AIP gives them (VRMM AD 2.19, AIP AMDT
// 1/22: GP 36 3°, RDH 50 ft). The AIP gives the ILS's ident and frequency
// and its antennas' sites (LLZ 36 IMM 109.9 MHz, 041255.1N 0733151.6E; GP
// 36 041116.6N 0733155.6E; THR 36 041106.45N 0733151.67E in AD 2.12): the
// localizer 3,354 m past the threshold on the centreline, the glide path's
// antenna 313 m past it and 121 m to the right; the glide path's origin is
// taken on the centreline where the path meets the runway (291 m past the
// threshold, for the RDH), so the receivers' glide path is the
// simulation's. The receivers' deviations (ils.ts, ilsReceiver), not the
// simulation's guidance, use them. (Two flight-planning databases give IML
// on 108.70; the AIP's are used.)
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
  ident: "IMM",
  freqMhz: 109.9,
  llzAlongM: 3354,
};

// The approach minimum as entered on the MCDU's PERF APPR page: a CAT I
// ILS's DA in the BARO field (an altitude), a CAT II or III's DH in the
// RADIO field (a radio height) (FCTM NO-120 p.171; FCOM PRO-SUP-34 p.905:
// the FMA shows "BARO XXXX" or "RADIO XXX").
export type Minima = { ref: "BARO" | "RADIO"; ft: number };
// The game's ILS is CAT I (the AIP's LLZ 36): its DA, 200 ft above the
// threshold (decided 1 Dec 2026, the user: the FCOM strictly, in place of
// a 200 ft radio DH).
export const GAME_MINIMA: Minima = { ref: "BARO", ft: Math.round(THRESHOLD_ELEV_M / FT) + 200 };
// The minimum's height above the threshold, as the debrief compares it
// with the cloud's base and the radio height.
export const minimaHeightFt = (m: Minima, ils: RunwayILS) =>
  m.ref === "BARO" ? m.ft - ils.thresholdElevation_m / FT : m.ft;

// The runway as the crew name it, the far end's, and the length from the
// threshold to the far end (3,396 m less 36's 290 m displaced).
export const MALE_36_ID = "36";
export const MALE_18_ID = "18";
export const MALE_36_LDA_M = 3106;

// The flight game's runway.
export const GAME_ILS = MALE_36;
export const GAME_RUNWAY_ID = MALE_36_ID;
export const GAME_RUNWAY_ENDS: [string, string] = [MALE_36_ID, MALE_18_ID];
