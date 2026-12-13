// The landing game's three (13 Dec 2026, the plan's "Fun and progression"
// row, Phase 2), all from the Challenge's 400 ft with its flow, countdown
// and report: the Challenge (calm and clear, the world ranking), a Career
// level (data/career.ts: its wind and cloud, the flare cue in Base
// training, never ranked) and the Daily Challenge (sim/game/daily.ts: the
// day's wind and cloud, the day's ranking). Chosen by the game's address:
// `mode=landing`, `mode=career&level=<id>`, `mode=daily`. Pure: tested in
// components/__tests__/progress.test.ts.
import { chapterOf, conditionsText, levelById, levelConditions } from "@/components/progress/career";
import type { CareerLevel } from "@/data/career";
import { dailyOf, utcDay } from "@/sim/game/daily";
import { LANDING_START_RA_FT } from "@/sim/game/landing";
import { CALM, type WindSetting } from "@/sim/world/wind";

export type LandingGameKind = "challenge" | "career" | "daily";

export type LandingGame = {
  kind: LandingGameKind;
  wind: WindSetting;
  ceilingFt: number | null;
  flareCue: boolean;
  ranks: boolean; // on a ranking: the Challenge's, or the day's
  level?: CareerLevel; // a Career level's
  day?: string; // the Daily Challenge's, UTC
  kicker: string; // over the report's word
  title: string; // the Logbook's
  detail: string;
};

export const CHALLENGE_GAME: LandingGame = {
  kind: "challenge",
  wind: CALM,
  ceilingFt: null,
  flareCue: false,
  ranks: true,
  kicker: "The Challenge",
  title: "Challenge",
  detail: `From ${LANDING_START_RA_FT} ft, calm and clear`,
};

export function careerGame(level: CareerLevel): LandingGame {
  return {
    kind: "career",
    wind: level.wind ?? CALM,
    ceilingFt: level.ceilingFt ?? null,
    flareCue: level.flareCue === true,
    ranks: false,
    level,
    kicker: `Career · ${chapterOf(level).title}`,
    title: level.title,
    detail: levelConditions(level),
  };
}

// "13 Dec" for the day "2026-12-13".
export function dayLabel(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  return `${d.getUTCDate()} ${d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}`;
}

export function dailyGame(day: string): LandingGame {
  const d = dailyOf(day);
  return {
    kind: "daily",
    wind: d.wind,
    ceilingFt: d.ceilingFt,
    flareCue: false,
    ranks: true,
    day,
    kicker: `Daily Challenge · ${dayLabel(day)}`,
    title: "Daily Challenge",
    detail: `${dayLabel(day)} · ${conditionsText(d.wind, d.ceilingFt)}`,
  };
}

// The game the address asks for; null: not the landing game (an approach
// or a drill).
export function landingGameOf(mode: string | undefined, level: string | undefined, now: Date = new Date()): LandingGame | null {
  if (mode === "landing") return CHALLENGE_GAME;
  if (mode === "daily") return dailyGame(utcDay(now));
  if (mode === "career") {
    const l = levelById(level);
    return l && !l.drill ? careerGame(l) : null;
  }
  return null;
}

// The day's conditions in a line: "Wind 270/18G26 · cloud 300 ft".
export function dailyConditions(day: string): string {
  const d = dailyOf(day);
  return conditionsText(d.wind, d.ceilingFt);
}
