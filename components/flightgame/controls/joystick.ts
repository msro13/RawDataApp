// Flying with a joystick on a computer (23 Dec 2026, the user: "control it
// with my joystick in my computer"), and with a game controller paired with
// an iPhone or iPad (25 Dec 2026, the user: a PS4 controller), both read by
// gamepads.ts. The stick, a thrust lever and the pedals (or a stick's twist)
// are axes, the rest buttons, each on any connected device: a sidestick, a
// throttle quadrant and pedals are three.
//
// A binding is the pilot's own (app/joystick.tsx, kept by joystickStore.ts)
// or, until they set one, a guess for the device (defaultSetup). The
// on-screen controls go on working beside it: the joystick speaks only when
// something on it moves (joystickStep). Pure: tested in
// components/__tests__/joystick.test.ts.
import type { SidestickValue } from "./Sidestick";

export const AXES = ["roll", "pitch", "thrust", "rudder"] as const;
export type JoyAxis = (typeof AXES)[number];
export const ACTIONS = [
  "disconnect", "brakes", "reverse", "flapsMore", "flapsLess", "gear", "speedbrake", "arm", "thrustUp", "thrustDown",
] as const;
export type JoyAction = (typeof ACTIONS)[number];

// A device as read now. `standard`: a game controller, its sticks and
// buttons in the order every one of them has (w3.org/TR/gamepad).
export type Pad = { id: string; standard: boolean; axes: readonly number[]; buttons: readonly boolean[] };

// `flip`: the axis reads the other way. Unflipped: right, pull, forward +.
export type AxisBind = { pad: string; index: number; flip: boolean };
export type ButtonBind = { pad: string; index: number };
// null: nothing, the pilot's choice; missing: the guess.
export type JoySetup = {
  axes: Partial<Record<JoyAxis, AxisBind | null>>;
  buttons: Partial<Record<JoyAction, ButtonBind | null>>;
};
export const NO_SETUP: JoySetup = { axes: {}, buttons: {} };

// Two of one kind are told apart by a number: the one that flies is the one
// used, not the other lying idle.
export const numberPads = (pads: readonly Pad[]): Pad[] =>
  pads.map((p, i) => {
    const before = pads.slice(0, i).filter((b) => b.id === p.id).length;
    return before === 0 ? p : { ...p, id: `${p.id} (${before + 1})` };
  });

// A paired controller counts once used: a button, or a stick clear of its
// centre. `was`: the ones already awake; one that goes away sleeps again.
const WAKES = 0.3;
export const awakePads = (was: readonly string[], pads: readonly Pad[]): Pad[] =>
  pads.filter((p) => was.includes(p.id) || p.buttons.some(Boolean) || p.axes.some((v) => Math.abs(v) > WAKES));

// Which of those iOS lists are surely there. The simulator (iPhone 18 Pro, iOS
// 27.3) lists one with only Apple's general name while none is connected, so
// one of that name counts once used, as any does for flying.
const NAMELESS = /^(gamepad|controller)( \(\d+\))?$/i;
export const surePads = (awake: readonly string[], pads: readonly Pad[]): Pad[] =>
  pads.filter((p) => !NAMELESS.test(p.id) || awake.includes(p.id));

// Not a stick: its first two axes are levers or pedals.
const NOT_A_STICK = /throttle|quadrant|q-eng|pedal|rudder/i;

// Until the pilot sets it up. A gamepad has the standard layout: the left
// stick flies, the right one's left and right are the pedals, the triggers
// move the thrust levers. Of a joystick only the stick's own two axes are
// sure; Chrome numbers the rest by what the device calls them (the twist
// 5, the slider 6), which other browsers do not. The gear and the
// speedbrake wait to be chosen, so that no stray press moves them.
export function defaultSetup(pads: readonly Pad[]): JoySetup {
  const pad = pads.find((p) => p.axes.length >= 2 && !NOT_A_STICK.test(p.id));
  if (!pad) return NO_SETUP;
  const axis = (index: number, flip = false): AxisBind => ({ pad: pad.id, index, flip });
  const button = (index: number): ButtonBind | null => (index < pad.buttons.length ? { pad: pad.id, index } : null);
  if (pad.standard)
    return {
      axes: { roll: axis(0), pitch: axis(1), rudder: axis(2) },
      buttons: {
        disconnect: button(0), brakes: button(1), speedbrake: button(2), gear: button(3), reverse: button(5),
        thrustDown: button(6), thrustUp: button(7), flapsLess: button(12), flapsMore: button(13),
      },
    };
  return {
    axes: { roll: axis(0), pitch: axis(1), ...(pad.axes.length >= 7 ? { rudder: axis(5), thrust: axis(6, true) } : {}) },
    buttons: { brakes: button(0), disconnect: button(1), flapsLess: button(2), flapsMore: button(3), reverse: button(4) },
  };
}

const sameInput = (a: ButtonBind | null | undefined, b: ButtonBind) => !!a && a.pad === b.pad && a.index === b.index;

// The setup in use: the pilot's bindings over the guess, a guess dropped
// where the pilot gave its axis or button to something else.
export function resolveSetup(own: JoySetup, pads: readonly Pad[]): JoySetup {
  const guess = defaultSetup(pads);
  const merge = <K extends string, B extends ButtonBind>(mine: Partial<Record<K, B | null>>, theirs: Partial<Record<K, B | null>>) => {
    const taken = Object.values(mine) as (B | null)[];
    const out: Partial<Record<K, B | null>> = { ...mine };
    for (const k of Object.keys(theirs) as K[]) {
      const b = theirs[k];
      if (out[k] === undefined && b && !taken.some((t) => sameInput(t, b))) out[k] = b;
    }
    return out;
  };
  return { axes: merge(own.axes, guess.axes), buttons: merge(own.buttons, guess.buttons) };
}

// One axis or button does one thing: giving it to another takes it away.
export function assignAxis(own: JoySetup, axis: JoyAxis, bind: AxisBind | null): JoySetup {
  const axes = { ...own.axes, [axis]: bind };
  if (bind) for (const a of AXES) if (a !== axis && sameInput(axes[a], bind)) axes[a] = null;
  return { ...own, axes };
}
export function assignButton(own: JoySetup, action: JoyAction, bind: ButtonBind | null): JoySetup {
  const buttons = { ...own.buttons, [action]: bind };
  if (bind) for (const a of ACTIONS) if (a !== action && sameInput(buttons[a], bind)) buttons[a] = null;
  return { ...own, buttons };
}

// Setting one up: the axis moved furthest since `from` (the way asked for,
// so its sign tells the flip), the button pressed since. An axis reading
// outside −1..1 is a hat at rest, as Chrome gives it.
const LEARN = 0.5;
export function learnAxis(from: readonly Pad[], now: readonly Pad[]): AxisBind | null {
  let best: AxisBind | null = null;
  let most = LEARN;
  for (const p of now) {
    const before = from.find((b) => b.id === p.id);
    if (!before) continue;
    p.axes.forEach((v, index) => {
      const at = before.axes[index];
      if (at === undefined || Math.abs(at) > 1.01 || Math.abs(v) > 1.01) return;
      const d = v - at;
      if (Math.abs(d) <= most) return;
      most = Math.abs(d);
      best = { pad: p.id, index, flip: d < 0 };
    });
  }
  return best;
}
export function learnButton(from: readonly Pad[], now: readonly Pad[]): ButtonBind | null {
  for (const p of now) {
    const before = from.find((b) => b.id === p.id);
    const index = p.buttons.findIndex((on, i) => on && before !== undefined && !before.buttons[i]);
    if (index >= 0) return { pad: p.id, index };
  }
  return null;
}

// What the store keeps; anything else is dropped.
export function parseJoySetup(text: string | null): JoySetup | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as { v?: unknown; axes?: Record<string, unknown>; buttons?: Record<string, unknown> } | null;
    if (!o || o.v !== 1) return null;
    const bind = (b: unknown): ButtonBind | null | undefined => {
      if (b === null) return null;
      const { pad, index } = (b ?? {}) as { pad?: unknown; index?: unknown };
      return typeof pad === "string" && Number.isInteger(index) && (index as number) >= 0 ? { pad, index: index as number } : undefined;
    };
    const axes: JoySetup["axes"] = {};
    for (const a of AXES) {
      const b = bind(o.axes?.[a]);
      if (b !== undefined) axes[a] = b && { ...b, flip: (o.axes?.[a] as { flip?: unknown }).flip === true };
    }
    const buttons: JoySetup["buttons"] = {};
    for (const a of ACTIONS) {
      const b = bind(o.buttons?.[a]);
      if (b !== undefined) buttons[a] = b;
    }
    return { axes, buttons };
  } catch {
    return null;
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// About neutral nothing (a worn spring's rest, a twist's more), then in
// proportion to the stop: the flight model shapes the stick itself
// (stickExpo), and the sensitivity setting is for a thumb's travel.
export const STICK_DEAD = 0.05;
export const THUMB_DEAD = 0.1; // a controller's small sticks rest further off
export const RUDDER_DEAD = 0.1;
export function centred(v: number, dead: number): number {
  const d = Math.abs(v);
  return d <= dead ? 0 : Math.sign(v) * Math.min(1, (d - dead) / (1 - dead));
}

// A thrust lever's travel, idle to TOGA, onto the model's 0..1, clicking
// into the detents as the one on the screen does.
const LEVER_END = 0.02;
const CAPTURE = 0.03;
export type Detents = { cl: number; mct: number };
function snap(t: number, d: Detents): number {
  return [0, d.cl, d.mct, 1].find((x) => Math.abs(t - x) < CAPTURE) ?? t;
}
export function leverThrust(v: number, d: Detents): number {
  return snap(clamp(((v + 1) / 2 - LEVER_END) / (1 - 2 * LEVER_END), 0, 1), d);
}

// The bindings read now: null where nothing is bound or its device is gone.
// `thumb`: a controller's small stick flies.
export type JoyFrame = { axes: Record<JoyAxis, number | null>; buttons: Record<JoyAction, boolean>; thumb: boolean };
export function readFrame(setup: JoySetup, pads: readonly Pad[]): JoyFrame {
  const padOf = (b: ButtonBind) => pads.find((p) => p.id === b.pad);
  const axis = (a: JoyAxis): number | null => {
    const b = setup.axes[a];
    const v = b ? padOf(b)?.axes[b.index] : undefined;
    return b && v !== undefined && Number.isFinite(v) ? clamp(b.flip ? -v : v, -1, 1) : null;
  };
  const button = (a: JoyAction): boolean => {
    const b = setup.buttons[a];
    return b ? padOf(b)?.buttons[b.index] === true : false;
  };
  const flies = setup.axes.roll ?? setup.axes.pitch;
  return {
    thumb: flies ? padOf(flies)?.standard === true : false,
    axes: Object.fromEntries(AXES.map((a) => [a, axis(a)])) as JoyFrame["axes"],
    buttons: Object.fromEntries(ACTIONS.map((a) => [a, button(a)])) as JoyFrame["buttons"],
  };
}

export type JoyMemory = {
  stick: SidestickValue; // as last given
  rudder: number;
  thrust: number | null; // as last given
  anchor: number | null; // the lever where it was let be: moved from there, it takes the thrust
  live: boolean; // the lever has the thrust
  reversing: boolean;
  buttons: JoyFrame["buttons"] | null;
};
export const JOY_INIT: JoyMemory = {
  stick: { x: 0, y: 0 }, rudder: 0, thrust: null, anchor: null, live: false, reversing: false, buttons: null,
};

// The cockpit's levers now, whoever moved them.
export type JoyNow = { thrust: number; flaps: number; speedbrake: number; armed: boolean; gearDown: boolean; onGround: boolean };
// What the joystick asks for; a missing one is left as it is.
export type JoyOrders = {
  stick?: SidestickValue;
  rudder?: number;
  thrust?: number;
  brakes?: number;
  flaps?: number;
  speedbrake?: number;
  armed?: boolean;
  gearDown?: boolean;
  disconnect?: true;
};

const LEVER_TAKES = 0.06; // of the axis's −1..1: more than a lever's jitter
const THRUST_RATE = 0.35; // a second, by the buttons
const FLAPS_FULL = 4;
const IDLE_MAX = 0.05; // reverse is selected from idle

// One reading. The physical lever is rarely where the flight starts, so it
// takes the thrust only once moved, and again after anything else (the
// screen's lever, a new flight) has moved it. `active` false (a page over
// the game, the report): the stick centred, presses not acted on.
export function joystickStep(m: JoyMemory, f: JoyFrame, now: JoyNow, d: Detents, dt: number, active: boolean): { memory: JoyMemory; orders: JoyOrders } {
  const orders: JoyOrders = {};
  const next: JoyMemory = { ...m, buttons: f.buttons };
  const on = (a: JoyAction) => active && f.buttons[a];
  const pressed = (a: JoyAction) => active && f.buttons[a] && m.buttons !== null && !m.buttons[a];
  const released = (a: JoyAction) => !f.buttons[a] && m.buttons?.[a] === true;

  const dead = f.thumb ? THUMB_DEAD : STICK_DEAD;
  const x = active ? centred(f.axes.roll ?? 0, dead) : 0;
  const y = active ? centred(f.axes.pitch ?? 0, dead) : 0;
  if (x !== m.stick.x || y !== m.stick.y) orders.stick = next.stick = { x, y };
  const r = active ? centred(f.axes.rudder ?? 0, RUDDER_DEAD) : 0;
  if (r !== m.rudder) orders.rudder = next.rudder = r;

  const lever = f.axes.thrust;
  const give = (t: number) => {
    if (t !== now.thrust) orders.thrust = t;
    next.thrust = t;
  };
  if (!active || lever === null || next.anchor === null || (m.live && m.thrust !== now.thrust)) {
    next.anchor = lever;
    next.live = false;
  }
  if (active && lever !== null && next.anchor !== null && Math.abs(lever - next.anchor) > LEVER_TAKES) next.live = true;
  if (m.reversing) {
    if (!on("reverse") || !now.onGround || now.thrust >= 0) {
      next.reversing = false;
      if (active && now.thrust < 0) give(next.live && lever !== null ? leverThrust(lever, d) : 0);
    }
  } else if (on("reverse") && now.onGround && now.thrust >= 0 && now.thrust <= IDLE_MAX) {
    next.reversing = true;
    give(-1);
  } else if (on("thrustUp") !== on("thrustDown")) {
    give(clamp(now.thrust + (on("thrustUp") ? 1 : -1) * THRUST_RATE * dt, 0, 1));
    next.anchor = lever;
    next.live = false;
  } else if (active && (released("thrustUp") || released("thrustDown")) && now.thrust >= 0) {
    give(snap(now.thrust, d));
  } else if (next.live && lever !== null) {
    give(leverThrust(lever, d));
  }

  if (active ? pressed("brakes") || released("brakes") : m.buttons?.brakes) orders.brakes = on("brakes") ? 1 : 0;
  if (pressed("disconnect")) orders.disconnect = true;
  if (pressed("flapsMore") && now.flaps < FLAPS_FULL) orders.flaps = now.flaps + 1;
  if (pressed("flapsLess") && now.flaps > 0) orders.flaps = now.flaps - 1;
  if (pressed("gear")) orders.gearDown = !now.gearDown;
  if (pressed("speedbrake")) {
    // Retracted, half, full, retracted; out of ARM as the lever would be.
    orders.speedbrake = now.speedbrake < 0.5 ? 0.5 : now.speedbrake < 1 ? 1 : 0;
    if (now.armed) orders.armed = false;
  } else if (pressed("arm")) {
    orders.armed = !now.armed;
    if (now.speedbrake > 0) orders.speedbrake = 0;
  }
  return { memory: next, orders };
}

// The two makes whose buttons carry names of their own.
type Make = "playstation" | "xbox";
export const makeOf = (id: string): Make | null =>
  /dualshock|dualsense|playstation|\b054c\b/i.test(id) ? "playstation" : /xbox|xinput|\b045e\b/i.test(id) ? "xbox" : null;

// The device's name: a PlayStation's as pilots say it, any other without the
// numbers a browser puts round it: Chrome's "T.16000M (Vendor: 044f Product:
// b10a)", Firefox's "044f-b10a-T.16000M".
export function padName(id: string): string {
  if (/dualshock 4|054c\W.*\b(05c4|09cc|0ba0)\b/i.test(id)) return "PS4 controller";
  if (/dualsense/i.test(id)) return "PS5 controller";
  return id.replace(/\s*\((?=[^)]*(Vendor|STANDARD)).*$/i, "").replace(/^[0-9a-f]{1,4}-[0-9a-f]{1,4}-/i, "").trim() || "Joystick";
}

// What a button or an axis is called on the device itself.
const D_PAD = ["D-pad up", "D-pad down", "D-pad left", "D-pad right"];
const BUTTON_NAMES: Record<Make, readonly string[]> = {
  playstation: ["Cross", "Circle", "Square", "Triangle", "L1", "R1", "L2", "R2", "Share", "Options", "L3", "R3", ...D_PAD, "PS button", "Touchpad"],
  xbox: ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "View", "Menu", "Left stick press", "Right stick press", ...D_PAD, "Xbox button"],
};
export function buttonName({ pad, index }: ButtonBind, pads: readonly Pad[]): string {
  const make = pads.find((p) => p.id === pad)?.standard ? makeOf(pad) : null;
  return (make && BUTTON_NAMES[make][index]) ?? `Button ${index + 1}`;
}
export function axisName({ pad, index }: AxisBind, pads: readonly Pad[]): string | null {
  return pads.find((p) => p.id === pad)?.standard ? (index < 2 ? "Left stick" : "Right stick") : null;
}
