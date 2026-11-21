// Every landing the game has scored: the approaches' and the Challenge's,
// each with its report (decided 18 Nov 2026, the user: Statistics lists
// them, and each opens as the Challenge's report card does at the end).
// Oldest first; Statistics shows the newest first. Pure: historyStore.ts
// keeps them on the device.
import type { LandingReport, ReportItem, Verdict } from "@/sim/game/landing";

export type LandingKind = "approach" | "challenge";
export type LandingEntry = {
  id: string;
  at: string; // ISO time of the landing
  kind: LandingKind;
  title: string; // "3 NM, 20° from the right"; "Challenge"
  detail: string; // "Calm · no turbulence · no ceiling"
  report: LandingReport;
  // The Challenge's figure for the ranking, its touchdown's load factor
  // (sim/game/landing.ts, rankingCheck): null when the landing does not
  // count; absent on the approaches and on Challenges flown before the
  // ranking (21 Nov 2026), which kept no figure.
  rankingG?: number | null;
};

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
  return { score: r.score, grade: r.grade, crashed: r.crashed === true, items };
}

function parseEntry(o: unknown): LandingEntry | null {
  if (!o || typeof o !== "object") return null;
  const e = o as Record<string, unknown>;
  const report = parseReport(e.report);
  if (!report || !isText(e.id) || !isText(e.at) || (e.kind !== "approach" && e.kind !== "challenge")) return null;
  const entry: LandingEntry = { id: e.id, at: e.at, kind: e.kind, title: isText(e.title) ? e.title : "", detail: isText(e.detail) ? e.detail : "", report };
  if (e.kind === "challenge" && (e.rankingG === null || (isNumber(e.rankingG) && e.rankingG >= 1))) entry.rankingG = e.rankingG;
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

// Home's line about them: how many, and the best score.
export function historySummary(h: LandingEntry[]): { count: number; best: number | null } {
  return { count: h.length, best: h.length ? Math.max(...h.map((e) => e.report.score)) : null };
}
