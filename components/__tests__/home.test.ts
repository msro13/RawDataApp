// Home's approach card (components/home/profileView.ts): the approach
// drawn from the side, in a box.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DETENTS, detentTops, rubberBand, snapIndex } from "../home/detents";
import { glideslopeFt, INTERCEPT_NM, PAD, profileFt, profileView, RANGE_NM } from "../home/profileView";
import { gameStartPlan } from "../../sim/headless/scenarios";

const W = 353;
const H = 162;

describe("Home's approach profile", () => {
  it("meets the glideslope at 3,000 ft (2,995 ft over Malé 36's threshold) a little over 9 NM out", () => {
    assert.ok(INTERCEPT_NM > 9.1 && INTERCEPT_NM < 9.4, `${INTERCEPT_NM} NM`);
    assert.ok(Math.abs(glideslopeFt(INTERCEPT_NM) - 2995) < 1);
    assert.ok(Math.abs(profileFt(15) - 2995) < 1);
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

  it("joining at an angle: level from the start, lower, to the glideslope where the game meets it", () => {
    // 5 NM, 20°: it joins the localizer at 3.1 NM and meets the glideslope
    // 10 s later, at 2.7 NM, so it starts at about 900 ft.
    const v = profileView({ dist: 5, angle: 20, ceilingFt: null }, W, H);
    const straight = profileView({ dist: 5, ceilingFt: null }, W, H);
    assert.equal(v.path.length, 3);
    assert.equal(v.path[0].x, straight.path[0].x); // the same distance out
    assert.equal(v.path[0].y, v.path[1].y); // level
    assert.ok(v.path[0].y > straight.path[0].y); // lower than on the glideslope
    assert.equal(straight.path.length, 2);
    const plan = gameStartPlan({ distNm: 5, angleDeg: 20, side: "R" });
    const x = (nm: number) => PAD.left + (W - PAD.left - PAD.right) * (1 - nm / RANGE_NM);
    assert.ok(Math.abs(v.path[1].x - x(plan.captureNm)) < 1e-6, "where the game meets the glideslope");
    assert.ok(plan.captureNm < plan.joinNm);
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

// Home's sheet (components/home/detents.ts): its two heights and where
// a drag leaves it. An iPhone 15 Pro's page: 852 pt, insets 59 and 34.
describe("Home's sheet", () => {
  const { tops, full } = detentTops(852, 59, 34);
  const [top, low] = tops;

  it("rests full or low: two heights, the user's choice", () => {
    assert.deepEqual(DETENTS, ["full", "low"]);
    assert.equal(top, full);
    assert.equal(top, 67); // under the status bar
    assert.equal(low, 852 - 250 - 34); // its title and greeting over the tab bar
  });

  it("goes to the other height from a quarter of the way, unless flung back", () => {
    const gap = low - top;
    assert.equal(snapIndex(tops, top, top + 0.2 * gap, 0), 0); // a fifth: back up
    assert.equal(snapIndex(tops, top, top + 0.3 * gap, 0), 1); // over a quarter: down
    assert.equal(snapIndex(tops, top, top + 0.3 * gap, -800), 0); // flung back up
    assert.equal(snapIndex(tops, low, low - 0.3 * gap, 0), 0); // up from low
    assert.equal(snapIndex(tops, low, low - 0.1 * gap, 0), 1);
  });

  it("follows a fling: a short quick flick is enough", () => {
    assert.equal(snapIndex(tops, top, top + 40, 1500), 1);
    assert.equal(snapIndex(tops, low, low - 40, -1500), 0);
  });

  it("follows a drag less and less past either end", () => {
    assert.equal(rubberBand(300, top, low), 300);
    assert.ok(rubberBand(top - 100, top, low) > top - 100 && rubberBand(top - 100, top, low) < top);
    assert.ok(rubberBand(low + 100, top, low) < low + 100 && rubberBand(low + 100, top, low) > low);
  });
});
