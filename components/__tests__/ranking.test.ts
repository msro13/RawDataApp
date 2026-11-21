// The Challenge's ranking, the app's half (components/ranking/ranking.ts):
// which landing is the device's best, when it is sent, the report card's
// line, and what the server's answers read as.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseHistory, serializeHistory, type LandingEntry } from "../flightgame/landing/history";
import {
  bestRanked,
  formatG,
  needsSending,
  ordinal,
  parseBoard,
  parseSent,
  rankingNote,
  submissionOf,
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
