// The low visibility training's results on the device
// (components/flightgame/lowvis/results.ts): the count of approaches and of
// right calls for each scenario, and its saved text.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseResults, tallyText, totalOf, withResult, type LowVisResults } from "../flightgame/lowvis/results";

describe("the low visibility results", () => {
  it("count each approach, and the right calls among them", () => {
    let r: LowVisResults = {};
    r = withResult(r, "minima", "good");
    r = withResult(r, "minima", "fair"); // safe, but not the call
    r = withResult(r, "below", "poor");
    assert.deepEqual(r, { minima: { flown: 2, right: 1 }, below: { flown: 1, right: 0 } });
    assert.deepEqual(totalOf(r), { flown: 3, right: 1 });
    assert.equal(tallyText(totalOf(r)), "1 of 3 calls right");
    assert.equal(tallyText(r.below), "0 of 1 call right");
    assert.equal(tallyText(undefined), "");
    assert.equal(tallyText(totalOf({})), "");
  });

  it("round-trip through the saved text, and read anything else as none", () => {
    const r: LowVisResults = { above: { flown: 4, right: 3 }, unknown: { flown: 1, right: 1 } };
    assert.deepEqual(parseResults(JSON.stringify(r)), r);
    assert.equal(parseResults(null), null);
    assert.equal(parseResults("{oops"), null);
    // Unknown scenarios and bad counts are dropped; right never above flown.
    assert.deepEqual(parseResults(JSON.stringify({ storm: { flown: 2, right: 2 }, minima: { flown: 2, right: 9 }, below: { flown: -1 } })), {
      minima: { flown: 2, right: 2 },
    });
  });
});
