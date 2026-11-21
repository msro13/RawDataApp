// A microburst on the final approach, for the windshear drills: the
// Oseguera–Bowles downburst (NASA TM-100632, 1988), an axisymmetric
// column of sinking air that spreads out over the ground. Flying through
// it the aircraft meets a growing headwind, then the downdraft at the core,
// then a growing tailwind: an energy loss on both counts, the shear the
// FAC's windshear detection exists for (FCOM DSC-22_40-40). Pure; the
// game adds it to the wind of wind.ts at each step.
//
//   outflow  u = λR²/(2r) · (1 − e^(−(r/R)²)) · (e^(−z/z*) − e^(−z/ε))
//   vertical w = −λ · e^(−(r/R)²) · [z*(1 − e^(−z/z*)) − ε(1 − e^(−z/ε))]
//
// r from the core, z the height above the ground; continuity holds and the
// air is still at the ground. The sizes are estimates, tuned so a pilot
// who flies the WINDSHEAR memory items climbs out and one who does not
// meets the ground short of the runway (sim/failures/__tests__).
import { NM_TO_M } from "../units";
import type { RunwayILS } from "./ils";
import type { AirMotion } from "./wind";

export type Microburst = {
  x: number; // core, NED metres (north)
  y: number; // east
  radiusM: number; // R: the downdraft column's radius
  outflowDepthM: number; // z*: the outflow's depth
  boundaryM: number; // ε: the boundary layer under it
  lambda: number; // 1/s: its strength
  // The game's balance, a departure from the model's continuity (decided
  // 20 Nov 2026, the user: the downdraft made a crash too hard to avoid;
  // more speed change, less sink): the outflow and the downdraft scaled.
  outflowK: number;
  downdraftK: number;
};

const OUTFLOW_K = 1.35;
const DOWNDRAFT_K = 0.42;
// A severe, low microburst (estimates): R 900 m, z* 200 m, ε 30 m, λ
// 0.15/s, the outflow ×1.35 and the downdraft ×0.42 (MICROBURST_BALANCE;
// ×0.4 until 21 Nov 2026, when Malé's approach over the sea, 1.5 m under
// the threshold, left the aircraft flown through it half a metre clear of
// the water instead of on the ground).
// On the 3° path: about 30 kt of headwind, then 50 kt of tailwind, and
// 1,200 ft/min down at the core (it was 23 kt, 39 kt and 3,000 ft/min
// before the balance). Calibrated with the game's A320
// (sim/failures/__tests__): flown on the glideslope through it, thrust no
// more than CL, it meets the ground short of the runway; TOGA and the
// SRS's pitch within a few seconds of the warning keep it above about
// 300 ft.
export const MICROBURST_SIZE = { radiusM: 900, outflowDepthM: 200, boundaryM: 30 } as const;
export const MICROBURST_BALANCE = { outflowK: OUTFLOW_K, downdraftK: DOWNDRAFT_K } as const;
export const MICROBURST_LAMBDA = 0.15;
// A light one, for a W/S AHEAD that stays a caution (estimate): about a
// quarter of the strength, some 12 kt of outflow either side, a shear an
// approach flies through with the FAC's F-factor about a quarter below its
// warning (sim/failures/__tests__).
export const MICROBURST_LAMBDA_LIGHT = 0.04;

// A microburst whose core is on the extended centreline, coreNm from the
// threshold.
export function microburstOnFinal(ils: RunwayILS, coreNm: number, lambda = MICROBURST_LAMBDA): Microburst {
  const c = ils.runwayCourseRad;
  return {
    x: ils.thresholdX_m - Math.cos(c) * coreNm * NM_TO_M,
    y: ils.thresholdY_m - Math.sin(c) * coreNm * NM_TO_M,
    ...MICROBURST_SIZE,
    ...MICROBURST_BALANCE,
    lambda,
  };
}

// The microburst's air at a point, heightM above the ground (still at and
// below it).
export function microburstAir(mb: Microburst, x: number, y: number, heightM: number): AirMotion {
  const z = Math.max(0, heightM);
  const dx = x - mb.x;
  const dy = y - mb.y;
  const r = Math.hypot(dx, dy);
  const R = mb.radiusM;
  const zs = mb.outflowDepthM;
  const eps = mb.boundaryM;
  const g = Math.exp(-(r * r) / (R * R));
  const shape = Math.exp(-z / zs) - Math.exp(-z / eps);
  // Outflow: λR²/(2r)(1 − g); its limit at the core is 0.
  const radial = r < 1e-6 ? 0 : ((mb.outflowK * mb.lambda * R * R) / (2 * r)) * (1 - g) * shape;
  const u = -mb.downdraftK * mb.lambda * g * (zs * (1 - Math.exp(-z / zs)) - eps * (1 - Math.exp(-z / eps)));
  return {
    n: r < 1e-6 ? 0 : (radial * dx) / r,
    e: r < 1e-6 ? 0 : (radial * dy) / r,
    u,
    p: 0,
  };
}

// The sum of two motions of the air.
export const addAir = (a: AirMotion, b: AirMotion): AirMotion => ({
  n: a.n + b.n,
  e: a.e + b.e,
  u: a.u + b.u,
  p: a.p + b.p,
});

// Where the microburst lies from an aircraft at (x, y) flying the track
// trackRad: metres ahead along the track (negative behind) and across it.
export function microburstAhead(mb: Microburst, x: number, y: number, trackRad: number) {
  const dx = mb.x - x;
  const dy = mb.y - y;
  return {
    aheadM: dx * Math.cos(trackRad) + dy * Math.sin(trackRad),
    acrossM: -dx * Math.sin(trackRad) + dy * Math.cos(trackRad),
  };
}
