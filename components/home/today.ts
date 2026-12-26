// The words of Home's Challenge card and of its Daily Challenge card
// (DailyCard.tsx; 13 Dec 2026, the plan's "Fun and progression" row, Phase
// 2): the Challenge as a crew reads it, the day's conditions, where the pilot
// stands today, and the time to the next day's. Pure: tested in
// components/__tests__/home.test.ts.
import { formatG, ordinal } from "@/components/ranking/ranking";

// The Challenge's briefing, the user's own words (26 Dec 2026, in the place
// of "Perfect Touchdowns" and "Short final · 340 ft · Calm and clear").
// Written, not read from the flight: it starts at LANDING_START_RA_FT, 340 ft,
// on GAME_RUNWAY_ID, 36.
export const CHALLENGE_BRIEFING = {
  title: "Short Final - 300ft",
  approach: "ILS RWY 35",
  // The first of the two spaces does not break: the web folds two plain ones.
  weather: "WIND CALM\u00a0 CAVOK 15/M01 Q1013",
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
export const FIRST_LANDING = "Your first landing takes 35 seconds.";

// The run of days on Home's progress line: "5 days", "5 days · fly
// today" while today is still to fly, "Fly today" with no run.
export function homeCurrency(c: { days: number; today: boolean }): string {
  if (c.days === 0) return "Fly today";
  const days = `${c.days} ${c.days === 1 ? "day" : "days"}`;
  return c.today ? days : `${days} · fly today`;
}
