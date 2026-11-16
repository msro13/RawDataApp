// The app's settings (components/settings/settings.ts): the difficulty and
// the sidestick sensitivity, and their saved text.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DEFAULT_SETTINGS, DIFFICULTIES, difficultyLabel, parseSettings, serializeSettings } from "../settings/settings";

describe("the settings", () => {
  it("default to Realistic: the game as it was", () => {
    assert.equal(DEFAULT_SETTINGS.difficulty, "realistic");
    assert.deepEqual(DIFFICULTIES.map((d) => d.value), ["easy", "realistic"]);
    assert.equal(difficultyLabel("easy"), "Easy");
  });

  it("round-trip through the saved text", () => {
    const s = { difficulty: "easy", sens: "high" } as const;
    assert.deepEqual(parseSettings(serializeSettings(s)), s);
  });

  it("read nothing as none, and a bad field as its default", () => {
    assert.equal(parseSettings(null), null);
    assert.equal(parseSettings("{oops"), null);
    assert.equal(parseSettings(JSON.stringify({ v: 7, difficulty: "easy" })), null);
    assert.deepEqual(parseSettings(JSON.stringify({ v: 1, difficulty: "hard", sens: "wild" })), DEFAULT_SETTINGS);
  });

  it("take the sensitivity the approach setup kept when the text has none", () => {
    assert.deepEqual(parseSettings(JSON.stringify({ v: 1, difficulty: "easy" }), "normal"), { difficulty: "easy", sens: "normal" });
    assert.equal(parseSettings(serializeSettings({ difficulty: "easy", sens: "low" }), "high")?.sens, "low");
  });
});
