// Engines: thrust ratings by speed and altitude, the thrust lever detents,
// FLEX, approach idle, reverse, and the spool dynamics.
import { MS_TO_KT, PHYS } from "../units";
import type { AircraftProfile } from "./profile";
import type { AircraftState } from "./state";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const moveToward = (v: number, target: number, maxDelta: number) =>
  v + clamp(target - v, -maxDelta, maxDelta);

// A lever this close to a detent is in it.
export const DETENT = 0.02;

// Total thrust (N) available at the current speed and altitude for each
// rating: TOGA, FLX/MCT and CL (max climb).
export function thrustRatings(p: AircraftProfile, vTAS: number, rho: number) {
  const vKt = Math.min(vTAS * MS_TO_KT, p.togaLapseVmaxKt);
  const sigmaLapse = Math.pow(rho / PHYS.rho0, p.sigmaExp);
  const toga =
    p.thrustStatic *
    (1 - p.togaLapseA * vKt + p.togaLapseB * vKt * vKt) *
    sigmaLapse;
  const mct = p.mctFrac * toga;
  const clb = Math.min(
    mct,
    Math.max(p.clbFrac * p.thrustStatic * sigmaLapse, p.clbFracOfToga * toga)
  );
  return { toga, mct, clb };
}

export type Ratings = ReturnType<typeof thrustRatings>;

// Piecewise-linear interpolation over increasing xs, held at the ends.
function interp(x: number, xs: readonly number[], ys: readonly number[]): number {
  if (x <= xs[0]) return ys[0];
  for (let k = 1; k < xs.length; k++) {
    if (x <= xs[k]) {
      return ys[k - 1] + ((x - xs[k - 1]) / (xs[k] - xs[k - 1])) * (ys[k] - ys[k - 1]);
    }
  }
  return ys[ys.length - 1];
}

// Spool state that gives thrust T, without the idle floor.
const n1OfThrust = (p: AircraftProfile, T: number, r: Ratings) =>
  0.2 + 0.8 * Math.pow(clamp(T / r.toga, 0, 1), 1 / p.n1Exp);

// Lever positions of IDLE, CL, FLX/MCT and TOGA, and the N1 of each.
function n1Stations(p: AircraftProfile, r: Ratings) {
  return {
    levers: [0, p.leverCl, p.leverMct, 1],
    n1: [p.n1Idle, n1OfThrust(p, r.clb, r), n1OfThrust(p, r.mct, r), 1],
  };
}

// Manual thrust. The lever sets thrust linearly between the detent ratings,
// or with the n1 law sets N1 linearly between them.
export function leverThrust(p: AircraftProfile, lever: number, r: Ratings): number {
  if (p.leverLaw === "n1") {
    const st = n1Stations(p, r);
    return thrustFraction(p, interp(lever, st.levers, st.n1)) * r.toga;
  }
  if (lever <= p.leverCl) return (lever / p.leverCl) * r.clb;
  if (lever <= p.leverMct)
    return r.clb + ((lever - p.leverCl) / (p.leverMct - p.leverCl)) * (r.mct - r.clb);
  return r.mct + ((lever - p.leverMct) / (1 - p.leverMct)) * (r.toga - r.mct);
}

export function leverForThrust(p: AircraftProfile, T: number, r: Ratings): number {
  if (p.leverLaw === "n1") {
    const st = n1Stations(p, r);
    return interp(n1OfThrust(p, T, r), st.n1, st.levers);
  }
  if (T <= r.clb) return (T / r.clb) * p.leverCl;
  if (T <= r.mct)
    return p.leverCl + ((T - r.clb) / (r.mct - r.clb)) * (p.leverMct - p.leverCl);
  return p.leverMct + ((T - r.mct) / (r.toga - r.mct)) * (1 - p.leverMct);
}

// Spool state → fraction of TOGA thrust, and back.
export const thrustFraction = (p: AircraftProfile, n1: number) =>
  Math.pow(Math.max(0, n1 - 0.2) / 0.8, p.n1Exp);
export const n1ForFraction = (p: AircraftProfile, f: number, idle = p.n1Idle) =>
  Math.max(idle, 0.2 + 0.8 * Math.pow(clamp(f, 0, 1), 1 / p.n1Exp));

// Idle the FADEC holds: approach idle in flight with the slats out.
export const idleFor = (p: AircraftProfile, airborne: boolean, confPos: number) =>
  airborne && confPos > 0 && p.n1IdleApproach !== undefined
    ? p.n1IdleApproach
    : p.n1Idle;

export type EngineDemand = {
  lever: number; // −1..1: 0 IDLE, 1 TOGA, negative = reverse
  idle: number; // spool floor
  flexFrac: number; // FLX thrust / TOGA in the FLX/MCT detent; 0 = MCT
  reverser: number; // reverser position, 0 stowed … 1 deployed
  athr?: number; // autothrust demand, fraction of TOGA (the lever sets the maximum)
};

// The lever sets a thrust target; N1 spools toward it at a rate-limited,
// N1-dependent rate (slow at low N1, then a surge). Reverse: idle while the
// reverser doors move, then up to MAX REV with the lever.
export function engines(
  p: AircraftProfile,
  s: AircraftState,
  d: EngineDemand,
  vTAS: number,
  rho: number,
  dt: number
) {
  const r = thrustRatings(p, vTAS, rho);
  let target: number;
  if (p.reverser && (d.lever < 0 || d.reverser > 0)) {
    target =
      d.reverser >= 1 && d.lever < 0
        ? d.idle + (p.reverser.n1Max - d.idle) * Math.min(1, -d.lever)
        : d.idle;
  } else {
    const lever = clamp(d.lever, 0, 1);
    const leverMax =
      d.flexFrac > 0 && Math.abs(lever - p.leverMct) < DETENT
        ? d.flexFrac * r.toga
        : leverThrust(p, lever, r);
    const T =
      d.athr === undefined ? leverMax : Math.min(clamp(d.athr, 0, 1) * r.toga, leverMax);
    target = n1ForFraction(p, T / r.toga, d.idle);
  }
  const rate =
    target < s.n1
      ? p.n1DownRate
      : s.n1 < 0.5
        ? p.n1UpRateLow
        : s.n1 < 0.7
          ? p.n1UpRateMid
          : p.n1UpRateHigh;
  const n1 = moveToward(s.n1, target, rate * dt);
  const thrustPct = thrustFraction(p, n1);
  const gross = thrustPct * r.toga;
  const T = p.reverser
    ? gross * (1 - d.reverser * (1 + p.reverser.efficiency))
    : gross;
  return { n1, thrustPct, T };
}
