// The Daily Challenge's ranking, its pure parts (13 Dec 2026, the plan's
// "Fun and progression" row, Phase 2): the day's best on the device, what
// was sent and the place brought back, as kept on the device. The sending
// is daily.ts. Tested in components/__tests__/ranking.test.ts.
import type { LandingEntry } from "@/components/flightgame/landing/history";
import { dayBefore, utcDay } from "@/sim/game/daily";

import { bestRanked, ordinal, type RankingEntry, type SentMark } from "./ranking";

// The best of one day's Daily Challenge on this device.
export const dailyBest = (history: readonly LandingEntry[], day: string) =>
  bestRanked(
    history.filter((e) => e.day === day),
    "daily"
  );

// What the server took, a day at a time (the last two kept).
export type DailySent = Record<string, SentMark>;
export type DailyStanding = { day: string; userId: string; me: RankingEntry; total: number };

const isText = (v: unknown): v is string => typeof v === "string";

export function parseDailySent(text: string | null): DailySent | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as Record<string, unknown>;
    if (!o || typeof o !== "object") return null;
    const out: DailySent = {};
    for (const [day, m] of Object.entries(o)) {
      const v = m as Record<string, unknown>;
      if (isText(v?.userId) && isText(v?.landingId) && isText(v?.name)) out[day] = { userId: v.userId, landingId: v.landingId, name: v.name };
    }
    return out;
  } catch {
    return null;
  }
}

export function parseDailyStanding(text: string | null): DailyStanding | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as Partial<DailyStanding>;
    return o && isText(o.day) && isText(o.userId) && o.me && typeof o.total === "number" ? (o as DailyStanding) : null;
  } catch {
    return null;
  }
}

// The days a best can still be sent for, today first.
export const openDays = (now: Date = new Date()) => [utcDay(now), dayBefore(utcDay(now))];

// The day's place as last known, for this pilot and today only.
export function todaysStanding(s: DailyStanding | null | undefined, userId: string | null, now: Date = new Date()): DailyStanding | null {
  return s && userId && s.userId === userId && s.day === utcDay(now) ? s : null;
}

// The Daily report's line for the day's board, as the Challenge's
// (reportRankingLine): why this landing does not count, the sign-in, the
// send and why it failed, then the place.
export function dailyReportLine(a: {
  check: { g: number | null; why: string | null };
  accounts: boolean;
  signedIn: boolean;
  pending: boolean; // the day's best on this device not yet taken by the server
  failed: string | null; // why the last send failed
  me: RankingEntry | null; // the place on the day's board, once known
  total: number;
}): string {
  if (a.check.g === null) return `Not for today's board: ${a.check.why ?? "it does not count"}`;
  if (!a.accounts) return "Today's board: pilots signed in on an iPhone or iPad";
  if (!a.signedIn) return "Sign in to be on today's board";
  if (a.pending) return a.failed ? `Today's board: not sent: ${a.failed}. Tap to send again` : "Today's board: sending…";
  return a.me ? `Today: ${ordinal(a.me.position)} of ${a.total}` : "Today's board: on its way";
}
