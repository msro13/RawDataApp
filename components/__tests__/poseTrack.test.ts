// The windshield's pose on its way to the app's web view, and the 3D
// view's frame pacing (components/flightgame/outside/poseTrack.ts).
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AHEAD_MAX_MS, DELAY_MS, FramePacer, PoseTrack, SEND_MS } from "../flightgame/outside/poseTrack";
import type { OutsidePose } from "../flightgame/outside/scene";

const SPEED = 70; // m/s over the ground
const OFFSET = 123_456; // the view's clock less the app's
// The aircraft at a time by the app's clock: flying north, turning through
// north, pitching gently.
const truth = (t: number): OutsidePose => ({
  northM: (SPEED * t) / 1000,
  eastM: 0,
  heightFt: 1000 - t / 100,
  eyeFt: undefined,
  headingDeg: 358 + t / 500,
  pitchDeg: 2.5,
  bankDeg: 0,
});

// A seeded random number, 0 to 1.
function random(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

describe("The windshield's pose track", () => {
  it("plays the poses back evenly however unevenly they arrive", () => {
    const rnd = random(7);
    const track = new PoseTrack();
    // Poses read every 33 ms, arriving 2 to 22 ms later; a frame every 16.7 ms.
    const arrivals: { t: number; at: number }[] = [];
    for (let t = 0; t < 3000; t += SEND_MS) arrivals.push({ t, at: t + OFFSET + 2 + 20 * rnd() });
    let next = 0;
    let before: OutsidePose | null = null;
    let worstStep = 0;
    let worstPlace = 0;
    for (let now = OFFSET + 200; now < OFFSET + 2900; now += 1000 / 60) {
      while (next < arrivals.length && arrivals[next].at <= now) {
        track.push(truth(arrivals[next].t), arrivals[next].t, arrivals[next].at);
        next++;
      }
      const p = track.at(now);
      assert.ok(p);
      if (before && now > OFFSET + 400) {
        const step = p.northM - before.northM;
        worstStep = Math.max(worstStep, Math.abs(step - (SPEED * 1000) / 60 / 1000));
      }
      // Where the aircraft was one interval ago (the quickest trip took 2 ms or so).
      if (now > OFFSET + 400) worstPlace = Math.max(worstPlace, Math.abs(p.northM - truth(now - OFFSET - DELAY_MS).northM));
      before = p;
    }
    // A frame moves the view 1.17 m: every frame within a hundredth of that.
    assert.ok(worstStep < 0.012, `uneven by ${worstStep} m`);
    assert.ok(worstPlace < 0.3, `off by ${worstPlace} m`);
  });

  it("turns through north the short way", () => {
    const track = new PoseTrack();
    track.push({ ...truth(0), headingDeg: 359 }, 0, OFFSET);
    track.push({ ...truth(SEND_MS), headingDeg: 1 }, SEND_MS, OFFSET + SEND_MS);
    const h = track.at(OFFSET + SEND_MS + DELAY_MS / 2)!.headingDeg;
    assert.ok(Math.abs(h - 360) < 1e-9, String(h));
  });

  it("carries on from the last two when the next is late, a tenth of a second at most", () => {
    const track = new PoseTrack();
    track.push(truth(0), 0, OFFSET);
    track.push(truth(SEND_MS), SEND_MS, OFFSET + SEND_MS);
    const late = track.at(OFFSET + SEND_MS + DELAY_MS + 40)!;
    assert.ok(Math.abs(late.northM - truth(SEND_MS + 40).northM) < 1e-9);
    const stuck = track.at(OFFSET + 5000)!;
    assert.ok(Math.abs(stuck.northM - truth(SEND_MS + AHEAD_MAX_MS).northM) < 1e-9);
  });

  it("does not sweep across a reset or a pause", () => {
    const track = new PoseTrack();
    track.push(truth(0), 0, OFFSET);
    track.push(truth(SEND_MS), SEND_MS, OFFSET + SEND_MS);
    const far = { ...truth(0), northM: -9000 };
    track.push(far, 2 * SEND_MS, OFFSET + 2 * SEND_MS);
    assert.deepEqual(track.at(OFFSET + 2 * SEND_MS + 5), far);
    track.push({ ...far, northM: -8990 }, 2000, OFFSET + 2000); // after a pause
    assert.equal(track.at(OFFSET + 2001)!.northM, -8990);
  });
});

describe("The 3D view's frame pacer", () => {
  const drawn = (pacer: FramePacer, intervals: (i: number) => number, frames: number, from = 0) => {
    let t = from;
    let n = 0;
    for (let i = 0; i < frames; i++) {
      t += intervals(i);
      if (pacer.draw(t)) n++;
    }
    return { n, t };
  };

  it("draws every frame at the screen's pace, 60 a second or an even 30", () => {
    assert.equal(drawn(new FramePacer(), () => 1000 / 60, 600).n, 600);
    assert.equal(drawn(new FramePacer(), () => 1000 / 120, 600).n, 600);
    assert.equal(drawn(new FramePacer(), () => 1000 / 30, 600).n, 600); // Low Power Mode
  });

  it("draws every other frame when they come late and unevenly, for longer if it does not help", () => {
    const pacer = new FramePacer();
    const uneven = (i: number) => (i % 3 === 0 ? 1000 / 60 : 1000 / 30);
    const first = drawn(pacer, uneven, 300);
    assert.ok(first.n < 200, String(first.n));
    const later = drawn(pacer, uneven, 3000, first.t);
    assert.ok(later.n < 1650, String(later.n)); // nearly all at half rate
  });
});
