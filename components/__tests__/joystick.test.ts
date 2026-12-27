// A computer's joystick (components/flightgame/controls/joystick.ts): what
// its axes and buttons ask of the cockpit, and how it is set up.
//
// Run with: npm run test:app
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  assignAxis, assignButton, awakePads, axisName, buttonName, centred, defaultSetup, JOY_INIT, joystickStep, learnAxis, learnButton, leverThrust, NO_SETUP, numberPads,
  padName, parseJoySetup, readFrame, resolveSetup, STICK_DEAD, surePads, THUMB_DEAD, type JoyMemory, type JoyNow, type JoyOrders, type Pad,
} from "../flightgame/controls/joystick";

const D = { cl: 0.56, mct: 0.78 };
const STICK = "T.16000M (Vendor: 044f Product: b10a)";
const pad = (axes: Record<number, number> = {}, pressed: number[] = [], id = STICK, count = 10): Pad => ({
  id, standard: false,
  axes: Array.from({ length: count }, (_, i) => axes[i] ?? 0),
  buttons: Array.from({ length: 16 }, (_, i) => pressed.includes(i)),
});

// A cockpit the orders act on, as the game's screen does.
function cockpit(start: Partial<JoyNow> = {}, setup = NO_SETUP) {
  const now: JoyNow = { thrust: 0.3, flaps: 4, speedbrake: 0, armed: true, gearDown: true, onGround: false, ...start };
  let m: JoyMemory = JOY_INIT;
  const step = (p: Pad[], active = true, dt = 1 / 60): JoyOrders => {
    const r = joystickStep(m, readFrame(resolveSetup(setup, p), p), now, D, dt, active);
    m = r.memory;
    const { thrust, flaps, speedbrake, armed, gearDown } = r.orders;
    Object.assign(now, JSON.parse(JSON.stringify({ thrust, flaps, speedbrake, armed, gearDown })));
    return r.orders;
  };
  return { now, step };
}

describe("the stick and the rudder", () => {
  it("right rolls right, back pulls, to the stop", () => {
    const { step } = cockpit();
    assert.deepEqual(step([pad({ 0: 1, 1: 1 })]).stick, { x: 1, y: 1 });
    assert.deepEqual(step([pad({ 0: -1, 1: -1 })]).stick, { x: -1, y: -1 });
    assert.equal(step([pad({ 5: 1 })]).rudder, 1);
  });

  it("says nothing at rest, so the on-screen stick keeps working, and centres once", () => {
    const { step } = cockpit();
    assert.deepEqual(step([pad({ 0: 0.03, 1: -0.02 })]), {});
    step([pad({ 0: 0.5 })]);
    assert.deepEqual(step([pad({ 0: 0.01 })]).stick, { x: 0, y: 0 });
    assert.deepEqual(step([pad({ 0: 0.02 })]), {});
  });

  it("starts from nothing at the dead band's edge", () => {
    assert.equal(centred(STICK_DEAD, STICK_DEAD), 0);
    assert.ok(centred(STICK_DEAD + 0.01, STICK_DEAD) < 0.02);
    assert.equal(centred(-1, STICK_DEAD), -1);
  });

  it("unplugged, or with a page over the game, the stick centres", () => {
    const a = cockpit();
    a.step([pad({ 0: 0.8 })]);
    assert.deepEqual(a.step([]).stick, { x: 0, y: 0 });
    const b = cockpit();
    b.step([pad({ 0: 0.8 })]);
    assert.deepEqual(b.step([pad({ 0: 0.8 })], false).stick, { x: 0, y: 0 });
  });
});

describe("the thrust lever", () => {
  it("idle, the detents and TOGA", () => {
    assert.equal(leverThrust(-1, D), 0);
    assert.equal(leverThrust(1, D), 1);
    assert.equal(leverThrust(2 * D.cl - 1, D), D.cl);
    assert.equal(leverThrust(2 * D.mct - 1, D), D.mct);
  });

  it("leaves the flight's thrust alone until it is moved", () => {
    const { step, now } = cockpit();
    // Axis 6 forward is −1: the lever at idle.
    assert.equal(step([pad({ 6: 1 })]).thrust, undefined);
    assert.equal(step([pad({ 6: 0.97 })]).thrust, undefined);
    step([pad({ 6: -1 })]);
    assert.equal(now.thrust, 1);
    step([pad({ 6: 1 })]);
    assert.equal(now.thrust, 0);
  });

  it("gives way to the on-screen lever and a new flight, until moved again", () => {
    const { step, now } = cockpit();
    step([pad({ 6: 1 })]);
    step([pad({ 6: 0 })]);
    now.thrust = 0.3;
    for (let i = 0; i < 5; i++) step([pad({ 6: 0.01 * (i % 2) })]);
    assert.equal(now.thrust, 0.3);
    step([pad({ 6: 0.4 })]);
    assert.ok(Math.abs(now.thrust - 0.3) < 0.01 && now.thrust !== 0.3);
  });

  it("by two buttons where there is no lever, into a detent on letting go", () => {
    const setup = assignButton(NO_SETUP, "thrustUp", { pad: STICK, index: 9 });
    const { step, now } = cockpit({ thrust: D.cl - 0.1 }, setup);
    for (let i = 0; i < 16; i++) step([pad({}, [9])]);
    assert.ok(now.thrust > D.cl - 0.03 && now.thrust < D.cl);
    step([pad()]);
    assert.equal(now.thrust, D.cl);
  });

  it("reverse only on the ground from idle, back to idle on letting go", () => {
    const air = cockpit({ thrust: 0 });
    air.step([pad({}, [4])]);
    assert.equal(air.now.thrust, 0);
    air.now.onGround = true; // held through the touchdown
    air.step([pad({}, [4])]);
    assert.equal(air.now.thrust, -1);
    air.step([pad()]);
    assert.equal(air.now.thrust, 0);
    const power = cockpit({ thrust: 0.4, onGround: true });
    power.step([pad({}, [4])]);
    assert.equal(power.now.thrust, 0.4);
  });

  it("a new flight started with reverse still held keeps its thrust", () => {
    const { step, now } = cockpit({ thrust: 0, onGround: true });
    step([pad({}, [4])]);
    Object.assign(now, { thrust: 0.3, onGround: false });
    step([pad({}, [4])]);
    step([pad()]);
    assert.equal(now.thrust, 0.3);
  });
});

describe("the buttons", () => {
  it("one press, one step", () => {
    const { step, now } = cockpit();
    step([pad()]);
    step([pad({}, [2])]);
    step([pad({}, [2])]);
    assert.equal(now.flaps, 3);
    step([pad()]);
    assert.equal(step([pad({}, [1])]).disconnect, true);
    assert.equal(step([pad({}, [1])]).disconnect, undefined);
  });

  it("brakes while held", () => {
    const { step } = cockpit();
    step([pad()]);
    assert.equal(step([pad({}, [0])]).brakes, 1);
    assert.equal(step([pad({}, [0])]).brakes, undefined);
    assert.equal(step([pad()]).brakes, 0);
  });

  it("the speedbrake out of ARM, half, full and in", () => {
    const { step, now } = cockpit({}, assignButton(NO_SETUP, "speedbrake", { pad: STICK, index: 8 }));
    const press = () => { step([pad()]); step([pad({}, [8])]); return [now.speedbrake, now.armed]; };
    assert.deepEqual([press(), press(), press()], [[0.5, false], [1, false], [0, false]]);
  });

  it("a press on a page over the game does nothing, nor when the game comes back", () => {
    const { step, now } = cockpit();
    step([pad()]);
    step([pad({}, [2])], false);
    step([pad({}, [2])]);
    assert.equal(now.flaps, 4);
  });
});

describe("setting it up", () => {
  it("the stick is the stick, not the throttle quadrant or the pedals", () => {
    const quadrant = pad({}, [], "TCA Q-Eng 1&2 (Vendor: 044f Product: 0407)");
    assert.equal(defaultSetup([quadrant, pad()]).axes.roll?.pad, STICK);
    assert.deepEqual(defaultSetup([quadrant]), NO_SETUP);
  });

  it("the gear is never moved by a guess on a joystick", () => {
    assert.equal(defaultSetup([pad()]).buttons.gear, undefined);
  });

  it("learns the axis and its way from the movement asked for", () => {
    const from = [pad({ 2: 1, 9: 1.28 })];
    assert.equal(learnAxis(from, [pad({ 2: 0.8, 9: 1.28 })]), null);
    assert.deepEqual(learnAxis(from, [pad({ 2: -0.9, 9: -1 })]), { pad: STICK, index: 2, flip: true });
    assert.deepEqual(learnButton([pad({}, [3])], [pad({}, [3, 7])]), { pad: STICK, index: 7 });
  });

  it("an axis or a button given to one thing is taken from the other, a guess too", () => {
    const own = assignAxis(NO_SETUP, "thrust", { pad: STICK, index: 5, flip: false });
    const s = resolveSetup(own, [pad()]);
    assert.equal(s.axes.thrust?.index, 5);
    assert.equal(s.axes.rudder ?? null, null);
    const twice = assignAxis(own, "rudder", { pad: STICK, index: 5, flip: false });
    assert.equal(twice.axes.thrust, null);
    assert.equal(resolveSetup(assignButton(NO_SETUP, "gear", { pad: STICK, index: 1 }), [pad()]).buttons.disconnect ?? null, null);
  });

  it("kept and read back; anything else dropped", () => {
    const own = assignButton(assignAxis(NO_SETUP, "thrust", { pad: STICK, index: 2, flip: true }), "gear", null);
    assert.deepEqual(parseJoySetup(JSON.stringify({ v: 1, ...own })), own);
    assert.equal(parseJoySetup("{"), null);
    assert.equal(parseJoySetup("null"), null);
    assert.deepEqual(parseJoySetup('{"v":1,"axes":{"roll":{"pad":3,"index":0}},"buttons":{"gear":{"pad":"a","index":-1}}}'), NO_SETUP);
  });

  it("a device's name without its numbers", () => {
    assert.equal(padName(STICK), "T.16000M");
    assert.equal(padName("044f-b10a-T.16000M"), "T.16000M");
    assert.equal(padName("Xbox Controller (STANDARD GAMEPAD Vendor: 045e Product: 02ea)"), "Xbox Controller");
  });
});

// A PS4 controller as the app reads it (modules/gamepads) or a browser does.
describe("a PS4 controller", () => {
  it("is said to be paired before a press, the simulator's nameless one only after", () => {
    const pad = (id: string): Pad => ({ id, standard: true, axes: [0, 0, 0, 0], buttons: [] });
    const both = [pad("Gamepad"), pad("DualShock 4")];
    assert.deepEqual(surePads([], both).map((p) => p.id), ["DualShock 4"]);
    assert.deepEqual(surePads(["Gamepad"], both), both);
  });
  const CROSS = 0, CIRCLE = 1, SQUARE = 2, TRIANGLE = 3, R1 = 5, L2 = 6, R2 = 7, UP = 12, DOWN = 13;
  const PS4 = "DualShock 4";
  const ps4 = (axes: Record<number, number> = {}, pressed: number[] = [], id = PS4): Pad => ({
    id, standard: true,
    axes: Array.from({ length: 4 }, (_, i) => axes[i] ?? 0),
    buttons: Array.from({ length: 18 }, (_, i) => pressed.includes(i)),
  });

  it("flies as it comes: the left stick, the right one the rudder", () => {
    const { step } = cockpit();
    assert.deepEqual(step([ps4({ 0: 1, 1: 1 })]).stick, { x: 1, y: 1 }); // right and down: right and pull
    assert.equal(step([ps4({ 2: -1 })]).rudder, -1);
  });

  it("a worn stick's rest moves nothing", () => {
    const { step } = cockpit();
    assert.deepEqual(step([ps4({ 0: THUMB_DEAD - 0.01, 1: -0.08, 2: 0.09 })]), {});
  });

  it("R2 and L2 move the thrust levers, into a detent on letting go", () => {
    const { step, now } = cockpit({ thrust: 0.3 });
    for (let i = 0; i < 30; i++) step([ps4({}, [R2])]);
    assert.ok(now.thrust > 0.4 && now.thrust < 0.5);
    for (let i = 0; i < 90; i++) step([ps4({}, [L2])]);
    step([ps4()]);
    assert.equal(now.thrust, 0);
  });

  it("the buttons: autopilot, brakes, speedbrake, gear, flaps, reverse", () => {
    const { step, now } = cockpit({ thrust: 0, flaps: 3, armed: false });
    const press = (b: number) => { step([ps4()]); return step([ps4({}, [b])]); };
    assert.equal(press(CROSS).disconnect, true);
    assert.equal(press(CIRCLE).brakes, 1);
    assert.equal(press(SQUARE).speedbrake, 0.5);
    assert.equal(press(TRIANGLE).gearDown, false);
    assert.equal(press(DOWN).flaps, 4);
    assert.equal(press(UP).flaps, 3);
    now.onGround = true;
    assert.equal(press(R1).thrust, -1);
  });

  it("is there only once used, and until it goes away", () => {
    assert.deepEqual(awakePads([], [ps4({ 0: 0.1 })]), []);
    assert.equal(awakePads([], [ps4({}, [CROSS])]).length, 1);
    assert.equal(awakePads([], [ps4({ 1: -0.9 })]).length, 1);
    assert.equal(awakePads([PS4], [ps4()]).length, 1);
    assert.deepEqual(awakePads([PS4], []), []);
  });

  it("of two alike, the one used flies", () => {
    const { step } = cockpit();
    const read = (second: Pad, awake: string[]) => awakePads(awake, numberPads([ps4(), second]));
    const first = read(ps4({ 0: 1 }), []);
    assert.equal(step(first).stick?.x, 1);
    assert.equal(step(read(ps4({ 0: -1 }), first.map((p) => p.id))).stick?.x, -1);
    assert.equal(padName(first[0].id), "PS4 controller");
  });

  it("its buttons and sticks by their names", () => {
    const chrome = "Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)";
    for (const id of [PS4, chrome]) {
      assert.equal(padName(id), "PS4 controller");
      assert.equal(buttonName({ pad: id, index: TRIANGLE }, [ps4({}, [], id)]), "Triangle");
    }
    assert.equal(padName("DualSense"), "PS5 controller");
    assert.equal(buttonName({ pad: "Xbox One", index: R1 }, [ps4({}, [], "Xbox One")]), "RB");
    assert.equal(buttonName({ pad: "Nimbus", index: 0 }, [ps4({}, [], "Nimbus")]), "Button 1");
    assert.equal(buttonName({ pad: STICK, index: 0 }, [pad()]), "Button 1");
    assert.equal(axisName({ pad: PS4, index: 2, flip: false }, [ps4()]), "Right stick");
    assert.equal(axisName({ pad: STICK, index: 0, flip: false }, [pad()]), null);
  });
});
