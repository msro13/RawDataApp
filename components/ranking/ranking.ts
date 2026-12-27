// The Challenge's ranking, the app's half (decided 21 Nov 2026, the user):
// every signed-in pilot's best Challenge landing, ranked by the
// touchdown's load factor, the softest first (server/ranking). The app
// sends its best: the softest of the Challenges on this device that count
// (sim/game/landing.ts, rankingCheck), each time it changes or the
// username does. Pure: sync.ts sends it, app/ranking.tsx shows the board.
import type { LandingEntry } from "@/components/flightgame/landing/history";
import { LANDING_START_RA_FT } from "@/sim/game/landing";

export type RankingEntry = {
  position: number; // 1 = the softest
  name: string;
  g: number;
  score: number | null;
  landedAt: string;
  me: boolean;
  // Set while the pilot's results are under review (16 Dec 2026, the user):
  // the place stands, with an asterisk, pending verification.
  review?: string;
};
export type RankingBoard = { entries: RankingEntry[]; total: number; me: RankingEntry | null; around?: RankingEntry[] };

// What the server is sent (POST /api/ranking/challenge).
export type Submission = { name: string; g: number; score: number; landedAt: string; clientId: string; appVersion: string | null };

// The last best the server took, for whom and under which name: nothing is
// sent again until one of them changes.
export type SentMark = { userId: string; landingId: string; name: string };

export const formatG = (g: number) => `${g.toFixed(2)} g`;

// The softest Challenge that counts; of two as soft, the earlier.
// The softest ranked landing of a kind: the Challenge's (the world
// ranking), or the Daily Challenge's (give it one day's landings).
export function bestRanked(history: readonly LandingEntry[], kind: "challenge" | "daily" = "challenge"): (LandingEntry & { rankingG: number }) | null {
  let best: (LandingEntry & { rankingG: number }) | null = null;
  for (const e of history) {
    if (e.kind !== kind || typeof e.rankingG !== "number") continue;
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

// ---- The pilot's standing, as last heard (standing.ts keeps it) ----

// The board's summary for Home's Challenge card and the report: the
// pilot's own place (for whom it was asked), the size of the board, its
// first place, the one to beat, and its first three.
export type Standing = {
  userId: string | null;
  me: RankingEntry | null;
  total: number;
  top: RankingEntry | null;
  leaders: RankingEntry[];
  at: string;
};

// The places the Challenge card lists (26 Dec 2026, the user: the top 3 in
// the place of "To beat").
export const LEADERS = 3;

export function standingOf(board: RankingBoard, userId: string | null, now = new Date()): Standing {
  return { userId, me: userId ? board.me : null, total: board.total, top: board.entries[0] ?? null, leaders: board.entries.slice(0, LEADERS), at: now.toISOString() };
}

// The first three once the server has taken this pilot's new best, until the
// board is read again: the pilot at their new place, those they passed one
// down. Left as they were when the place is below them, or when the pilot's
// earlier row cannot be told from the others (read signed out).
export function leadersWith(kept: Standing | null, userId: string, me: RankingEntry): RankingEntry[] {
  const leaders = kept?.leaders ?? [];
  if (me.position === 1 && leaders.length === 0) return [me];
  if (me.position > LEADERS || kept?.userId !== userId) return leaders;
  const others = leaders.filter((e) => !e.me);
  if (others.length < me.position - 1) return leaders;
  return [...others.slice(0, me.position - 1), me, ...others.slice(me.position - 1)].slice(0, LEADERS).map((e, i) => ({ ...e, position: i + 1 }));
}

export function parseStanding(text: string | null): Standing | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || typeof o !== "object" || !isNumber(o.total) || !isText(o.at)) return null;
    const top = parseEntry(o.top);
    // One kept before the card listed the first three has only the first.
    const leaders = Array.isArray(o.leaders)
      ? (o.leaders as unknown[]).map(parseEntry).filter((e): e is RankingEntry => e !== null).slice(0, LEADERS)
      : top
        ? [top]
        : [];
    return { userId: isText(o.userId) ? o.userId : null, me: parseEntry(o.me), total: o.total, top, leaders, at: o.at };
  } catch {
    return null;
  }
}

// One of the Challenge card's two figures: a value over its label; what it
// is, for the low sheet's line.
export type Figure = { value: string; label: string; kind: "best" | "place" | "toBeat" | "none" };

// Home's Challenge card (decided 28 Nov 2026, the user: the Challenge
// first): the pilot's best on this device, and their place on the board
// (only for the account it was asked for), else the softest to beat.
export function challengeFigures(a: { localBestG: number | null; standing: Standing | null; userId: string | null }): [Figure, Figure] {
  const best: Figure =
    a.localBestG === null ? { value: "–", label: "Your best", kind: "none" } : { value: formatG(a.localBestG), label: "Your best", kind: "best" };
  const s = a.standing;
  if (s && a.userId && s.userId === a.userId && s.me) return [best, { value: ordinal(s.me.position), label: `of ${s.total}`, kind: "place" }];
  if (s?.top) return [best, { value: formatG(s.top.g), label: `To beat · ${s.top.name}${reviewMark(s.top)}`, kind: "toBeat" }];
  return [best, { value: "–", label: "Not ranked yet", kind: "none" }];
}

// The low sheet's line: the two figures, or what the Challenge is.
export function challengeLine([best, place]: [Figure, Figure]): string {
  const parts = [
    best.kind === "best" ? `Best ${best.value}` : null,
    place.kind === "place" ? `${place.value} ${place.label}` : place.kind === "toBeat" ? `${best.kind === "best" ? "to beat" : "To beat"} ${place.value}` : null,
  ];
  return parts.filter(Boolean).join(" · ") || `From ${LANDING_START_RA_FT} ft, as softly as you can`;
}

export const NEW_BEST = "New best!";

// The report's line under the grade: new best, the best before, or the
// first Challenge. `g` is this landing's figure, null when it does not count.
// The Daily Challenge's (13 Dec 2026) the same, its best the day's.
export function challengeSubtitle(a: { g: number | null; bestBefore: number | null; first: boolean; kind?: "challenge" | "daily" }): string {
  const daily = a.kind === "daily";
  if (a.first) return daily ? "Your first landing today" : "Your first Challenge";
  if (a.g !== null && (a.bestBefore === null || a.g < a.bestBefore)) return NEW_BEST;
  return a.bestBefore === null ? "" : `Your best ${daily ? "today " : ""}${formatG(a.bestBefore)}`;
}

// The report's ranking line: why it does not count, or where it stands:
// a sign-in off the board, the best on its way to the server, the reason
// it was not sent, the place once the server has it; else, as off iPhone
// and iPad (no accounts), the device's own line.
export function reportRankingLine(a: {
  check: { g: number | null; why: string | null };
  bestBefore: number | null;
  accounts: boolean;
  signedIn: boolean;
  pending: boolean; // the best on this device not yet taken by the server
  failed: string | null; // why the last send failed
  me: RankingEntry | null; // the place, once nothing is pending
  total: number;
}): string {
  const g = a.check.g;
  if (g === null || !a.accounts) return rankingNote(a.check, a.bestBefore);
  const head = `Ranking: ${formatG(g)}`;
  if (!a.signedIn) return `${head} · sign in to be ranked`;
  if (a.pending) return a.failed ? `${head} · not sent: ${a.failed}. Tap to send again` : `${head} · sending…`;
  if (!a.me) return rankingNote(a.check, a.bestBefore);
  const place = `${ordinal(a.me.position)} of ${a.total}`;
  return a.me.g < g ? `${head} · your best ${formatG(a.me.g)}, ${place}` : `${head} · ${place}`;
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
    ...(isText(e.review) && e.review ? { review: e.review } : {}),
  };
}

// The board's footnotes: one for each pilot shown whose results are under
// review, after the asterisk on their row.
export const reviewMark = (e: RankingEntry) => (e.review ? "*" : "");
export function reviewNotes(shown: readonly RankingEntry[]): string[] {
  const seen = new Set<string>();
  const notes: string[] = [];
  for (const e of shown) {
    if (!e.review) continue;
    const note = `* ${e.name}: result pending verification due to “${e.review}”.`;
    if (!seen.has(note)) notes.push(note);
    seen.add(note);
  }
  return notes;
}

export function parseBoard(o: unknown): RankingBoard | null {
  if (!o || typeof o !== "object") return null;
  const b = o as Record<string, unknown>;
  if (!Array.isArray(b.entries) || !isNumber(b.total)) return null;
  const entries = b.entries.map(parseEntry).filter((e): e is RankingEntry => e !== null);
  const around = Array.isArray(b.around) ? b.around.map(parseEntry).filter((e): e is RankingEntry => !!e) : undefined;
  return { entries, total: b.total, me: parseEntry(b.me), ...(around ? { around } : {}) };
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
