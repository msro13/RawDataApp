// The EGPWS drill's high ground and the EGPWS's look-ahead alert over it
// (decided 8 Dec 2026, the user: the terrain memory items, PRO-ABN-34
// p.278; research in reports/EGPWS terrain alerts for A320 drills.md).
//
// The ridge: made up for the drill, across the final course, hidden in
// cloud (the game's land keeps off every approach). It is added to the
// runway's ground (drillIls), so the flight model, the radio altimeter and
// the callouts all meet it.
//
// The look-ahead (Honeywell's Terrain Awareness and Display, TAD): the
// flight path ahead, along the track at the present ground speed and
// vertical speed, is checked against the terrain within a corridor that
// starts a quarter of a nautical mile wide and spreads 3° each side
// (Honeywell MK V/VII pilot's guide). Where it comes within the clearance
// floor of the terrain, the caution comes about 60 s before the conflict
// and the warning about 30 s before it (the same guide); the floor is the
// game's estimate (Honeywell publishes none). Only the drill's ridge is in
// this terrain database, so the airport's own ground never alerts.
import { FT_TO_M, M_TO_FT, NM_TO_M } from "../units";
import type { RunwayILS } from "../world/ils";
import type { Ridge } from "./types";

export const TAD_CAUTION_S = 60;
export const TAD_WARNING_S = 30;
export const TAD_STEP_S = 1;
// The projected path must stay this far above the terrain (estimate).
export const TAD_FLOOR_FT = 300;
// The corridor: a quarter of a nautical mile wide at the aircraft,
// spreading 3° each side (Honeywell).
const CORRIDOR_HALF_M = (0.25 * NM_TO_M) / 2;
const CORRIDOR_SPREAD = Math.tan((3 * Math.PI) / 180);
// The alert holds this long once its condition clears, as the voice's
// repetition does (estimate).
export const TAD_HOLD_S = 1;

// The ridge's height above the sea at a point (north, east, m), metres.
export function ridgeElevM(r: Ridge, ils: RunwayILS, northM: number, eastM: number): number {
  const c = ils.runwayCourseRad;
  const dn = northM - ils.thresholdX_m;
  const de = eastM - ils.thresholdY_m;
  // Out from the threshold along the final, and across it.
  const out = -(dn * Math.cos(c) + de * Math.sin(c));
  const across = -dn * Math.sin(c) + de * Math.cos(c);
  const a = (out - r.crestNm * NM_TO_M) / (r.sigmaNm * NM_TO_M);
  const beyond = Math.max(0, Math.abs(across) - r.halfWidthNm * NM_TO_M) / (r.sigmaNm * NM_TO_M);
  return r.crestFt * FT_TO_M * Math.exp(-0.5 * (a * a + beyond * beyond));
}

// The runway with the drill's ridge on its ground.
export function drillIls(base: RunwayILS, r: Ridge): RunwayILS {
  const ground = (n: number, e: number) =>
    Math.max(base.ground ? base.ground(n, e) : base.thresholdElevation_m, ridgeElevM(r, base, n, e));
  return { ...base, ground };
}

export type TadLevel = "WARNING" | "CAUTION";

// Where the aircraft is and where it is going, over the ground.
export type TadView = {
  x: number; // north, m
  y: number; // east, m
  altM: number; // above the sea
  gsMs: number; // ground speed
  trackRad: number;
  vsMs: number; // up +
  airborne: boolean;
};

// The first time ahead (s) at which the projected path comes within the
// floor of the ridge, within the caution's look-ahead; null: none.
export function conflictS(r: Ridge, ils: RunwayILS, v: TadView): number | null {
  if (!v.airborne || v.gsMs < 1) return null;
  const floorM = TAD_FLOOR_FT * FT_TO_M;
  const cn = Math.cos(v.trackRad);
  const ce = Math.sin(v.trackRad);
  for (let t = 0; t <= TAD_CAUTION_S; t += TAD_STEP_S) {
    const d = v.gsMs * t;
    const n = v.x + cn * d;
    const e = v.y + ce * d;
    const alt = v.altM + v.vsMs * t;
    const half = CORRIDOR_HALF_M + d * CORRIDOR_SPREAD;
    // The middle and the corridor's two edges.
    for (const k of [0, -1, 1]) {
      const terrain = ridgeElevM(r, ils, n - ce * half * k, e + cn * half * k);
      if (alt < terrain + floorM) return t;
    }
  }
  return null;
}

// The look-ahead's alert now.
export function tadAlert(r: Ridge, ils: RunwayILS, v: TadView): TadLevel | null {
  const t = conflictS(r, ils, v);
  if (t === null) return null;
  return t <= TAD_WARNING_S ? "WARNING" : "CAUTION";
}

// The aircraft's height above the ridge's crest line under it, ft (the
// debrief's terrain clearance: above the ground there).
export const clearanceFt = (altM: number, groundM: number) => (altM - groundM) * M_TO_FT;
