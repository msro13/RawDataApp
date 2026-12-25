// Every landing the game has scored: the approaches' and the Challenge's,
// each with its report (decided 18 Nov 2026, the user: Statistics lists
// them, and each opens as the Challenge's report card does at the end).
// Oldest first; Statistics shows the newest first. Pure: historyStore.ts
// keeps them on the device.
import { SCORING, type LandingReport, type ReportItem, type Verdict } from "@/sim/game/landing";

// The landing game's three since 13 Dec 2026 (the plan's "Fun and
// progression" row): the Challenge, a Career level and the Daily Challenge.
export type LandingKind = "approach" | "challenge" | "career" | "daily";
const KINDS: readonly LandingKind[] = ["approach", "challenge", "career", "daily"];
// A landing of the landing game (not an approach's), which the Logbook
// lists under its Challenge filter.
export const isGameLanding = (e: Pick<LandingEntry, "kind">) => e.kind !== "approach";
export type LandingEntry = {
  id: string;
  at: string; // ISO time of the landing
  kind: LandingKind;
  level?: string; // a Career landing's level (data/career.ts)
  day?: string; // a Daily Challenge's day, UTC ("2026-12-13")
  title: string; // "3 NM, 20° from the right"; "Challenge"
  detail: string; // "Calm · no turbulence · no ceiling"
  report: LandingReport;
  // The Challenge's (and the Daily Challenge's) figure for the ranking, its
  // touchdown's load factor
  // (sim/game/landing.ts, rankingCheck): null when the landing does not
  // count; absent on the approaches and on Challenges flown before the
  // ranking (21 Nov 2026), which kept no figure.
  rankingG?: number | null;
  // The touchdown's figures for the badges (components/progress/badges.ts;
  // absent: recorded before 13 Dec 2026).
  td?: LandingFigures;
};

export type LandingFigures = { g: number; sinkFpm: number; centreM: number; distM?: number; bounced: boolean };

// The figures of a touchdown as the landing game records it.
export function landingFigures(rec: { peakG: number; bounced: boolean; touchdown: { sinkFpm: number; centreM: number; distM?: number } | null }): LandingFigures | undefined {
  if (!rec.touchdown) return undefined;
  const r2 = (v: number) => Math.round(v * 100) / 100;
  return { g: r2(rec.peakG), sinkFpm: Math.round(rec.touchdown.sinkFpm), centreM: r2(rec.touchdown.centreM), ...(isNumber(rec.touchdown.distM) ? { distM: Math.round(rec.touchdown.distM) } : {}), bounced: rec.bounced };
}

function parseFigures(o: unknown): LandingFigures | undefined {
  if (!o || typeof o !== "object") return undefined;
  const f = o as Record<string, unknown>;
  if (!isNumber(f.g) || !isNumber(f.sinkFpm) || !isNumber(f.centreM)) return undefined;
  return { g: f.g, sinkFpm: f.sinkFpm, centreM: f.centreM, ...(isNumber(f.distM) ? { distM: f.distM } : {}), bounced: f.bounced === true };
}

// The newest this many are kept (about 1 kB each).
export const HISTORY_MAX = 500;

const VERDICTS: Verdict[] = ["good", "fair", "poor"];
const isText = (v: unknown): v is string => typeof v === "string";
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function parseItem(o: unknown): ReportItem | null {
  if (!o || typeof o !== "object") return null;
  const i = o as Record<string, unknown>;
  if (!isText(i.label) || !isText(i.value) || !VERDICTS.includes(i.verdict as Verdict)) return null;
  return { label: i.label, value: i.value, verdict: i.verdict as Verdict, lost: isNumber(i.lost) ? i.lost : 0 };
}

function parseReport(o: unknown): LandingReport | null {
  if (!o || typeof o !== "object") return null;
  const r = o as Record<string, unknown>;
  if (!isNumber(r.score) || !isText(r.grade) || !Array.isArray(r.items)) return null;
  const items = r.items.map(parseItem).filter((i): i is ReportItem => i !== null);
  return { score: r.score, grade: r.grade, crashed: r.crashed === true, items, ...(isNumber(r.scoring) ? { scoring: r.scoring } : {}) };
}

function parseEntry(o: unknown): LandingEntry | null {
  if (!o || typeof o !== "object") return null;
  const e = o as Record<string, unknown>;
  const report = parseReport(e.report);
  const kind = KINDS.find((k) => k === e.kind);
  if (!report || !isText(e.id) || !isText(e.at) || !kind) return null;
  const entry: LandingEntry = { id: e.id, at: e.at, kind, title: isText(e.title) ? e.title : "", detail: isText(e.detail) ? e.detail : "", report };
  if (kind === "career" && isText(e.level)) entry.level = e.level;
  const td = parseFigures(e.td);
  if (td) entry.td = td;
  if (kind === "daily" && isText(e.day)) entry.day = e.day;
  if ((kind === "challenge" || kind === "daily") && (e.rankingG === null || (isNumber(e.rankingG) && e.rankingG >= 1))) entry.rankingG = e.rankingG;
  return entry;
}

// The saved text's landings, or null when it does not read; a landing that
// does not read is left out.
export function parseHistory(text: string | null): LandingEntry[] | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!Array.isArray(o)) return null;
    return o.map(parseEntry).filter((e): e is LandingEntry => e !== null);
  } catch {
    return null;
  }
}

export const serializeHistory = (h: LandingEntry[]) => JSON.stringify(h);

// A landing, timed now.
export function newLanding(e: Omit<LandingEntry, "id" | "at">, now = new Date()): LandingEntry {
  return { ...e, id: `${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: now.toISOString() };
}

// The history with a landing added, the oldest dropped past HISTORY_MAX.
export const withLanding = (h: LandingEntry[], e: LandingEntry) => [...h, e].slice(-HISTORY_MAX);

// The landings whose scores compare: today's scoring once one was flown
// under it, else every one. A 100 from before 25 Dec 2026, when it was easy,
// is not the best for ever.
export function comparable<E extends { report: Pick<LandingReport, "scoring"> }>(h: readonly E[]): readonly E[] {
  const now = h.filter((e) => e.report.scoring === SCORING);
  return now.length ? now : h;
}

// Home's line about them: how many, and the best score.
export function historySummary(h: LandingEntry[]): { count: number; best: number | null } {
  return { count: h.length, best: h.length ? Math.max(...comparable(h).map((e) => e.report.score)) : null };
}
