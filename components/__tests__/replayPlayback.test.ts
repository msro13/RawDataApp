import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { filmTime } from "../flightgame/replay/clip";
import { elapsedAt, Playback } from "../flightgame/replay/playback";

describe("landing replay transport", () => {
  it("resumes at the chosen flight time including the slow-motion interval", () => {
    for (const start of [-12, -3, -0.5, 0]) {
      for (let t = start; t <= 8; t += 0.125) {
        assert.ok(Math.abs(filmTime(start, elapsedAt(start, t)) - t) < 1e-8);
      }
    }
  });

  it("pauses on touchdown and resumes at 0.4x without counting time paused", () => {
    const clock = new Playback(-5, 8);
    assert.equal(clock.at(1000), -5);
    assert.equal(clock.at(1250), -5);
    clock.seek(0);
    assert.equal(clock.playing, false);
    assert.equal(clock.at(20000), 0);
    clock.play(21000);
    assert.ok(Math.abs(clock.at(22000) - 0.4) < 1e-8);
    clock.play(23000, true);
    assert.equal(clock.at(23000), -5);
  });

  it("clamps seeks and restarts after the last frame", () => {
    const clock = new Playback(-2, 4);
    clock.seek(-30);
    assert.equal(clock.time, -2);
    clock.play(0);
    assert.equal(clock.at(100000), 4);
    assert.equal(clock.playing, false);
    clock.seek(20);
    assert.equal(clock.time, 4);
    clock.play(100000);
    assert.equal(clock.at(101000), -1);
  });
});
