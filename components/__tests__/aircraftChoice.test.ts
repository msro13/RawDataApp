// The aircraft chosen on Home (components/aircraft/choice.ts).
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DEFAULT_GAME_AIRCRAFT, GAME_AIRCRAFT, gameAircraftText, parseGameAircraft } from "../aircraft/choice";

describe("The aircraft choice", () => {
  it("offers the A320 and the A350, the A320 until chosen", () => {
    assert.deepEqual([...GAME_AIRCRAFT], ["A320", "A350"]);
    assert.equal(DEFAULT_GAME_AIRCRAFT, "A320");
  });

  it("migrates the former A321 slot and preserves a saved A350", () => {
    assert.equal(parseGameAircraft('{"v":1,"aircraft":"A321"}'), "A320");
    assert.equal(parseGameAircraft('{"v":1,"aircraft":"A350"}'), "A350");
    assert.equal(parseGameAircraft('{"v":2,"aircraft":"A321"}'), null);
  });

  it("reads back what it wrote", () => {
    for (const a of GAME_AIRCRAFT) assert.equal(parseGameAircraft(gameAircraftText(a)), a);
  });

  it("ignores nothing saved, other types and broken text", () => {
    assert.equal(parseGameAircraft(null), null);
    assert.equal(parseGameAircraft(""), null);
    assert.equal(parseGameAircraft('{"v":1,"aircraft":"A380"}'), null);
    assert.equal(parseGameAircraft('{"v":2,"aircraft":"A350"}'), null);
    assert.equal(parseGameAircraft("{not json"), null);
  });
});
