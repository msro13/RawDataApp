import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { FcuView } from "../flightgame/fcu/display";
import { gaugesKey, gaugesOf } from "../flightgame/cockpit/feed";
import type { Gauges } from "../flightgame/cockpit/instruments";
import { blend, drag, focal, FORWARD, isDoubleTap, pinch } from "../flightgame/cockpit/look";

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

describe("looking ahead again", () => {
  it("eases from the look to the front, ending exactly on it", () => {
    const away = { yaw: 70, pitch: 30, zoom: 3 };
    assert.deepEqual(blend(away, FORWARD, 0), away);
    assert.deepEqual(blend(away, FORWARD, 1), FORWARD);
    assert.deepEqual(blend(away, FORWARD, 5), FORWARD);
    const half = blend(away, FORWARD, 0.5);
    assert.ok(Math.abs(half.yaw - (away.yaw + FORWARD.yaw) / 2) < 1e-9);
    // Eased: slow at first.
    assert.ok(blend(away, FORWARD, 0.1).yaw > away.yaw - 0.1 * (away.yaw - FORWARD.yaw));
  });

  it("takes two quick taps in one place, not a drag or slow taps", () => {
    const first = { x: 100, y: 200, t: 1000 };
    assert.equal(isDoubleTap({ x: 102, y: 201, t: 1150 }, { x: 102, y: 201, t: 1220 }, first), true);
    assert.equal(isDoubleTap({ x: 102, y: 201, t: 1150 }, { x: 102, y: 201, t: 1220 }, null), false);
    // Too long after the first.
    assert.equal(isDoubleTap({ x: 102, y: 201, t: 1500 }, { x: 102, y: 201, t: 1560 }, first), false);
    // The second press is a drag.
    assert.equal(isDoubleTap({ x: 102, y: 201, t: 1150 }, { x: 160, y: 201, t: 1220 }, first), false);
    // Held too long.
    assert.equal(isDoubleTap({ x: 102, y: 201, t: 900 }, { x: 102, y: 201, t: 1300 }, first), false);
    // Somewhere else on the screen.
    assert.equal(isDoubleTap({ x: 300, y: 201, t: 1150 }, { x: 300, y: 201, t: 1220 }, first), false);
  });
});

describe("the 3D cockpit's gauges", () => {
  const fcu = { spd: { mach: false, text: "137", dot: false }, hdg: { text: "360", dot: false }, trkFpa: false, alt: { text: "03000", dot: false }, vs: { text: "-----" }, lights: {} } as unknown as FcuView;
  const panel = { n1Pct: 53.41, gearPos: 1, conf: "FULL" } as Gauges["panel"];
  const nd = { gsKt: 136.6, tasKt: 137.2, dmeNm: 1.04, to: { id: "RW36", brgDeg: 359.6, distNm: 1.04 } };

  it("crosses the bridge only when what the screens show changes", () => {
    const levers = { flaps: 4, speedbrake: 0, gearDown: true };
    const a = gaugesOf(fcu, nd, panel, 0.3141, "LOC", "G/S", levers);
    const b = gaugesOf(fcu, { ...nd, gsKt: 136.9, dmeNm: 1.03 }, { ...panel, n1Pct: 53.38 }, 0.3138, "LOC", "G/S", levers);
    assert.equal(gaugesKey(a), gaugesKey(b));
    assert.deepEqual(a.nd, { gsKt: 137, tasKt: 137, dmeNm: 1, to: { id: "RW36", brgDeg: 360, distNm: 1 } });
    const c = gaugesOf(fcu, nd, panel, 0.42, "LOC", "G/S", levers);
    assert.notEqual(gaugesKey(a), gaugesKey(c));
    assert.equal(c.thrust, 0.42);
    const gearUp = gaugesOf(fcu, nd, panel, 0.42, "LOC", "G/S", { ...levers, gearDown: false });
    assert.notEqual(gaugesKey(c), gaugesKey(gearUp));
  });
});
