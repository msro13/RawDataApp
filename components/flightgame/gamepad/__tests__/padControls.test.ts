// The game controller's mapping to the cockpit controls.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { REV_IDLE } from "../../controls/thrustScale";
import { BUTTON, type GamepadSnapshot } from "../../../../modules/gamepad/src/types";
import { PAD_MEMORY, padStep, SPEEDBRAKE_ARM, type PadControls, type PadMemory } from "../padControls";

const CL = 25 / 45;
const MCT = 35 / 45;
const DT = 1 / 60;
const IDLE_PAD: GamepadSnapshot = { lx: 0, ly: 0, rx: 0, ry: 0, l2: 0, r2: 0, held: 0, pressed: 0 };
const START: PadControls = { stickX: 0, stickY: 0, thrustPos: 0.25, flaps: 0, speedbrake: 0, gearDown: false };

const pad = (p: Partial<GamepadSnapshot>): GamepadSnapshot => ({ ...IDLE_PAD, ...p });
const tap = (button: number) => pad({ held: 1 << button, pressed: 1 << button });

// Runs the controller for `seconds` with the same input every frame.
function hold(p: GamepadSnapshot, seconds: number, c = START, m: PadMemory = PAD_MEMORY) {
  for (let t = 0; t < seconds; t += DT) {
    const r = padStep(p, c, m, DT, CL, MCT);
    c = r.controls;
    m = r.memory;
  }
  return { c, m };
}

describe("game controller", () => {
  it("flies the sidestick with the left stick, past a small dead zone", () => {
    assert.equal(padStep(pad({ lx: 0.05, ly: -0.06 }), START, PAD_MEMORY, DT, CL, MCT).stick, false);
    const r = padStep(pad({ lx: 1, ly: -1 }), START, PAD_MEMORY, DT, CL, MCT);
    assert.equal(r.stick, true);
    assert.equal(r.controls.stickX, 1);
    assert.equal(r.controls.stickY, -1); // pushed forward: nose down
    const half = padStep(pad({ lx: 0.54 }), START, PAD_MEMORY, DT, CL, MCT).controls.stickX;
    assert.ok(Math.abs(half - 0.5) < 1e-9);
  });

  it("moves the thrust levers with the triggers, finely on a light press", () => {
    const light = hold(pad({ r2: 0.3 }), 1).c.thrustPos - START.thrustPos;
    const full = hold(pad({ r2: 1 }), 0.4).c.thrustPos - START.thrustPos;
    assert.ok(light > 0.01 && light < 0.05, `light ${light}`);
    assert.ok(full > 0.15, `full ${full}`);
    const back = hold(pad({ l2: 0.6 }), 0.5).c.thrustPos;
    assert.ok(back < START.thrustPos);
  });

  it("stops at CL until the trigger is let go, then goes on to MCT and TOGA", () => {
    let { c, m } = hold(pad({ r2: 1 }), 3);
    assert.equal(c.thrustPos, CL);
    ({ c, m } = hold(IDLE_PAD, 0.1, c, m));
    ({ c, m } = hold(pad({ r2: 1 }), 3, c, m));
    assert.equal(c.thrustPos, MCT);
    ({ c, m } = hold(IDLE_PAD, 0.1, c, m));
    ({ c, m } = hold(pad({ r2: 1 }), 3, c, m));
    assert.equal(c.thrustPos, 1);
  });

  it("stops at IDLE; reverse takes a second pull, to REV IDLE then MAX REV", () => {
    let { c, m } = hold(pad({ l2: 1 }), 3);
    assert.equal(c.thrustPos, 0);
    ({ c, m } = hold(IDLE_PAD, 0.1, c, m));
    ({ c, m } = hold(pad({ l2: 1 }), 3, c, m));
    assert.equal(c.thrustPos, -REV_IDLE);
    ({ c, m } = hold(IDLE_PAD, 0.1, c, m));
    ({ c, m } = hold(pad({ l2: 1 }), 3, c, m));
    assert.equal(c.thrustPos, -1);
    // Out of reverse: R2 stops at REV IDLE and at IDLE.
    ({ c, m } = hold(pad({ r2: 1 }), 3, c, m));
    assert.equal(c.thrustPos, -REV_IDLE);
    ({ c, m } = hold(IDLE_PAD, 0.1, c, m));
    ({ c, m } = hold(pad({ r2: 1 }), 3, c, m));
    assert.equal(c.thrustPos, 0);
  });

  it("sets TOGA with triangle", () => {
    assert.equal(padStep(tap(BUTTON.TRIANGLE), START, PAD_MEMORY, DT, CL, MCT).controls.thrustPos, 1);
  });

  it("steps the flaps with R1 and L1, within 0 and FULL", () => {
    let c = START;
    for (let i = 0; i < 6; i++) c = padStep(tap(BUTTON.R1), c, PAD_MEMORY, DT, CL, MCT).controls;
    assert.equal(c.flaps, 4);
    c = padStep(tap(BUTTON.L1), c, PAD_MEMORY, DT, CL, MCT).controls;
    assert.equal(c.flaps, 3);
    // Held, not pressed again: no further step.
    c = padStep(pad({ held: 1 << BUTTON.L1 }), c, PAD_MEMORY, DT, CL, MCT).controls;
    assert.equal(c.flaps, 3);
  });

  it("moves the gear with the D-pad", () => {
    const down = padStep(tap(BUTTON.DOWN), START, PAD_MEMORY, DT, CL, MCT).controls;
    assert.equal(down.gearDown, true);
    assert.equal(padStep(tap(BUTTON.UP), down, PAD_MEMORY, DT, CL, MCT).controls.gearDown, false);
  });

  it("steps the speedbrake ARM, RET, 1/2, FULL with the D-pad", () => {
    const step = (c: PadControls, b: number) => padStep(tap(b), c, PAD_MEMORY, DT, CL, MCT).controls;
    let c = step(START, BUTTON.LEFT);
    assert.equal(c.speedbrake, SPEEDBRAKE_ARM);
    assert.equal(step(c, BUTTON.LEFT).speedbrake, SPEEDBRAKE_ARM);
    c = step(step(step(c, BUTTON.RIGHT), BUTTON.RIGHT), BUTTON.RIGHT);
    assert.equal(c.speedbrake, 1);
    assert.equal(step(c, BUTTON.RIGHT).speedbrake, 1);
    // From a position set by touch, between the stops.
    assert.equal(step({ ...START, speedbrake: 0.3 }, BUTTON.LEFT).speedbrake, 0);
    assert.equal(step({ ...START, speedbrake: 0.3 }, BUTTON.RIGHT).speedbrake, 0.5);
  });

  it("restarts with options and mutes with share", () => {
    assert.equal(padStep(tap(BUTTON.OPTIONS), START, PAD_MEMORY, DT, CL, MCT).reset, true);
    assert.equal(padStep(tap(BUTTON.SHARE), START, PAD_MEMORY, DT, CL, MCT).toggleSound, true);
  });
});
