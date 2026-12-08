// EGPWS ALERTS (FCOM PRO-ABN-34 p.278-279; QRH 34.05A p.78), the terrain
// ahead (the user's choice of 8 Dec 2026, over the V/S–FPA mix-up): on radar
// vectors in cloud, descending to a wrong altitude with the AP in HDG and
// V/S and the speedbrakes out, a hill rises under the track. The EGPWS's
// terrain look-ahead gives TERRAIN AHEAD (the caution) about a minute
// before the hill, TERRAIN AHEAD, PULL UP (the warning) about 30 s before
// it; the warning stops once the path clears the terrain. Its envelope is
// the game's estimate (the FCOM's DSC-34 pages on the EGPWS were not read):
// the path projected along the track at the present vertical speed,
// 100 ft clear of the terrain under it. Pure.
import { A320CEO_CFM56 } from "../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../aircraft/state";
import type { AutoflightContext } from "../autoflight/autoflight";
import type { AutoflightState } from "../autoflight/types";
import { gameAutoflight, gameStartPlan, type GameStart } from "../headless/scenarios";
import { FT_TO_M, NM_TO_M, R2D } from "../units";
import { groundElevAt, type RunwayILS } from "../world/ils";
import { GAME_ILS } from "../world/runways";

// A round hill: its top's height above the ground round it and how fast
// it falls away (a Gaussian, `radiusM` where it is down to 37 %).
export type Hill = { north: number; east: number; topM: number; radiusM: number };

export const hillElevM = (h: Hill, northM: number, eastM: number): number => {
  const d2 = (northM - h.north) ** 2 + (eastM - h.east) ** 2;
  return h.topM * Math.exp(-d2 / (h.radiusM * h.radiusM));
};

// The runway with the hill in its terrain: the flight model's ground, the
// radio altimeters, the callouts, all of them meet it.
export function withHill(ils: RunwayILS, h: Hill): RunwayILS {
  return { ...ils, ground: (n, e) => groundElevAt(ils, n, e) + hillElevM(h, n, e) };
}

// ---- The drill's start: radar vectors, in cloud ----

// 14 NM out on a 30° intercept from the right, at 3,000 ft and 220 kt,
// clean; AP1 in HDG and V/S −1,500 fpm down to the 1,000 ft wrongly set,
// the speedbrakes half out, the A/THR active.
export const EGPWS_START: GameStart = { distNm: 14, angleDeg: 30, side: "R" };
export const EGPWS_VS_FPM = -1500;
export const EGPWS_SET_ALT_FT = 1000;
export const EGPWS_SPEEDBRAKE = 0.5;
// The hill: this far ahead along the track, its top this high (above the
// sea round it), this wide. With nothing done the AP flies into its slope
// about 40 s after the start; the caution comes at once, the warning some
// 10 s later (tuned in sim/failures/__tests__/egpws.test.ts).
const HILL_AHEAD_M = 6300;
const HILL_TOP_FT = 2400;
const HILL_RADIUS_M = 2000;

export function egpwsStartState(): AircraftState {
  const s = gameStartPlan(EGPWS_START).state;
  return { ...s, speedbrakeLever: EGPWS_SPEEDBRAKE, thrustCmd: A320CEO_CFM56.leverCl };
}

export function egpwsHill(): Hill {
  const p = gameStartPlan(EGPWS_START);
  const trk = (p.trackDeg / R2D) as number;
  const s = p.state;
  return {
    north: s.x + Math.cos(trk) * HILL_AHEAD_M,
    east: s.y + Math.sin(trk) * HILL_AHEAD_M,
    topM: HILL_TOP_FT * FT_TO_M,
    radiusM: HILL_RADIUS_M,
  };
}

export function egpwsAutoflight(ils: RunwayILS = GAME_ILS): { af: AutoflightState; ctx: AutoflightContext } {
  const { af, ctx } = gameAutoflight(EGPWS_START);
  const p = gameStartPlan(EGPWS_START);
  return {
    af: {
      ...af,
      fcu: { ...af.fcu, trkFpa: false, headingDeg: p.headingDeg, vsFpm: EGPWS_VS_FPM, altitudeFt: EGPWS_SET_ALT_FT },
      ap1: true,
      fd1: true,
      fd2: true,
      athr: "ACTIVE",
      thrustMode: "SPEED",
      vertical: "V/S",
      lateral: "HDG",
      locArmed: false,
      gsArmed: false,
    },
    ctx: { ...ctx, ils: withHill(ctx.ils ?? ils, egpwsHill()) },
  };
}

// ---- The terrain look-ahead ----

export const CAUTION_S = 60;
export const WARNING_S = 30;
export const CLEARANCE_FT = 100;
const STEP_S = 1;
// The alerts hold this long after their condition goes (no flicker).
const HOLD_S = 1;

export type TerrainAlert = "CAUTION" | "WARNING" | null;

// The first time ahead, within CAUTION_S, at which the projected path
// comes within CLEARANCE_FT of the terrain under it; null: none.
export function conflictS(
  ground: (n: number, e: number) => number,
  a: { x: number; y: number; altM: number; trackRad: number; gsMs: number; vsMs: number }
): number | null {
  const ce = Math.cos(a.trackRad);
  const se = Math.sin(a.trackRad);
  const clear = CLEARANCE_FT * FT_TO_M;
  for (let t = STEP_S; t <= CAUTION_S; t += STEP_S) {
    const d = a.gsMs * t;
    const alt = a.altM + a.vsMs * t;
    if (ground(a.x + ce * d, a.y + se * d) + clear > alt) return t;
  }
  return null;
}

// The highest terrain along the track from here to CAUTION_S ahead (the
// debrief's margin: the height above it, the least over the escape).
export function highestAheadM(
  ground: (n: number, e: number) => number,
  a: { x: number; y: number; trackRad: number; gsMs: number }
): number {
  const ce = Math.cos(a.trackRad);
  const se = Math.sin(a.trackRad);
  let top = ground(a.x, a.y);
  for (let t = STEP_S; t <= CAUTION_S; t += STEP_S) {
    const d = a.gsMs * t;
    top = Math.max(top, ground(a.x + ce * d, a.y + se * d));
  }
  return top;
}

export type TerrainState = { alert: TerrainAlert; quietS: number };
export const TERRAIN_INIT: TerrainState = { alert: null, quietS: 0 };

export function terrainStep(st: TerrainState, conflict: number | null, airborne: boolean, dt: number): TerrainState {
  const now: TerrainAlert = !airborne || conflict === null ? null : conflict <= WARNING_S ? "WARNING" : "CAUTION";
  const rank = (a: TerrainAlert) => (a === "WARNING" ? 2 : a === "CAUTION" ? 1 : 0);
  if (rank(now) >= rank(st.alert)) return { alert: now, quietS: 0 };
  // Lower than it was: held a moment, then down.
  const quietS = st.quietS + dt;
  return quietS >= HOLD_S ? { alert: now, quietS: 0 } : { alert: st.alert, quietS };
}

// A safe trajectory: no conflict within CAUTION_S even flown level from
// here (the escape's climb no longer counts on itself).
export const safeAhead = (
  ground: (n: number, e: number) => number,
  a: { x: number; y: number; altM: number; trackRad: number; gsMs: number }
) => conflictS(ground, { ...a, vsMs: 0 }) === null;

export const HILL_NM = HILL_AHEAD_M / NM_TO_M;
