// The landing game (decided 15 Nov 2026, the user: a purely entertaining
// mode, just a game): 400 ft on the ILS 09 (2 NM until 17 Nov 2026, when
// the user chose 400 ft), calm and clear, in CONF FULL
// with the gear down and the autothrust holding VAPP; the player flies the
// stick, retards at RETARD and lands. 8 s after the touchdown (5 s until
// 18 Nov 2026, when the user found it came too soon: the autobrake had
// barely begun) a report gives what the touchdown was like, a score out of
// 100 and a grade.
//
// Pure TypeScript: the game screen steps the recorder with the flight
// model; the tests fly it headless.
import { radioHeightOr } from "../aircraft/gear";
import type { AircraftProfile } from "../aircraft/profile";
import { A320CEO_CFM56 } from "../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../aircraft/state";
import type { AutoflightContext } from "../autoflight/autoflight";
import type { AutoflightState } from "../autoflight/types";
import { gameAutoflight, gameStartPlan, type GameStart } from "../headless/scenarios";
import { MS_TO_KT, PHYS, R2D } from "../units";
import { tasToCas } from "../world/atmosphere";
import { defaultILS, runwayFrame, type RunwayILS } from "../world/ils";
import { CALM } from "../world/wind";

// 1.142 NM out the radio altimeter reads 400 ft (the CG is 11 ft higher).
// The 400 callout is not said: it is said coming down into 400–410 ft.
export const LANDING_START_RA_FT = 400;
export const LANDING_GAME: GameStart = { distNm: 1.142, angleDeg: 0, side: "R", wind: CALM };
export const REPORT_AFTER_S = 8; // after the touchdown

// On the glideslope at 400 ft, the thrust levers in the CL detent so the
// autothrust is active.
export function landingGameStart(p: AircraftProfile = A320CEO_CFM56): AircraftState {
  return { ...gameStartPlan(LANDING_GAME).state, thrustCmd: p.leverCl };
}

// The game's autoflight with the autothrust active in SPEED (VAPP, as
// managed in CONF FULL): pulling the levers to IDLE disconnects it.
export function landingGameAutoflight(): { af: AutoflightState; ctx: AutoflightContext } {
  const { af, ctx } = gameAutoflight(LANDING_GAME);
  return { af: { ...af, athr: "ACTIVE", thrustMode: "SPEED" }, ctx };
}

// ---- The touchdown, as it happened ----

export type Touchdown = {
  sinkFpm: number; // the main wheels'
  distM: number; // past the threshold (negative: short of it)
  centreM: number; // right of the centreline
  casKt: number;
  vappKt: number;
  pitchDeg: number;
  bankDeg: number;
  floatS: number | null; // from 50 ft RA to the touchdown
  leversIdle: boolean;
  crashed: boolean;
};

export type LandingRecord = {
  t: number;
  at50: number | null; // when it came down through 50 ft RA
  touchdown: Touchdown | null;
  tdT: number | null;
  peakG: number; // the CG's load factor, peak over 2 s from the touchdown
  bounced: boolean;
  tailStrike: boolean;
  crashed: boolean;
};

export const RECORD_INIT: LandingRecord = {
  t: 0,
  at50: null,
  touchdown: null,
  tdT: null,
  peakG: 1,
  bounced: false,
  tailStrike: false,
  crashed: false,
};

const PEAK_G_S = 2;

export function recordStep(
  r: LandingRecord,
  prev: AircraftState,
  s: AircraftState,
  dt: number,
  c: { p: AircraftProfile; vappKt: number; ils?: RunwayILS }
): LandingRecord {
  const ils = c.ils ?? defaultILS;
  const t = r.t + dt;
  const next: LandingRecord = { ...r, t, tailStrike: r.tailStrike || !!s.gear?.tailStrike, crashed: r.crashed || s.crashed };
  if (r.touchdown === null) {
    if (r.at50 === null && !s.onGround && radioHeightOr(c.p, s, ils.thresholdElevation_m) <= 50) next.at50 = t;
    if (!prev.onGround && !prev.crashed && (s.onGround || s.crashed)) {
      const f = runwayFrame(s, ils);
      next.touchdown = {
        sinkFpm: s.gear ? s.gear.sinkFpm : 0,
        distM: -f.along_m,
        centreM: -f.cross_m,
        casKt: tasToCas(s.vTAS, -s.z) * MS_TO_KT,
        vappKt: c.vappKt,
        pitchDeg: s.theta * R2D,
        bankDeg: s.phi * R2D,
        floatS: next.at50 === null ? null : t - next.at50,
        leversIdle: s.thrustCmd <= c.p.idleLeverMax,
        crashed: s.crashed,
      };
      next.tdT = t;
    }
    return next;
  }
  const since = t - (r.tdT ?? t);
  if (since <= PEAK_G_S && prev.onGround && s.onGround && prev.gear && s.gear) {
    next.peakG = Math.max(r.peakG, 1 + (s.gear.vz - prev.gear.vz) / dt / PHYS.g);
  }
  if (prev.onGround && !s.onGround && !s.crashed) next.bounced = true;
  return next;
}

export const reportDue = (r: LandingRecord) => r.tdT !== null && r.t - r.tdT >= REPORT_AFTER_S;

// ---- The report and its score ----

export type Verdict = "good" | "fair" | "poor";
export type ReportItem = { label: string; value: string; verdict: Verdict; lost: number };
export type LandingReport = {
  score: number; // 0..100
  grade: string;
  crashed: boolean;
  items: ReportItem[];
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
// Points lost past a band: `per` for each unit beyond it, at most `cap`.
const beyond = (v: number, lo: number, hi: number, per: number, cap: number) =>
  Math.min(cap, (v < lo ? lo - v : v > hi ? v - hi : 0) * per);
const verdict = (v: number, good: [number, number], fair: [number, number]): Verdict =>
  v >= good[0] && v <= good[1] ? "good" : v >= fair[0] && v <= fair[1] ? "fair" : "poor";
const signed = (v: number, unit: string) => `${v > 0 ? "+" : ""}${Math.round(v)} ${unit}`;

// The bands (estimates, for a game): a firm, safe touchdown in the
// touchdown zone, on the centreline, at about VAPP − 5 kt after the
// retard, in a flare attitude, wings level, levers at idle.
export function landingReport(r: LandingRecord): LandingReport | null {
  const td = r.touchdown;
  if (!td) return null;
  const sink = td.sinkFpm;
  const dv = td.casKt - td.vappKt;
  const items: ReportItem[] = [
    {
      label: "Sink rate",
      value: `${Math.round(sink)} fpm`,
      verdict: verdict(sink, [0, 240], [0, 400]),
      lost: beyond(sink, 0, 240, 40 / 360, 40),
    },
    {
      label: "Load factor",
      value: `${r.peakG.toFixed(2)} g`,
      verdict: verdict(r.peakG, [0, 1.5], [0, 2]),
      lost: 0, // it follows the sink rate, already counted
    },
    {
      label: "Touchdown",
      value: td.distM < 0 ? `${Math.round(-td.distM)} m short` : `${Math.round(td.distM)} m past threshold`,
      verdict: verdict(td.distM, [250, 600], [150, 900]),
      lost: td.distM < 0 ? 35 : beyond(td.distM, 250, 600, 0.08, 30),
    },
    {
      label: "Centreline",
      value: Math.abs(td.centreM) < 0.5 ? "on it" : `${Math.abs(td.centreM).toFixed(1)} m ${td.centreM > 0 ? "right" : "left"}`,
      verdict: verdict(Math.abs(td.centreM), [0, 3], [0, 8]),
      lost: beyond(Math.abs(td.centreM), 0, 3, 2, 15),
    },
    {
      label: "Speed",
      value: `${Math.round(td.casKt)} kt (${signed(dv, "kt")} VAPP)`,
      verdict: verdict(dv, [-8, 3], [-12, 8]),
      lost: beyond(dv, -8, 3, 1.5, 10),
    },
    {
      label: "Pitch",
      value: `${td.pitchDeg.toFixed(1)}°`,
      verdict: verdict(td.pitchDeg, [3, 8], [1.5, 10]),
      lost: beyond(td.pitchDeg, 3, 8, 4, 12),
    },
    {
      label: "Bank",
      value: `${Math.abs(td.bankDeg).toFixed(1)}°`,
      verdict: verdict(Math.abs(td.bankDeg), [0, 2], [0, 5]),
      lost: beyond(Math.abs(td.bankDeg), 0, 2, 3, 10),
    },
    {
      label: "Flare (50 ft to touchdown)",
      value: td.floatS === null ? "–" : `${td.floatS.toFixed(1)} s`,
      verdict: td.floatS === null ? "fair" : verdict(td.floatS, [0, 9], [0, 12]),
      lost: td.floatS === null ? 0 : beyond(td.floatS, 0, 9, 2, 10),
    },
    {
      label: "Thrust levers",
      value: td.leversIdle ? "idle" : "not at idle",
      verdict: td.leversIdle ? "good" : "poor",
      lost: td.leversIdle ? 0 : 5,
    },
  ];
  if (r.bounced) items.push({ label: "Bounce", value: "bounced", verdict: "poor", lost: 15 });
  if (r.tailStrike) items.push({ label: "Tail strike", value: "tail strike", verdict: "poor", lost: 25 });
  const crashed = td.crashed || r.crashed;
  const score = crashed ? 0 : clamp(Math.round(100 - items.reduce((a, i) => a + i.lost, 0)), 0, 100);
  return { score, grade: crashed ? "Crash" : gradeOf(score), crashed, items };
}

export function gradeOf(score: number): string {
  if (score >= 90) return "Butter";
  if (score >= 75) return "Smooth";
  if (score >= 60) return "Firm";
  if (score >= 40) return "Hard";
  return "Rough";
}
