// The controls at the 3D cockpit's foot (cockpit/foot.ts) and the rudder
// knob's travel (controls/rudderTravel.ts). Run with: npm run test:app
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cockpitFoot, FOOT_GAP, KNOB_COL, STICK_MIN } from "../flightgame/cockpit/foot";
import { KNOB_TRAVEL, rudderAt, rudderOrigin } from "../flightgame/controls/rudderTravel";

describe("the 3D cockpit's controls", () => {
  it("the levers are as wide as the rectangle on the user's screenshot, 190 of 492", () => {
    const f = cockpitFoot(492, 886, false);
    assert.ok(Math.abs(f.thrustW - 190) <= 1, `${f.thrustW}`);
    assert.equal(f.h, 248);
    assert.ok(f.stickW >= 200, `${f.stickW}`);
  });

  for (const w of [360, 375, 393, 402, 430, 440, 492, 744, 820, 1032]) {
    it(`portrait ${w}: the levers, the knob and the stick side by side, the stick's travel whole`, () => {
      const f = cockpitFoot(w, w * 2, false);
      assert.ok(2 * FOOT_GAP + f.thrustW + KNOB_COL + f.stickW <= w);
      assert.ok(f.stickW >= STICK_MIN);
      assert.ok(f.thrustW >= (w < 390 ? 118 : 150), `${f.thrustW}`);
      assert.equal(f.knobOver, false);
    });
  }

  for (const [w, h] of [[667, 375], [734, 372], [852, 393], [956, 440], [1180, 780]]) {
    it(`landscape ${w}×${h}: wider levers than before, the knob over them`, () => {
      const f = cockpitFoot(w, h, true);
      assert.ok(f.thrustW > 84 && f.thrustW <= 120);
      assert.ok(f.stickW >= STICK_MIN);
      assert.equal(f.knobOver, true);
    });
  }
});

describe("the rudder knob", () => {
  // The deflections as the thumb slides through these places.
  const slide = (...at: number[]) => {
    let origin = 0;
    return at.map((x) => rudderAt((origin = rudderOrigin(origin, x)), x));
  };

  it("nothing for a tap, right for the right pedal, left for the left", () => {
    assert.deepEqual(slide(0, KNOB_TRAVEL / 2, KNOB_TRAVEL), [0, 0.5, 1]);
    assert.deepEqual(slide(-KNOB_TRAVEL / 2, -KNOB_TRAVEL), [-0.5, -1]);
  });

  it("holds full past the stop and comes off it at once", () => {
    const [past, back] = slide(3 * KNOB_TRAVEL, 2.5 * KNOB_TRAVEL);
    assert.equal(past, 1);
    assert.equal(back, 0.5);
  });
});
