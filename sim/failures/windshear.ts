// Windshear detection (FCOM DSC-22_40-40, DSC-34-60-30;
// docs/extracts/systems/windshear.md).
//
// Reactive, the FAC: from 1,300 to 50 ft RA on the approach with at least
// CONF 1 selected, a red WINDSHEAR on the PFDs for at least 15 s and the
// voice saying WINDSHEAR three times. The FAC compares a predicted energy
// level, expressed as an angle of attack, with a threshold; neither is
// printed. The game uses the F-factor of the FAA's reactive windshear
// standard (TSO-C117a) in its place (estimate): F = (dWx/dt)/g − w/V, the
// rate the tailwind grows over g less the vertical wind over the airspeed,
// the energy the shear takes away; averaged over a few seconds, above
// F_ALERT it warns. Run only in a windshear failure: a gust can reach the
// threshold for a moment, and a normal approach must not hear it.
//
// Predictive, the weather radar: it scans 5 NM ahead below 2,300 ft RA.
// The alert areas are figures the transcription lacks, so the game's are
// estimates: below 1,500 ft, a red W/S AHEAD (warning) when the shear's
// edge is within 1.5 NM ahead and across the track, amber (caution) within
// 3 NM; warnings become cautions under 370 ft, and all are inhibited below
// 50 ft (DSC-34-60-30). The level also depends on the shear's severity
// (PRO-ABN-80 p.408): a light microburst gives the caution at most. The
// ND shows the windshear's icon below 1,500 ft whenever the radar has it
// within its 5 NM scan (DSC-34-60-30, DSC-31-45), with or without an alert.
import { NM_TO_M, PHYS } from "../units";
import { microburstAhead, type Microburst } from "../world/microburst";
import type { WsAhead } from "./types";

export const REACTIVE_TOP_FT = 1300;
export const REACTIVE_BOTTOM_FT = 50;
export const WINDSHEAR_FLAG_MIN_S = 15;
export const F_ALERT = 0.13; // estimate (TSO-C117a: from about 0.105 to 0.13)
export const F_CLEAR = 0.03; // below it the shear is over (estimate)
// Averaged over a few seconds (TSO-C117a averages the F-factor over about
// a kilometre of flight): a gust of 10 kt over 2 s would otherwise read
// as a shear (estimate).
const WX_TAU_S = 0.5; // the tailwind's filter
const RATE_TAU_S = 1.5; // its rate's
const F_TAU_S = 3; // the F-factor's
const MIN_TAS_MS = 30;

export const PWS_ON_FT = 2300;
export const PWS_ALERT_FT = 1500;
export const PWS_DOWNGRADE_FT = 370;
export const PWS_INHIBIT_FT = 50;
export const PWS_WARNING_NM = 1.5;
export const PWS_CAUTION_NM = 3;
export const PWS_HALF_WIDTH_NM = 0.25; // across the track, beyond the shear's edge
export const PWS_SCAN_NM = 5;
// Below this strength (λ, 1/s) a microburst gives the caution at most
// (estimate: between the light and the severe drill's).
export const PWS_WARNING_LAMBDA = 0.1;

export type WindshearDetect = {
  wx: number | null; // the tailwind along the heading, filtered, m/s
  wxRate: number; // its rate, m/s²
  f: number; // the F-factor, filtered
  flagSince: number | null; // when the red WINDSHEAR came on (null: off)
  pws: WsAhead | null;
};

export const DETECT_INIT: WindshearDetect = { wx: null, wxRate: 0, f: 0, flagSince: null, pws: null };

const lag = (v: number, target: number, tau: number, dt: number) => v + (target - v) * (1 - Math.exp(-dt / tau));

// What the aircraft gives the detection at a step.
export type DetectInput = {
  t: number; // s
  dt: number;
  airborne: boolean;
  raFt: number;
  flapsLever: number;
  tasMs: number;
  headingRad: number;
  trackRad: number;
  x: number;
  y: number;
  windN: number;
  windE: number;
  windU: number; // up +
};

export type DetectOut = {
  state: WindshearDetect;
  windshear: boolean; // the red WINDSHEAR on the PFD
  windshearOnset: boolean; // it came on at this step: the voice, three times
  pws: WsAhead | null;
  pwsOnset: WsAhead | null; // a new or stronger predictive alert: its voice
  pwsIcon: boolean; // the windshear on the ND
};

// The F-factor's step (also outside the reactive window, so it is settled
// when the aircraft comes into it).
function fFactor(d: WindshearDetect, i: DetectInput): Pick<WindshearDetect, "wx" | "wxRate" | "f"> {
  const wxRaw = i.windN * Math.cos(i.headingRad) + i.windE * Math.sin(i.headingRad);
  if (d.wx === null) return { wx: wxRaw, wxRate: 0, f: 0 };
  const wx = lag(d.wx, wxRaw, WX_TAU_S, i.dt);
  const wxRate = lag(d.wxRate, (wx - d.wx) / i.dt, RATE_TAU_S, i.dt);
  const fRaw = wxRate / PHYS.g - i.windU / Math.max(i.tasMs, MIN_TAS_MS);
  return { wx, wxRate, f: lag(d.f, fRaw, F_TAU_S, i.dt) };
}

// The predictive system's alert for the microburst ahead, if any.
export function pwsAlert(
  mb: Microburst,
  i: Pick<DetectInput, "airborne" | "raFt" | "x" | "y" | "trackRad">
): WsAhead | null {
  if (!i.airborne || i.raFt > PWS_ALERT_FT || i.raFt < PWS_INHIBIT_FT) return null;
  const { aheadM, acrossM } = microburstAhead(mb, i.x, i.y, i.trackRad);
  const edgeNm = (aheadM - mb.radiusM) / NM_TO_M;
  const offNm = (Math.abs(acrossM) - mb.radiusM) / NM_TO_M;
  if (aheadM <= 0 || offNm > PWS_HALF_WIDTH_NM) return null;
  const severe = mb.lambda >= PWS_WARNING_LAMBDA;
  if (edgeNm <= PWS_WARNING_NM) return severe && i.raFt >= PWS_DOWNGRADE_FT ? "RED" : "AMBER";
  if (edgeNm <= PWS_CAUTION_NM) return "AMBER";
  return null;
}

// The radar has the shear in its scan: the ND's icon (below 1,500 ft).
export function pwsSees(
  mb: Microburst,
  i: Pick<DetectInput, "airborne" | "raFt" | "x" | "y" | "trackRad">
): boolean {
  if (!i.airborne || i.raFt > PWS_ALERT_FT || i.raFt < PWS_INHIBIT_FT) return false;
  const { aheadM, acrossM } = microburstAhead(mb, i.x, i.y, i.trackRad);
  const edgeNm = (aheadM - mb.radiusM) / NM_TO_M;
  const offNm = (Math.abs(acrossM) - mb.radiusM) / NM_TO_M;
  return aheadM > 0 && offNm <= PWS_HALF_WIDTH_NM && edgeNm <= PWS_SCAN_NM;
}

// Where the ND draws the windshear: its true bearing and distance from the
// aircraft at (x, y) (NED metres), and its radius.
export function pwsPlot(mb: Microburst, x: number, y: number): { brgDeg: number; distNm: number; radiusNm: number } {
  const n = mb.x - x;
  const e = mb.y - y;
  const deg = (Math.atan2(e, n) * 180) / Math.PI;
  return { brgDeg: (deg + 360) % 360, distNm: Math.hypot(n, e) / NM_TO_M, radiusNm: mb.radiusM / NM_TO_M };
}

export function detectStep(d: WindshearDetect, i: DetectInput, mb: Microburst, predictive: boolean): DetectOut {
  const f = fFactor(d, i);
  const inWindow = i.airborne && i.raFt <= REACTIVE_TOP_FT && i.raFt >= REACTIVE_BOTTOM_FT && i.flapsLever >= 1;
  const hazard = inWindow && f.f >= F_ALERT;
  let flagSince = d.flagSince;
  let onset = false;
  if (hazard && flagSince === null) {
    flagSince = i.t;
    onset = true;
  } else if (flagSince !== null && !hazard && i.t - flagSince >= WINDSHEAR_FLAG_MIN_S) {
    flagSince = null;
  }
  const pws = predictive ? pwsAlert(mb, i) : null;
  const stronger = pws !== null && pws !== d.pws && (d.pws === null || pws === "RED");
  return {
    state: { ...f, flagSince, pws },
    windshear: flagSince !== null,
    windshearOnset: onset,
    pws,
    pwsOnset: stronger ? pws : null,
    pwsIcon: predictive && pwsSees(mb, i),
  };
}
