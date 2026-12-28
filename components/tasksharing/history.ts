// What the user has done in Task Sharing: every practice session (a phase,
// how many items were graded and known) and every quiz run (all phases or
// one), with its time, so the progress screen shows how they are doing
// over time. Pure functions; the store is in stores.ts.
import type { FlightPhase } from "@/data/tasksharing";

export type RunKind = "practice" | "quiz";

export type Run = {
  id: string;
  at: string; // ISO 8601
  kind: RunKind;
  phaseId: string | null; // null: a quiz over every phase
  correct: number;
  answered: number; // items graded or answered (a practice session may stop early)
  total: number; // items there were
  durationS: number;
};

export const MAX_RUNS = 2000; // the oldest go once the file holds this many

export function parseRuns(text: string | null): Run[] | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || o.v !== 1 || !Array.isArray(o.runs)) return null;
    const runs: Run[] = [];
    for (const r of o.runs) {
      if (!r || typeof r.id !== "string" || typeof r.at !== "string") continue;
      if (r.kind !== "practice" && r.kind !== "quiz") continue;
      const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);
      runs.push({
        id: r.id,
        at: r.at,
        kind: r.kind,
        phaseId: typeof r.phaseId === "string" ? r.phaseId : null,
        correct: n(r.correct),
        answered: n(r.answered),
        total: n(r.total),
        durationS: n(r.durationS),
      });
    }
    return runs;
  } catch {
    return null;
  }
}

export const serializeRuns = (runs: Run[]) => JSON.stringify({ v: 1, runs: runs.slice(-MAX_RUNS) });

export const newRun = (r: Omit<Run, "id" | "at">): Run => ({
  ...r,
  id: `r-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
  at: new Date().toISOString(),
});

// Percent known, of the items there were (an early stop counts the rest
// as not known).
export const pct = (r: Pick<Run, "correct" | "total">) => (r.total > 0 ? Math.round((100 * r.correct) / r.total) : 0);

export type Summary = { count: number; bestPct: number; lastPct: number; lastAt: string };

// One kind of run on one phase (or, with null, the quiz over every phase).
export function summarize(runs: Run[], kind: RunKind, phaseId: string | null): Summary | null {
  const mine = runs.filter((r) => r.kind === kind && r.phaseId === phaseId);
  if (mine.length === 0) return null;
  const last = mine[mine.length - 1];
  return { count: mine.length, bestPct: Math.max(...mine.map(pct)), lastPct: pct(last), lastAt: last.at };
}

// The phases never practised or quizzed on their own.
export const untouched = (runs: Run[], phases: FlightPhase[]) =>
  phases.filter((p) => !runs.some((r) => r.phaseId === p.id));

// A short relative date for a list: today, yesterday, n days ago, or the date.
export function whenText(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  // Compare local calendar dates even when the day was only 23 hours long.
  const day = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const days = (day(now) - day(d)) / 86_400_000;
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: days > 330 ? "numeric" : undefined });
}
