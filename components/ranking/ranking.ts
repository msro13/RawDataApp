// The Challenge's ranking, the app's half (decided 21 Nov 2026, the user):
// every signed-in pilot's best Challenge landing, ranked by the
// touchdown's load factor, the softest first (server/ranking). The app
// sends its best: the softest of the Challenges on this device that count
// (sim/game/landing.ts, rankingCheck), each time it changes or the
// username does. Pure: sync.ts sends it, app/ranking.tsx shows the board.
import type { LandingEntry } from "@/components/flightgame/landing/history";

export type RankingEntry = {
  position: number; // 1 = the softest
  name: string;
  g: number;
  score: number | null;
  landedAt: string;
  me: boolean;
};
export type RankingBoard = { entries: RankingEntry[]; total: number; me: RankingEntry | null };

// What the server is sent (POST /api/ranking/challenge).
export type Submission = { name: string; g: number; score: number; landedAt: string; clientId: string; appVersion: string | null };

// The last best the server took, for whom and under which name: nothing is
// sent again until one of them changes.
export type SentMark = { userId: string; landingId: string; name: string };

export const formatG = (g: number) => `${g.toFixed(2)} g`;

// The softest Challenge that counts; of two as soft, the earlier.
export function bestRanked(history: LandingEntry[]): (LandingEntry & { rankingG: number }) | null {
  let best: (LandingEntry & { rankingG: number }) | null = null;
  for (const e of history) {
    if (e.kind !== "challenge" || typeof e.rankingG !== "number") continue;
    if (best === null || e.rankingG < best.rankingG) best = e as LandingEntry & { rankingG: number };
  }
  return best;
}

export function submissionOf(e: LandingEntry & { rankingG: number }, name: string, appVersion: string | null): Submission {
  return { name, g: e.rankingG, score: e.report.score, landedAt: e.at, clientId: e.id, appVersion };
}

// Whether the server has yet to hear of this best, or of this name.
export function needsSending(mark: SentMark | null, userId: string, best: LandingEntry | null, name: string): boolean {
  if (!best) return false;
  return !mark || mark.userId !== userId || mark.landingId !== best.id || mark.name !== name;
}

// The line the Challenge's report card ends with: the figure and how it
// stands against this device's best before it, or why it does not count.
export function rankingNote(check: { g: number | null; why: string | null }, bestBefore: number | null): string {
  if (check.g === null) return `Not for the ranking: ${check.why ?? "it does not count"}`;
  if (bestBefore === null || check.g < bestBefore) return `Ranking: ${formatG(check.g)}, your best`;
  return `Ranking: ${formatG(check.g)} · your best ${formatG(bestBefore)}`;
}

// ---- What the server says ----

const isText = (v: unknown): v is string => typeof v === "string";
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export function parseEntry(o: unknown): RankingEntry | null {
  if (!o || typeof o !== "object") return null;
  const e = o as Record<string, unknown>;
  if (!isNumber(e.position) || !isText(e.name) || !isNumber(e.g) || !isText(e.landedAt)) return null;
  return {
    position: e.position,
    name: e.name,
    g: e.g,
    score: isNumber(e.score) ? e.score : null,
    landedAt: e.landedAt,
    me: e.me === true,
  };
}

export function parseBoard(o: unknown): RankingBoard | null {
  if (!o || typeof o !== "object") return null;
  const b = o as Record<string, unknown>;
  if (!Array.isArray(b.entries) || !isNumber(b.total)) return null;
  const entries = b.entries.map(parseEntry).filter((e): e is RankingEntry => e !== null);
  return { entries, total: b.total, me: parseEntry(b.me) };
}

export function parseSent(text: string | null): SentMark | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    return isText(o?.userId) && isText(o?.landingId) && isText(o?.name) ? { userId: o.userId, landingId: o.landingId, name: o.name } : null;
  } catch {
    return null;
  }
}

// "1st", "2nd", "3rd", "11th", "22nd".
export function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${suffix}`;
}
