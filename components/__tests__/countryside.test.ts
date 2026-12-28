// The countryside under short final (components/flightgame/outside/
// countryside.ts), laid out once for both windshields: it must keep off the
// approach lights and under the approach surface, build nothing near the
// centreline, leave the lanes clear, face its ground up, stay within its
// triangles, and be what the Unity windshield builds (CountrysideData.cs,
// baked by scripts/scenery/countryside.ts).
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  AIRPORT_ROAD,
  approachLimit,
  BUILT_OFF_M,
  FENCE_A,
  FLAT,
  inCountryside,
  LANE_L,
  LANE_W,
  layCountryside,
  LIGHTS_HALF,
  LOOK,
  TREE,
  type P,
} from "../flightgame/outside/countryside";
import { byLake, shore } from "../flightgame/outside/lake";
import { WATER_W, WATER_H, waterMap } from "../flightgame/outside/waterMap";
import { countrysideCs } from "../flightgame/outside/countrysideCs";

const land = layCountryside();

// What stands, as (a, r, top).
const standing = (): [number, number, number, string][] => [
  ...land.boxes.map((b) => [b.a, b.r, b.y0 + b.h, "box"] as [number, number, number, string]),
  ...land.roofs.map((o) => [o.a, o.r, o.y0 + o.rise, "roof"] as [number, number, number, string]),
  ...land.cylinders.map((k) => [k.a, k.r, k.upright ? k.y + k.length : k.y + k.radius, "cylinder"] as [number, number, number, string]),
  ...land.trees.map((t) => [t.a, t.r, t.height, "tree"] as [number, number, number, string]),
];

const toSegment = ([a, r]: P, [a0, r0]: P, [a1, r1]: P) => {
  const [da, dr] = [a1 - a0, r1 - r0];
  const t = Math.max(0, Math.min(1, ((a - a0) * da + (r - r0) * dr) / (da * da + dr * dr || 1)));
  return Math.hypot(a - a0 - t * da, r - r0 - t * dr);
};

describe("the countryside under short final", () => {
  it("is what the Unity windshield builds (rerun scripts/scenery/countryside.ts)", () => {
    const file = readFileSync(join(__dirname, "../../unity/Windshield/Assets/Scripts/CountrysideData.cs"), "utf8");
    assert.ok(file.replace(/\r\n/g, "\n") === countrysideCs(land), "CountrysideData.cs is out of date: npx tsx scripts/scenery/countryside.ts");
  });

  it("keeps the lake right of runway 35, clear of the service road, radar and towns", () => {
    const lake = land.flats.find(f => f.kind === FLAT.water && f.shore === shore);
    assert.ok(lake);
    assert.ok(shore.some(([a]) => a < 0) && shore.some(([a]) => a > 2500));
    // The airport road and the road to Unity's town are the closest to the water.
    const roads: P[][] = [AIRPORT_ROAD, [[300, 415], [1700, 415]], [[-1050, 1500], [2450, 2250]]];
    for (const [a, r] of shore) {
      assert.ok(byLake(a, r) && r > 200 && a > FENCE_A);
      assert.ok(Math.hypot(a - 2650, r - 400) > 60);
      for (const road of roads) for (let i = 1; i < road.length; i++) {
        assert.ok(toSegment([a, r], road[i - 1], road[i]) > 32, `bank at ${a}, ${r}`);
      }
    }
  });

  it("shares the wave slopes, shore and canopy with Unity", () => {
    const bytes = waterMap(land);
    const baked = readFileSync(join(__dirname, "../../unity/Windshield/Assets/Art/Water.bytes"));
    assert.equal(bytes.length, WATER_W * WATER_H * 4);
    assert.ok(baked.equals(bytes), "Water.bytes is out of date: npx tsx scripts/scenery/countryside.ts");
    const distance = (a: number, r: number) => bytes[4 * (Math.floor((a + 1024) / 8) * WATER_W + Math.floor(r / 8)) + 2];
    for (const [a, r] of shore) assert.ok(distance(a, r) < 10);
    assert.equal(distance(1400, 1000), 255);
    assert.ok(distance(-805, 234) > 60);
  });

  it("is laid out the same every time", () => {
    assert.deepEqual(layCountryside().boxes.slice(0, 50), land.boxes.slice(0, 50));
  });

  it("keeps everything over a metre off the approach lights", () => {
    for (const [a, r, top, what] of standing()) {
      if (a > -905 && a < 5 && Math.abs(r) < LIGHTS_HALF) assert.ok(top <= 1, `a ${what} ${top.toFixed(1)} m high at ${a.toFixed(0)}, ${r.toFixed(0)}`);
    }
  });

  it("keeps everything under the approach surface", () => {
    for (const [a, r, top, what] of standing()) {
      assert.ok(top <= approachLimit(a, r) + 1e-6 || top <= 1.2, `a ${what} ${top.toFixed(1)} m high at ${a.toFixed(0)}, ${r.toFixed(0)}`);
    }
  });

  it("builds nothing near the centreline before the fence", () => {
    for (const b of land.boxes) if (b.look === LOOK.house || b.look === LOOK.metal) assert.ok(Math.abs(b.r) >= BUILT_OFF_M, `a building at ${b.r.toFixed(0)} m`);
    for (const k of land.cylinders) if (k.upright && k.a < FENCE_A) assert.ok(Math.abs(k.r) >= BUILT_OFF_M, `a silo at ${k.r.toFixed(0)} m`);
  });

  it("leaves the lanes clear but for what is on them", () => {
    for (const t of land.trees) {
      let d = Infinity;
      for (let i = 0; i + 1 < LANE_L.length; i++) d = Math.min(d, toSegment([t.a, t.r], LANE_L[i], LANE_L[i + 1]));
      assert.ok(d > LANE_W / 2, `a tree on the lane at ${t.a.toFixed(0)}, ${t.r.toFixed(0)}`);
    }
    for (const b of land.boxes.filter((x) => x.look === LOOK.leafy)) {
      let d = Infinity;
      for (let i = 0; i + 1 < LANE_L.length; i++) d = Math.min(d, toSegment([b.a, b.r], LANE_L[i], LANE_L[i + 1]));
      assert.ok(d > LANE_W / 2 + 1, `a hedge on the lane at ${b.a.toFixed(0)}, ${b.r.toFixed(0)}`);
    }
  });

  it("faces its ground up (wound as the airport's flat things)", () => {
    for (const f of land.flats) {
      for (let k = 0; k < f.tris.length; k += 3) {
        const [p0, p1, p2] = [f.pts[f.tris[k]], f.pts[f.tris[k + 1]], f.pts[f.tris[k + 2]]];
        const area = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]);
        assert.ok(area <= 1e-9, "a triangle facing down");
      }
    }
  });

  it("has fields, farms, animals, bales, woods and scrub", () => {
    const fields = land.flats.filter((f) => f.kind <= 1).length;
    const houses = land.boxes.filter((b) => b.look === LOOK.house).length;
    const animals = land.boxes.filter((b) => b.look === LOOK.plain && b.h < 1 && b.w > 1.3 && b.w < 3).length;
    assert.ok(fields > 200, `${fields} fields`);
    assert.ok(houses >= 6, `${houses} houses`);
    assert.ok(animals > 300, `${animals} animals`);
    assert.ok(land.trees.some((t) => t.kind === TREE.conifer));
    assert.ok(land.trees.some((t) => t.kind === TREE.bush));
    assert.ok(land.cylinders.filter((k) => !k.upright).length > 100);
  });

  it("keeps the flyover below the approach and the roadside pond off the lights", () => {
    const bridge = land.solid.tris.filter(([a]) => a > -1600 && a < -1200);
    assert.ok(bridge.some(([, y]) => y >= 7));
    for (const [a, y, r] of bridge) assert.ok(y <= approachLimit(a, r));
    const pond = land.flats.find(f => f.kind === FLAT.water && f.pts[0][0] > -1000 && f.pts[0][1] > 0);
    assert.ok(pond && pond.pts.every(([, r]) => r > LIGHTS_HALF));
  });

  it("has freight sheds outside the fence and a rescue hangar inside", () => {
    const sheds = land.boxes.filter(b => b.look === LOOK.metal && b.w > 100);
    assert.ok(sheds.filter(b => b.a < FENCE_A && b.r < 0).length >= 5);
    assert.ok(sheds.some(b => b.a > 0 && b.r > 200));
  });

  it("stays within its triangles in the Unity windshield", () => {
    // As Countryside.cs builds them: a box five faces (no floor), a
    // hedge's three, a roof six triangles, a standing cylinder ten sides of
    // four, a lying one six or ten, a tree ten, a bush eight.
    const tris =
      land.flats.reduce((s, f) => s + f.tris.length / 3, 0) +
      land.boxes.reduce((s, b) => s + (b.look === LOOK.leafy ? 6 : 10), 0) +
      land.roofs.length * 6 +
      land.cylinders.reduce((s, k) => s + (k.upright || k.radius > 1.5 ? 40 : 24), 0) +
      land.trees.reduce((s, t) => s + (t.kind === TREE.bush ? 8 : 10), 0) +
      land.solid.colours.length;
    // Round D's approach views drew 140,000 to 210,000; the iPhone held
    // round A's 262,000 at 30 fps. Not all of it is ever in view.
    assert.ok(tris < 75_000, `${tris} triangles`);
  });

  it("is the land the rest of the landscape keeps off", () => {
    assert.equal(inCountryside(-2000, 0), true);
    assert.equal(inCountryside(-2000, 1200), true);
    assert.equal(inCountryside(-400, 0), false); // the airport
    assert.equal(inCountryside(-4000, 0), false); // beyond the road under the final
    assert.equal(inCountryside(-2000, 1400), false);
  });
});
