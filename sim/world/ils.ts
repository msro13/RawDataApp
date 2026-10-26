import { flightPathAngle, groundTrack } from "../aircraft/kinematics";
import type { AircraftState } from "../aircraft/state";
import { D2R, R2D } from "../units";

// Same NED frame as the integrator: x = North, y = East (metres).
export type RunwayILS = {
  thresholdX_m: number;
  thresholdY_m: number;
  runwayCourseRad: number; // inbound final approach course
  thresholdElevation_m: number;
  glidePathDeg: number; // usually 3.0
  tch_m: number; // threshold crossing height
  runwayLength_m: number; // threshold to the stop end
  locAntenna_m: number; // localizer antenna, past the threshold on the centreline
};

// The localizer antenna stands on the centreline beyond the stop end,
// usually about 300 m.
export const LOC_BEYOND_STOP_END_M = 300;

const RUNWAY_LENGTH_M = 3000;

export const defaultILS: RunwayILS = {
  thresholdX_m: 0,
  thresholdY_m: 12 * 1852, // 12 NM east of the start point
  runwayCourseRad: Math.PI / 2, // 90°
  thresholdElevation_m: 0,
  glidePathDeg: 3.0,
  tch_m: 15,
  runwayLength_m: RUNWAY_LENGTH_M,
  locAntenna_m: RUNWAY_LENGTH_M + LOC_BEYOND_STOP_END_M,
};

export function runwayFrame(ac: AircraftState, ils: RunwayILS) {
  const dx = ils.thresholdX_m - ac.x;
  const dy = ils.thresholdY_m - ac.y;

  const dirX = Math.cos(ils.runwayCourseRad);
  const dirY = Math.sin(ils.runwayCourseRad);

  const rightX = -Math.sin(ils.runwayCourseRad);
  const rightY = Math.cos(ils.runwayCourseRad);

  const along_m = dx * dirX + dy * dirY;
  const cross_m = dx * rightX + dy * rightY; // Positive = runway is to the right

  return { along_m, cross_m };
}

// Localizer: the angle off the course is measured at the antenna, and the
// course sector is set so that full scale (2 dots, the half sector) is
// ±105 m at the threshold (ICAO Annex 10: course width 210 m there, sector
// angle not more than 6°). So the needle keeps a finite, nearly linear
// sensitivity down to touchdown and along the runway. For the game's
// runway the half sector is 1.82°: one dot is 52 m at the threshold and
// 200 m at 5 NM.
const LOC_FULL_SCALE_AT_THRESHOLD_M = 105;
const LOC_MAX_HALF_SECTOR_DEG = 3;

export function locHalfSectorDeg(ils: RunwayILS): number {
  return Math.min(Math.atan2(LOC_FULL_SCALE_AT_THRESHOLD_M, ils.locAntenna_m) * R2D, LOC_MAX_HALF_SECTOR_DEG);
}

// Positive: the course is to the right.
export function locErrorDeg(ils: RunwayILS, along_m: number, cross_m: number): number {
  const fromAntenna_m = Math.max(along_m + ils.locAntenna_m, 1);
  return Math.atan2(cross_m, fromAntenna_m) * R2D;
}

// ±1 = 2 dots.
export function normLoc(locDeg: number, ils: RunwayILS): number {
  return Math.max(-1.1, Math.min(1.1, locDeg / locHalfSectorDeg(ils)));
}

// Glideslope: the glide path is a straight line from the antenna's ground
// point, abeam the touchdown zone, through the threshold crossing height,
// so the antenna is tch / tan(glide path) past the threshold (286 m for
// 15 m and 3°). Its lateral offset from the centreline is not modelled.
export function gsAntennaM(ils: RunwayILS): number {
  return ils.tch_m / Math.tan(ils.glidePathDeg * D2R);
}

// The glide path angle less the aircraft's elevation seen from the
// antenna: positive below the path (fly up, gsNorm > 0). Like the
// localizer's, its sensitivity stays finite close in: at 50 ft one dot is
// about 6 ft (the FCOM says 7 ft, PRO-NOR-SOP-18-C p.544).
export function gsErrorDeg(
  ac: AircraftState,
  ils: RunwayILS,
  along_m: number
): number {
  const acAltAgl_m = -ac.z - ils.thresholdElevation_m;
  const fromAntenna_m = Math.max(along_m + gsAntennaM(ils), 1);
  return ils.glidePathDeg - Math.atan2(acAltAgl_m, fromAntenna_m) * R2D;
}

export function normGs(gsDeg: number): number {
  return Math.max(-1.1, Math.min(1.1, gsDeg / 0.7));
}

// The flight path angle over the ground, where the FPV sits.
export function flightPathAngleDeg(ac: AircraftState): number {
  return (flightPathAngle(ac) * 180) / Math.PI;
}

export function normalize180(deg: number): number {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

export function computeILSAndBird(
  ac: AircraftState,
  ils: RunwayILS,
  selectedTrackDeg: number
) {
  const { along_m, cross_m } = runwayFrame(ac, ils);
  const locDeg = locErrorDeg(ils, along_m, cross_m);
  const gsDeg = gsErrorDeg(ac, ils, along_m);
  const locNorm = normLoc(locDeg, ils);
  const gsNorm = normGs(gsDeg);
  const fpaDeg = flightPathAngleDeg(ac);

  const trackDeg = (groundTrack(ac) * 180) / Math.PI;
  const birdTrackDeg = normalize180(trackDeg - selectedTrackDeg);

  // Compute direct slant distance to runway threshold for DME
  const dme_m = Math.hypot(
    ils.thresholdX_m - ac.x,
    ils.thresholdY_m - ac.y,
    -ac.z - ils.thresholdElevation_m
  );
  const ilsDmeNm = dme_m / 1852.0;

  return {
    along_m,
    cross_m,
    locDeg,
    gsDeg,
    locNorm,
    gsNorm,
    fpaDeg,
    birdTrackDeg,
    ilsDmeNm,
    // Each signal is received in front of its antenna: the localizer down
    // the runway through the roll-out, the glideslope to the touchdown zone.
    locValid: along_m + ils.locAntenna_m > 0,
    gsValid: along_m + gsAntennaM(ils) > 0 && along_m < 15 * 1852, // to 15 NM
  };
}
