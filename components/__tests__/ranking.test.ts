// The Challenge's ranking, the app's half (components/ranking/ranking.ts):
// which landing is the device's best, when it is sent, the report card's
// lines, Home's Challenge card, the standing kept on the device, and what
// the server's answers read as.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseHistory, serializeHistory, type LandingEntry } from "../flightgame/landing/history";
import { dailyBest, dailyReportLine, openDays, parseDailySent, parseDailyStanding, todaysStanding } from "../ranking/dailyRanking";
import {
  bestRanked,
  challengeFigures,
  challengeLine,
  challengeSubtitle,
  formatG,
  leadersWith,
  needsSending,
  ordinal,
  parseBoard,
  parseSent,
  parseStanding,
  rankingNote,
  reportRankingLine,
  reviewNotes,
  standingOf,
  submissionOf,
  type RankingEntry,
} from "../ranking/ranking";

const REPORT = { score: 92, grade: "Butter", crashed: false, items: [] };
let n = 0;
const landing = (kind: LandingEntry["kind"], rankingG?: number | null): LandingEntry => ({
  id: `l${++n}`,
  at: `2026-11-21T10:${String(n).padStart(2, "0")}:00.000Z`,
  kind,
  title: kind === "challenge" ? "Challenge" : "3 NM",
  detail: "",
  report: REPORT,
  ...(rankingG === undefined ? {} : { rankingG }),
});

describe("the device's best for the ranking", () => {
  it("is the softest Challenge that counts; of two as soft, the earlier", () => {
    const first = landing("challenge", 1.06);
    const h = [
      landing("challenge"), // flown before the ranking: no figure
      landing("challenge", null), // bounced
      landing("approach", 1.01) as LandingEntry, // an approach: never ranked
      landing("challenge", 1.12),
      first,
      landing("challenge", 1.06),
    ];
    assert.equal(bestRanked(h)?.id, first.id);
    assert.equal(bestRanked([landing("challenge", null), landing("approach")]), null);
    assert.equal(bestRanked([]), null);
  });

  it("is sent as the server takes it", () => {
    const e = landing("challenge", 1.04) as LandingEntry & { rankingG: number };
    assert.deepEqual(submissionOf(e, "Ada", "3.0"), { name: "Ada", g: 1.04, score: 92, landedAt: e.at, clientId: e.id, appVersion: "3.0" });
  });

  it("is sent again only for a new best, a new name or another pilot", () => {
    const best = landing("challenge", 1.04);
    const mark = { userId: "user_a", landingId: best.id, name: "Ada" };
    assert.equal(needsSending(null, "user_a", best, "Ada"), true);
    assert.equal(needsSending(mark, "user_a", best, "Ada"), false);
    assert.equal(needsSending(mark, "user_a", landing("challenge", 1.02), "Ada"), true);
    assert.equal(needsSending(mark, "user_a", best, "Ada.F"), true);
    assert.equal(needsSending(mark, "user_b", best, "Ada"), true);
    assert.equal(needsSending(null, "user_a", null, "Ada"), false);
    assert.deepEqual(parseSent(JSON.stringify(mark)), mark);
    assert.equal(parseSent("{"), null);
    assert.equal(parseSent(JSON.stringify({ userId: "user_a" })), null);
  });

  it("keeps its figure in the saved history, and only a Challenge's", () => {
    const h = [landing("challenge", 1.04), landing("challenge", null), landing("challenge")];
    const back = parseHistory(serializeHistory(h))!;
    assert.deepEqual(back.map((e) => e.rankingG), [1.04, null, undefined]);
    const odd = parseHistory(JSON.stringify([{ ...landing("approach"), rankingG: 1.01 }, { ...landing("challenge"), rankingG: "1.1" }]))!;
    assert.deepEqual(odd.map((e) => "rankingG" in e), [false, false]);
  });
});

describe("the report card's line", () => {
  it("gives the figure against the best before it, or why it does not count", () => {
    assert.equal(rankingNote({ g: 1.06, why: null }, null), "Ranking: 1.06 g, your best");
    assert.equal(rankingNote({ g: 1.04, why: null }, 1.06), "Ranking: 1.04 g, your best");
    assert.equal(rankingNote({ g: 1.06, why: null }, 1.06), "Ranking: 1.06 g · your best 1.06 g");
    assert.equal(rankingNote({ g: null, why: "it bounced" }, 1.06), "Not for the ranking: it bounced");
  });
});

describe("the report card's lines, signed in or not", () => {
  const me = (position: number, g: number): RankingEntry => ({ position, name: "Ada", g, score: 90, landedAt: "2026-11-28T09:00:00Z", me: true });
  const base = { check: { g: 1.04, why: null }, bestBefore: 1.06, accounts: true, signedIn: true, pending: false, failed: null, me: null, total: 0 };

  it("say under the grade the first Challenge, a new best by its g, or the best before", () => {
    assert.equal(challengeSubtitle({ g: 1.2, bestBefore: null, first: true }), "Your first Challenge");
    assert.equal(challengeSubtitle({ g: null, bestBefore: null, first: true }), "Your first Challenge");
    assert.equal(challengeSubtitle({ g: 1.04, bestBefore: 1.06, first: false }), "New best!");
    assert.equal(challengeSubtitle({ g: 1.04, bestBefore: null, first: false }), "New best!"); // the earlier ones did not count
    assert.equal(challengeSubtitle({ g: 1.06, bestBefore: 1.06, first: false }), "Your best 1.06 g");
    assert.equal(challengeSubtitle({ g: null, bestBefore: 1.06, first: false }), "Your best 1.06 g");
    assert.equal(challengeSubtitle({ g: null, bestBefore: null, first: false }), "");
  });

  it("give the place once the server has the best, or the way onto the board", () => {
    assert.equal(reportRankingLine({ ...base, signedIn: false }), "Ranking: 1.04 g · sign in to be ranked");
    assert.equal(reportRankingLine({ ...base, pending: true }), "Ranking: 1.04 g · sending…");
    assert.equal(
      reportRankingLine({ ...base, pending: true, failed: "the server answered 500" }),
      "Ranking: 1.04 g · not sent: the server answered 500. Tap to send again"
    );
    assert.equal(reportRankingLine({ ...base, me: me(3, 1.04), total: 12 }), "Ranking: 1.04 g · 3rd of 12");
    // Not this pilot's best: the best's place.
    assert.equal(reportRankingLine({ ...base, check: { g: 1.1, why: null }, me: me(3, 1.04), total: 12 }), "Ranking: 1.10 g · your best 1.04 g, 3rd of 12");
    // A place read before this best was taken is not shown while it is sent.
    assert.equal(reportRankingLine({ ...base, pending: true, me: me(5, 1.08), total: 12 }), "Ranking: 1.04 g · sending…");
  });

  it("fall back on the device's line without a place, without accounts, or when it does not count", () => {
    assert.equal(reportRankingLine(base), "Ranking: 1.04 g, your best");
    assert.equal(reportRankingLine({ ...base, accounts: false, signedIn: false }), "Ranking: 1.04 g, your best");
    assert.equal(reportRankingLine({ ...base, check: { g: null, why: "it bounced" }, signedIn: false }), "Not for the ranking: it bounced");
  });
});

describe("Home's Challenge card", () => {
  const top: RankingEntry = { position: 1, name: "Bea", g: 1.02, score: 98, landedAt: "2026-11-21T09:00:00Z", me: false };
  const mine: RankingEntry = { position: 12, name: "Ada", g: 1.05, score: 90, landedAt: "2026-11-21T09:30:00Z", me: true };
  const standing = (userId: string | null, me: RankingEntry | null) => ({ userId, me, total: 48, top, leaders: [top], at: "2026-11-28T09:00:00.000Z" });

  it("shows the best on the device and the place, for the pilot it was asked for", () => {
    const f = challengeFigures({ localBestG: 1.05, standing: standing("user_a", mine), userId: "user_a" });
    assert.deepEqual(f, [
      { value: "1.05 g", label: "Your best", kind: "best" },
      { value: "12th", label: "of 48", kind: "place" },
    ]);
    assert.equal(challengeLine(f), "Best 1.05 g · 12th of 48");
  });

  it("shows the softest to beat when there is no place, signed out or for another pilot", () => {
    for (const userId of [null, "user_b"]) {
      const f = challengeFigures({ localBestG: null, standing: standing("user_a", mine), userId });
      assert.deepEqual(f[1], { value: "1.02 g", label: "To beat · Bea", kind: "toBeat" }, String(userId));
      assert.deepEqual(f[0], { value: "–", label: "Your best", kind: "none" });
    }
    assert.equal(challengeLine(challengeFigures({ localBestG: null, standing: standing(null, null), userId: null })), "To beat 1.02 g");
    assert.equal(challengeLine(challengeFigures({ localBestG: 1.05, standing: standing(null, null), userId: null })), "Best 1.05 g · to beat 1.02 g");
  });

  it("says what the Challenge is before anything is known", () => {
    const f = challengeFigures({ localBestG: null, standing: null, userId: null });
    assert.deepEqual(f[1], { value: "–", label: "Not ranked yet", kind: "none" });
    assert.equal(challengeLine(f), "From 340 ft, as softly as you can");
  });
});

describe("the standing kept on the device", () => {
  const board = parseBoard({
    entries: [{ position: 1, name: "Bea", g: 1.02, score: 98, landedAt: "2026-11-21T09:00:00Z", me: false }],
    total: 7,
    me: { position: 4, name: "Ada", g: 1.07, score: 80, landedAt: "2026-11-21T09:30:00Z", me: true },
  })!;
  const at = new Date("2026-11-28T09:00:00Z");

  it("is the place, the size of the board and its first, read back as it was kept", () => {
    const s = standingOf(board, "user_a", at);
    assert.equal(s.me?.position, 4);
    assert.equal(s.top?.name, "Bea");
    assert.equal(s.total, 7);
    assert.deepEqual(parseStanding(JSON.stringify(s)), s);
  });

  it("keeps the first three for Home's card, and reads one kept before it did as its first", () => {
    const entry = (position: number) => ({ position, name: `Pilot ${position}`, g: 1 + position / 100, score: 90, landedAt: "2026-11-21T09:00:00Z", me: false });
    const s = standingOf(parseBoard({ entries: [1, 2, 3, 4].map(entry), total: 4, me: null })!, null, at);
    assert.deepEqual(s.leaders.map((e) => e.position), [1, 2, 3]);
    assert.deepEqual(parseStanding(JSON.stringify(s)), s);
    const { leaders, ...before } = s;
    assert.deepEqual(parseStanding(JSON.stringify(before))?.leaders, [leaders[0]]);
    assert.deepEqual(parseStanding(JSON.stringify({ total: 0, at: "x" }))?.leaders, []);
  });

  it("puts a new best among the first three before the board is read again", () => {
    const entry = (position: number, name: string, me = false) => ({ position, name, g: 1 + position / 100, score: 90, landedAt: "2026-11-21T09:00:00Z", me });
    const kept = (entries: RankingEntry[], userId: string | null = "user_a") => standingOf({ entries, total: 9, me: entries.find((e) => e.me) ?? null }, userId, at);
    const names = (l: RankingEntry[]) => l.map((e) => `${e.position} ${e.name}`);
    // In from below, and up from a place among them.
    assert.deepEqual(names(leadersWith(kept([entry(1, "Bea"), entry(2, "Cy"), entry(3, "Di")]), "user_a", entry(2, "Ada", true))), ["1 Bea", "2 Ada", "3 Cy"]);
    assert.deepEqual(names(leadersWith(kept([entry(1, "Bea"), entry(2, "Cy"), entry(3, "Ada", true)]), "user_a", entry(1, "Ada", true))), ["1 Ada", "2 Bea", "3 Cy"]);
    // Below them, or read signed out: as they were.
    const three = [entry(1, "Bea"), entry(2, "Cy"), entry(3, "Di")];
    assert.deepEqual(leadersWith(kept(three), "user_a", entry(4, "Ada", true)), three);
    assert.deepEqual(leadersWith(kept(three, null), "user_a", entry(1, "Ada", true)), three);
    assert.deepEqual(names(leadersWith(null, "user_a", entry(1, "Ada", true))), ["1 Ada"]);
    assert.deepEqual(leadersWith(null, "user_a", entry(3, "Ada", true)), []);
  });

  it("has no place without a pilot, and reads nothing it cannot", () => {
    assert.equal(standingOf(board, null, at).me, null);
    assert.equal(parseStanding(null), null);
    assert.equal(parseStanding("{"), null);
    assert.equal(parseStanding(JSON.stringify({ total: "7", at: "x" })), null);
    assert.equal(parseStanding(JSON.stringify({ total: 0, at: "x", me: { odd: 1 } }))?.me, null);
  });
});

describe("the server's answers", () => {
  it("read as the board, leaving out what does not read", () => {
    const b = parseBoard({
      entries: [
        { position: 1, name: "Bea", g: 1.02, score: 98, landedAt: "2026-11-21T09:00:00Z", me: false },
        { position: 2, name: "Ada", g: 1.04, score: null, landedAt: "2026-11-21T09:30:00Z", me: true },
        { position: "3", name: "Odd" },
      ],
      total: 7,
      me: { position: 2, name: "Ada", g: 1.04, landedAt: "2026-11-21T09:30:00Z", me: true },
    })!;
    assert.deepEqual(b.entries.map((e) => `${e.position} ${e.name} ${formatG(e.g)}${e.me ? " me" : ""}`), ["1 Bea 1.02 g", "2 Ada 1.04 g me"]);
    assert.equal(b.total, 7);
    assert.equal(b.me?.score, null);
    assert.equal(parseBoard({ entries: "x", total: 1 }), null);
    assert.equal(parseBoard(null), null);
    assert.equal(parseBoard({ entries: [], total: 0, me: null })?.me, null);
  });

  it("place a pilot in words", () => {
    assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal), [
      "1st",
      "2nd",
      "3rd",
      "4th",
      "11th",
      "12th",
      "13th",
      "21st",
      "22nd",
      "23rd",
      "101st",
      "111th",
    ]);
  });
});

// The Daily Challenge's (components/ranking/dailyRanking.ts, 13 Dec 2026).

describe("the Daily Challenge's ranking, the app's half", () => {
  const daily = (id: string, day: string, rankingG: number | null): LandingEntry => ({
    id,
    at: `${day}T10:00:00.000Z`,
    kind: "daily",
    day,
    title: "Daily Challenge",
    detail: "",
    report: { score: 80, grade: "Smooth", crashed: false, items: [] },
    rankingG,
  });

  it("takes the day's softest that counts, that day's only", () => {
    const h = [daily("a", "2026-12-13", 1.2), daily("b", "2026-12-13", 1.08), daily("c", "2026-12-12", 1.01), daily("d", "2026-12-13", null)];
    assert.equal(dailyBest(h, "2026-12-13")?.id, "b");
    assert.equal(dailyBest(h, "2026-12-12")?.id, "c");
    assert.equal(dailyBest(h, "2026-12-11"), null);
    // The Challenge's best is not the Daily's.
    assert.equal(bestRanked(h), null);
  });

  it("sends today's and yesterday's", () => {
    assert.deepEqual(openDays(new Date("2026-12-13T00:30:00Z")), ["2026-12-13", "2026-12-12"]);
  });

  it("reads what it kept, and the place for today and this pilot only", () => {
    assert.deepEqual(parseDailySent(JSON.stringify({ "2026-12-13": { userId: "u", landingId: "l", name: "Ada" }, bad: { userId: 1 } })), {
      "2026-12-13": { userId: "u", landingId: "l", name: "Ada" },
    });
    assert.equal(parseDailySent("nope"), null);
    const s = parseDailyStanding(
      JSON.stringify({ day: "2026-12-13", userId: "u", me: { position: 3, name: "Ada", g: 1.1, score: 80, landedAt: "x", me: true }, total: 9 })
    );
    assert.ok(s);
    const now = new Date("2026-12-13T12:00:00Z");
    assert.equal(todaysStanding(s, "u", now)?.me.position, 3);
    assert.equal(todaysStanding(s, "v", now), null);
    assert.equal(todaysStanding(s, "u", new Date("2026-12-14T00:01:00Z")), null);
  });

  it("says the day's line under the grade", () => {
    assert.equal(challengeSubtitle({ g: 1.1, bestBefore: null, first: true, kind: "daily" }), "Your first landing today");
    assert.equal(challengeSubtitle({ g: 1.2, bestBefore: 1.1, first: false, kind: "daily" }), "Your best today 1.10 g");
  });

  it("ends the report on the day's board: the place, the send and why it failed, the sign-in", () => {
    const me: RankingEntry = { position: 2, name: "Ada", g: 1.05, score: 90, landedAt: "2026-12-13T10:00:00Z", me: true };
    const base = { check: { g: 1.05, why: null }, accounts: true, signedIn: true, pending: false, failed: null, me: null, total: 0 };
    assert.equal(dailyReportLine({ ...base, me, total: 7 }), "Today: 2nd of 7");
    assert.equal(dailyReportLine(base), "Today's board: on its way");
    assert.equal(dailyReportLine({ ...base, pending: true }), "Today's board: sending…");
    // A failed send says why, and that a tap sends it again; a place read
    // before it is not shown meanwhile.
    assert.equal(
      dailyReportLine({ ...base, pending: true, failed: "the server answered 500", me, total: 7 }),
      "Today's board: not sent: the server answered 500. Tap to send again"
    );
    assert.equal(dailyReportLine({ ...base, signedIn: false }), "Sign in to be on today's board");
    assert.equal(dailyReportLine({ ...base, accounts: false, signedIn: false }), "Today's board: pilots signed in on an iPhone or iPad");
    assert.equal(dailyReportLine({ ...base, check: { g: null, why: "it bounced" }, signedIn: false }), "Not for today's board: it bounced");
  });
});

describe("a pilot under review", () => {
  // 16 Dec 2026, the user: an asterisk on Sander, his result pending
  // verification due to "Ongoing Investigation".
  const b = parseBoard({
    entries: [
      { position: 1, name: "Miguel", g: 1.11, score: 90, landedAt: "2026-12-15T09:00:00Z", me: false },
      { position: 2, name: "Sander", g: 1.11, score: 88, landedAt: "2026-12-15T10:00:00Z", me: false, review: "Ongoing Investigation" },
      { position: 3, name: "Bea", g: 1.2, score: 80, landedAt: "2026-12-15T11:00:00Z", me: false, review: "" },
    ],
    total: 3,
    me: null,
  })!;

  it("keeps the review's note from the server, and only a real one", () => {
    assert.deepEqual(b.entries.map((e) => e.review ?? null), [null, "Ongoing Investigation", null]);
  });

  it("has one footnote for each pilot shown under review", () => {
    assert.deepEqual(reviewNotes(b.entries), ["* Sander: result pending verification due to “Ongoing Investigation”."]);
    assert.deepEqual(reviewNotes([...b.entries, b.entries[1]]).length, 1);
    assert.deepEqual(reviewNotes([b.entries[0]]), []);
  });

  it("is marked on Home's card as the one to beat", () => {
    const top = b.entries[1];
    const s = { userId: null, me: null, total: 3, top, leaders: b.entries, at: "2026-12-16T09:00:00Z" };
    assert.equal(challengeFigures({ localBestG: null, standing: s, userId: null })[1].label, "To beat · Sander*");
    assert.equal(parseStanding(JSON.stringify(s))?.top?.review, "Ongoing Investigation");
  });
});
