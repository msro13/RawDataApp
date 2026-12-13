// Every memory-item debrief the game has given (decided 18 Nov 2026, the
// user: scored and kept in Statistics), from Home's drills and the setup's
// surprise failures. Kept apart from the landings (landing/history.ts), so
// the landing scores' best and average stay the landings', and an older
// build, which drops what it cannot read, never rewrites this file. Oldest
// first; Statistics shows the newest first. Pure: historyStore.ts keeps
// them on the device.
import { VERDICTS, type FailureReport } from "@/sim/failures/assess";
import { isFailureId, type FailureId } from "@/sim/failures/types";
import type { ReportItem, Verdict } from "@/sim/game/score";

export type FailureMode = "drill" | "surprise";
export type FailureEntry = {
  id: string;
  at: string; // ISO time of the debrief
  mode: FailureMode;
  level?: string; // a Career level flown as this drill (data/career.ts)
  title: string; // "WINDSHEAR"
  detail: string; // "Drill" or the approach's setup
  report: FailureReport;
};

export const FAILURE_HISTORY_MAX = 500;

const isText = (v: unknown): v is string => typeof v === "string";
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function parseItem(o: unknown): ReportItem | null {
  if (!o || typeof o !== "object") return null;
  const i = o as Record<string, unknown>;
  if (!isText(i.label) || !isText(i.value) || !VERDICTS.includes(i.verdict as Verdict)) return null;
  return {
    label: i.label,
    value: i.value,
    verdict: i.verdict as Verdict,
    lost: isNumber(i.lost) ? i.lost : 0,
    ...(isText(i.ref) ? { ref: i.ref } : {}),
  };
}

function parseReport(o: unknown): FailureReport | null {
  if (!o || typeof o !== "object") return null;
  const r = o as Record<string, unknown>;
  if (!isFailureId(r.failure) || !isNumber(r.score) || !isText(r.grade) || !Array.isArray(r.items)) return null;
  const items = r.items.map(parseItem).filter((i): i is ReportItem => i !== null);
  return {
    failure: r.failure,
    // Recorded before 1 Dec 2026, a caution's report had only its title.
    ...(r.variant === "caution" || r.title === "WINDSHEAR AHEAD (caution)" ? { variant: "caution" as const } : {}),
    title: isText(r.title) ? r.title : r.failure,
    score: r.score,
    grade: r.grade,
    crashed: r.crashed === true,
    items,
  };
}

function parseEntry(o: unknown): FailureEntry | null {
  if (!o || typeof o !== "object") return null;
  const e = o as Record<string, unknown>;
  const report = parseReport(e.report);
  if (!report || !isText(e.id) || !isText(e.at)) return null;
  return {
    id: e.id,
    at: e.at,
    mode: e.mode === "surprise" ? "surprise" : "drill",
    ...(isText(e.level) ? { level: e.level } : {}),
    title: isText(e.title) ? e.title : report.title,
    detail: isText(e.detail) ? e.detail : "",
    report,
  };
}

// The saved text's debriefs, or null when it does not read; one that does
// not read is left out.
export function parseFailureHistory(text: string | null): FailureEntry[] | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!Array.isArray(o)) return null;
    return o.map(parseEntry).filter((e): e is FailureEntry => e !== null);
  } catch {
    return null;
  }
}

export const serializeFailureHistory = (h: FailureEntry[]) => JSON.stringify(h);

export function newFailureEntry(e: Omit<FailureEntry, "id" | "at">, now = new Date()): FailureEntry {
  return { ...e, id: `${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: now.toISOString() };
}

export const withFailure = (h: FailureEntry[], e: FailureEntry) => [...h, e].slice(-FAILURE_HISTORY_MAX);

// Each drill's best score so far, for the drill list: flown as drills, the
// warning's (W/S AHEAD's caution scores its precautions on their own; a
// surprise came unannounced). Until 1 Dec 2026 every run counted, and an
// easy caution kept a warning's run from a new best.
export function bestByFailure(h: readonly FailureEntry[], mode: FailureMode = "drill"): Partial<Record<FailureId, number>> {
  const out: Partial<Record<FailureId, number>> = {};
  for (const e of h) {
    if (e.mode !== mode || e.report.variant === "caution") continue;
    const id = e.report.failure;
    out[id] = Math.max(out[id] ?? 0, e.report.score);
  }
  return out;
}

// The best before a report of the same kind: its failure, the caution or
// the warning, a drill or a surprise; null for the first.
export function bestLike(h: readonly FailureEntry[], r: FailureReport, mode: FailureMode): number | null {
  let best: number | null = null;
  for (const e of h) {
    if (e.mode === mode && e.report.failure === r.failure && e.report.variant === r.variant) best = Math.max(best ?? 0, e.report.score);
  }
  return best;
}
