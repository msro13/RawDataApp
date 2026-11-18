// Home's approach card (components/home/profileView.ts): the approach
// drawn from the side, in a box.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { glideslopeFt, INTERCEPT_NM, PAD, profileFt, profileView } from "../home/profileView";

const W = 353;
const H = 162;

describe("Home's approach profile", () => {
  it("meets the glideslope at 3,000 ft a little over 9 NM out", () => {
    assert.ok(INTERCEPT_NM > 9 && INTERCEPT_NM < 9.6);
    assert.ok(Math.abs(glideslopeFt(INTERCEPT_NM) - 3000) < 1);
    assert.equal(profileFt(15), 3000);
    assert.ok(profileFt(2) < 700);
  });

  it("flies level to the glideslope from far out, then down to the threshold", () => {
    const v = profileView({ dist: 12, ceilingFt: null }, W, H);
    assert.equal(v.path.length, 3);
    assert.equal(v.path[0].y, v.path[1].y);
    assert.ok(v.path[0].x < v.path[1].x && v.path[1].x < v.path[2].x);
    assert.equal(v.path[2].x, v.thresholdX);
    assert.ok(v.path[2].y < v.groundY); // the threshold crossing height
    assert.deepEqual(v.aircraft, v.path[0]);
    assert.equal(v.cloudY, null);
  });

  it("draws the altitude lines every 1,000 ft, the 3,000 ft one under the level flight", () => {
    const v = profileView({ dist: 12, ceilingFt: null }, W, H);
    assert.deepEqual(v.levels.map((l) => l.ft), [1000, 2000, 3000]);
    const ys = v.levels.map((l) => l.y);
    assert.ok(ys[0] < v.groundY && ys[0] > ys[1] && ys[1] > ys[2] && ys[2] >= PAD.top);
    assert.ok(Math.abs(ys[1] - ys[0] - (ys[2] - ys[1])) < 1e-9); // evenly spaced
    assert.ok(Math.abs(ys[2] - v.path[0].y) < 1e-6);
    assert.ok(ys[2] - 16 > 30); // its label clears the header's line
  });

  it("starts on the glideslope close in", () => {
    const v = profileView({ dist: 4, ceilingFt: 200 }, W, H);
    assert.equal(v.path.length, 2);
    assert.ok(v.path[0].y > PAD.top && v.path[0].y < v.groundY);
    assert.ok(v.cloudY !== null && v.cloudY < v.groundY && v.cloudY > v.path[0].y); // the aircraft is in the cloud
  });

  it("joining at an angle: level from the start, lower, to the glideslope where it joins", () => {
    // 5 NM, 20°: it joins the localizer at 3.1 NM, so it starts at about 1,030 ft.
    const v = profileView({ dist: 5, angle: 20, ceilingFt: null }, W, H);
    const straight = profileView({ dist: 5, ceilingFt: null }, W, H);
    assert.equal(v.path.length, 3);
    assert.equal(v.path[0].x, straight.path[0].x); // the same distance out
    assert.equal(v.path[0].y, v.path[1].y); // level
    assert.ok(v.path[0].y > straight.path[0].y); // lower than on the glideslope
    assert.equal(straight.path.length, 2);
  });

  it("keeps everything in the box at the sliders' ends", () => {
    for (const dist of [2, 15]) {
      for (const [ceilingFt, angle] of [[100, 0], [3000, 90], [null, 30]] as const) {
        const v = profileView({ dist, angle, ceilingFt }, W, H);
        for (const p of v.path) {
          assert.ok(p.x >= PAD.left && p.x <= W - PAD.right, `x at ${dist} NM`);
          assert.ok(p.y >= PAD.top && p.y <= H - PAD.bottom, `y at ${dist} NM`);
        }
        if (v.cloudY !== null) assert.ok(v.cloudY >= PAD.top && v.cloudY <= v.groundY);
      }
    }
  });
});
