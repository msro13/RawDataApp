// Flying by tilting the phone (components/flightgame/controls/tilt.ts): the
// phone turned like a wheel rolls, its top tipped away pushes, whichever way
// round it is held in landscape and whatever the accelerometer's sign.
//
// Run with: npm run test:app
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { smoothReading, TILT, tiltNeutral, tiltStick, type Vec3 } from "../flightgame/controls/tilt";

const G = 9.81;
const D2R = Math.PI / 180;

// The reading (the up vector, W3C) for a phone in landscape, its screen
// leaning back `backDeg` from upright, turned `turnDeg` clockwise as you
// look at it. `side` +1: the device's right side (x) up; −1: its left.
function held(backDeg: number, turnDeg: number, side: 1 | -1 = 1, sign: 1 | -1 = 1): Vec3 {
  const out = G * Math.sin(backDeg * D2R);
  const inPlane = G * Math.cos(backDeg * D2R);
  const up = inPlane * Math.cos(turnDeg * D2R);
  const right = -inPlane * Math.sin(turnDeg * D2R); // up leans to the left
  // Screen up is the device's +x (side 1) or −x; screen right a quarter turn on.
  const x = side * up;
  const y = -side * right;
  return { x: sign * x, y: sign * y, z: sign * out };
}

const near = (a: number, b: number, tol = 0.02) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

describe("tilt control", () => {
  it("held as at neutral: no input", () => {
    const n = tiltNeutral(held(30, 0), true);
    const s = tiltStick(held(30, 0), n);
    near(s.x, 0);
    near(s.y, 0);
  });

  it("turned clockwise rolls right, anticlockwise left, in proportion", () => {
    const n = tiltNeutral(held(30, 0), true);
    const right = tiltStick(held(30, 12), n);
    const left = tiltStick(held(30, -12), n);
    near(right.x, (12 - TILT.deadDeg) / (TILT.rollFullDeg - TILT.deadDeg));
    near(left.x, -right.x);
    near(right.y, 0, 0.05);
    assert.equal(tiltStick(held(30, 60), n).x, 1);
  });

  it("the top tipped away pushes, toward you pulls", () => {
    const n = tiltNeutral(held(30, 0), true);
    const push = tiltStick(held(40, 0), n);
    const pull = tiltStick(held(20, 0), n);
    near(push.y, -(10 - TILT.deadDeg) / (TILT.pitchFullDeg - TILT.deadDeg));
    near(pull.y, -push.y);
    near(push.x, 0);
  });

  it("the same either way round in landscape, with either platform's sign, held upright or tilted back", () => {
    for (const side of [1, -1] as const) {
      for (const sign of [1, -1] as const) {
        const n = tiltNeutral(held(25, 0, side, sign), true, sign);
        const s = tiltStick(held(35, 15, side, sign), n);
        assert.ok(s.x > 0.3 && s.y < -0.3, `side ${side} sign ${sign}: ${JSON.stringify(s)}`);
      }
    }
  });

  it("iOS's down vector, the phone held nearly upright: tipped away still pushes (TestFlight 1.7.0 (16) pulled)", () => {
    const n = tiltNeutral(held(8, 0, 1, -1), true, -1);
    assert.ok(tiltStick(held(18, 0, 1, -1), n).y < -0.3);
    assert.ok(tiltStick(held(0, 0, 1, -1), n).y > 0.2);
  });

  it("a small wobble round neutral gives nothing; the sensitivity scales the reach", () => {
    const n = tiltNeutral(held(30, 0), true);
    assert.equal(tiltStick(held(31, 1), n).x, 0);
    assert.equal(tiltStick(held(31, 1), n).y, 0);
    const low = tiltStick(held(30, 12), n, TILT, 1.5);
    near(low.x, (12 - TILT.deadDeg) / ((TILT.rollFullDeg - TILT.deadDeg) * 1.5));
  });

  it("smoothing follows the reading over its time constant", () => {
    const a = { x: 0, y: 0, z: 0 };
    const b = { x: 1, y: 1, z: 1 };
    assert.deepEqual(smoothReading(null, b, 0.016), b);
    const half = smoothReading(a, b, 0.08);
    near(half.x, 1 - Math.exp(-1), 1e-9);
  });
});
