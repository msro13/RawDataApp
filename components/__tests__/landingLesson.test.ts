import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { advanceLesson, type Lesson, type LessonEvent } from "../flightgame/landing/lesson";

const stick = (y: number, x = 0): LessonEvent => ({ type: "stick", x, y });
const height = (feet: number, pull = 0, idle = false): LessonEvent => ({ type: "height", feet, pull, idle });

describe("first landing", () => {
  it("waits for a pull and a return to neutral before the flight", () => {
    assert.equal(advanceLesson("practice", stick(-0.2)), "practice");
    assert.equal(advanceLesson("practice", stick(0.02)), "practice");
    assert.equal(advanceLesson("practice", stick(0.3)), "centre");
    assert.equal(advanceLesson("centre", stick(0, 0.4)), "centre");
    assert.equal(advanceLesson("centre", stick(0)), "approach");
  });

  it("waits for the right control at each cue", () => {
    assert.equal(advanceLesson("approach", height(31)), "approach");
    assert.equal(advanceLesson("approach", height(30)), "flare");
    assert.equal(advanceLesson("approach", height(46), 45), "approach");
    assert.equal(advanceLesson("approach", height(45), 45), "flare");
    assert.equal(advanceLesson("flare", stick(-0.2)), "flare");
    assert.equal(advanceLesson("flare", stick(0.3)), "raised");
    assert.equal(advanceLesson("raised", height(24)), "raised");
    assert.equal(advanceLesson("raised", height(20)), "idle");
    assert.equal(advanceLesson("idle", stick(0.4)), "idle");
    assert.equal(advanceLesson("idle", { type: "idle", pull: 0.3 }), "done");
  });

  it("recognises controls already in position", () => {
    assert.equal(advanceLesson("approach", height(29, 0.3)), "raised");
    assert.equal(advanceLesson("raised", height(19, 0.3, true)), "done");
  });

  it("waits for the player to pick up the stick after a one-handed thrust change", () => {
    assert.equal(advanceLesson("idle", { type: "idle", pull: 0 }), "hold");
    assert.equal(advanceLesson("hold", stick(0.7)), "hold");
    assert.equal(advanceLesson("hold", stick(0.3)), "done");
  });

  it("can skip at every step and stays off", () => {
    const steps: Lesson[] = ["practice", "centre", "approach", "flare", "raised", "idle", "hold"];
    for (const step of steps) assert.equal(advanceLesson(step, { type: "finish" }), "done");
    assert.equal(advanceLesson("done", height(20)), "done");
  });
});
