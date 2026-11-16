// The 3D windshield's camera (components/flightgame/outside/three/camera.ts)
// puts the world where the 2D scene's projector does: the runway, the
// lights and the horizon at the same places on the canvas, in any attitude.
//
// Run with: npm run test:app
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Vector3 } from "three";

import { projector, type OutsidePose } from "../flightgame/outside/scene";
import { newCamera, onRunway, placeCamera, toFrame } from "../flightgame/outside/three/camera";
import { defaultILS } from "../../sim/world/ils";

const W = 393;
const H = 289;
const TOP = 99;

const ils = defaultILS;
const dn = Math.cos(ils.runwayCourseRad);
const de = Math.sin(ils.runwayCourseRad);
// Points along the runway and off it, as metres north, east and up.
const POINTS: [number, number, number][] = [
  [0, 0, 0],
  [300, -45, 0],
  [3000, 45, 0],
  [-900, 0, 0.4],
  [1500, -400, 30],
].map(([a, r, u]) => [ils.thresholdX_m + a * dn - r * de, ils.thresholdY_m + a * de + r * dn, u]);

const POSES: OutsidePose[] = [
  { northM: ils.thresholdX_m, eastM: ils.thresholdY_m - 3700, heightFt: 650, headingDeg: 90, pitchDeg: 2.5, bankDeg: 0 },
  { northM: ils.thresholdX_m + 120, eastM: ils.thresholdY_m - 1200, heightFt: 230, eyeFt: 245, headingDeg: 84, pitchDeg: -1, bankDeg: 8 },
  { northM: ils.thresholdX_m - 300, eastM: ils.thresholdY_m - 2500, heightFt: 400, headingDeg: 103, pitchDeg: 6, bankDeg: -25 },
];

describe("3D windshield camera", () => {
  it("projects the world where the 2D scene does", () => {
    const camera = newCamera();
    for (const pose of POSES) {
      placeCamera(camera, W, H, TOP, pose);
      const { cam, proj } = projector(W, TOP, pose);
      for (const [n, e, u] of POINTS) {
        const c = cam(n, e, u);
        if (c.x < 10) continue; // behind the eye
        const want = proj(c);
        const v = toFrame(n, e, u).project(camera);
        const got = { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H };
        assert.ok(Math.abs(got.x - want.x) < 0.01 && Math.abs(got.y - want.y) < 0.01, `${JSON.stringify(got)} vs ${JSON.stringify(want)}`);
      }
    }
  });

  it("onRunway is toFrame along the runway", () => {
    const a = onRunway(1200, -60, 3);
    const b = toFrame(ils.thresholdX_m + 1200 * dn + 60 * de, ils.thresholdY_m + 1200 * de - 60 * dn, 3);
    assert.ok(a.distanceTo(b) < 1e-6);
    assert.ok(onRunway(0, 0).equals(new Vector3(0, 0, 0)));
  });
});
