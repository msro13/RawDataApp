// Sends this device's best Challenge to the ranking while the pilot is
// signed in, once per new best or new username (sentStore remembers the
// last one the server took). Best effort: offline, it waits for the next
// landing, the next launch or the Ranking screen.
import Constants from "expo-constants";

import { createStore } from "@/components/storage/store";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";

import { rankingAvailable, sendBest } from "./api";
import { bestRanked, needsSending, parseSent, submissionOf, type RankingEntry, type SentMark } from "./ranking";

export const rankingSentStore = createStore<SentMark | null>("ranking-sent.json", parseSent, null, (v) => JSON.stringify(v));

let inFlight: Promise<RankingEntry | null> | null = null;

// The pilot's place after sending, or null when nothing needed sending
// (or it could not be sent).
export function syncRanking(a: { userId: string | null; getToken: () => Promise<string | null>; name: string | null }): Promise<RankingEntry | null> {
  if (!rankingAvailable() || !a.userId || !a.name) return Promise.resolve(null);
  const { userId, name } = a;
  const best = bestRanked(landingHistoryStore.get());
  if (!best || !needsSending(rankingSentStore.get(), userId, best, name)) return Promise.resolve(null);
  if (inFlight) return inFlight;
  inFlight = sendBest(a.getToken, submissionOf(best, name, Constants.expoConfig?.version ?? null))
    .then(({ me }) => {
      rankingSentStore.set({ userId, landingId: best.id, name });
      return me;
    })
    .catch(() => null)
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
