// The Daily Challenge's ranking, the app's half (13 Dec 2026, the plan's
// "Fun and progression" row, Phase 2): the day's best landing sent while
// signed in, once per new best, name or account, for today and yesterday
// (a landing flown before midnight UTC, sent after it); the place it
// brought back kept for Home and the report. Its server:
// server/ranking/daily.ts; its pure parts dailyRanking.ts.
import Constants from "expo-constants";

import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { createStore } from "@/components/storage/store";
import { utcDay } from "@/sim/game/daily";

import { fetchDaily, rankingAvailable, sendDailyBest } from "./api";
import { dailyBest, openDays, parseDailySent, parseDailyStanding, type DailySent, type DailyStanding } from "./dailyRanking";
import { needsSending, submissionOf, type RankingEntry } from "./ranking";

export { dailyBest, openDays, todaysStanding } from "./dailyRanking";

export const dailySentStore = createStore<DailySent>("daily-sent.json", parseDailySent, {}, (v) => JSON.stringify(v));
export const dailyStandingStore = createStore<DailyStanding | null>("daily-standing.json", parseDailyStanding, null, (v) => JSON.stringify(v));

const inFlight = new Map<string, Promise<RankingEntry | null>>();

// Sends today's and yesterday's bests if the server has yet to hear of
// them; the place today, or null. A refused send waits for the next.
export async function syncDaily(a: { userId: string | null; getToken: () => Promise<string | null>; name: string | null }): Promise<void> {
  if (!rankingAvailable() || !a.userId || !a.name) return;
  const { userId, name } = a;
  const days = openDays();
  for (const day of days) {
    const best = dailyBest(landingHistoryStore.get(), day);
    if (!best || !needsSending(dailySentStore.get()[day] ?? null, userId, best, name)) continue;
    const running = inFlight.get(day);
    if (running) {
      await running;
      continue;
    }
    const p = sendDailyBest(day, a.getToken, submissionOf(best, name, Constants.expoConfig?.version ?? null))
      .then(({ me, total }) => {
        const kept = Object.fromEntries(Object.entries(dailySentStore.get()).filter(([d]) => days.includes(d)));
        dailySentStore.set({ ...kept, [day]: { userId, landingId: best.id, name } });
        if (day === days[0]) dailyStandingStore.set({ day, userId, me, total });
        return me;
      })
      .catch(() => null)
      .finally(() => inFlight.delete(day));
    inFlight.set(day, p);
    await p;
  }
}

// Today's place read again as Home comes into view (others fly too), at
// most once a minute; kept only when the board has the pilot on it.
const FRESH_MS = 60_000;
let lastAsked = 0;

export async function refreshDailyStanding(a: { userId: string | null; getToken: () => Promise<string | null> }): Promise<void> {
  if (!rankingAvailable() || !a.userId) return;
  const now = Date.now();
  if (now - lastAsked < FRESH_MS) return;
  lastAsked = now;
  const day = utcDay();
  const board = await fetchDaily(day, a.getToken);
  if (board.me && !board.tokenRefused) dailyStandingStore.set({ day, userId: a.userId, me: board.me, total: board.total });
}
