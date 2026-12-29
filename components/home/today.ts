// The words of the Challenge on Home's head and of the Daily Challenge under
// it (13 Dec 2026, the plan's "Fun and progression" row, Phase 2): the
// Challenge as a crew reads it, the day's conditions, where the pilot
// stands today, and the time to the next day's. Pure: tested in
// components/__tests__/home.test.ts.
import { formatG, ordinal } from "@/components/ranking/ranking";
import { msToNextDay } from "@/sim/game/daily";

// The countdown rounds down. Wake just past its next boundary, or sooner
// for a new UTC challenge or a new local day in the pilot's streak.
export function nextHomeRefresh(now: Date) {
  const left = msToNextDay(now);
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const unit = left > 3_600_000 ? 3_600_000 : 60_000;
  return Math.min(left, left % unit + 100, midnight.getTime() - now.getTime());
}

// The Challenge's briefing, the user's own words (26 Dec 2026, in the place
// of "Perfect Touchdowns" and "Short final · 340 ft · Calm and clear"): the
// approach, then where the crew is on it.
export const CHALLENGE_BRIEFING = {
  approach: "ILS Z RWY 35",
  checklist: "Landing checklist complete",
  clearance: "Cleared to land",
} as const;

// "6 h", "40 min", "under a minute" to the next day's.
export function resetText(ms: number): string {
  const min = Math.floor(ms / 60_000);
  if (min < 1) return "under a minute";
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h`;
}

// Where the pilot stands today: the place on the day's board, else the
// day's best on the device, else not flown.
export function todayStatus(a: { place: { position: number; total: number } | null; bestG: number | null }): string {
  if (a.place) return `${ordinal(a.place.position)} of ${a.place.total} today`;
  if (a.bestG !== null) return `Your best today ${formatG(a.bestG)}`;
  return "Not flown today";
}

// The landing game's draw on a new pilot's Home, in place of empty figures.
export const FIRST_LANDING = "About 35 seconds. Aim for the centreline.";

// Under the Daily Challenge's name: where the pilot stands today, with the
// run of days it would keep, else how long the day's still has.
export function dailyLine(status: string, run: { days: number; today: boolean }, left: string): string {
  if (run.days > 1 && !run.today) return `${status} · keep your ${run.days}-day run`;
  return `${status} · ends in ${left}`;
}
