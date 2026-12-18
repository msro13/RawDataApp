import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { drag, focal, FORWARD, pinch } from "../flightgame/cockpit/look";

describe("captain's 3D camera", () => {
  it("looks toward the right seat and pedestal when the scene is dragged left and up", () => {
    const f = focal(430, 932, 1);
    const look = drag(FORWARD, -125, -80, f);
    assert.ok(look.yaw > FORWARD.yaw && look.pitch < FORWARD.pitch);
    assert.equal(look.zoom, 1);
    const back = drag(look, 125, 80, f);
    assert.ok(Math.abs(back.yaw - FORWARD.yaw) < 1e-10);
    assert.ok(Math.abs(back.pitch - FORWARD.pitch) < 1e-10);
  });

  it("pinching changes the lens and drag sensitivity without changing aim", () => {
    for (const [h, w] of [[430, 932], [932, 430], [768, 1024]]) {
      const zoomed = pinch(FORWARD, 80, 160);
      assert.deepEqual(zoomed, { ...FORWARD, zoom: 2 });
      const f = focal(h, w, 1);
      const z = focal(h, w, zoomed.zoom);
      assert.equal(z, f * 2);
      assert.equal(drag(zoomed, 36, 0, z).yaw, drag(FORWARD, 18, 0, f).yaw);
      assert.deepEqual(pinch(zoomed, 160, 80), FORWARD);
    }
  });

  it("limits the view and tolerates fingers meeting", () => {
    assert.equal(pinch(FORWARD, 0, 130), FORWARD);
    assert.equal(pinch(FORWARD, 90, 0), FORWARD);
    assert.equal(pinch(FORWARD, 100, 5).zoom, 0.8);
    assert.equal(pinch(FORWARD, 10, 500).zoom, 4);
    assert.deepEqual(drag(FORWARD, -5000, 5000, 200), { yaw: 85, pitch: 53, zoom: 1 });
    assert.deepEqual(drag(FORWARD, 5000, -5000, 200), { yaw: -83, pitch: -72, zoom: 1 });
  });
});
