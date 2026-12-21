// The landing's replay on screen (components/flightgame/replay/shot.ts): the
// aircraft between its recorded frames, and the camera round it.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ReplayFrame, ReplayTrack } from "../../sim/game/replay";
import { dragLook, easeLook, endOf, frameAt, LOOK_PITCH_MAX, LOOK_PITCH_MIN, NO_LOOK, orbit, shotAt, startOf, touchdowns } from "../flightgame/replay/shot";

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
      const o = orbit(s, { yawDeg, pitchDeg: 0 });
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
        const o = orbit(s, { yawDeg: 30, pitchDeg });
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

  it("comes back to the film's shot the short way round", () => {
    let look = { yawDeg: 350, pitchDeg: 20 };
    const first = easeLook(look, 0.2);
    assert.ok(first.yawDeg < 0 && first.yawDeg > -10, `${first.yawDeg}° from 350°`);
    for (let i = 0; i < 200; i++) look = easeLook(look, 0.2);
    assert.deepEqual(look, NO_LOOK);
  });
});

describe("the replay's framing by aircraft", () => {
  // Replay3D passes each exterior's scale (A320 0.92, A350 1.55): the
  // bigger aircraft is filmed from further off, through the same lens.
  it("stands further off for a larger aircraft", () => {
    const a320 = shotAt(frame(0.3), 0.46, -6, 0.92);
    const a350 = shotAt(frame(0.3), 0.46, -6, 1.55);
    const ground = (s: { along: number; right: number }) => Math.hypot(s.along, s.right);
    assert.ok(ground(a350) > 1.6 * ground(a320), `${ground(a350)} m against ${ground(a320)} m`);
    assert.equal(a350.vFovDeg, a320.vFovDeg);
  });

  it("is the shot it was at scale 1", () => {
    assert.deepEqual(shotAt(frame(0.3), 0.46, -6, 1), shotAt(frame(0.3), 0.46, -6));
  });
});
