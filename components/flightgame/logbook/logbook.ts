// The logbook (decided 1 Dec 2026, the user: one logbook, Statistics merged
// into the Approach tab): everything flown, newest first, under three
// filters, each with one best.
// - Approaches: the approach log (debrief/log.ts), each with its debrief;
//   its best, the best-scored landing (logSummary).
// - Challenge: the landing game's landings (landing/history.ts: the
//   Challenge's, and since 13 Dec 2026 the Career's and the Daily
//   Challenge's), each opening on its report card; its best, the softest
//   ranked Challenge touchdown (the ranking's figure), else the best score.
// - Memory items: the drills' and surprises' debriefs (failures/history.ts);
//   its best, each drill's best as the drill list gives it.
// The approaches' landings, also in the landing history, are not listed
// twice: their debrief holds them. Pure: tested in components/__tests__/
// logbook.test.ts.
import { logSummary, type LoggedApproach } from "@/components/flightgame/debrief/log";
import type { FailureEntry } from "@/components/flightgame/failures/history";
import { comparable, isGameLanding, type LandingEntry } from "@/components/flightgame/landing/history";

export type LogFilter = "approaches" | "challenge" | "memory";
export const LOG_FILTERS: { id: LogFilter; label: string }[] = [
  { id: "approaches", label: "Approaches" },
  { id: "challenge", label: "Challenge" },
  { id: "memory", label: "Memory items" },
];
export const isLogFilter = (v: unknown): v is LogFilter => LOG_FILTERS.some((f) => f.id === v);

export type LogRow =
  | { kind: "approach"; at: string; e: LoggedApproach }
  | { kind: "challenge"; at: string; e: LandingEntry }
  | { kind: "memory"; at: string; e: FailureEntry };

export type LogSources = { approaches: readonly LoggedApproach[]; landings: readonly LandingEntry[]; failures: readonly FailureEntry[] };

// A filter's rows, newest first (the stores keep them oldest first).
export function logRows(src: LogSources, filter: LogFilter): LogRow[] {
  const rows: LogRow[] =
    filter === "approaches"
      ? src.approaches.map((e) => ({ kind: "approach" as const, at: e.at, e }))
      : filter === "challenge"
        ? src.landings.filter(isGameLanding).map((e) => ({ kind: "challenge" as const, at: e.at, e }))
        : src.failures.map((e) => ({ kind: "memory" as const, at: e.at, e }));
  return rows.reverse();
}

// The latest of everything flown, newest first (Home's recent flights).
export function recentRows(src: LogSources, count: number): LogRow[] {
  return LOG_FILTERS.flatMap((f) => logRows(src, f.id).slice(0, count))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, count);
}

// How many each filter holds (the chips' counts).
export function logCounts(src: LogSources): Record<LogFilter, number> {
  return {
    approaches: src.approaches.length,
    challenge: src.landings.filter(isGameLanding).length,
    memory: src.failures.length,
  };
}

// A filter's one best, as a figure and its label; null with nothing to
// judge.
export function logBest(src: LogSources, filter: LogFilter): { value: string; label: string } | null {
  if (filter === "approaches") {
    const b = logSummary([...src.approaches]).bestLanding;
    return b ? { value: String(b.score), label: `best landing, ${b.grade}` } : null;
  }
  if (filter === "challenge") {
    const ch = src.landings.filter(isGameLanding);
    const ranked = ch.filter((e) => e.kind === "challenge").map((e) => e.rankingG).filter((g): g is number => typeof g === "number");
    if (ranked.length > 0) return { value: `${Math.min(...ranked).toFixed(2)} g`, label: "softest touchdown" };
    if (ch.length === 0) return null;
    const best = comparable(ch).reduce((a, e) => (e.report.score > a.report.score ? e : a));
    return { value: String(best.report.score), label: `best landing, ${best.report.grade}` };
  }
  if (src.failures.length === 0) return null;
  const best = src.failures.reduce((a, e) => (e.report.score > a.report.score ? e : a));
  return { value: String(best.report.score), label: `best, ${best.report.title}` };
}
