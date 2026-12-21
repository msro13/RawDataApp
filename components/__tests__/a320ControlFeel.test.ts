import assert from "node:assert/strict";
import { test } from "node:test";

import { DETENT_NOTICE_MS, REV_IDLE_TRAVEL, stickLandmark, thrustDetent } from "../flightgame/controls/a320ControlFeel";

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
