// The Daily Challenge's ranking, the app's half (13 Dec 2026, the plan's
// "Fun and progression" row, Phase 2): the day's best landing sent while
// signed in, once per new best, name or account, for today and yesterday
// (a landing flown before midnight UTC, sent after it); the place it
// brought back kept for Home and the report; why a send failed kept, as
// the Challenge's is (sync.ts), so the Ranking and the report say it.
// Its server: server/ranking/daily.ts; its pure parts dailyRanking.ts.
import { useSyncExternalStore } from "react";
import Constants from "expo-constants";

import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { createStore } from "@/components/storage/store";
import { utcDay } from "@/sim/game/daily";

import { fetchDaily, rankingAvailable, sendDailyBest } from "./api";
import { dailyBest, openDays, parseDailySent, parseDailyStanding, type DailySent, type DailyStanding } from "./dailyRanking";
import { needsSending, submissionOf } from "./ranking";

export { dailyBest, openDays, todaysStanding } from "./dailyRanking";

export const dailySentStore = createStore<DailySent>("daily-sent.json", parseDailySent, {}, (v) => JSON.stringify(v));
export const dailyStandingStore = createStore<DailyStanding | null>("daily-standing.json", parseDailyStanding, null, (v) => JSON.stringify(v));

// Why the last send of a day's best failed, for that landing; cleared once
// that day's best goes through. Not kept on the device: a new launch tries
// again.
export type DailySyncError = { day: string; landingId: string; message: string };
let syncError: DailySyncError | null = null;
const listeners = new Set<() => void>();
const setSyncError = (e: DailySyncError | null) => {
  syncError = e;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const getDailySyncError = () => syncError;
export const useDailySyncError = () => useSyncExternalStore(subscribe, getDailySyncError, () => null);

type Sync = { userId: string; name: string; getToken: () => Promise<string | null> };
const inFlight = new Map<string, Promise<void>>();

// One day's best sent if the server has yet to hear of it. One send a day
// at a time; the day looked at again once it is done, so a better landing
// flown meanwhile still goes (as syncRanking does).
function syncDay(day: string, days: readonly string[], a: Sync): Promise<void> {
  const best = dailyBest(landingHistoryStore.get(), day);
  if (!best || !needsSending(dailySentStore.get()[day] ?? null, a.userId, best, a.name)) return Promise.resolve();
  const running = inFlight.get(day);
  if (running) return running.then(() => syncDay(day, days, a));
  const p = sendDailyBest(day, a.getToken, submissionOf(best, a.name, Constants.expoConfig?.version ?? null))
    .then(({ me, total }) => {
      const kept = Object.fromEntries(Object.entries(dailySentStore.get()).filter(([d]) => days.includes(d)));
      dailySentStore.set({ ...kept, [day]: { userId: a.userId, landingId: best.id, name: a.name } });
      if (day === days[0]) dailyStandingStore.set({ day, userId: a.userId, me, total });
      if (syncError?.day === day) setSyncError(null);
    })
    .catch((e: Error) => {
      setSyncError({ day, landingId: best.id, message: e?.message || "it could not be sent" });
    })
    .finally(() => {
      inFlight.delete(day);
    });
  inFlight.set(day, p);
  return p;
}

// Today's and yesterday's bests sent if the server has yet to hear of them.
// Never throws: a refused best is kept in useDailySyncError.
export async function syncDaily(a: { userId: string | null; getToken: () => Promise<string | null>; name: string | null }): Promise<void> {
  if (!rankingAvailable() || !a.userId || !a.name) return;
  const sync: Sync = { userId: a.userId, name: a.name, getToken: a.getToken };
  const days = openDays();
  for (const day of days) await syncDay(day, days, sync);
}

// Today's place read again as Home comes into view (others fly too), at
// most once a minute for the same pilot (a new sign-in reads it at once,
// and a read that failed does not count); kept only when the board has the
// pilot on it.
const FRESH_MS = 60_000;
let lastRead: { userId: string; day: string; at: number } | null = null;

export async function refreshDailyStanding(a: { userId: string | null; getToken: () => Promise<string | null> }): Promise<void> {
  if (!rankingAvailable() || !a.userId) return;
  const userId = a.userId;
  const day = utcDay();
  if (lastRead && lastRead.userId === userId && lastRead.day === day && Date.now() - lastRead.at < FRESH_MS) return;
  const board = await fetchDaily(day, a.getToken);
  if (day !== utcDay()) return;
  lastRead = { userId, day, at: Date.now() };
  if (board.me && !board.tokenRefused) dailyStandingStore.set({ day, userId, me: board.me, total: board.total });
}
