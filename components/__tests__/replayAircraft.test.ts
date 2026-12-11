// The replay's aircraft (components/flightgame/outside/three/a321.ts): the
// baked model stands on the flight model's wheels, its nose ahead.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { A320CEO_CFM56 } from "../../sim/aircraft/profiles/a320ceo-cfm56";
import { NOSE_Z, TAIL_Z, unpack } from "../flightgame/outside/three/a321";
import { BODY, MAIN_LEFT, MAIN_RIGHT, NOSE_GEAR } from "../flightgame/outside/three/a321.data";

const { main, nose } = A320CEO_CFM56.landingGear!;
const near = (a: number, b: number, by: number, what: string) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);
const boxOf = (part: typeof BODY) => {
  const g = unpack(part);
  g.computeBoundingBox();
  return g.boundingBox!;
};

describe("the replay's aircraft", () => {
  it("has its main wheels where the flight model's touch, the legs extended", () => {
    for (const [s, part] of [[-1, MAIN_LEFT], [1, MAIN_RIGHT]] as const) {
      const { min, max } = boxOf(part);
      near(min.y, -main.belowM, 0.01, "their foot");
      near((min.z + max.z) / 2, main.aftM, 0.02, "their axle");
      near((min.x + max.x) / 2, s * main.halfTrackM, 0.02, "their track");
    }
  });

  it("has its nose wheels at the flight model's height", () => {
    near(boxOf(NOSE_GEAR).min.y, -nose.belowM, 0.01, "their foot");
  });

  it("is the A321's size, its nose ahead, the same on both sides", () => {
    const { min, max } = boxOf(BODY);
    near(min.z, NOSE_Z, 0.1, "the nose");
    near(max.z, TAIL_Z, 0.1, "the tail");
    near(max.x, -min.x, 0.1, "the wingtips");
    assert.ok(max.x > 17 && max.x < 18.6, `${max.x} m to a wingtip`);
    assert.ok(min.y > -main.belowM + 0.55, "nothing but the wheels near the ground with the legs pushed in");
  });

  it("has whole triangles, each corner with its normal", () => {
    for (const part of [BODY, NOSE_GEAR, MAIN_LEFT, MAIN_RIGHT]) {
      const g = unpack(part);
      const corners = g.getAttribute("position").count;
      for (const name of ["normal", "uv", "color"]) assert.equal(g.getAttribute(name).count, corners);
      const index = g.getIndex()!;
      assert.equal(index.count % 3, 0);
      for (let i = 0; i < index.count; i++) assert.ok(index.getX(i) < corners);
    }
  });
});
