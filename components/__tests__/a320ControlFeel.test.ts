import assert from "node:assert/strict";
import { test } from "node:test";

import { a320PedestalLayout, DETENT_NOTICE_MS, REV_IDLE_TRAVEL, stickLandmark, thrustDetent } from "../flightgame/controls/a320ControlFeel";

test("the prototype thrust readout recognizes all six A320 detents, not intermediate thrust", () => {
  const cases = [[-1, "MAX REV"], [-REV_IDLE_TRAVEL, "REV IDLE"], [0, "IDLE"], [0.66, "CLB"], [0.87, "MCT"], [1, "TOGA"], [0.5, null]] as const;
  for (const [pos, label] of cases) assert.equal(thrustDetent(pos, 0.66, 0.87), label);
  assert.equal(DETENT_NOTICE_MS, 2000);
});

test("manual sticks click on reaching stops or crossing centre, not holding position", () => {
  assert.equal(stickLandmark(0.9, 1), true);
  assert.equal(stickLandmark(1, 1), false);
  assert.equal(stickLandmark(-0.2, 0.005), true);
  assert.equal(stickLandmark(-0.2, 0.3), true);
  assert.equal(stickLandmark(0.005, -0.02), false);
  assert.equal(stickLandmark(0.2, 0.3), false);
});

test("the rudder stays in the left half and pedestal controls fit normal phone and tablet sizes", () => {
  for (const width of [296, 366, 680, 1000]) {
    const p = a320PedestalLayout(width, 190, 210);
    assert.ok(p.lever >= 28);
    assert.ok(p.thrust + 2 * p.lever + p.stick + 3 * p.gap <= width);
    assert.equal(p.rudderWidth, Math.floor(width / 2));
    assert.equal(p.rudderHeight + p.controlHeight, 190);
  }
});
