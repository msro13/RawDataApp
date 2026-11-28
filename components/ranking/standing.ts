// The pilot's standing on the Challenge's ranking as last heard from the
// server (ranking.ts, Standing), kept on the device so Home's Challenge
// card shows the place at once, offline too. Refreshed by the Ranking
// screen, by Home when it comes into view (at most once a minute), and by
// the Challenge's report after its best is sent.
import { createStore } from "@/components/storage/store";

import { fetchRanking, rankingAvailable } from "./api";
import { parseStanding, standingOf, type Standing } from "./ranking";

export const standingStore = createStore<Standing | null>("ranking-standing.json", parseStanding, null, (v) => JSON.stringify(v));

const FRESH_MS = 60_000;
let lastAsked = 0;

// The board read again, unless it was read in the last minute (`force`
// reads it anyway); the standing kept. Errors are left to the caller.
export async function refreshStanding(a: {
  userId: string | null;
  getToken: () => Promise<string | null>;
  force?: boolean;
}): Promise<Standing | null> {
  if (!rankingAvailable()) return null;
  const now = Date.now();
  const kept = standingStore.get();
  if (!a.force && now - lastAsked < FRESH_MS && kept?.userId === a.userId) return kept;
  lastAsked = now;
  const board = await fetchRanking(a.userId ? a.getToken : null);
  const s = standingOf(board, board.tokenRefused ? null : a.userId);
  standingStore.set(s);
  return s;
}
