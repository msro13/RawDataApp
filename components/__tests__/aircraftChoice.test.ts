// The aircraft and its livery chosen on Home (components/aircraft/choice.ts).
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DEFAULT_GAME_LIVERY, GAME_AIRCRAFT, GAME_LIVERIES, gameLiveryText, LIVERY_INFO, parseGameLivery, savedLivery } from "../aircraft/choice";

describe("The aircraft choice", () => {
  it("offers each aircraft in two liveries, Lufthansa's A320 until chosen", () => {
    assert.deepEqual(GAME_LIVERIES.map((l) => `${LIVERY_INFO[l].name} ${LIVERY_INFO[l].aircraft}`), ["Lufthansa A320", "Vueling A320", "Delta A350", "Iberia A350"]);
    assert.equal(DEFAULT_GAME_LIVERY, "lufthansa");
    for (const a of GAME_AIRCRAFT) assert.ok(savedLivery(a, undefined), `${a} has a livery`);
  });

  it("keeps the aircraft chosen before there were liveries", () => {
    assert.equal(parseGameLivery('{"v":1,"aircraft":"A321"}'), "lufthansa");
    assert.equal(parseGameLivery('{"v":1,"aircraft":"A320"}'), "lufthansa");
    assert.equal(parseGameLivery('{"v":1,"aircraft":"A350"}'), "delta");
    assert.equal(parseGameLivery('{"v":2,"aircraft":"A321"}'), null);
  });

  it("reads back what it wrote, the aircraft with it for older versions", () => {
    for (const l of GAME_LIVERIES) {
      assert.equal(parseGameLivery(gameLiveryText(l)), l);
      assert.equal(JSON.parse(gameLiveryText(l)).aircraft, LIVERY_INFO[l].aircraft);
    }
  });

  it("falls back to the aircraft's own livery for one it does not know, or another's", () => {
    assert.equal(savedLivery("A350", "vueling"), "delta");
    assert.equal(savedLivery("A320", "unknown"), "lufthansa");
    assert.equal(savedLivery(undefined, "iberia"), null);
    assert.equal(savedLivery(undefined, undefined), null);
  });

  it("ignores nothing saved, other types and broken text", () => {
    assert.equal(parseGameLivery(null), null);
    assert.equal(parseGameLivery(""), null);
    assert.equal(parseGameLivery("null"), null);
    assert.equal(parseGameLivery('{"v":1,"aircraft":"A380"}'), null);
    assert.equal(parseGameLivery('{"v":2,"aircraft":"A350"}'), null);
    assert.equal(parseGameLivery("{not json"), null);
  });
});
