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

  it("starts on the glideslope close in", () => {
    const v = profileView({ dist: 4, ceilingFt: 200 }, W, H);
    assert.equal(v.path.length, 2);
    assert.ok(v.path[0].y > PAD.top && v.path[0].y < v.groundY);
    assert.ok(v.cloudY !== null && v.cloudY < v.groundY && v.cloudY > v.path[0].y); // the aircraft is in the cloud
  });

  it("keeps everything in the box at the sliders' ends", () => {
    for (const dist of [2, 15]) {
      for (const ceilingFt of [100, 3000, null]) {
        const v = profileView({ dist, ceilingFt }, W, H);
        for (const p of v.path) {
          assert.ok(p.x >= PAD.left && p.x <= W - PAD.right, `x at ${dist} NM`);
          assert.ok(p.y >= PAD.top && p.y <= H - PAD.bottom, `y at ${dist} NM`);
        }
        if (v.cloudY !== null) assert.ok(v.cloudY >= PAD.top && v.cloudY <= v.groundY);
      }
    }
  });
});
