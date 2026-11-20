// The 3D windshield's camera and its frame, set up to agree with the 2D
// scene's projector (scene.ts): the same field of view, the nose where
// noseLine puts it, the view's centre 5° below it, the pilots' eyes where
// the aircraft's geometry puts them.
//
// The frame: metres from the runway's threshold, x east, y up, z south
// (three.js's: y up, the camera looking along −z). Kept near the origin, so
// the GPU's single precision holds to the millimetre round the airport.
import { Euler, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from "three";

import { type RunwayILS } from "@/sim/world/ils";
import { GAME_ILS } from "@/sim/world/runways";

import { eyeHeightM, focalOf, LOOK_DOWN_DEG, type OutsidePose } from "../scene";

const D2R = Math.PI / 180;
export const NEAR_M = 0.3;
export const FAR_M = 120_000;

// A point m north, east and up, in the frame.
export function toFrame(n: number, e: number, up: number, ils: RunwayILS = GAME_ILS, out = new Vector3()): Vector3 {
  return out.set(e - ils.thresholdY_m, up, -(n - ils.thresholdX_m));
}

// A point a m along the runway from its threshold, r m right of its
// centreline and u m up, in the frame.
export function onRunway(a: number, r: number, u = 0, ils: RunwayILS = GAME_ILS, out = new Vector3()): Vector3 {
  const dn = Math.cos(ils.runwayCourseRad);
  const de = Math.sin(ils.runwayCourseRad);
  return out.set(a * de + r * dn, u, -(a * dn - r * de));
}

const euler = new Euler(0, 0, 0, "YXZ");
const lookDown = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -LOOK_DOWN_DEG * D2R);
const m = new Matrix4();

// Sets the camera for a canvas w × h, the nose pointing at `nose`:
// heading, pitch and bank in turn (YXZ: yaw about y, pitch about the
// camera's x, bank about its z), then the look down; the projection off
// centre, its centre where the 2D scene's is.
export function placeCamera(
  camera: PerspectiveCamera,
  w: number,
  h: number,
  nose: number,
  pose: OutsidePose,
  ils: RunwayILS = GAME_ILS
) {
  toFrame(pose.northM, pose.eastM, eyeHeightM(pose), ils, camera.position);
  euler.set(pose.pitchDeg * D2R, -pose.headingDeg * D2R, -pose.bankDeg * D2R, "YXZ");
  camera.quaternion.setFromEuler(euler).multiply(lookDown);
  const f = focalOf(w);
  const cx = w / 2;
  const cy = nose + f * Math.tan(LOOK_DOWN_DEG * D2R);
  const n = camera.near;
  // For the renderer's depth range and its direction (the camera's
  // coordinate system and reversed depth, set when the renderer starts).
  camera.projectionMatrix.copy(
    m.makePerspective(
      (-n * cx) / f,
      (n * (w - cx)) / f,
      (n * cy) / f,
      (-n * (h - cy)) / f,
      n,
      camera.far,
      camera.coordinateSystem,
      camera.reversedDepth
    )
  );
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld(true);
}

export function newCamera(): PerspectiveCamera {
  return new PerspectiveCamera(50, 1, NEAR_M, FAR_M);
}
