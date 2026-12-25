// The landings Statistics lists (components/flightgame/landing/history.ts):
// the saved text, a bad entry left out, the cap, and Home's line.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  comparable,
  HISTORY_MAX,
  historySummary,
  newLanding,
  parseHistory,
  serializeHistory,
  withLanding,
  type LandingEntry,
} from "../flightgame/landing/history";
import { gradeOf, SCORING, type LandingReport } from "../../sim/game/landing";

const report = (score: number): LandingReport => ({
  score,
  grade: gradeOf(score),
  crashed: false,
  items: [{ label: "Sink rate", value: "180 fpm", verdict: "good", lost: 0 }],
});
const landing = (score: number, kind: LandingEntry["kind"] = "approach") =>
  newLanding({ kind, title: kind === "challenge" ? "Challenge" : "3 NM, straight in", detail: "Calm", report: report(score) }, new Date(Date.UTC(2026, 10, 18, 11, 53)));

describe("the landings' history", () => {
  it("round-trips through the saved text", () => {
    const h = [landing(87), landing(42, "challenge")];
    assert.deepEqual(parseHistory(serializeHistory(h)), h);
    assert.equal(h[0].at, "2026-11-18T11:53:00.000Z");
    assert.notEqual(h[0].id, h[1].id);
  });

  it("reads nothing saved, or text that is not a list, as none; leaves out a landing that does not read", () => {
    assert.equal(parseHistory(null), null);
    assert.equal(parseHistory("{oops"), null);
    assert.equal(parseHistory(JSON.stringify({ v: 1 })), null);
    const good = landing(70);
    const text = JSON.stringify([good, { id: "x", at: "y", kind: "approach" }, { ...good, kind: "glider" }, 5]);
    assert.deepEqual(parseHistory(text), [good]);
  });

  it("keeps the newest HISTORY_MAX", () => {
    let h: LandingEntry[] = [];
    for (let i = 0; i < HISTORY_MAX + 3; i++) h = withLanding(h, landing(i % 100));
    assert.equal(h.length, HISTORY_MAX);
    assert.equal(h[h.length - 1].report.score, (HISTORY_MAX + 2) % 100);
  });

  it("sums up for Home: how many, and the best", () => {
    assert.deepEqual(historySummary([]), { count: 0, best: null });
    assert.deepEqual(historySummary([landing(61), landing(88), landing(74)]), { count: 3, best: 88 });
  });

  it("does not hold an older, easier scoring's 100 as the best once one is flown under today's", () => {
    const now = (score: number) => {
      const l = landing(score);
      return { ...l, report: { ...l.report, scoring: SCORING } };
    };
    const h = [landing(100), now(71), now(83)];
    assert.deepEqual(parseHistory(serializeHistory(h)), h);
    assert.deepEqual(historySummary(h), { count: 3, best: 83 });
    assert.equal(comparable([landing(100)]).length, 1);
  });
});
