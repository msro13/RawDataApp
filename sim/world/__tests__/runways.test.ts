// Runway 35 and the scenery's course, runway 36's (runways.ts).
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { R2D } from "../../units";
import { groundElevAt, runwayFrame } from "../ils";
import { GAME_ILS, GAME_RUNWAY_ENDS, SCENERY_ILS, sceneryHeading, toScenery, TURN_DEG, turnWind } from "../runways";
import { windComponents } from "../wind";

const COURSE = GAME_ILS.runwayCourseRad * R2D;

describe("runway 35", () => {
  it("is named for its course", () => {
    assert.deepEqual(GAME_RUNWAY_ENDS, ["35", "17"]);
    assert.equal(Math.round(COURSE / 10), 35);
  });

  it("keeps every point, height and heading where the scenery has it, off its own runway", () => {
    for (const [x, y] of [[0, 0], [-5556, 1200], [-20_000, -7000], [900, 21], [3100, -200]]) {
      const p = toScenery(x, y);
      const here = runwayFrame({ x, y }, GAME_ILS);
      const there = runwayFrame({ x: p.n, y: p.e }, SCENERY_ILS);
      assert.ok(Math.abs(here.along_m - there.along_m) < 1e-6 && Math.abs(here.cross_m - there.cross_m) < 1e-6, `${x}, ${y}`);
      assert.ok(Math.abs(groundElevAt(GAME_ILS, x, y) - groundElevAt(SCENERY_ILS, p.n, p.e)) < 1e-6);
    }
    assert.ok(Math.abs(sceneryHeading(COURSE) - SCENERY_ILS.runwayCourseRad * R2D) < 1e-9);
  });

  it("turns a wind with the runway, and back", () => {
    for (let fromDeg = 10; fromDeg <= 360; fromDeg += 10) {
      const w = turnWind({ fromDeg, speedKt: 20 }, TURN_DEG);
      assert.ok(w.fromDeg >= 10 && w.fromDeg <= 360);
      assert.deepEqual(turnWind(w, -TURN_DEG), { fromDeg, speedKt: 20 });
      const [a, b] = [windComponents(fromDeg, 20, SCENERY_ILS.runwayCourseRad * R2D), windComponents(w.fromDeg, 20, COURSE)];
      assert.ok(Math.abs(a.headKt - b.headKt) < 1e-9 && Math.abs(a.crossKt - b.crossKt) < 1e-9, `${fromDeg}°`);
    }
  });
});
