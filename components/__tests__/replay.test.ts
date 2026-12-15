// The landing's replay on screen (components/flightgame/replay/shot.ts): the
// aircraft between its recorded frames, and the camera round it.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ReplayFrame, ReplayTrack } from "../../sim/game/replay";
import {
  dragLook,
  easeLook,
  endOf,
  frameAt,
  LOOK_PITCH_MAX,
  LOOK_PITCH_MIN,
  NEAREST_M,
  NO_LOOK,
  orbit,
  pinchLook,
  shotAt,
  startOf,
  touchdowns,
  ZOOM_MAX,
  ZOOM_MIN,
} from "../flightgame/replay/shot";

const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, not ${b}`);
const frame = (t: number, o: Partial<ReplayFrame> = {}): ReplayFrame => ({
  t, n: t * 70, e: 0, h: Math.max(2.7, 2.9 - t * 3), hdg: 359, pitch: 4, bank: 0, strut: 0, gear: 1, conf: 5, spoilers: 0, rev: 0, n1: 0.2, wheels: t >= 0, raFt: 0, kt: 130, fpm: -500, ...o,
});
const track = (frames: ReplayFrame[]): ReplayTrack => ({ frames, sinkFpm: 200, crashed: false });

describe("the replay between its frames", () => {
  const tr = track([frame(-1), frame(0, { hdg: 1, pitch: 6 }), frame(1)]);

  it("is evenly on from one to the next, the heading the short way round", () => {
    const f = frameAt(tr, -0.5);
    assert.equal(f.n, -35);
    assert.equal(f.pitch, 5);
    assert.equal(f.hdg, 360);
    assert.equal(f.wheels, false, "down at the frame that touched, not before");
  });

  it("holds its first and its last", () => {
    assert.equal(startOf(tr), -1);
    assert.equal(endOf(tr), 1);
    assert.equal(frameAt(tr, -9).t, -1);
    assert.equal(frameAt(tr, 9).t, 1);
  });

  it("finds a bounce's second touchdown", () => {
    const b = track([frame(-0.1), frame(0), frame(0.1, { wheels: false }), frame(0.2), frame(0.3)]);
    assert.deepEqual(touchdowns(b).map((f) => f.t), [0, 0.2]);
  });
});

describe("the replay's camera", () => {
  it("frames the whole aircraft in a phone's portrait, its landscape and an iPad", () => {
    for (const aspect of [393 / 852, 852 / 393, 1024 / 1366]) {
      for (let t = -6; t <= 4; t += 0.1) {
        const s = shotAt(frame(t), aspect);
        const dist = Math.hypot(s.along, s.right);
        const halfW = dist * Math.tan((s.vFovDeg / 2) * (Math.PI / 180)) * aspect;
        assert.ok(halfW > 25, `${halfW} m each side at ${aspect}`);
        assert.ok(s.vFovDeg <= 62.001);
      }
    }
  });

  it("swings round from behind from the film's own start, over the threshold", () => {
    for (const start of [-6, -4.2, -2.5]) {
      const first = shotAt(frame(start), 0.46, start);
      assert.ok(first.along < -40, `behind at ${start}: ${first.along} m`);
      const td = shotAt(frame(0.3), 0.46, start);
      assert.ok(Math.abs(td.along) < 15, `abeam by the touchdown: ${td.along} m`);
      let last = first;
      for (let t = start + 0.02; t <= 8; t += 0.02) {
        const s = shotAt(frame(t), 0.46, start);
        assert.ok(Math.hypot(s.along - last.along, s.right - last.right) < 1, `a jump at ${t} from ${start}`);
        last = s;
      }
    }
  });

  it("stays over the grass on the right, above the ground, and moves smoothly", () => {
    let last = shotAt(frame(-6), 0.46);
    for (let t = -5.98; t <= 4; t += 0.02) {
      const s = shotAt(frame(t), 0.46);
      assert.ok(s.right > 30 && s.up > 3);
      assert.ok(Math.hypot(s.along - last.along, s.right - last.right) < 1, `a jump at ${t}`);
      last = s;
    }
  });
});

describe("the pilot's look round the replay", () => {
  const D2R = Math.PI / 180;
  const at = (s: { along: number; right: number; up: number; lookUp: number }) => Math.hypot(s.along, s.right, s.up - s.lookUp);

  it("is the film's own shot until dragged", () => {
    const s = shotAt(frame(0.3), 0.46);
    assert.deepEqual(orbit(s, NO_LOOK), s);
  });

  it("swings round the aircraft at the same distance, the lens unchanged", () => {
    const s = shotAt(frame(0.3), 0.46);
    for (const yawDeg of [-170, -90, 45, 180]) {
      const o = orbit(s, { yawDeg, pitchDeg: 0, zoom: 1 });
      assert.ok(Math.abs(at(o) - at(s)) < 1e-6, `the distance at ${yawDeg}°`);
      assert.equal(o.vFovDeg, s.vFovDeg);
      assert.equal(o.lookUp, s.lookUp);
      const turned = (Math.atan2(o.right, o.along) - Math.atan2(s.right, s.along)) / D2R;
      assert.ok(Math.abs(((turned - yawDeg + 540) % 360) - 180) < 1e-6, `turned ${turned}° for ${yawDeg}°`);
    }
  });

  it("keeps over the ground and short of overhead, however far it is dragged", () => {
    for (const t of [-6, 0, 4]) {
      const s = shotAt(frame(t), 852 / 393);
      for (let pitchDeg = LOOK_PITCH_MIN; pitchDeg <= LOOK_PITCH_MAX; pitchDeg += 5) {
        const o = orbit(s, { yawDeg: 30, pitchDeg, zoom: 1 });
        assert.ok(o.up >= 1.5 - 1e-9, `${o.up} m up at ${pitchDeg}° (t ${t})`);
        assert.ok(Math.hypot(o.along, o.right) > 0.1 * at(s), `not straight overhead at ${pitchDeg}°`);
      }
    }
  });

  it("turns the scene with the finger, and holds the pitch it can use", () => {
    // Abeam on the right, dragged right: round toward the tail.
    const s = orbit(shotAt(frame(0.3), 0.46), dragLook(NO_LOOK, 100, 0));
    assert.ok(s.along < shotAt(frame(0.3), 0.46).along - 10, `${s.along} m along`);
    assert.equal(dragLook(NO_LOOK, 0, 10_000).pitchDeg, LOOK_PITCH_MAX);
    assert.equal(dragLook(NO_LOOK, 0, -10_000).pitchDeg, LOOK_PITCH_MIN);
    assert.ok(Math.abs(dragLook(NO_LOOK, 1000, 0).yawDeg) <= 180);
  });

  it("comes back to the film's shot the short way round, and to its size", () => {
    let look = { yawDeg: 350, pitchDeg: 20, zoom: 4 };
    const first = easeLook(look, 0.2);
    assert.ok(first.yawDeg < 0 && first.yawDeg > -10, `${first.yawDeg}° from 350°`);
    assert.ok(first.zoom < 4 && first.zoom > 1, `zoom ${first.zoom}`);
    for (let i = 0; i < 200; i++) look = easeLook(look, 0.2);
    assert.deepEqual(look, NO_LOOK);
  });

  // The aircraft's size on the screen, as the lens and the distance give it.
  const size = (s: { vFovDeg: number } & Parameters<typeof at>[0]) => 1 / (at(s) * Math.tan((s.vFovDeg / 2) * D2R));

  it("zooms with two fingers: the aircraft as many times larger, the camera no nearer than its tail", () => {
    for (const aspect of [0.46, 852 / 393]) {
      for (const t of [-6, 0.3, 4]) {
        const s = shotAt(frame(t), aspect);
        let nearest = Infinity;
        for (const zoom of [ZOOM_MIN, 0.8, 1.5, 2, 3, ZOOM_MAX]) {
          const o = orbit(s, { yawDeg: 0, pitchDeg: 0, zoom });
          near(size(o) / size(s), zoom, 1e-9, `${zoom}× at ${t} s, aspect ${aspect}`);
          assert.ok(at(o) >= NEAREST_M - 1e-9, `${at(o)} m from the aircraft at ${zoom}×`);
          assert.ok(at(o) <= nearest + 1e-9, "nearer, or the lens narrower, as it zooms in");
          nearest = at(o);
          // Along the same line: the direction to the aircraft unchanged.
          near(Math.atan2(o.right, o.along), Math.atan2(s.right, s.along), 1e-9, "the same bearing");
          assert.ok(o.up >= 1.5 - 1e-9, `${o.up} m up`);
          assert.ok(zoom <= 1 ? o.vFovDeg === s.vFovDeg : o.vFovDeg <= s.vFovDeg, "the lens narrows only once the camera is in close");
        }
      }
    }
  });

  it("pinches within its bounds and keeps where it was looking from", () => {
    const look = dragLook(NO_LOOK, 40, 20);
    const z = pinchLook(look, 2);
    assert.equal(z.zoom, 2);
    assert.equal(z.yawDeg, look.yawDeg);
    assert.equal(z.pitchDeg, look.pitchDeg);
    assert.equal(pinchLook(look, 100).zoom, ZOOM_MAX);
    assert.equal(pinchLook(look, 0.01).zoom, ZOOM_MIN);
    assert.deepEqual(pinchLook(look, 0), look, "a spread of nothing changes nothing");
    assert.deepEqual(pinchLook(look, Number.NaN), look);
    assert.equal(dragLook(z, 10, 0).zoom, 2, "a drag keeps the zoom");
  });
});
