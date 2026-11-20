// Gatwick's terrain for the flight game's radio altimeter (runways.ts,
// terrain.ts, the grids baked by scripts/terrain/bake.py).
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { groundElevAt, defaultILS } from "../ils";
import { GATWICK_26L } from "../runways";
import { base64Bytes, gridTerrain } from "../terrain";

const FT = 0.3048;
// A point a m along 26L's course from its threshold (negative: before it,
// on the approach) and r m right of the centreline, north and east.
function onCourse(a: number, r = 0): [number, number] {
  const c = GATWICK_26L.runwayCourseRad;
  return [a * Math.cos(c) - r * Math.sin(c), a * Math.sin(c) + r * Math.cos(c)];
}

describe("terrain grids", () => {
  it("decodes base64 as the platform does", () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 255, 128, 7]);
    const b64 = Buffer.from(bytes).toString("base64");
    assert.deepEqual([...base64Bytes(b64)], [...bytes]);
  });

  it("interpolates between a grid's corners and falls back beyond it", () => {
    const dm = Buffer.from(new Int16Array([0, 100, 200, 300]).buffer).toString("base64");
    const t = gridTerrain([{ name: "g", x0: 0, y0: 0, step: 10, nx: 2, ny: 2, dm }], -5);
    assert.equal(t(0, 0), 0);
    assert.equal(t(10, 0), 10);
    assert.equal(t(0, 10), 20);
    assert.equal(t(5, 5), 15);
    assert.equal(t(20, 0), -5);
  });
});

describe("Gatwick 26L", () => {
  const ground = (a: number, r = 0) => groundElevAt(GATWICK_26L, ...onCourse(a, r));

  it("is flat at the threshold's 196 ft along the runway and the last 850 m of its approach", () => {
    for (const a of [-850, -500, 0, 500, 1500, 2800]) {
      for (const r of [-60, 0, 60]) {
        assert.ok(Math.abs(ground(a, r) - 196 * FT) < 0.05, `${a} m along, ${r} m right: ${ground(a, r)} m`);
      }
    }
  });

  it("has the real ground round it: the Weald's 40 to 300 m", () => {
    const hs: number[] = [];
    for (let n = -25_000; n <= 25_000; n += 2500) for (let e = -18_000; e <= 28_000; e += 2500) hs.push(groundElevAt(GATWICK_26L, n, e));
    const lo = Math.min(...hs);
    const hi = Math.max(...hs);
    assert.ok(lo > 0 && lo < 60, `lowest ${lo} m`);
    assert.ok(hi > 150 && hi < 320, `highest ${hi} m`);
    // Not the threshold's height everywhere.
    assert.ok(new Set(hs.map((h) => Math.round(h))).size > 50);
  });

  it("is the threshold's height far beyond the grids", () => {
    assert.equal(groundElevAt(GATWICK_26L, 200_000, 0), 196 * FT);
  });

  it("leaves the default runway flat, at its threshold", () => {
    assert.equal(groundElevAt(defaultILS, 1234, -5678), defaultILS.thresholdElevation_m);
  });
});
