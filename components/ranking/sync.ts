// Sends this device's best Challenge to the ranking while the pilot is
// signed in, once per new best or new username (sentStore remembers the
// last one the server took). Offline, it waits for the next landing, the
// next launch or the Ranking screen. Why the last try failed is kept
// (syncErrorStore), so the Ranking and the report say it, with a retry
// (28 Nov 2026: a refused best was never mentioned).
import { useSyncExternalStore } from "react";
import Constants from "expo-constants";

import { createStore } from "@/components/storage/store";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";

import { rankingAvailable, sendBest } from "./api";
import { bestRanked, leadersWith, needsSending, parseSent, submissionOf, type RankingEntry, type SentMark } from "./ranking";
import { standingStore } from "./standing";

export const rankingSentStore = createStore<SentMark | null>("ranking-sent.json", parseSent, null, (v) => JSON.stringify(v));

// Why the last send failed, for this landing; null once one goes through.
// Not kept on the device: a new launch tries again.
export type SyncError = { landingId: string; message: string };
let syncError: SyncError | null = null;
const listeners = new Set<() => void>();
const setSyncError = (e: SyncError | null) => {
  syncError = e;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const getSyncError = () => syncError;
export const useSyncError = () => useSyncExternalStore(subscribe, getSyncError, () => null);

let inFlight: Promise<RankingEntry | null> | null = null;

// The pilot's place after sending, or null when nothing needed sending
// (or it could not be sent: getSyncError says why).
export function syncRanking(a: { userId: string | null; getToken: () => Promise<string | null>; name: string | null }): Promise<RankingEntry | null> {
  if (!rankingAvailable() || !a.userId || !a.name) return Promise.resolve(null);
  const { userId, name } = a;
  const best = bestRanked(landingHistoryStore.get());
  if (!best || !needsSending(rankingSentStore.get(), userId, best, name)) return Promise.resolve(null);
  // One send at a time; this one looked at again once that is done (a
  // name changed meanwhile still goes, 28 Nov 2026).
  if (inFlight) return inFlight.then(() => syncRanking(a));
  inFlight = sendBest(a.getToken, submissionOf(best, name, Constants.expoConfig?.version ?? null))
    .then(({ me, total }) => {
      rankingSentStore.set({ userId, landingId: best.id, name });
      setSyncError(null);
      // The place is known at once; the rest of the board at the next read.
      const kept = standingStore.get();
      const top = me.position === 1 ? me : kept?.top && kept.top.g <= me.g ? kept.top : null;
      standingStore.set({ userId, me, total, top, leaders: leadersWith(kept, userId, me), at: new Date().toISOString() });
      return me;
    })
    .catch((e: Error) => {
      setSyncError({ landingId: best.id, message: e?.message || "it could not be sent" });
      return null;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
