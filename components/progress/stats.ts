// The pilot's statistics on Profile (14 Dec 2026, the user: a profile with
// "your statistics, data for every exercise or landing"): six figures out
// of the histories kept on the device, never stored. Every landing scored
// (the games' and the approaches'), the softest ranked Challenge touchdown
// (the ranking's figure), the approaches flown and how many were stable at
// the 1,000 ft gate, the memory-item drills, and the quiz's best. Pure:
// tested in components/__tests__/stats.test.ts.
import { logSummary, type LoggedApproach } from "@/components/flightgame/debrief/log";
import type { FailureEntry } from "@/components/flightgame/failures/history";
import type { LandingEntry } from "@/components/flightgame/landing/history";
import { bestRanked, formatG } from "@/components/ranking/ranking";

export type Stat = { value: string; label: string };

export type StatSources = {
  landings: readonly LandingEntry[];
  approaches: readonly LoggedApproach[];
  failures: readonly FailureEntry[];
  quizBest: number | null; // percent
};

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export function pilotStats(src: StatSources): Stat[] {
  const softest = bestRanked(src.landings);
  const a = logSummary([...src.approaches]);
  return [
    { value: String(src.landings.length), label: plural(src.landings.length, "landing", "landings") },
    { value: softest ? formatG(softest.rankingG) : "–", label: "softest touchdown" },
    { value: String(a.flown), label: plural(a.flown, "approach", "approaches") },
    { value: a.checked ? `${Math.round((100 * a.stable) / a.checked)}%` : "–", label: "stable at the gate" },
    { value: String(src.failures.length), label: plural(src.failures.length, "drill", "drills") },
    { value: src.quizBest === null ? "–" : `${src.quizBest}%`, label: "best quiz" },
  ];
}

// Whether there is anything to show yet: else Profile says how to start.
export const hasStats = (src: StatSources) =>
  src.landings.length + src.approaches.length + src.failures.length > 0 || src.quizBest !== null;
