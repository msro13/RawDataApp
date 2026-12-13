// The landing's replay on screen (components/flightgame/replay/shot.ts): the
// aircraft between its recorded frames, and the camera round it.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ReplayFrame, ReplayTrack } from "../../sim/game/replay";
import { endOf, frameAt, shotAt, startOf, touchdowns } from "../flightgame/replay/shot";

const frame = (t: number, o: Partial<ReplayFrame> = {}): ReplayFrame => ({
  t, n: t * 70, e: 0, h: Math.max(2.7, 2.9 - t * 3), hdg: 359, pitch: 4, bank: 0, strut: 0, gear: 1, conf: 5, spoilers: 0, rev: 0, wheels: t >= 0, raFt: 0, kt: 130, fpm: -500, ...o,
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
