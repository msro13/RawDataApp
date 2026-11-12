// The windshield's lower edge (components/flightgame/outside/sill.ts): pure
// geometry, shared by the scene's clip and the game screen's layout.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { sillDepth, sillFall, sillOutline, type Sill } from "../flightgame/outside/sill";

// As on a narrow phone: the level part 72 pt in from each side, a fall of
// 0.82 that the screen's edge cuts short of its 70 pt.
const PHONE: Sill = { y: 229, x0: 72, x1: 321, slope: 0.82, drop: 70 };
// As on an iPad: the edge falls its whole drop, then runs level to the sides.
const PAD: Sill = { y: 240, x0: 254, x1: 580, slope: 0.82, drop: 77 };

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

describe("the windshield's sill", () => {
  it("is level between its ends and falls either side, by its drop at most", () => {
    assert.equal(sillFall(100, PHONE), 0);
    assert.equal(sillFall(72, PHONE), 0);
    near(sillFall(62, PHONE), 8.2);
    near(sillFall(331, PHONE), 8.2);
    near(sillFall(0, PHONE), 0.82 * 72);
    assert.equal(sillFall(0, PAD), 77);
    assert.equal(sillFall(834, PAD), 77);
  });

  it("gives the depth a view needs", () => {
    near(sillDepth(393, PHONE), 0.82 * 72); // the edge of the screen comes first
    assert.equal(sillDepth(834, PAD), 77);
  });

  it("outlines the edge from left to right", () => {
    const phone = sillOutline(393, PHONE);
    assert.equal(phone.length, 4);
    assert.deepEqual(phone[1], [72, 229]);
    assert.deepEqual(phone[2], [321, 229]);
    near(phone[0][1], 229 + 0.82 * 72);
    near(phone[3][1], 229 + 0.82 * 72);
    assert.equal(phone[3][0], 393);

    const pad = sillOutline(834, PAD);
    assert.equal(pad.length, 6);
    assert.deepEqual(pad[0], [0, 317]);
    near(pad[1][0], 254 - 77 / 0.82);
    assert.equal(pad[1][1], 317);
    assert.deepEqual(pad[2], [254, 240]);
    assert.deepEqual(pad[3], [580, 240]);
    near(pad[4][0], 580 + 77 / 0.82);
    assert.deepEqual(pad[5], [834, 317]);
  });

  it("is a level line when the level part spans the view", () => {
    const flat: Sill = { y: 100, x0: 0, x1: 400, slope: 0.82, drop: 50 };
    assert.deepEqual(sillOutline(400, flat), [
      [0, 100],
      [400, 100],
    ]);
    assert.equal(sillDepth(400, flat), 0);
  });
});
