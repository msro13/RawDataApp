// The approaches flown, each with its setup and its debrief's facts
// (sim/game/approach.ts), kept on the device (logStore.ts) for the
// Approach tab (decided 18 Nov 2026, the design critique's finding 7: one
// job per tab; Home's card flies the next approach, the tab keeps the
// ones flown). Pure: the tests read and write it in Node.
import { WIND_RUNWAY, type SetupChoices } from "@/components/flightgame/setup/choices";
import { conditionsOf, conditionsSuffix, customConditions, type Conditions } from "@/components/flightgame/setup/conditions";
import { whereShort } from "@/components/flightgame/setup/describe";
import { ceilingText, turbulenceText, windLabel } from "@/components/flightgame/setup/weather";
import { CALLOUTS, debriefOf, isStable, type ApproachFacts, type Debrief } from "@/sim/game/approach";
import type { ConfId } from "@/sim/aircraft/profile";
import type { Capability } from "@/sim/autoflight/types";
import { TURN_DEG, turnWind } from "@/sim/world/runways";
import { parseWindText, windText, type Turbulence, type WindSetting } from "@/sim/world/wind";

// The setup it was flown in: Setup's choices without the stick's
// sensitivity, which is the tester's (Profile).
// Without the stick sensitivity, and without the surprise failure: an
// approach is logged only when no failure's alert came (FlightGameScreen),
// and flown again from the log it is an ordinary approach.
export type LoggedSetup = Omit<SetupChoices, "sens" | "surprise" | keyof Conditions> & Partial<Conditions>;
export type LoggedApproach = { id: string; at: string; setup: LoggedSetup; facts: ApproachFacts };

export const MAX_APPROACHES = 200; // the oldest go once the log holds this many
const VERSION = 1;

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const numOrNull = (v: unknown): v is number | null => v === null || num(v);
const CONFS: readonly ConfId[] = ["0", "1", "1+F", "2", "3", "FULL"];
const TURBULENCES: readonly Turbulence[] = ["NONE", "LIGHT", "MODERATE"];
const OUTCOMES: readonly ApproachFacts["outcome"][] = ["landed", "go-around", "crash"];
const CRASHES: readonly NonNullable<ApproachFacts["crash"]>[] = ["GEAR NOT DOWN", "WING STRIKE", "HARD LANDING"];
const CAPABILITIES: readonly Capability[] = ["CAT 1", "CAT 2", "CAT 3 SINGLE", "CAT 3 DUAL"];

// The facts as saved, or null when they do not read: an entry from a
// later version, or a damaged one, is left out rather than shown wrong.
export function parseFacts(o: unknown): ApproachFacts | null {
  const f = o as Partial<ApproachFacts> | null;
  if (!f || f.v !== 1 || !OUTCOMES.includes(f.outcome as ApproachFacts["outcome"])) return null;
  if (!num(f.gateFt) || !num(f.dhFt) || !numOrNull(f.ceilingFt) || !num(f.startFt)) return null;
  const g = f.gate;
  if (
    g !== null &&
    !(
      g &&
      num(g.heightFt) &&
      CONFS.includes(g.conf) &&
      typeof g.gearDown === "boolean" &&
      num(g.speedErrKt) &&
      num(g.locDots) &&
      numOrNull(g.gsDots) &&
      num(g.vsFpm) &&
      num(g.bankDeg) &&
      num(g.pitchDeg) &&
      (g.thrustAboveIdle === undefined || typeof g.thrustAboveIdle === "boolean")
    )
  )
    return null;
  const callouts: ApproachFacts["callouts"] = {};
  if (typeof f.callouts !== "object" || f.callouts === null) return null;
  for (const k of CALLOUTS) {
    const c = f.callouts[k];
    if (c === undefined) continue;
    if (!c || !num(c.count) || !num(c.worst) || !num(c.worstFt)) return null;
    callouts[k] = { count: c.count, worst: c.worst, worstFt: c.worstFt };
  }
  const ga = f.goAround;
  if (
    ga !== null &&
    !(ga && num(ga.fromFt) && num(ga.lowestFt) && typeof ga.captured === "boolean" && (ga.toga === undefined || typeof ga.toga === "boolean"))
  )
    return null;
  const l = f.landing;
  if (l !== null) {
    const td = l?.touchdown;
    if (
      !l ||
      !td ||
      !num(td.sinkFpm) ||
      !num(td.distM) ||
      !num(td.centreM) ||
      !num(td.casKt) ||
      !num(td.vappKt) ||
      !num(td.pitchDeg) ||
      !num(td.bankDeg) ||
      !numOrNull(td.floatS) ||
      typeof td.leversIdle !== "boolean" ||
      typeof td.crashed !== "boolean" ||
      !num(l.peakG) ||
      typeof l.bounced !== "boolean" ||
      typeof l.tailStrike !== "boolean" ||
      (td.spoilersArmed !== undefined && typeof td.spoilersArmed !== "boolean") ||
      (l.spoilersOut !== undefined && typeof l.spoilersOut !== "boolean")
    )
      return null;
  }
  if (f.crash !== null && !CRASHES.includes(f.crash as NonNullable<ApproachFacts["crash"]>)) return null;
  const m = f.minimum;
  if (m !== undefined && !(m && (m.ref === "BARO" || m.ref === "RADIO") && num(m.ft))) return null;
  const ap = f.autopilot;
  if (
    ap !== undefined &&
    !(
      ap &&
      num(ap.lowestFt) &&
      (ap.capability === null || CAPABILITIES.includes(ap.capability)) &&
      numOrNull(ap.landFt) &&
      typeof ap.autoland === "boolean" &&
      (ap.conf === null || CONFS.includes(ap.conf)) &&
      (ap.windOk === null || typeof ap.windOk === "boolean")
    )
  )
    return null;
  return {
    v: 1,
    outcome: f.outcome as ApproachFacts["outcome"],
    gateFt: f.gateFt,
    dhFt: f.dhFt,
    ...(m ? { minimum: { ref: m.ref, ft: m.ft } } : {}),
    ceilingFt: f.ceilingFt,
    startFt: f.startFt,
    gate: g ? { ...g } : null,
    callouts,
    goAround: ga ? { ...ga } : null,
    landing: l
      ? {
          touchdown: { ...l.touchdown },
          peakG: l.peakG,
          bounced: l.bounced,
          tailStrike: l.tailStrike,
          ...(l.spoilersOut !== undefined ? { spoilersOut: l.spoilersOut } : {}),
        }
      : null,
    crash: f.crash ?? null,
    ...(ap ? { autopilot: { ...ap } } : {}),
  };
}

function parseSetup(o: unknown, turnDeg: number): LoggedSetup | null {
  const s = o as Record<string, unknown> | null;
  if (!s || !num(s.dist) || !num(s.angle) || (s.side !== "L" && s.side !== "R") || !numOrNull(s.ceilingFt)) return null;
  const read = parseWindText(typeof s.wind === "string" ? s.wind : undefined);
  const wind = read && turnWind(read, turnDeg);
  const turbulence = TURBULENCES.find((t) => t === s.turbulence);
  if (!wind || !turbulence) return null;
  const w: WindSetting = { fromDeg: wind.fromDeg, speedKt: wind.speedKt, ...(wind.gustKt !== undefined ? { gustKt: wind.gustKt } : {}) };
  return { dist: s.dist, angle: s.angle, side: s.side, wind: w, turbulence, ceilingFt: s.ceilingFt, ...customConditions(conditionsOf(s)) };
}

// Newest last, as saved; entries that do not read are left out.
export function parseLog(text: string | null): LoggedApproach[] | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || o.v !== VERSION || !Array.isArray(o.approaches)) return null;
    const out: LoggedApproach[] = [];
    const turnDeg = o.rwy === WIND_RUNWAY ? 0 : TURN_DEG; // flown before runway 35 (choices.ts)
    for (const e of o.approaches) {
      if (!e || typeof e.id !== "string" || typeof e.at !== "string") continue;
      const setup = parseSetup(e.setup, turnDeg);
      const facts = parseFacts(e.facts);
      if (setup && facts) out.push({ id: e.id, at: e.at, setup, facts });
    }
    return out;
  } catch {
    return null;
  }
}

export const serializeLog = (log: LoggedApproach[]) =>
  JSON.stringify({
    v: VERSION,
    rwy: WIND_RUNWAY,
    approaches: log.slice(-MAX_APPROACHES).map((e) => ({ ...e, setup: { ...e.setup, wind: windText(e.setup.wind) } })),
  });

export const newApproach = (setup: LoggedSetup, facts: ApproachFacts, now = new Date()): LoggedApproach => ({
  id: `${now.getTime().toString(36)}-${Math.floor(Math.random() * 36 ** 4).toString(36)}`,
  at: now.toISOString(),
  setup,
  facts,
});

// What the Approach tab sums up: how many were flown, how many of those
// checked at the gate were stable, how they ended, the best landing.
export type LogSummary = {
  flown: number;
  checked: number; // reached the gate
  stable: number;
  landed: number;
  goArounds: number;
  crashes: number;
  bestLanding: { score: number; grade: string } | null;
};

export function logSummary(log: LoggedApproach[]): LogSummary {
  const s: LogSummary = { flown: log.length, checked: 0, stable: 0, landed: 0, goArounds: 0, crashes: 0, bestLanding: null };
  for (const e of log) {
    const f = e.facts;
    if (f.gate) {
      s.checked += 1;
      if (isStable(f.gate)) s.stable += 1;
    }
    if (f.outcome === "landed") s.landed += 1;
    else if (f.outcome === "go-around") s.goArounds += 1;
    else s.crashes += 1;
    if (f.outcome === "landed") {
      const d = debriefOf(f);
      if (d.landing && (!s.bestLanding || d.landing.score > s.bestLanding.score)) {
        s.bestLanding = { score: d.landing.score, grade: d.landing.grade };
      }
    }
  }
  return s;
}

// The entry's debrief (made from its facts each time it is shown).
export const debriefOfEntry = (e: LoggedApproach): Debrief => debriefOf(e.facts);

// "Today 14:05"; "Yesterday 09:12"; "Mon 17 Nov 14:05".
export function whenFlown(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(now) - day(d)) / 86_400_000);
  if (days === 0) return `Today ${time}`;
  if (days === 1) return `Yesterday ${time}`;
  const date = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: days > 300 ? "numeric" : undefined });
  return `${date} ${time}`;
}

// The setup in a line for the log: "10 NM, straight in · 060/12 · Cloud
// 500 ft"; and in full for its debrief.
export const setupLine = (s: LoggedSetup) =>
  `${whereShort(s)} · ${windLabel(s.wind)} · ${s.ceilingFt === null ? "No ceiling" : `Cloud ${s.ceilingFt.toLocaleString("en-GB")} ft`}${conditionsSuffix(s)}`;
export const setupText = (s: LoggedSetup) =>
  `${whereShort(s)} · ${windLabel(s.wind)} · ${turbulenceText(s.turbulence)} · ${ceilingText(s.ceilingFt, s.rain)}${conditionsSuffix(s)}`;

// The same setup (the stick's sensitivity apart): Home's card shows how
// its approach went last time only when it is the one flown.
export const sameSetup = (a: LoggedSetup, b: LoggedSetup) =>
  a.dist === b.dist &&
  a.angle === b.angle &&
  (a.angle === 0 || a.side === b.side) &&
  windText(a.wind) === windText(b.wind) &&
  a.turbulence === b.turbulence &&
  (a.rain ?? "off") === (b.rain ?? "off") &&
  (a.timeOfDay ?? "day") === (b.timeOfDay ?? "day") &&
  a.ceilingFt === b.ceilingFt;

// How it went, in a few words: "Stable approach · Smooth 84".
export function shortResult(e: LoggedApproach): string {
  const d = debriefOf(e.facts);
  return e.facts.outcome === "landed" && d.landing ? `${d.headline} · ${d.landing.grade} ${d.landing.score}` : d.headline;
}
