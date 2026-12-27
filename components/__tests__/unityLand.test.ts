// The land round the airport in the Unity windshield (iOS), baked by
// scripts/scenery/land: its mountains are only seen (the simulation's ground
// is flat), so they must keep off every path the game flies: the approach
// from every start the setup offers, and the go-around's climb ahead.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { interceptGeometry } from "../../sim/headless/scenarios";

// As Relief.cs reads it: 513 x 513 heights, dm, from the south-west corner,
// x east and z north of the threshold on runway 36's course (SCENERY_ILS).
const N = 513;
const SIZE = 51_200;
const bytes = readFileSync(join(__dirname, "../../unity/Windshield/Assets/Art/LandHeight.bytes"));
const sample = (i: number, j: number) => bytes.readUInt16LE(2 * (j * N + i)) / 10;

// The highest of the four samples round a point.
function height(x: number, z: number) {
  const i = Math.floor(((x + 25_600) / SIZE) * (N - 1));
  const j = Math.floor(((z + 30_000) / SIZE) * (N - 1));
  return Math.max(sample(i, j), sample(i + 1, j), sample(i, j + 1), sample(i + 1, j + 1));
}

const NM = 1852;
const LEVEL_M = 3000 * 0.3048; // the height the approaches start at, at most
const onGlide = (d: number) => (d + 300) * Math.tan((3 * Math.PI) / 180);

describe("the valley round the airport in Unity", () => {
  it("leaves the approach clear from every start the setup offers", () => {
    let least = Infinity;
    for (let distNm = 2; distNm <= 15; distNm += 0.5) {
      for (let angleDeg = 0; angleDeg <= 90; angleDeg += 5) {
        const { offNm, alongNm, joinNm } = interceptGeometry({ distNm, angleDeg });
        // Level at the glideslope's height a little inside where it joins.
        const level = Math.min(LEVEL_M, onGlide(joinNm * NM - 700));
        for (const side of [-1, 1]) {
          for (let t = 0; t <= 1; t += 0.02) {
            const z = -(alongNm + (joinNm - alongNm) * t) * NM;
            const x = side * offNm * (1 - t) * NM;
            // A turn flown wide or early, too.
            for (const by of [-800, 0, 800]) least = Math.min(least, level - height(x + by, z), level - height(x, z + by));
          }
        }
      }
    }
    assert.ok(least > 90, `${least.toFixed(0)} m over the land at the least`);
  });

  it("is flat under the final, the airport and its towns", () => {
    for (let z = -28_000; z <= 9000; z += 100) for (let x = -900; x <= 900; x += 100) assert.equal(height(x, z), 0, `at ${x}, ${z}`);
    for (let z = -3000; z <= 5600; z += 100) for (let x = -2600; x <= 2900; x += 100) assert.equal(height(x, z), 0, `at ${x}, ${z}`);
  });

  it("stays well under a go-around's 3,000 ft straight ahead", () => {
    let worst = 0;
    for (let z = 3000; z <= 16_000; z += 100) for (let x = -1500; x <= 1500; x += 100) worst = Math.max(worst, height(x, z));
    assert.ok(worst < LEVEL_M - 450, `${worst} m`);
  });

  it("has its mountains where the pilot sees them", () => {
    let left = 0;
    let right = 0;
    for (let z = -15_000; z <= 15_000; z += 200) {
      for (let x = 5000; x <= 14_000; x += 200) {
        left = Math.max(left, height(-x, z));
        right = Math.max(right, height(x, z));
      }
    }
    assert.ok(left > 1500 && right > 1500, `${left} m and ${right} m`);
  });
});
