// The replay's aircraft (components/flightgame/outside/three/a321.ts): the
// baked model stands on the flight model's wheels, its nose ahead.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Box3, Texture } from "three";

import { A320CEO_CFM56 } from "../../sim/aircraft/profiles/a320ceo-cfm56";
import type { ReplayFrame } from "../../sim/game/replay";
import { NOSE_Z, TAIL_Z, unpack } from "../flightgame/outside/three/a321";
import { BODY, LAYOUT } from "../flightgame/outside/three/a321.data";
import { ReplayGear } from "../flightgame/outside/three/a321Gear";

const { main, nose, strut } = A320CEO_CFM56.landingGear!;
const near = (a: number, b: number, by: number, what: string) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);
const frame = (t: number): ReplayFrame => ({
  t, n: 68 * t, e: 0, h: t >= 2 ? nose.belowM : 3.1, hdg: 0, pitch: t >= 2 ? 0 : 4, bank: 0,
  strut: t > 0 ? strut.staticM : 0, gear: 1, conf: 5, spoilers: 0, rev: 0, wheels: t >= 0, raFt: 0, kt: 130, fpm: 0,
});
const gear = new ReplayGear(new Texture(), { frames: [-1, 0, 1, 2, 3].map(frame), sinkFpm: 200, crashed: false });

describe("the replay's aircraft", () => {
  it("stands on the flight model's wheels, with both tyres on each main at the right track", () => {
    gear.set(frame(-1));
    gear.object.updateMatrixWorld();
    for (const [i, { rubber }] of gear.mains.entries()) {
      const { min, max } = new Box3().setFromObject(rubber, true);
      near(min.y, -main.belowM, 0.01, "their foot");
      near((min.z + max.z) / 2, main.aftM, 0.02, "their axle");
      near((min.x + max.x) / 2, (i ? 1 : -1) * main.halfTrackM, 0.02, "their track");
      assert.ok(max.x - min.x > 0.7);
    }
    near(new Box3().setFromObject(gear.nose.rubber, true).min.y, -nose.belowM, 0.01, "nose gear");
  });

  it("takes up travel in the tread first and keeps the footprint at the recorded compression", () => {
    for (const travel of [0, strut.tyreM / 2, strut.tyreM, strut.staticM, strut.strokeM]) {
      gear.set({ ...frame(1), strut: travel });
      gear.object.updateMatrixWorld();
      for (const { axle, rubber, radius } of gear.mains) {
        const { min, max } = new Box3().setFromObject(rubber, true);
        near(min.y, -main.belowM + travel, 0.001, "tyre contact");
        near(max.y - min.y, 2 * radius - Math.min(travel, strut.tyreM), 0.001, "compressed diameter");
        near(axle.position.y, Math.max(0, travel - strut.tyreM), 0.001, "oleo travel");
      }
    }
  });

  it("spins each axle from its own touchdown and rewinds with the replay", () => {
    gear.set(frame(1));
    const angle = gear.mains[0].hub.rotation.x;
    assert.ok(angle < 0);
    assert.equal(gear.nose.hub.rotation.x, 0);
    gear.set(frame(3));
    assert.ok(gear.nose.hub.rotation.x < 0);
    gear.set(frame(-1));
    assert.equal(gear.mains[0].hub.rotation.x, 0);
    gear.set(frame(1));
    assert.equal(gear.mains[1].hub.rotation.x, angle);
    gear.set({ ...frame(1), gear: 0 });
    assert.equal(gear.object.visible, false);
  });

  it("is the A321's size, its nose ahead, the same on both sides", () => {
    const body = unpack(BODY);
    body.computeBoundingBox();
    const { min, max } = body.boundingBox!;
    near(min.z, NOSE_Z, 0.1, "the nose");
    near(max.z, TAIL_Z, 0.1, "the tail");
    near(max.x, -min.x, 0.1, "the wingtips");
    assert.ok(max.x > 17 && max.x < 18.6, `${max.x} m to a wingtip`);
    assert.ok(min.y > -main.belowM + 0.55, "nothing but the wheels near the ground with the legs pushed in");
  });

  it("assigns every triangle to exactly one finish with valid UVs and normals", () => {
    const g = unpack(BODY);
    const corners = g.getAttribute("position").count;
    const normal = g.getAttribute("normal");
    const uv = g.getAttribute("uv");
    assert.equal(normal.count, corners);
    assert.equal(uv.count, corners);
    for (let i = 0; i < corners; i++) {
      near(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)), 1, 0.01, "unit normal");
    }
    const index = g.getIndex()!;
    for (let i = 0; i < index.count; i++) assert.ok(index.getX(i) < corners);
    let end = 0;
    for (const [i, group] of g.groups.entries()) {
      assert.equal(group.start, end);
      assert.equal(group.materialIndex, i);
      assert.ok(group.count > 0 && group.count % 3 === 0);
      if (BODY.groups[i].surface in LAYOUT) {
        for (let j = 0; j < group.count; j++) {
          const k = index.getX(group.start + j);
          assert.ok(uv.getX(k) > 0 && uv.getX(k) < 1 && uv.getY(k) > 0 && uv.getY(k) < 1, "paint inside the map");
        }
      }
      end += group.count;
    }
    assert.equal(end, index.count);
    assert.deepEqual(BODY.groups.map(({ surface }) => surface).sort(),
      ["duct", "exhaust", "fan", "fin", "fuselage", "glass", "lip", "nacelle", "panel", "wing"]);
  });
});
