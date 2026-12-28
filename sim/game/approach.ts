// The approach's debrief (decided 18 Nov 2026, the design critique's
// finding 2: a result after each approach, with "Fly it again"): what a
// training captain looks at on a raw-data ILS flown by hand.
// - The stabilisation gate (FCTM NO-110 p.164, Airbus policy): by 1,000 ft
//   above the runway in IMC, 500 ft in VMC, in the landing configuration
//   (CONF FULL, the one the game's PERF APPR and VAPP are for, gear down),
//   at the speed target, on the localizer and the glideslope, the sink rate
//   and the attitude within the PM's limits below; the thrust "usually
//   above idle" is shown, not failed (since 1 Dec 2026).
// - The PM's flight parameter callouts on final (FCOM PRO-NOR-SOP-90
//   p.581): SPEED (−5/+10 kt), SINK RATE (1,000 fpm), BANK (7°), PITCH
//   (−2.5°/+10°), LOC and GLIDE (½ dot).
// - The decision at the minimum (FCTM NO-110 p.165): in cloud there, a
//   go-around. The game's CAT I DA, 200 ft above the threshold (BARO 205:
//   sim/world/runways.ts, GAME_MINIMA).
// - How it ended: the touchdown, scored as the landing game scores it
//   (landing.ts), a go-around, or a crash.
// The OM-A may set other gates when it comes (the plan's "Company
// manuals" row).
//
// Pure TypeScript: the game screen steps the recorder with the flight
// model, the tests fly it headless. What it keeps when the approach ends
// (ApproachFacts) is what the approach log saves; the debrief's words are
// made from those facts each time they are shown.
import { idleFor } from "../aircraft/engines";
import { ilsAntennaUpM, radioHeightOr } from "../aircraft/gear";
import { groundSpeed, verticalSpeed } from "../aircraft/kinematics";
import type { AircraftProfile, ConfId } from "../aircraft/profile";
import type { AircraftState } from "../aircraft/state";
import { crashCause, type CrashCause } from "../aircraft/warnings";
import type { AutoflightOutput } from "../autoflight/autoflight";
import { M_TO_FT, MS_TO_FPM, MS_TO_KT, R2D } from "../units";
import { tasToCas } from "../world/atmosphere";
import { groundElevAt, ilsReceiver, type RunwayILS } from "../world/ils";
import { GAME_ILS, GAME_MINIMA, minimaHeightFt, type Minima } from "../world/runways";
import { windComponents } from "../world/wind";
import type { Capability } from "../autoflight/types";

import { landingReport, RECORD_INIT, recordStep, type LandingRecord, type LandingReport, type Touchdown, type Verdict } from "./landing";

// ---- The rules ----

export const GATE_IMC_FT = 1000;
export const GATE_VMC_FT = 500;
// Visual by 1,000 ft: under the cloud with the runway in sight, about 3 NM
// (5.8 km) away there: no ceiling, or one at 2,000 ft or more, under which
// the setup's visibility is 6 km or more (setup/weather.ts).
export const VMC_CEILING_FT = 2000;
export const gateFor = (ceilingFt: number | null) =>
  ceilingFt === null || ceilingFt >= VMC_CEILING_FT ? GATE_VMC_FT : GATE_IMC_FT;
// A go-around begun this far under the minimum still counts as made at it
// (the PF's reaction to "MINIMUM" at about 700 fpm), and up to this far
// over it (estimates).
export const MINIMUM_SLACK_FT = 30;
export const MINIMUM_EARLY_FT = 100;

// The PM calls the flight parameters on final, below 1,000 ft (whatever
// the gate: in VMC the aircraft must be stable by 500 ft, but the
// callouts still apply), down to the flare at 50 ft, where the touchdown's
// figures take over; the glideslope down to 100 ft, where it no longer
// guides.
export const CALLOUTS_FROM_FT = 1000;
export const CALLOUTS_TO_FT = 50;
export const GLIDE_TO_FT = 100;

export type Callout = "SPEED" | "SINK RATE" | "BANK" | "PITCH" | "LOC" | "GLIDE";
export const CALLOUTS: readonly Callout[] = ["SPEED", "SINK RATE", "BANK", "PITCH", "LOC", "GLIDE"];

// Each callout's limits (FCOM PRO-NOR-SOP-90 p.581), on its value: the
// speed's from its target, kt; the sink rate, fpm down; the bank and the
// deviations either way (° and dots); the pitch, °. Past `poor` it was
// far out (estimates, for the debrief's colours: twice the margin).
type Limits = { lo: number; hi: number; poorLo: number; poorHi: number };
export const CALLOUT_LIMITS: Record<Callout, Limits> = {
  SPEED: { lo: -5, hi: 10, poorLo: -10, poorHi: 20 },
  "SINK RATE": { lo: -Infinity, hi: 1000, poorLo: -Infinity, poorHi: 1500 },
  BANK: { lo: -Infinity, hi: 7, poorLo: -Infinity, poorHi: 14 },
  PITCH: { lo: -2.5, hi: 10, poorLo: -5, poorHi: 12.5 },
  LOC: { lo: -Infinity, hi: 0.5, poorLo: -Infinity, poorHi: 1 },
  GLIDE: { lo: -Infinity, hi: 0.5, poorLo: -Infinity, poorHi: 1 },
};
// What the PM watches is a deviation, not a flicker of turbulence: the
// values smoothed over about a second, and each beyond its limit this long
// before it is called (the speed longer, as gusts move it and its target).
const SMOOTH_TAU_S = 1;
const PERSIST_S: Record<Callout, number> = { SPEED: 2, "SINK RATE": 1, BANK: 1, PITCH: 1, LOC: 1, GLIDE: 1 };

// When the debrief shows: after the rollout, at taxi speed or this long
// after the touchdown; a moment after a crash; a go-around once the
// go-around altitude is captured, or this long after it began if it never
// levels off.
export const DEBRIEF_ROLL_KT = 40;
export const DEBRIEF_ROLL_S = 25;
export const DEBRIEF_CRASH_S = 2.5;
export const DEBRIEF_GA_S = 150;
// A climb-away without TOGA: this far above the lowest radio height on the
// approach, for this long, ends it as a go-around (estimates).
export const CLIMB_AWAY_FT = 300;
export const CLIMB_AWAY_S = 5;
// The go-around altitude counts as reached within this of the FCU's.
const GA_ALT_REACHED_FT = 100;

// ---- What happened ----

export type Outcome = "landed" | "go-around" | "crash";

// The aircraft at the gate.
export type GateFacts = {
  heightFt: number;
  conf: ConfId; // the slats and flaps reached
  gearDown: boolean; // down and locked
  speedErrKt: number; // from the speed target
  locDots: number; // positive: left of the localizer (the runway to the right)
  gsDots: number | null; // positive: below the glideslope; null: none received
  vsFpm: number;
  bankDeg: number;
  pitchDeg: number;
  // The engines above their approach idle (absent: recorded before 1 Dec
  // 2026).
  thrustAboveIdle?: boolean;
};

// A callout's record: how often it was due, and its worst value (signed
// as GateFacts) at what height.
export type CalloutFacts = { count: number; worst: number; worstFt: number };

export type GoAroundFacts = {
  fromFt: number; // the radio height when it began (TOGA)
  lowestFt: number; // the lowest after it
  captured: boolean; // the go-around altitude captured
  // false: a climb-away without TOGA, so without SRS, GA TRK and the
  // go-around phase (FCTM NO-180 p.212); absent: with TOGA.
  toga?: boolean;
};

// The autopilot on the approach (absent: recorded before 1 Dec 2026, or
// no AP below 1,000 ft): the lowest radio height it flew to and the landing
// capability there, LAND's height, an autoland's configuration and the
// tower's wind (LIM-22-10 and 22-20).
export type AutopilotFacts = {
  lowestFt: number;
  capability: Capability | null;
  landFt: number | null; // LAND engaged at; null: not
  autoland: boolean; // engaged at the touchdown
  conf: ConfId | null; // at the touchdown
  windOk: boolean | null; // the tower wind within HW 30, TW 10, XW 20 kt; null: none entered
};

export type LandingFacts = {
  touchdown: Touchdown;
  peakG: number;
  bounced: boolean;
  tailStrike: boolean;
  spoilersOut?: boolean; // absent: recorded before 1 Dec 2026
};

// The approach once it ended: what the log saves (version 1).
export type ApproachFacts = {
  v: 1;
  outcome: Outcome;
  gateFt: number;
  dhFt: number; // the minimum's height above the threshold
  // The minimum as entered (PERF APPR): the DA in BARO, the DH in RADIO;
  // absent: a 200 ft radio DH (recorded before 1 Dec 2026).
  minimum?: Minima;
  ceilingFt: number | null; // the cloud's base; null: none
  startFt: number; // the radio height at the start
  gate: GateFacts | null; // null: started under it, or never down to it
  callouts: Partial<Record<Callout, CalloutFacts>>;
  goAround: GoAroundFacts | null;
  landing: LandingFacts | null;
  crash: CrashCause | null;
  autopilot?: AutopilotFacts;
};

// ---- The recorder ----

type Monitored = {
  speedErrKt: number;
  sinkFpm: number;
  bankDeg: number;
  pitchDeg: number;
  locDots: number;
  gsDots: number;
  gsValid: boolean;
};

export type ApproachRecord = {
  t: number;
  gateFt: number;
  dhFt: number; // the minimum's height above the threshold
  minimum: Minima;
  ceilingFt: number | null;
  startFt: number;
  raFt: number; // at the last step
  m: Monitored | null; // smoothed
  over: Record<Callout, number>; // s beyond its limit
  called: Record<Callout, boolean>; // this time beyond it is counted
  callouts: Partial<Record<Callout, CalloutFacts>>;
  gate: GateFacts | null;
  goAround: (GoAroundFacts & { t: number }) | null;
  lowestFt: number; // the lowest radio height on the approach
  climbS: number; // s more than CLIMB_AWAY_FT above it
  autopilot: { lowestFt: number; capability: Capability | null; landFt: number | null; autoland: boolean; conf: ConfId | null } | null;
  ctxWind: { headKt: number; crossKt: number } | null; // the tower's along and across the runway
  landing: LandingRecord;
  crashT: number | null;
  crash: CrashCause | null;
  due: Outcome | null; // the approach has ended: its debrief is due
};

const perCallout = <T>(v: T) => Object.fromEntries(CALLOUTS.map((c) => [c, v])) as Record<Callout, T>;

// approachWind: PERF APPR's (the tower's, without the gusts), for the
// autoland's wind limits.
export type ApproachContext = { p: AircraftProfile; vappKt: number; ils?: RunwayILS; approachWind?: { fromDeg: number; speedKt: number } };

// The autopilot's limits (FCOM LIM-22-10, LIM-22-20 p.1046-1047): not
// below 160 ft on an ILS without CAT 2 or CAT 3 on the FMA; the autoland
// in CONF 3 or FULL, within the tower's wind; LAND by 350 ft (PRO-NOR-SRP
// p.678: the PF announces LAND at 350 ft).
export const AP_MIN_CAT1_FT = 160;
export const LAND_BY_FT = 350;
export const AUTOLAND_WIND = { headKt: 30, tailKt: 10, crossKt: 20 };
const AP_WATCHED_FT = 1000;

// From the start (its state, and the setup's cloud base).
export function approachInit(
  c: ApproachContext,
  s0: AircraftState,
  weather: { ceilingFt: number | null; minimum?: Minima }
): ApproachRecord {
  const ils = c.ils ?? GAME_ILS;
  const raFt = radioHeightOr(c.p, s0, groundElevAt(ils, s0.x, s0.y));
  const minimum = weather.minimum ?? GAME_MINIMA;
  return {
    t: 0,
    gateFt: gateFor(weather.ceilingFt),
    dhFt: Math.round(minimaHeightFt(minimum, ils)),
    minimum,
    ceilingFt: weather.ceilingFt,
    startFt: raFt,
    raFt,
    m: null,
    over: perCallout(0),
    called: perCallout(false),
    callouts: {},
    gate: null,
    goAround: null,
    lowestFt: raFt,
    climbS: 0,
    autopilot: null,
    ctxWind: c.approachWind ? windComponents(c.approachWind.fromDeg, c.approachWind.speedKt, ils.runwayCourseRad * R2D) : null,
    landing: RECORD_INIT,
    crashT: null,
    crash: null,
    due: null,
  };
}

// The deviations in dots as the PFD shows them, from the receivers
// (sim/world/ils.ts, ilsReceiver: what the PM sees), the index stopping a
// little past the scale's end.
const shownDots = (d: number) => Math.max(-2.2, Math.min(2.2, d));
function monitored(c: ApproachContext, ils: RunwayILS, s: AircraftState, out: AutoflightOutput): Monitored {
  const rx = ilsReceiver(s, ils, ilsAntennaUpM(c.p, s));
  const casKt = tasToCas(s.vTAS, -s.z) * MS_TO_KT;
  return {
    speedErrKt: casKt - (out.speed?.kt ?? c.vappKt),
    sinkFpm: -verticalSpeed(s) * MS_TO_FPM,
    bankDeg: s.phi * R2D,
    pitchDeg: s.theta * R2D,
    locDots: shownDots(rx.locDots),
    gsDots: shownDots(rx.gsDots),
    gsValid: rx.gsValid,
  };
}

const smooth = (a: Monitored, b: Monitored, k: number): Monitored => ({
  speedErrKt: a.speedErrKt + (b.speedErrKt - a.speedErrKt) * k,
  sinkFpm: a.sinkFpm + (b.sinkFpm - a.sinkFpm) * k,
  bankDeg: a.bankDeg + (b.bankDeg - a.bankDeg) * k,
  pitchDeg: a.pitchDeg + (b.pitchDeg - a.pitchDeg) * k,
  locDots: a.locDots + (b.locDots - a.locDots) * k,
  gsDots: a.gsDots + (b.gsDots - a.gsDots) * k,
  gsValid: b.gsValid,
});

// A callout's value, signed as GateFacts, and the value its limits are on.
const signedValue = (c: Callout, m: Monitored): number =>
  c === "SPEED" ? m.speedErrKt : c === "SINK RATE" ? m.sinkFpm : c === "BANK" ? m.bankDeg : c === "PITCH" ? m.pitchDeg : c === "LOC" ? m.locDots : m.gsDots;
const limitValue = (c: Callout, signed: number) => (c === "BANK" || c === "LOC" || c === "GLIDE" ? Math.abs(signed) : signed);
// How far past its limits a value is (0 within them).
export function excess(c: Callout, signed: number): number {
  const v = limitValue(c, signed);
  const l = CALLOUT_LIMITS[c];
  return v < l.lo ? l.lo - v : v > l.hi ? v - l.hi : 0;
}
export function farOut(c: Callout, signed: number): boolean {
  const v = limitValue(c, signed);
  const l = CALLOUT_LIMITS[c];
  return v < l.poorLo || v > l.poorHi;
}

const LADDER: readonly ConfId[] = ["0", "1", "1+F", "2", "3", "FULL"];

function gateFacts(p: AircraftProfile, s: AircraftState, m: Monitored, heightFt: number): GateFacts {
  return {
    heightFt,
    conf: LADDER[Math.max(0, Math.min(LADDER.length - 1, Math.floor(s.confPos + 1e-6)))],
    gearDown: s.gearPos >= 1,
    speedErrKt: m.speedErrKt,
    locDots: m.locDots,
    gsDots: m.gsValid ? m.gsDots : null,
    vsFpm: -m.sinkFpm,
    bankDeg: m.bankDeg,
    pitchDeg: m.pitchDeg,
    thrustAboveIdle: s.n1 > idleFor(p, true, s.confPos) + IDLE_MARGIN,
  };
}
// N1 above the approach idle by this much counts as above idle.
const IDLE_MARGIN = 0.02;

// The gate's checks, each within its limit or not.
export function gateChecks(g: GateFacts) {
  const within = (c: Callout, v: number) => excess(c, v) === 0;
  return {
    config: g.conf === "FULL" && g.gearDown,
    speed: within("SPEED", g.speedErrKt),
    loc: within("LOC", g.locDots),
    glide: g.gsDots !== null && within("GLIDE", g.gsDots),
    sink: within("SINK RATE", -g.vsFpm),
    bank: within("BANK", g.bankDeg),
    pitch: within("PITCH", g.pitchDeg),
  };
}
export const isStable = (g: GateFacts) => Object.values(gateChecks(g)).every(Boolean);

// One step of the flight model: prev and s, the state before and after it;
// out, the autoflight's output for it (its phase and modes, the speed
// target). Once the approach has ended (`due`) the record no longer
// changes.
export function approachStep(
  r: ApproachRecord,
  prev: AircraftState,
  s: AircraftState,
  out: AutoflightOutput,
  dt: number,
  c: ApproachContext,
  recordedLanding?: LandingRecord // gameTick has already stepped the landing recorder
): ApproachRecord {
  if (r.due) return r;
  const ils = c.ils ?? GAME_ILS;
  const t = r.t + dt;
  const raFt = radioHeightOr(c.p, s, groundElevAt(ils, s.x, s.y));
  const apOn = out.af.ap1 || out.af.ap2;
  const landing = recordedLanding ?? recordStep(r.landing, prev, s, dt, { p: c.p, vappKt: c.vappKt, ils, ap: apOn });
  const next: ApproachRecord = { ...r, t, raFt, landing };
  // The autopilot below 1,000 ft, until the touchdown.
  if (!r.goAround && r.landing.touchdown === null) {
    const ap = r.autopilot;
    if (apOn && !s.onGround && raFt <= AP_WATCHED_FT && (!ap || raFt < ap.lowestFt)) {
      next.autopilot = { ...(ap ?? { landFt: null, autoland: false, conf: null }), lowestFt: raFt, capability: out.af.capability ?? null };
    }
    const now = next.autopilot;
    if (now && now.landFt === null && out.af.vertical === "LAND") next.autopilot = { ...now, landFt: raFt };
    if (now && landing.touchdown !== null) {
      next.autopilot = { ...(next.autopilot ?? now), autoland: apOn, conf: LADDER[Math.max(0, Math.min(LADDER.length - 1, Math.floor(s.confPos + 1e-6)))] };
    }
  }
  if (s.crashed && r.crashT === null) {
    next.crashT = t;
    next.crash = crashCause(c.p, s);
  }

  // A go-around: the thrust levers to TOGA with the flaps out start the
  // autoflight's GO AROUND phase. Or a climb-away without it: well above
  // the lowest point of the approach for a while, before any touchdown.
  if (!r.goAround) {
    const airborne = !s.onGround && !s.crashed;
    const lowestFt = airborne ? Math.min(r.lowestFt, raFt) : r.lowestFt;
    const climbS = airborne && landing.tdT === null && raFt > lowestFt + CLIMB_AWAY_FT ? r.climbS + dt : 0;
    next.lowestFt = lowestFt;
    next.climbS = climbS;
    if (out.af.phase === "GO AROUND" && airborne) next.goAround = { t, fromFt: raFt, lowestFt: raFt, captured: false };
    else if (climbS >= CLIMB_AWAY_S) next.goAround = { t, fromFt: lowestFt, lowestFt, captured: false, toga: false };
  } else {
    const lowestFt = s.onGround || s.crashed ? 0 : Math.min(r.goAround.lowestFt, raFt);
    const altFt = -s.z * M_TO_FT;
    const captured =
      r.goAround.captured ||
      out.af.vertical === "ALT*" ||
      out.af.vertical === "ALT" ||
      Math.abs(altFt - out.af.fcu.altitudeFt) < GA_ALT_REACHED_FT;
    if (lowestFt !== r.goAround.lowestFt || captured !== r.goAround.captured) next.goAround = { ...r.goAround, lowestFt, captured };
  }

  // The approach, until a go-around, the touchdown or a crash.
  if (!next.goAround && landing.touchdown === null && !s.onGround && !s.crashed) {
    const now = monitored(c, ils, s, out);
    const m = r.m === null ? now : smooth(r.m, now, 1 - Math.exp(-dt / SMOOTH_TAU_S));
    next.m = m;
    if (r.gate === null && r.raFt > r.gateFt && raFt <= r.gateFt) next.gate = gateFacts(c.p, s, m, r.gateFt);
    const over = { ...r.over };
    const called = { ...r.called };
    const callouts = { ...r.callouts };
    for (const k of CALLOUTS) {
      const v = signedValue(k, m);
      const watched = raFt <= CALLOUTS_FROM_FT && raFt > (k === "GLIDE" ? GLIDE_TO_FT : CALLOUTS_TO_FT) && (k !== "GLIDE" || m.gsValid);
      if (!watched || excess(k, v) === 0) {
        over[k] = 0;
        called[k] = false;
        continue;
      }
      over[k] += dt;
      if (over[k] < PERSIST_S[k]) continue;
      const was = callouts[k];
      const worse = !was || excess(k, v) > excess(k, was.worst);
      callouts[k] = {
        count: (was?.count ?? 0) + (called[k] ? 0 : 1),
        worst: worse ? v : was.worst,
        worstFt: worse ? raFt : was.worstFt,
      };
      called[k] = true;
    }
    next.over = over;
    next.called = called;
    next.callouts = callouts;
  }

  // Landed: rolled out, or some time on; bounced back into the air with no
  // go-around, landed all the same. A go-around (from a touch of the
  // runway too) once it levels off.
  const sinceTd = landing.tdT === null ? null : t - landing.tdT;
  if (next.crashT !== null) {
    if (t - next.crashT >= DEBRIEF_CRASH_S) next.due = "crash";
  } else if (sinceTd !== null && s.onGround && (groundSpeed(s) * MS_TO_KT <= DEBRIEF_ROLL_KT || sinceTd >= DEBRIEF_ROLL_S)) {
    next.due = "landed";
  } else if (sinceTd !== null && !next.goAround && sinceTd >= DEBRIEF_ROLL_S) {
    next.due = "landed";
  } else if (next.goAround && !s.onGround && (next.goAround.captured || t - next.goAround.t >= DEBRIEF_GA_S)) {
    next.due = "go-around";
  }
  return next;
}

// ---- The facts, once it has ended ----

// Saved to a tenth or a hundredth (divided by a whole number, so that
// 0.3 is saved as 0.3, not 0.30000000000000004). Not the touchdown: the
// debrief scores it, and it must score what the landing report and
// Statistics score (the raw record), to the point.
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

// Once the approach has ended (`due`), what the debrief shows.
export const approachFacts = (r: ApproachRecord): ApproachFacts | null => (r.due ? factsOf(r, r.due) : null);

// Left before its debrief was due (the game closed or restarted), how the
// approach was ending: a crash, a touchdown, a go-around (one begun after
// a touchdown counts, as a touch and go); null when it had not ended (left
// on final). Kept all the same, as the landing game's history keeps a
// landing left before its report.
export function outcomeSoFar(r: ApproachRecord): Outcome | null {
  if (r.due) return r.due;
  if (r.crashT !== null) return "crash";
  const tdT = r.landing.tdT;
  if (r.goAround && (tdT === null || r.goAround.t > tdT)) return "go-around";
  return tdT !== null ? "landed" : null;
}
export function approachFactsSoFar(r: ApproachRecord): ApproachFacts | null {
  const outcome = outcomeSoFar(r);
  return outcome ? factsOf(r, outcome) : null;
}

function factsOf(r: ApproachRecord, outcome: Outcome): ApproachFacts {
  const td = r.landing.touchdown;
  const g = r.gate;
  const callouts: Partial<Record<Callout, CalloutFacts>> = {};
  for (const k of CALLOUTS) {
    const f = r.callouts[k];
    if (f) callouts[k] = { count: f.count, worst: k === "SINK RATE" ? Math.round(f.worst) : r2(f.worst), worstFt: Math.round(f.worstFt) };
  }
  return {
    v: 1,
    outcome,
    gateFt: r.gateFt,
    dhFt: r.dhFt,
    minimum: r.minimum,
    ceilingFt: r.ceilingFt,
    startFt: Math.round(r.startFt),
    gate: g && {
      heightFt: g.heightFt,
      conf: g.conf,
      gearDown: g.gearDown,
      speedErrKt: r1(g.speedErrKt),
      locDots: r2(g.locDots),
      gsDots: g.gsDots === null ? null : r2(g.gsDots),
      vsFpm: Math.round(g.vsFpm),
      bankDeg: r1(g.bankDeg),
      pitchDeg: r1(g.pitchDeg),
      ...(g.thrustAboveIdle !== undefined ? { thrustAboveIdle: g.thrustAboveIdle } : {}),
    },
    callouts,
    goAround: r.goAround && {
      fromFt: Math.round(r.goAround.fromFt),
      lowestFt: Math.round(r.goAround.lowestFt),
      captured: r.goAround.captured,
      ...(r.goAround.toga === false ? { toga: false } : {}),
    },
    landing: td && {
      touchdown: { ...td },
      peakG: r.landing.peakG,
      bounced: r.landing.bounced,
      tailStrike: r.landing.tailStrike,
      spoilersOut: r.landing.spoilersOut,
    },
    crash: r.crash,
    ...(r.autopilot ? { autopilot: autopilotFacts(r.autopilot, r.ctxWind) } : {}),
  };
}

function autopilotFacts(a: NonNullable<ApproachRecord["autopilot"]>, wind: { headKt: number; crossKt: number } | null): AutopilotFacts {
  return {
    lowestFt: Math.round(a.lowestFt),
    capability: a.capability,
    landFt: a.landFt === null ? null : Math.round(a.landFt),
    autoland: a.autoland,
    conf: a.conf,
    windOk:
      wind === null
        ? null
        : wind.headKt <= AUTOLAND_WIND.headKt && -wind.headKt <= AUTOLAND_WIND.tailKt && Math.abs(wind.crossKt) <= AUTOLAND_WIND.crossKt,
  };
}

// ---- The debrief, in words ----

export type Tone = Verdict | "info";
export type DebriefRow = { label: string; value: string; tone: Tone };
export type DebriefSection = { title: string; rows: DebriefRow[] };
export type Debrief = {
  headline: string;
  tone: Tone;
  line: string; // under the headline
  sections: DebriefSection[];
  landing: LandingReport | null; // the touchdown's score, when it landed
  stable: boolean | null; // at the gate; null: started under it, or never down to it
  calloutCount: number;
};

const ft = (v: number) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
// "3 kt fast", "6 kt slow", "on target".
function speedText(errKt: number): string {
  const kt = Math.round(errKt);
  return kt === 0 ? "on target" : `${Math.abs(kt)} kt ${kt > 0 ? "fast" : "slow"}`;
}
// "0.3 dot left"; "centred"; past two dots, the end of the scale.
function dots(d: number, ifNegative: string, ifPositive: string): string {
  const a = Math.abs(d);
  if (a < 0.05) return "centred";
  const side = d > 0 ? ifPositive : ifNegative;
  if (a >= 2.15) return `full scale ${side}`;
  return `${a.toFixed(1)} ${a >= 1.05 ? "dots" : "dot"} ${side}`;
}
const confText = (conf: ConfId, gearDown: boolean) =>
  `${conf === "0" ? "Clean" : `CONF ${conf}`}, gear ${gearDown ? "down" : "not down"}`;

// A callout's worst value in words.
export function calloutValue(k: Callout, v: number): string {
  switch (k) {
    case "SPEED":
      return speedText(v);
    case "SINK RATE":
      return `${ft(v)} fpm`;
    case "BANK":
      return `${Math.abs(v).toFixed(0)}° ${v > 0 ? "right" : "left"}`;
    case "PITCH":
      return `${v.toFixed(1)}°`;
    case "LOC":
      return dots(v, "right", "left");
    case "GLIDE":
      return dots(v, "high", "low");
  }
}

const CRASH_TEXT: Record<CrashCause, string> = {
  "GEAR NOT DOWN": "The gear was not down",
  "WING STRIKE": "A wing struck the runway",
  "HARD LANDING": "Too hard a touchdown",
};

const landingRecordOf = (l: LandingFacts, crashed: boolean): LandingRecord => ({
  ...RECORD_INIT,
  touchdown: l.touchdown,
  tdT: 0,
  peakG: l.peakG,
  bounced: l.bounced,
  tailStrike: l.tailStrike,
  crashed,
  spoilersOut: l.spoilersOut ?? false,
});

export function debriefOf(f: ApproachFacts): Debrief {
  const sections: DebriefSection[] = [];
  const stable = f.gate ? isStable(f.gate) : null;
  const imc = f.gateFt === GATE_IMC_FT;
  const gateName = `${ft(f.gateFt)} ft`;
  const belowMinima = f.ceilingFt !== null && f.ceilingFt < f.dhFt;
  // Down to 1,000 ft before it ended (a go-around above it did not).
  const finalFlown = f.outcome !== "go-around" || f.startFt <= CALLOUTS_FROM_FT || (f.goAround?.fromFt ?? Infinity) <= CALLOUTS_FROM_FT;
  const gateTitle = `The gate · ${gateName} ${imc ? "in cloud" : "when visual"}`;

  // The gate.
  if (f.gate) {
    const g = f.gate;
    const ok = gateChecks(g);
    const tone = (good: boolean): Tone => (good ? "good" : "poor");
    const rows: DebriefRow[] = [
      { label: "Configuration", value: confText(g.conf, g.gearDown), tone: tone(ok.config) },
      { label: "Speed", value: speedText(g.speedErrKt), tone: tone(ok.speed) },
      { label: "Localizer", value: dots(g.locDots, "right", "left"), tone: tone(ok.loc) },
      { label: "Glideslope", value: g.gsDots === null ? "not received" : dots(g.gsDots, "high", "low"), tone: tone(ok.glide) },
      { label: "Sink rate", value: `${ft(-g.vsFpm)} fpm`, tone: tone(ok.sink) },
    ];
    // "Thrust stabilised, usually above idle" (NO-110 p.164): shown, and
    // fair at idle, as "usually" allows it.
    if (g.thrustAboveIdle !== undefined) {
      rows.push({ label: "Thrust", value: g.thrustAboveIdle ? "above idle" : "at idle", tone: g.thrustAboveIdle ? "good" : "fair" });
    }
    if (!ok.bank) rows.push({ label: "Bank", value: calloutValue("BANK", g.bankDeg), tone: "poor" });
    if (!ok.pitch) rows.push({ label: "Pitch", value: calloutValue("PITCH", g.pitchDeg), tone: "poor" });
    sections.push({ title: gateTitle, rows });
  } else if (f.startFt <= f.gateFt) {
    sections.push({
      title: gateTitle,
      rows: [{ label: `Started at ${ft(f.startFt)} ft`, value: "under the gate", tone: "info" }],
    });
  }

  // The PM's callouts, below 1,000 ft.
  let calloutCount = 0;
  if (finalFlown) {
    const rows: DebriefRow[] = [];
    for (const k of CALLOUTS) {
      const c = f.callouts[k];
      if (!c) continue;
      calloutCount += c.count;
      rows.push({
        label: c.count > 1 ? `${k} ×${c.count}` : k,
        value: `${calloutValue(k, c.worst)} at ${ft(c.worstFt)} ft`,
        tone: farOut(k, c.worst) ? "poor" : "fair",
      });
    }
    if (rows.length === 0) rows.push({ label: "None", value: "all within limits", tone: "good" });
    sections.push({ title: `The PM's callouts below ${ft(CALLOUTS_FROM_FT)} ft`, rows });
  }

  let headline: string;
  let tone: Tone;
  let line: string;
  let landing: LandingReport | null = null;
  // "DA 205 ft" (BARO) or "DH 200 ft" (RADIO); older entries "200 ft".
  const minimum = f.minimum ? `${f.minimum.ref === "BARO" ? "DA" : "DH"} ${ft(f.minimum.ft)} ft` : `${ft(f.dhFt)} ft`;

  if (f.outcome === "go-around" && f.goAround) {
    const ga = f.goAround;
    const noToga = ga.toga === false;
    const atMinimum = belowMinima && ga.fromFt >= f.dhFt - MINIMUM_SLACK_FT && ga.fromFt <= f.dhFt + MINIMUM_EARLY_FT;
    const late = belowMinima && ga.fromFt < f.dhFt - MINIMUM_SLACK_FT;
    sections.push({
      title: "The go-around",
      rows: [
        {
          label: "Began at",
          value: `${ft(ga.fromFt)} ft${late ? `, under the ${minimum} minimum` : ""}`,
          tone: atMinimum ? "good" : late ? "fair" : "info",
        },
        { label: "Lowest", value: `${ft(ga.lowestFt)} ft`, tone: ga.lowestFt < CALLOUTS_TO_FT ? "fair" : "info" },
        ...(noToga ? [{ label: "Thrust levers", value: "not to TOGA", tone: "fair" as Tone }] : []),
        { label: "Go-around altitude", value: ga.captured ? "captured" : "not reached", tone: ga.captured ? "good" : "info" },
      ],
    });
    if (noToga) {
      headline = "Go-around without TOGA";
      tone = "fair";
      line = "TOGA engages SRS, GA TRK and the go-around phase";
    } else if (atMinimum) {
      headline = "Go-around at the minimum";
      tone = "good";
      line = `In cloud at ${minimum}: the right call`;
    } else if (late) {
      headline = "Late go-around";
      tone = "fair";
      line = `In cloud at ${minimum}: go around at the minimum, not under it`;
    } else if (stable === false) {
      headline = "Go-around";
      tone = "good";
      line = `Not stable at ${gateName}: the right call`;
    } else if (calloutCount > 0) {
      headline = "Go-around";
      tone = "good";
      line = "After the callouts: the right call";
    } else {
      headline = "Go-around";
      tone = "info";
      line = `From ${ft(ga.fromFt)} ft${ga.captured ? ", level at the go-around altitude" : ""}`;
    }
  } else if (f.outcome === "crash") {
    if (f.landing) landing = landingReport(landingRecordOf(f.landing, true));
    headline = "Crash";
    tone = "poor";
    line = f.crash ? CRASH_TEXT[f.crash] : "The aircraft hit the ground";
    if (f.landing && f.crash === "HARD LANDING") line += `: ${ft(f.landing.touchdown.sinkFpm)} fpm`;
    if (f.landing && f.crash === "WING STRIKE") line += `: ${Math.abs(f.landing.touchdown.bankDeg).toFixed(0)}° of bank`;
  } else {
    if (f.landing) landing = landingReport(landingRecordOf(f.landing, false));
    const landed = landing ? `${landing.grade} landing · ${landing.score}` : "Landed";
    if (belowMinima) {
      sections.push({
        title: `The minimum · ${minimum}`,
        rows: [{ label: `In cloud at ${minimum}`, value: "a go-around was due", tone: "poor" }],
      });
    }
    if (f.landing?.tailStrike) {
      // Damage before how the approach was flown, which its sections say.
      headline = "Tail strike";
      tone = "poor";
      line = "The tail hit the runway: the aircraft needs an inspection";
    } else if (belowMinima) {
      headline = "Landed under the minimum";
      tone = "poor";
      line = `No visual reference at ${minimum}: a go-around was due`;
    } else if (stable === false) {
      headline = "Unstable approach";
      tone = "poor";
      line = `Not stable at ${gateName}: a go-around was due`;
    } else if (calloutCount > 0) {
      headline = calloutCount === 1 ? "1 callout on final" : `${calloutCount} callouts on final`;
      tone = "fair";
      line = landed;
    } else {
      headline = "Stable approach";
      tone = "good";
      line = landed;
    }
  }
  // The autopilot's limits.
  const ap = f.autopilot;
  if (ap && f.outcome !== "go-around") {
    const rows: DebriefRow[] = [];
    const cat2 = ap.capability !== null && ap.capability !== "CAT 1";
    if (ap.autoland) {
      rows.push({ label: "Autoland", value: ap.capability ?? "no capability", tone: cat2 ? "good" : "poor" });
      if (!cat2) rows.push({ label: "Capability", value: "CAT 2 or 3 needed for an autoland", tone: "poor" });
      if (ap.landFt === null || ap.landFt < LAND_BY_FT) {
        rows.push({ label: "LAND", value: ap.landFt === null ? "not engaged" : `only at ${ft(ap.landFt)} ft`, tone: "poor" });
      }
      if (ap.conf !== "3" && ap.conf !== "FULL") rows.push({ label: "Configuration", value: `CONF ${ap.conf}: CONF 3 or FULL`, tone: "poor" });
      if (ap.windOk === false) rows.push({ label: "Tower wind", value: "beyond the autoland limits: a CAT I approach, the AP off by 160 ft", tone: "poor" });
    } else {
      const low = ap.lowestFt < AP_MIN_CAT1_FT && !cat2;
      rows.push({
        label: "AP off at",
        value: `${ft(ap.lowestFt)} ft${low ? `: under ${AP_MIN_CAT1_FT} ft without CAT 2 or 3` : ""}`,
        tone: low ? "poor" : "info",
      });
    }
    sections.push({ title: "The autopilot", rows });
    if (rows.some((row) => row.tone === "poor") && tone !== "poor") {
      headline = ap.autoland ? "Autoland outside its limits" : "Autopilot under its minimum";
      tone = "poor";
      line = ap.autoland ? "FCOM LIM-22-20: CAT 2 or 3, CONF 3 or FULL, the wind" : `FCOM LIM-22-10: ${AP_MIN_CAT1_FT} ft on a CAT 1 ILS`;
    }
  }
  if (landing) {
    sections.push({
      title: f.outcome === "crash" ? "The touchdown" : `Touchdown · ${landing.grade} ${landing.score}`,
      rows: landing.items.map((i) => ({ label: i.label, value: i.value, tone: i.verdict })),
    });
  }
  return { headline, tone, line, sections, landing, stable, calloutCount };
}
