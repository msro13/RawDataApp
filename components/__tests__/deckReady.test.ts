// The 3D cockpit's loading screen: when it goes, and that a flight waits
// under it. Run with: npm run test:app
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { deckSettled } from "../flightgame/cockpit/deckReady";

// The frame it is ready at, for frames taking these times.
const readyAt = (gaps: number[]) => gaps.findIndex((gap, i) => deckSettled(i + 1, gap)) + 1;

describe("the 3D cockpit is ready", () => {
  it("not at its first frame, however quick", () => {
    assert.equal(deckSettled(0, 0), false);
    assert.equal(deckSettled(1, 16), false);
  });
  it("once its frames come evenly, after the slow ones that build the shaders", () => {
    assert.equal(readyAt([16, 16, 16, 16]), 3);
    assert.equal(readyAt([900, 700, 400, 250, 33, 33]), 5);
  });
  it("after a few frames even where they never come fast", () => {
    assert.equal(readyAt(Array(20).fill(1000)), 8);
  });
});

describe("the flight waits for it", () => {
  const screen = readFileSync(join(__dirname, "../flightgame/FlightGameScreen.tsx"), "utf8");
  it("the simulation and the sounds held, and the countdown with them", () => {
    assert.match(screen, /const paused = confirming \|\| deckLoading \|\| covered;/);
    assert.match(screen, /if \(count === null \|\| deckLoading \|\| covered\) return;/);
    assert.match(screen, /landing && count !== null && !deckLoading/);
  });
  it("as they are under a shared link opened over the flight", () => {
    assert.match(screen, /const covered = !useIsFocused\(\);/);
  });
});
