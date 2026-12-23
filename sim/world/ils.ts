import { flightPathAngle, groundTrack } from "../aircraft/kinematics";
import type { AircraftState } from "../aircraft/state";

// Same NED frame as the integrator: x = North, y = East (metres).
export type RunwayILS = {
  thresholdX_m: number;
  thresholdY_m: number;
  runwayCourseRad: number; // inbound final approach course
  thresholdElevation_m: number;
  glidePathDeg: number; // usually 3.0
  tch_m: number; // threshold crossing height
  // The ground's height (m above the datum) at a point north and east, where
  // the airport has terrain (runways.ts: Malé); without it the ground is
  // flat at the threshold's elevation.
  ground?: (northM: number, eastM: number) => number;
  // What the receivers know of it (displays only, not the simulation's
  // guidance): the ident and frequency the PFD shows, and where its
  // antennas stand (ilsReceiver).
  ident?: string;
  freqMhz?: number;
  // The localizer's antenna, this far past the threshold on the
  // centreline (absent: at the far end of a 3,000 m runway).
  llzAlongM?: number;
};

// The ground's height under a point: the runway's terrain, or its
// threshold's elevation where it has none.
export function groundElevAt(ils: RunwayILS, northM: number, eastM: number): number {
  return ils.ground ? ils.ground(northM, eastM) : ils.thresholdElevation_m;
}

export const defaultILS: RunwayILS = {
  thresholdX_m: 0,
  thresholdY_m: 12 * 1852, // 12 NM east of the start point
  runwayCourseRad: Math.PI / 2, // 90°
  thresholdElevation_m: 0,
  glidePathDeg: 3.0,
  tch_m: 15,
};

export function runwayFrame(ac: Pick<AircraftState, "x" | "y">, ils: RunwayILS) {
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

export function locErrorDeg(along_m: number, cross_m: number): number {
  const safeAlong = Math.max(along_m, 1);
  return (Math.atan2(cross_m, safeAlong) * 180) / Math.PI;
}

export function normLoc(locDeg: number): number {
  return Math.max(-1.1, Math.min(1.1, locDeg / 2.5));
}

// antennaUpM: the glideslope antenna's height over the CG (the deviation is
// the antenna's; 0: the CG's).
export function gsErrorDeg(
  ac: AircraftState,
  ils: RunwayILS,
  along_m: number,
  antennaUpM = 0
): number {
  const acAltAgl_m = -ac.z - ils.thresholdElevation_m + antennaUpM;
  const gpRad = (ils.glidePathDeg * Math.PI) / 180;
  const desiredAlt_m = Math.tan(gpRad) * Math.max(along_m, 0) + ils.tch_m;
  const error_m = desiredAlt_m - acAltAgl_m; // Positive if desired > current (ie glideslope is above us, fly up -> positive error -> gsNorm > 0)
  const safeAlong = Math.max(along_m, 1);
  return (Math.atan2(error_m, safeAlong) * 180) / Math.PI;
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
  selectedTrackDeg: number,
  antennaUpM = 0
) {
  const { along_m, cross_m } = runwayFrame(ac, ils);
  const locDeg = locErrorDeg(along_m, cross_m);
  const gsDeg = gsErrorDeg(ac, ils, along_m, antennaUpM);
  const locNorm = normLoc(locDeg);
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
    locValid: along_m > 0,
    gsValid: along_m > 926 && along_m < 15 * 1852, // ~0.5 NM to 15 NM
  };
}

// ---- What the aircraft's receivers show ----
//
// The deviations as the ILS receivers measure them and the PFD and the ND
// draw them (pfd/lsDisplay.ts), from the antennas' sites (the AIP's, with
// ident and frequency: sim/world/runways.ts), not from the threshold as
// the simulation's guidance measures them (ilsGeometry, computeILSAndBird):
// so they neither swing to their stops nor give up close in, and the
// glideslope goes on to the flare as the aircraft's does.
// - Localizer: the angle off the course seen from its antenna; full scale
//   (2 dots) where the course is 106.9 m off the centreline at the threshold
//   (ICAO Annex 10's displacement sensitivity: general knowledge).
// - Glideslope: the antenna's elevation seen from the glide path's origin
//   less the path's angle, 0.4° a dot (FCOM PRO-NOR-SOP-18-C p.544: at 50
//   ft, one dot below the glide slope is 7 ft below it).
export const LOC_FULL_SCALE_AT_THR_M = 106.9;
export const GS_DOT_DEG = 0.4;
const RX_GS_RANGE_M = 15 * 1852;

export type IlsReceived = { locDots: number; gsDots: number; locValid: boolean; gsValid: boolean };

// antennaUpM: the aircraft's glideslope antenna above its CG. Positive
// locDots: the runway is to the right (as locNorm); positive gsDots: the
// aircraft is below the path (as gsNorm).
export function ilsReceiver(ac: AircraftState, ils: RunwayILS, antennaUpM = 0): IlsReceived {
  const { along_m, cross_m } = runwayFrame(ac, ils);
  const tanGp = Math.tan((ils.glidePathDeg * Math.PI) / 180);
  // The glide path's origin on the centreline where the path meets the
  // runway (the threshold crossing height's), so its path is the
  // simulation's.
  const llzAlongM = ils.llzAlongM ?? 3000;
  const llzM = along_m + llzAlongM;
  const gpAlongM = ils.tch_m / tanGp;
  const locPerDotDeg = (Math.atan2(LOC_FULL_SCALE_AT_THR_M / 2, llzAlongM) * 180) / Math.PI;
  const locDots = (Math.atan2(cross_m, Math.max(llzM, 1)) * 180) / Math.PI / locPerDotDeg;
  const toGpM = Math.hypot(along_m + gpAlongM, cross_m);
  const heightM = -ac.z - ils.thresholdElevation_m + antennaUpM;
  const gsDots = ((ils.glidePathDeg - (Math.atan2(heightM, Math.max(toGpM, 1)) * 180) / Math.PI) / GS_DOT_DEG);
  return {
    locDots,
    gsDots,
    locValid: llzM > 0,
    gsValid: !ac.onGround && along_m + gpAlongM > 0 && along_m < RX_GS_RANGE_M,
  };
}
