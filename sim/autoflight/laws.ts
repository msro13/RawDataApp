// Guidance laws. The vertical modes produce a flight-path target, the lateral
// modes a bank target; the inner loops turn them into the load-factor and
// roll-rate orders the normal law takes from the autopilot. The A/THR speed
// law produces a thrust demand. Gains are estimates tuned against the
// headless tests (sim/autoflight/__tests__).
import { thrustRatings } from "../aircraft/engines";
import type { AircraftProfile } from "../aircraft/profile";
import type { AircraftState } from "../aircraft/state";
import { D2R, FT_TO_M, MS_TO_KT, PHYS, R2D } from "../units";
import { isa } from "../world/atmosphere";
import { gsErrorDeg, locErrorDeg, locHalfSectorDeg, runwayFrame, type RunwayILS } from "../world/ils";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const wrap180 = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

const G = PHYS.g;

// Flight path: γ converges with this rate, within ±maxG of load factor
// change: 0.1 g for passenger comfort, more for the speed modes (a thrust
// change needs a quick pitch change) and SRS's rotation.
const K_GAMMA = 0.6; // 1/s
export const MAX_G = 0.1;
export const MAX_G_SPEED = 0.15;
export const MAX_G_SRS = 0.25;
// Speed on elevator: the speed error sets the acceleration to fly, at most
// 1 kt/s, so an acceleration still climbs.
const K_SPEED = 0.06; // 1/s
const MAX_SPEED_RATE = 1; // kt/s
// Altitude: capture is an exponential approach; hold corrects gently.
export const K_CAPTURE = 1 / 12; // 1/s
const K_ALT_HOLD = 1 / 10; // 1/s
const ALT_HOLD_MAX_FPM = 1000;
// Lateral: heading error closes with this time constant, within the AP bank
// and roll-rate limits.
const TAU_HDG = 6; // s
const TAU_LOC = 5; // s
export const MAX_BANK = 25 * D2R;
const K_ROLL = 1; // 1/s
const MAX_ROLL_RATE = 5 * D2R; // rad/s
// Localizer: intercept angle per metre off the centreline, and the largest.
export const K_LOC = 0.05; // °/m
export const MAX_INTERCEPT = 30; // °
// Glideslope: vertical speed per metre below the beam.
const K_GS = 0.1; // 1/s
// A/THR: the speed error sets the acceleration to reach, within limits.
const TAU_ATHR = 6; // s
const MAX_ATHR_ACCEL = 0.5; // m/s²

// Load factor that turns the flight path toward γ target. Bank is
// compensated as in the normal law.
export function nzForPath(s: AircraftState, gammaT: number, maxG = MAX_G): number {
  const v = Math.max(s.vTAS, 30);
  const maxRate = (maxG * G) / v;
  const rate = clamp(K_GAMMA * (gammaT - s.gamma), -maxRate, maxRate);
  return ((v * rate) / G + Math.cos(s.gamma)) / Math.cos(s.phi);
}

export const gammaForVs = (s: AircraftState, vsFpm: number) =>
  Math.asin(clamp((vsFpm / 60) * FT_TO_M / Math.max(s.vTAS, 30), -0.5, 0.5));

// Speed on elevator: flies the path that brings the speed trend to
// K_SPEED·(target − speed). Climbing more is how it slows down.
export function gammaForSpeed(
  s: AircraftState,
  casKt: number,
  casRateKtS: number,
  targetKt: number
): number {
  const tasPerCas = s.vTAS / Math.max(casKt / MS_TO_KT, 1);
  const wantedRate = clamp(K_SPEED * (targetKt - casKt), -MAX_SPEED_RATE, MAX_SPEED_RATE);
  return s.gamma + ((casRateKtS - wantedRate) / MS_TO_KT) * tasPerCas / G;
}

// ALT*: vertical speed of the exponential capture, and the height band in
// which a vertical speed starts it.
export const captureVsFpm = (errFt: number) => -K_CAPTURE * errFt * 60;
export const captureBandFt = (vsFpm: number) => Math.abs(vsFpm) / 60 / K_CAPTURE;

export const altHoldVsFpm = (errFt: number) =>
  clamp(-K_ALT_HOLD * errFt * 60, -ALT_HOLD_MAX_FPM, ALT_HOLD_MAX_FPM);

// Bank that turns the track toward a target (no wind: track = heading).
export function bankForTrack(s: AircraftState, trackDeg: number, tau = TAU_HDG): number {
  const err = wrap180(trackDeg - s.psi * R2D) * D2R;
  const phi = Math.atan((Math.max(s.vTAS, 30) * err) / (G * tau));
  return clamp(phi, -MAX_BANK, MAX_BANK);
}

export const rollRateForBank = (s: AircraftState, bankT: number) =>
  clamp(K_ROLL * (bankT - s.phi), -MAX_ROLL_RATE, MAX_ROLL_RATE);

// Localizer and glideslope geometry. The deviations are the receivers'
// (sim/world/ils.ts), seen from the antennas, as the PFD shows them.
export type IlsGeometry = {
  crossM: number; // centreline to the right of the aircraft: positive
  alongM: number; // distance to the threshold along the course
  locDeg: number; // course to the right: positive
  locDots: number;
  courseDeg: number;
  heightErrM: number; // glide path above the aircraft: positive
  gsDeg: number; // glide path above the aircraft: positive
};

export function ilsGeometry(s: AircraftState, ils: RunwayILS): IlsGeometry {
  const { along_m, cross_m } = runwayFrame(s, ils);
  const desiredM =
    ils.thresholdElevation_m + Math.tan(ils.glidePathDeg * D2R) * Math.max(along_m, 0) + ils.tch_m;
  const heightErrM = desiredM - -s.z;
  const locDeg = locErrorDeg(ils, along_m, cross_m);
  return {
    crossM: cross_m,
    alongM: along_m,
    locDeg,
    locDots: (2 * locDeg) / locHalfSectorDeg(ils),
    courseDeg: ils.runwayCourseRad * R2D,
    heightErrM,
    gsDeg: gsErrorDeg(s, ils, along_m),
  };
}

// LOC: track toward the centreline, at no more than MAX_INTERCEPT.
export const locTrackDeg = (g: IlsGeometry) =>
  g.courseDeg + clamp(K_LOC * g.crossM, -MAX_INTERCEPT, MAX_INTERCEPT);

export const bankForLoc = (s: AircraftState, g: IlsGeometry) =>
  bankForTrack(s, locTrackDeg(g), TAU_LOC);

// G/S: the beam's path plus a correction toward it.
export function gammaForGlideslope(s: AircraftState, g: IlsGeometry, glidePathDeg: number): number {
  const v = Math.max(s.vTAS, 30);
  const vs = -v * Math.cos(s.gamma) * Math.tan(glidePathDeg * D2R) + K_GS * g.heightErrM;
  return Math.asin(clamp(vs / v, -0.5, 0.5));
}

// A/THR SPEED/MACH: the thrust (fraction of TOGA) that gives the wanted
// acceleration, from the thrust and acceleration now.
export function athrForSpeed(
  p: AircraftProfile,
  s: AircraftState,
  casKt: number,
  targetKt: number
): number {
  const r = thrustRatings(p, s.vTAS, isa(-s.z).rho);
  const tasPerCas = s.vTAS / Math.max(casKt / MS_TO_KT, 1);
  const errMs = ((targetKt - casKt) / MS_TO_KT) * tasPerCas;
  const wanted = clamp(errMs / TAU_ATHR, -MAX_ATHR_ACCEL, MAX_ATHR_ACCEL);
  return clamp(s.thrustPct + (s.mass * (wanted - s.vDot)) / r.toga, 0, 1);
}
