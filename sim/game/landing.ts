// The landing game (decided 15 Nov 2026, the user: a purely entertaining
// mode, just a game): 340 ft on the game's ILS (Malé's runway, 35, since 21
// Nov 2026; 2 NM until 17 Nov 2026, when
// the user chose 400 ft; 340 ft since 21 Dec 2026, the user: just before
// HUNDRED ABOVE), calm and clear, in CONF FULL
// with the gear down and the autothrust holding VAPP; the player flies the
// stick, retards at RETARD and lands. 8 s after the touchdown (5 s until
// 18 Nov 2026, when the user found it came too soon: the autobrake had
// barely begun) a report gives what the touchdown was like, a score out of
// 100 and a grade.
//
// Pure TypeScript: the game screen steps the recorder with the flight
// model; the tests fly it headless.
import { radioHeightOr } from "../aircraft/gear";
import { driftAngle } from "../aircraft/kinematics";
import type { AircraftProfile } from "../aircraft/profile";
import { A320CEO_CFM56 } from "../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../aircraft/state";
import type { AutoflightContext } from "../autoflight/autoflight";
import type { AutoflightState } from "../autoflight/types";
import { gameAutoflight, gameStartPlan, type GameStart } from "../headless/scenarios";
import { MS_TO_KT, PHYS, R2D } from "../units";
import { tasToCas } from "../world/atmosphere";
import { groundElevAt, runwayFrame, type RunwayILS } from "../world/ils";
import { GAME_ILS } from "../world/runways";
import { CALM, type WindSetting } from "../world/wind";
import { along, beyond, gradeOf, scoreOf, signed, sinkItem, verdict, type ReportItem } from "./score";

// 0.953 NM out the radio altimeter reads 340 ft (the CG is 11 ft higher).
// HUNDRED ABOVE, at 320 ft on the altimeter, is the first callout, about 3 s
// after the start.
export const LANDING_START_RA_FT = 340;
export const LANDING_GAME: GameStart = { distNm: 0.953, angleDeg: 0, side: "R", wind: CALM };
export const REPORT_AFTER_S = 8; // after the touchdown

// The landing game's start in a wind (the Career's levels and the Daily
// Challenge, 13 Dec 2026): the Challenge's 340 ft, the tower's wind.
export const landingStartIn = (wind: WindSetting): GameStart => ({ ...LANDING_GAME, wind });

// On the glideslope at 340 ft, the thrust levers in the CL detent so the
// autothrust is active. The Challenge's calm unless another start is given.
export function landingGameStart(p: AircraftProfile = A320CEO_CFM56, start: GameStart = LANDING_GAME): AircraftState {
  return { ...gameStartPlan(start).state, thrustCmd: p.leverCl };
}

// The game's autoflight with the autothrust active in SPEED (VAPP, as
// managed in CONF FULL, with the start's wind correction): pulling the
// levers to IDLE disconnects it.
export function landingGameAutoflight(start: GameStart = LANDING_GAME): { af: AutoflightState; ctx: AutoflightContext } {
  const { af, ctx } = gameAutoflight(start);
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
  // The ground spoilers armed as the wheels touched (absent: recorded
  // before 1 Dec 2026).
  spoilersArmed?: boolean;
  // An autopilot engaged as the wheels touched: an autoland (absent:
  // recorded before 1 Dec 2026, or no AP).
  ap?: boolean;
  // The crab left as the wheels touched, °: the track's angle from the
  // nose, right +; the rudder decrabs it in the flare (FCTM NO-170 p.202:
  // up to about 5° is acceptable). Profiles with a rudder (absent: recorded
  // before 7 Dec 2026, when the touchdown decrabbed itself).
  crabDeg?: number;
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
  // The ground spoilers came out after the touchdown: armed, with the
  // levers at idle, or with reverse selected (FCOM PRO-NOR-SOP-19 p.565-566);
  // without them, no autobrake. The PM calls "NO SPOILER" (SOP-90 p.587).
  spoilersOut: boolean;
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
  spoilersOut: false,
};

export const PEAK_G_S = 2;

export function recordStep(
  r: LandingRecord,
  prev: AircraftState,
  s: AircraftState,
  dt: number,
  c: { p: AircraftProfile; vappKt: number; ils?: RunwayILS; ap?: boolean }
): LandingRecord {
  const ils = c.ils ?? GAME_ILS;
  const t = r.t + dt;
  const next: LandingRecord = { ...r, t, tailStrike: r.tailStrike || !!s.gear?.tailStrike, crashed: r.crashed || s.crashed };
  if (r.touchdown === null) {
    if (r.at50 === null && !s.onGround && radioHeightOr(c.p, s, groundElevAt(ils, s.x, s.y)) <= 50) next.at50 = t;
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
        spoilersArmed: s.spoilersArmed,
        ...(c.ap ? { ap: true } : {}),
        ...(c.p.rudder ? { crabDeg: driftAngle(prev) * R2D } : {}),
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
  if (s.groundSpoilerPos >= 1) next.spoilersOut = true;
  return next;
}

export const reportDue = (r: LandingRecord) => r.tdT !== null && r.t - r.tdT >= REPORT_AFTER_S;

// ---- The ranking's figure ----

// The Challenge's ranking (decided 21 Nov 2026, the user): the touchdown's
// load factor, the softest first, to the hundredth the report shows. A
// landing counts when it is one: no crash, bounce or tail strike, the
// wheels on the runway (past the threshold, on its length, within its
// width as the windshield draws it: components/flightgame/outside/scene.ts,
// RWY_LEN and RWY_HALF), and flown until its report (left sooner, the
// peak and a bounce may not be in yet); and landed by hand: an autoland
// (an AP engaged at the touchdown) does not count (since 1 Dec 2026).
export const RANKED_RUNWAY = { lengthM: 3000, halfWidthM: 45 };

export type RankingCheck = { g: number; why: null } | { g: null; why: string };

export function rankingCheck(r: LandingRecord): RankingCheck {
  const td = r.touchdown;
  const no = (why: string): RankingCheck => ({ g: null, why });
  if (!td) return no("no touchdown");
  if (td.crashed || r.crashed) return no("a crash");
  if (td.ap) return no("an autoland");
  if (r.bounced) return no("it bounced");
  if (r.tailStrike) return no("a tail strike");
  if (td.distM < 0) return no("short of the runway");
  if (td.distM > RANKED_RUNWAY.lengthM || Math.abs(td.centreM) > RANKED_RUNWAY.halfWidthM) return no("off the runway");
  if (!reportDue(r)) return no("left before its report");
  return { g: Math.round(r.peakG * 100) / 100, why: null };
}

// ---- The report and its score ----

export type { ReportItem, Verdict } from "./score";
export type LandingReport = {
  score: number; // 0..100
  grade: string;
  crashed: boolean;
  items: ReportItem[];
  scoring?: number; // SCORING when it was scored (absent: before 25 Dec 2026)
};

// What a landing loses (25 Dec 2026, the user: "at the moment its quite easy
// to get 100/100 … make it way harder to reach the +95s"). Until then each
// figure had a wide band that cost nothing (240 fpm, 250 to 600 m, 3 m off
// the centreline), so a 1.37 g touchdown was a 100. Now each loses from a
// narrow best, and the touchdown's load factor, the figure the report leads
// with and the ranking goes by, costs the most. The best pull against each
// other: the softest touchdowns are held off longer, so they land longer and
// slower. Flown by simulated pilots on the Challenge's flight model, a steady
// hand's 95 or more went from about 4 landings in 10 to 1 in 50, and a 100
// from 1 in 4 to almost never. Estimates, for a game.
//
// Raise SCORING whenever these change what a landing scores: the device keeps
// old scores as they were given, and a best is only among those of one
// scoring (components/flightgame/landing/history.ts, comparable).
export const SCORING = 2;

// Where a touchdown costs nothing, m past the threshold: about 1,000 to
// 1,500 ft (drawn on the report's runway:
// components/flightgame/landing/RunwayPicture.tsx).
export const TOUCHDOWN_ZONE_M: [number, number] = [300, 450];

// Points lost by load factor, g: steep where the best landings are told
// apart, then easier, a hard landing's as much as it always was.
const LOAD_LOST = [
  [1.07, 0],
  [1.1, 2.5],
  [1.2, 8],
  [1.4, 16],
  [1.6, 22],
  [2.0, 31],
  [2.6, 40],
] as const;

// The least a touchdown at this sink rate loads the gear, a little under the
// flight model's own: a landing left before its peak was in (PEAK_G_S) is
// not scored as a greaser.
const leastG = (sinkFpm: number) => 1 + Math.max(0, sinkFpm - 60) * 0.0017;

export const TAIL_STRIKE = "Tail strike"; // the item's label, and the touchdown's word

// The verdicts are on the landing as a pilot would judge it, and wider than
// what costs nothing: a figure can be good and still lose a point or two.
export function landingReport(r: LandingRecord): LandingReport | null {
  const td = r.touchdown;
  if (!td) return null;
  const dv = td.casKt - td.vappKt;
  const items: ReportItem[] = [
    { ...sinkItem(td.sinkFpm), lost: 0 }, // the load factor, which follows it, is scored
    {
      label: "Load factor",
      value: `${r.peakG.toFixed(2)} g`,
      verdict: verdict(r.peakG, [0, 1.3], [0, 2]),
      lost: along(Math.max(r.peakG, leastG(td.sinkFpm)), LOAD_LOST),
    },
    {
      label: "Touchdown",
      value: td.distM < 0 ? `${Math.round(-td.distM)} m short` : `${Math.round(td.distM)} m past threshold`,
      verdict: verdict(td.distM, [250, 600], [150, 900]),
      lost: td.distM < 0 ? 35 : beyond(td.distM, ...TOUCHDOWN_ZONE_M, 0.06, 30),
    },
    {
      label: "Centreline",
      value: Math.abs(td.centreM) < 0.5 ? "on it" : `${Math.abs(td.centreM).toFixed(1)} m ${td.centreM > 0 ? "right" : "left"}`,
      verdict: verdict(Math.abs(td.centreM), [0, 3], [0, 8]),
      lost: beyond(Math.abs(td.centreM), 0, 0.5, 2, 15),
    },
    {
      label: "Speed",
      value: `${Math.round(td.casKt)} kt (${signed(dv, "kt")} VAPP)`,
      verdict: verdict(dv, [-8, 3], [-12, 8]),
      lost: beyond(dv, -7, 0, 1, 10),
    },
    {
      label: "Pitch",
      value: `${td.pitchDeg.toFixed(1)}°`,
      verdict: verdict(td.pitchDeg, [3, 8], [1.5, 10]),
      lost: beyond(td.pitchDeg, 4, 7, 3, 12),
    },
    {
      label: "Bank",
      value: `${Math.abs(td.bankDeg).toFixed(1)}°`,
      verdict: verdict(Math.abs(td.bankDeg), [0, 2], [0, 5]),
      lost: beyond(Math.abs(td.bankDeg), 0, 0.5, 2.5, 12),
    },
    {
      label: "Flare (50 ft to touchdown)",
      value: td.floatS === null ? "–" : `${td.floatS.toFixed(1)} s`,
      verdict: td.floatS === null ? "fair" : verdict(td.floatS, [0, 9], [0, 12]),
      lost: td.floatS === null ? 0 : beyond(td.floatS, 0, 7.5, 2, 10),
    },
    {
      label: "Thrust levers",
      value: td.leversIdle ? "idle" : "not at idle",
      verdict: td.leversIdle ? "good" : "poor",
      lost: td.leversIdle ? 0 : 5,
    },
  ];
  // The ground spoilers (recorded since 1 Dec 2026): out, or NO SPOILER
  // and so no autobrake.
  if (td.spoilersArmed !== undefined && !td.crashed && !r.crashed) {
    items.push(
      r.spoilersOut
        ? { label: "Ground spoilers", value: "extended", verdict: "good", lost: 0 }
        : { label: "Ground spoilers", value: td.spoilersArmed ? "NO SPOILER" : "NO SPOILER (not armed)", verdict: "poor", lost: 5 }
    );
  }
  // The crab left at the touchdown (recorded since 7 Dec 2026, with the
  // rudder): decrabbed in the flare, a partial decrab up to about 5° is
  // acceptable (FCTM NO-170 p.202).
  if (td.crabDeg !== undefined) {
    const crab = Math.abs(td.crabDeg);
    items.push({
      label: "Crab",
      value: crab < 0.5 ? "aligned" : `${crab.toFixed(1)}°, nose ${td.crabDeg > 0 ? "left" : "right"} of the track`,
      verdict: verdict(crab, [0, 2], [0, 5]),
      lost: beyond(crab, 0, 1, 2, 15),
    });
  }
  if (r.bounced) items.push({ label: "Bounce", value: "bounced", verdict: "poor", lost: 15 });
  if (r.tailStrike) items.push({ label: TAIL_STRIKE, value: "inspection needed", verdict: "poor", lost: 25 });
  const crashed = td.crashed || r.crashed;
  const score = scoreOf(items, crashed);
  return { score, grade: crashed ? "Crash" : gradeOf(score), crashed, items, scoring: SCORING };
}

// Damage, not a figure among others (28 Dec 2026, the user: "should be
// mentioned more seriously"): what a report shows first, whatever it cost.
export const struckTail = (r: Pick<LandingReport, "items">) => r.items.some((i) => i.label === TAIL_STRIKE);

export { gradeOf };
