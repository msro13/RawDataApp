// The memory-item debriefs kept for Statistics (components/flightgame/
// failures/history.ts): the saved text, what does not read, the newest
// kept, each drill's best.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  bestByFailure,
  bestLike,
  FAILURE_HISTORY_MAX,
  newFailureEntry,
  parseFailureHistory,
  serializeFailureHistory,
  withFailure,
  type FailureEntry,
} from "../flightgame/failures/history";
import type { FailureReport } from "@/sim/failures/assess";

const report = (score: number, failure: FailureReport["failure"] = "WINDSHEAR"): FailureReport => ({
  failure,
  title: failure === "WINDSHEAR" ? "WINDSHEAR" : "WINDSHEAR AHEAD",
  score,
  grade: score >= 90 ? "Textbook" : "Good",
  crashed: false,
  items: [
    {
      label: "THR LEVERS AT TOGA SET OR CONFIRM",
      value: "1.5 s",
      verdict: "good",
      lost: 0,
      ref: "PRO-ABN-80 p.407; QRH p.112",
    },
    { label: "AP KEEP ON", value: "not engaged", verdict: "info", lost: 0 },
  ],
});
const entry = (score: number, failure: FailureReport["failure"] = "WINDSHEAR"): FailureEntry =>
  newFailureEntry(
    { mode: "drill", title: "WINDSHEAR", detail: "3.5 NM, straight in", report: report(score, failure) },
    new Date(2026, 10, 18)
  );

describe("the memory-item debriefs' history", () => {
  it("round-trips through the saved text, with each item's reference", () => {
    const h = [entry(92), entry(60, "WS_AHEAD")];
    assert.deepEqual(parseFailureHistory(serializeFailureHistory(h)), h);
  });
  it("reads nothing saved, or text that is not a list, as none; leaves out a debrief that does not read", () => {
    assert.equal(parseFailureHistory(null), null);
    assert.equal(parseFailureHistory("{}"), null);
    const bad = { ...entry(50), report: { ...report(50), failure: "ENGINE FIRE" } };
    const good = entry(80);
    assert.deepEqual(parseFailureHistory(JSON.stringify([bad, good])), [good]);
  });
  it("keeps the newest FAILURE_HISTORY_MAX", () => {
    let h: FailureEntry[] = [];
    for (let k = 0; k < FAILURE_HISTORY_MAX + 3; k++) h = withFailure(h, entry(k % 100));
    assert.equal(h.length, FAILURE_HISTORY_MAX);
  });
  it("gives each drill's best", () => {
    assert.deepEqual(bestByFailure([entry(70), entry(88), entry(40, "WS_AHEAD")]), { WINDSHEAR: 88, WS_AHEAD: 40 });
    assert.deepEqual(bestByFailure([]), {});
  });
  it("keeps the caution's and the warning's bests apart, and a drill's from a surprise's", () => {
    const caution: FailureEntry = { ...entry(100, "WS_AHEAD"), report: { ...report(100, "WS_AHEAD"), variant: "caution", title: "WINDSHEAR AHEAD (caution)" } };
    const surprise: FailureEntry = { ...entry(95, "WS_AHEAD"), mode: "surprise" };
    const h = [caution, surprise, entry(70, "WS_AHEAD")];
    assert.deepEqual(bestByFailure(h), { WS_AHEAD: 70 }, "the drill list: drills, the warning");
    assert.equal(bestLike(h, report(80, "WS_AHEAD"), "drill"), 70, "a warning drill beats 70, not the caution's 100");
    assert.equal(bestLike(h, { ...report(80, "WS_AHEAD"), variant: "caution" }, "drill"), 100);
    assert.equal(bestLike(h, report(80, "WS_AHEAD"), "surprise"), 95);
    assert.equal(bestLike([], report(80), "drill"), null);
    // Saved before the variant: a caution is known by its title.
    const old = JSON.parse(serializeFailureHistory([caution]));
    delete old[0].report.variant;
    assert.equal(parseFailureHistory(JSON.stringify(old))![0].report.variant, "caution");
  });
});
