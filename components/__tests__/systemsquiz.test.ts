// The A320 Systems Quiz (components/systemsquiz/quiz.ts): the bank, the
// draw of ten, the results kept in the pilot's record.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { A320_SYSTEMS_QUESTIONS, SYSTEMS_LETTERS } from "../../data/a320Systems";
import {
  afterReview,
  quizRound,
  reviewQuestions,
  drawQuestions,
  MAX_RESULTS,
  parseResults,
  resultOf,
  scorePct,
  serializeResults,
  summarizeResults,
  summaryLine,
  SYSTEMS_QUIZ_LENGTH,
  weakestSystems,
  type SystemsResult,
} from "../systemsquiz/quiz";

// A seeded generator, for draws that repeat.
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe("the question bank", () => {
  it("has 100 questions with unique IDs, four options and an answer among them", () => {
    assert.equal(A320_SYSTEMS_QUESTIONS.length, 100);
    assert.equal(new Set(A320_SYSTEMS_QUESTIONS.map((q) => q.id)).size, 100);
    for (const q of A320_SYSTEMS_QUESTIONS) {
      assert.deepEqual(Object.keys(q.options).sort(), [...SYSTEMS_LETTERS]);
      assert.ok(SYSTEMS_LETTERS.includes(q.answer), `question ${q.id}`);
      assert.ok(q.question && q.explanation && q.reference && q.system, `question ${q.id}`);
    }
  });
});

describe("drawQuestions", () => {
  it("draws ten different questions from the bank", () => {
    const drawn = drawQuestions(A320_SYSTEMS_QUESTIONS);
    assert.equal(drawn.length, SYSTEMS_QUIZ_LENGTH);
    assert.equal(new Set(drawn.map((q) => q.id)).size, SYSTEMS_QUIZ_LENGTH);
    for (const q of drawn) assert.ok(A320_SYSTEMS_QUESTIONS.includes(q));
  });

  it("draws at random, and the same with the same seed", () => {
    const a = drawQuestions(A320_SYSTEMS_QUESTIONS, 10, seeded(1)).map((q) => q.id);
    const b = drawQuestions(A320_SYSTEMS_QUESTIONS, 10, seeded(1)).map((q) => q.id);
    const c = drawQuestions(A320_SYSTEMS_QUESTIONS, 10, seeded(2)).map((q) => q.id);
    assert.deepEqual(a, b);
    assert.notDeepEqual(a, c);
  });

  it("reaches every question over many draws, and leaves the bank as it was", () => {
    const before = A320_SYSTEMS_QUESTIONS.map((q) => q.id);
    const seen = new Set<number>();
    const rnd = seeded(7);
    for (let i = 0; i < 200; i++) for (const q of drawQuestions(A320_SYSTEMS_QUESTIONS, 10, rnd)) seen.add(q.id);
    assert.equal(seen.size, 100);
    assert.deepEqual(A320_SYSTEMS_QUESTIONS.map((q) => q.id), before);
  });

  it("draws the whole bank when it is smaller than the quiz", () => {
    assert.deepEqual(drawQuestions([1, 2, 3], 10).sort(), [1, 2, 3]);
  });
});

describe("results", () => {
  const answers = [
    { questionId: 1, chosen: "D" as const, right: true },
    { questionId: 2, chosen: "A" as const, right: false },
    { questionId: 3, chosen: "B" as const, right: true },
    { questionId: 4, chosen: "C" as const, right: false },
  ];

  it("scores a quiz and notes the questions missed", () => {
    const r = resultOf(answers, 1_000, 61_000);
    assert.equal(r.correct, 2);
    assert.equal(r.total, 4);
    assert.equal(r.durationS, 60);
    assert.deepEqual(r.missed, [2, 4]);
    assert.deepEqual(r.cleared, [1, 3]);
    assert.equal(scorePct(r), 50);
  });

  it("reviews outstanding misses once each, including older results and excluding retired questions", () => {
    const bank = A320_SYSTEMS_QUESTIONS;
    const ids = (rs: SystemsResult[]) => reviewQuestions(rs, bank).map(q => q.id);
    const legacy = { ...resultOf(answers, 0), missed: [99999, 1, 2, 5], cleared: undefined };
    const rs = parseResults(serializeResults([legacy, resultOf(answers, 0)]))!;
    assert.deepEqual(ids(rs), [4, 2, 5]);
    const retry = afterReview(rs, [
      { questionId: 2, chosen: "A", right: true },
      { questionId: 4, chosen: "D", right: false },
    ]);
    assert.deepEqual(ids(parseResults(serializeResults(retry))!), [4, 5]);
    assert.deepEqual(summarizeResults(retry), summarizeResults(rs));
    assert.deepEqual(weakestSystems(retry, bank), weakestSystems(rs, bank));
    assert.deepEqual(ids(rs), [4, 2, 5]);
    assert.deepEqual(ids([...retry, resultOf(answers, 0)]), [4, 2, 5]);
    assert.deepEqual(ids(afterReview([], answers)), []);
  });

  it("runs two ten-question reviews to completion without awarding extra scores", () => {
    const bank = A320_SYSTEMS_QUESTIONS;
    const results = [0, 10].map(start => resultOf(bank.slice(start, start + 10).map(q => ({
      questionId: q.id, chosen: q.answer === "A" ? "B" as const : "A" as const, right: false,
    })), 0));
    const before = summarizeResults(results);
    let history = results;
    for (const remaining of [10, 0]) {
      const { practice, questions } = quizRound(true, history, bank);
      assert.equal(practice, true);
      assert.equal(questions.length, 10);
      history = afterReview(history, questions.map(q => ({ questionId: q.id, chosen: q.answer, right: true })));
      history = parseResults(serializeResults(history))!;
      assert.equal(reviewQuestions(history, bank).length, remaining);
      assert.deepEqual(summarizeResults(history), before);
    }
    assert.deepEqual(quizRound(true, history, bank), { practice: true, questions: [] });
    assert.equal(quizRound(false, history, bank).questions.length, SYSTEMS_QUIZ_LENGTH);
  });

  it("survives a round trip through the device's text, and refuses junk", () => {
    const r = resultOf(answers, 0);
    assert.deepEqual(parseResults(serializeResults([r])), [r]);
    assert.equal(parseResults(null), null);
    assert.equal(parseResults("not json"), null);
    assert.equal(parseResults(JSON.stringify({ v: 2, results: [] })), null);
    assert.deepEqual(parseResults(JSON.stringify({ v: 1, results: [{ id: "x" }, { id: "y", at: "t", total: 0 }] })), []);
  });

  it("keeps at most MAX_RESULTS, the newest", () => {
    const many: SystemsResult[] = Array.from({ length: MAX_RESULTS + 5 }, (_, i) => ({ id: `r${i}`, at: "t", correct: 1, total: 10, durationS: 0, missed: [] }));
    const back = parseResults(serializeResults(many))!;
    assert.equal(back.length, MAX_RESULTS);
    assert.equal(back[back.length - 1].id, `r${MAX_RESULTS + 4}`);
  });

  it("sums up the best, the last and the average", () => {
    const rs: SystemsResult[] = [
      { id: "a", at: "2026-12-14T10:00:00Z", correct: 6, total: 10, durationS: 0, missed: [] },
      { id: "b", at: "2026-12-15T10:00:00Z", correct: 9, total: 10, durationS: 0, missed: [] },
      { id: "c", at: "2026-12-15T11:00:00Z", correct: 7, total: 10, durationS: 0, missed: [] },
    ];
    assert.deepEqual(summarizeResults(rs), { count: 3, bestPct: 90, lastPct: 70, averagePct: 73, lastAt: "2026-12-15T11:00:00Z" });
    assert.equal(summarizeResults([]), null);
    assert.equal(summaryLine(summarizeResults(rs)), "Best 90% · last 70% · 3 quizzes");
    assert.match(summaryLine(null), /10 random questions/);
  });

  it("names the systems missed most", () => {
    const bank = A320_SYSTEMS_QUESTIONS;
    const elec = bank.filter((q) => q.system === "Electrical").map((q) => q.id);
    const fuel = bank.filter((q) => q.system === "Fuel").map((q) => q.id);
    const rs: SystemsResult[] = [
      { id: "a", at: "t", correct: 7, total: 10, durationS: 0, missed: [elec[0], elec[1], fuel[0]] },
      { id: "b", at: "t", correct: 9, total: 10, durationS: 0, missed: [elec[2], 9999] },
    ];
    assert.deepEqual(weakestSystems(rs, bank), [
      { system: "Electrical", misses: 3 },
      { system: "Fuel", misses: 1 },
    ]);
  });
});
