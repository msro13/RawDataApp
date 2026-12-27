// The controller drawn on the Game controller page (27 Dec 2026, the user:
// "show this 3d model of a controller and indicate what does what", with
// what is pressed on the real one moving on it): what each of its controls
// does in the setup in use, how each part moves, and where its label stands.
// The model's axes, in its millimetres: x right, y up out of the face, z
// toward the player. Pure: tested in components/__tests__/padModel.test.ts;
// drawn by PadCanvas.tsx.
import { type JoyAction, type JoyAxis, type JoySetup, makeOf, type Pad, resolveSetup } from "../joystick";

// A button by its place in the browser's standard order, or a stick.
export type PadPart = number | "left" | "right";

// ---- What does what ----

const ACTION_LABEL: Record<JoyAction, string> = {
  disconnect: "AP disconnect", brakes: "Brakes", reverse: "Max reverse", flapsMore: "Flaps out", flapsLess: "Flaps in",
  gear: "Landing gear", speedbrake: "Speedbrake", arm: "Arm spoilers", thrustUp: "Thrust up", thrustDown: "Thrust down",
};
const AXIS_LABEL: [JoyAxis, string][] = [["pitch", "Pitch"], ["roll", "Roll"], ["rudder", "Rudder"], ["thrust", "Thrust"]];

const ARROWS = ["↑", "↓", "←", "→"];
const KEYS = {
  playstation: ["×", "○", "□", "△", "L1", "R1", "L2", "R2", "Create", "Options", "L3", "R3", ...ARROWS, "PS", "Pad"],
  xbox: ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "View", "Menu", "LS", "RS", ...ARROWS, "Xbox", "Pad"],
};
export type Keys = keyof typeof KEYS;
// An Xbox controller's letters where one is connected; the model's own marks
// for a PlayStation's and for any other.
export const keysOf = (id: string): Keys => makeOf(id) ?? "playstation";
export const keyOf = (keys: Keys, button: number): string => KEYS[keys][button] ?? "";

export type PadLabel = { part: PadPart; key: string; text: string; press?: string };

// One label a control that does something; a stick's press goes with it.
export function padLabels(setup: JoySetup, pad: Pad): PadLabel[] {
  const keys = keysOf(pad.id);
  const does = (index: number) => {
    const action = (Object.keys(ACTION_LABEL) as JoyAction[]).find((a) => setup.buttons[a]?.pad === pad.id && setup.buttons[a]?.index === index);
    return action && ACTION_LABEL[action];
  };
  const out: PadLabel[] = [];
  for (const [part, first, press] of [["left", 0, 10], ["right", 2, 11]] as const) {
    const moves = AXIS_LABEL.filter(([a]) => {
      const b = setup.axes[a];
      return b?.pad === pad.id && (b.index === first || b.index === first + 1);
    }).map(([, word], i) => (i ? word.toLowerCase() : word));
    const pressed = does(press);
    // The two sticks' words stand side by side: longer ones take a comma.
    if (moves.length || pressed)
      out.push({ part, key: part === "left" ? "Left stick" : "Right stick", text: moves.join(moves.join("").length > 9 ? ", " : " and "), ...(pressed && { press: pressed }) });
  }
  for (let i = 0; i < KEYS[keys].length; i++) {
    const text = i === 10 || i === 11 ? undefined : does(i);
    if (text) out.push({ part: i, key: keyOf(keys, i), text });
  }
  return out;
}

// The controller to draw: the one in the pilot's hands, the one in use where
// two are connected; none, one at rest with what it would do, by the pilot's
// own setup where that was made on a controller. A joystick or a throttle
// quadrant is not drawn: null.
export function shownPad(own: JoySetup, pads: readonly Pad[]): { pad: Pad; setup: JoySetup; live: boolean } | null {
  const controllers = pads.filter((p) => p.standard);
  const pad = controllers.find((p) => p.buttons.some(Boolean) || p.axes.some((v) => Math.abs(v) > 0.3)) ?? controllers[0];
  if (pad) return { pad, setup: resolveSetup(own, pads), live: true };
  if (pads.length) return null;
  const mine = [...Object.values(own.axes), ...Object.values(own.buttons)].find((b) => b && makeOf(b.pad))?.pad;
  const rest: Pad = { id: mine ?? "DualSense", standard: true, axes: [0, 0, 0, 0], buttons: Array<boolean>(18).fill(false) };
  return { pad: rest, setup: resolveSetup(own, [rest]), live: false };
}

// ---- What moves ----

// What the canvas needs of a reading: small, and the same while nothing
// moves, since it crosses to a web view on a phone.
export type PadLive = { sticks: [number, number, number, number]; pressed: number[] };
const REST = 0.08; // a stick's own play
export function padLive({ axes, buttons }: Pad): PadLive {
  const at = (i: number) => {
    const v = Math.max(-1, Math.min(1, axes[i] ?? 0));
    return Math.abs(v) < REST ? 0 : Math.round(v * 50) / 50;
  };
  return { sticks: [at(0), at(1), at(2), at(3)], pressed: buttons.flatMap((on, i) => (on ? [i] : [])) };
}
export const inUse = ({ sticks, pressed }: PadLive, part: PadPart): boolean =>
  part === "left" ? !!sticks[0] || !!sticks[1] || pressed.includes(10)
    : part === "right" ? !!sticks[2] || !!sticks[3] || pressed.includes(11)
    : pressed.includes(part);

// A part pressed all the way: moved by `by`, or turned by `turn` (rad, about
// the x axis) round `pivot`, both a little more than the real one so that it
// shows at this size.
export type Travel = { by: [number, number, number]; pivot?: [number, number, number]; turn?: number };
const DOWN: Travel = { by: [0, -2, 0] };
export function travelOf(button: number): Travel {
  if (button === 4 || button === 5) return { by: [0, -1.5, 3] }; // L1 and R1, into the body
  if (button === 6 || button === 7) return { by: [0, 0, 0], pivot: [0, 13, -33], turn: -0.42 }; // L2 and R2, hinged at the top
  if (button === 17) return { by: [0, -1.2, 0] }; // the touchpad
  return DOWN;
}
export const STICK_PIVOT = { left: [-20.9, 18, 4.5], right: [21.1, 18, 4.5] } as const;
export const STICK_TILT = 0.3; // rad, fully over
export const STICK_PRESS = 2.4;

// Toward where it is pressed: at once enough for a quick tap to show, back a
// little slower.
export function ease(at: number, to: number, dtMs: number): number {
  const from = to > at ? Math.max(at, to * 0.6) : at;
  const next = from + (to - from) * (1 - Math.exp(-dtMs / (to > at ? 30 : 80)));
  return Math.abs(to - next) < 0.004 ? to : next;
}

// ---- Where it is seen from, and the labels ----

// Seen from over its far edge, so that the triggers show too.
export const VIEW_TILT = 0.56; // rad from straight above
const HALF = { width: 69, top: 40, bottom: 61 }; // what it covers, as seen
export const seen = ([x, y, z]: readonly [number, number, number]): [number, number] =>
  [x, y * Math.sin(VIEW_TILT) + z * Math.cos(VIEW_TILT)];

// A finger dragged over it turns it (27 Dec 2026, the user), as on a
// turntable: across round its own upright as seen, `yaw`, up and down toward
// the eye or away, `pitch` (rad), both 0 as the page opens.
export type Turn = { yaw: number; pitch: number };
export const AT_REST: Turn = { yaw: 0, pitch: 0 };
export const TURN_CENTRE = [0, 16, 0] as const; // the middle of its body
const PITCH = { min: -1.1, max: 0.9 }; // its words stay clear of it so far
const GRIP = 32; // mm from the middle: what is there keeps up with the finger
export const GLIDE_S = 0.16; // let go, it runs on, slowing down over this

const pitched = (pitch: number) => Math.min(PITCH.max, Math.max(PITCH.min, pitch));
export const dragged = (from: Turn, dx: number, dy: number, scale: number): Turn =>
  ({ yaw: from.yaw + dx / (GRIP * scale), pitch: pitched(from.pitch + dy / (GRIP * scale)) });
// Back as it was, the short way round.
export const homeOf = ({ yaw }: Turn): Turn => ({ yaw: Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI, pitch: 0 });
export const isTurned = (t: Turn) => Math.hypot(t.yaw - homeOf(t).yaw, t.pitch) > 0.02;

// Where it has got to on its way to where the finger has it.
export function turnToward(at: Turn, to: Turn, held: boolean, dtMs: number): Turn {
  if (Math.hypot(to.yaw - at.yaw, to.pitch - at.pitch) < 0.002) return to;
  const k = 1 - Math.exp(-dtMs / (held ? 30 : GLIDE_S * 1000));
  return { yaw: at.yaw + (to.yaw - at.yaw) * k, pitch: at.pitch + (to.pitch - at.pitch) * k };
}

// A direction on the model as the eye has it once turned: to the right, up
// and toward the eye.
function turnedBy([x, y, z]: readonly [number, number, number], { yaw, pitch }: Turn): [number, number, number] {
  const [s, c] = [Math.sin(VIEW_TILT), Math.cos(VIEW_TILT)];
  const [up, near] = [-y * s - z * c, y * c - z * s];
  const round = near * Math.cos(yaw) - x * Math.sin(yaw);
  return [
    x * Math.cos(yaw) + near * Math.sin(yaw),
    up * Math.cos(pitch) - round * Math.sin(pitch),
    up * Math.sin(pitch) + round * Math.cos(pitch),
  ];
}

// Each control: where its line starts (at a face button's rim, clear of its
// mark), whether its label is over or under
// the controller, and how far out its line has gone by there. The further
// out, the further its label from the controller, its words on the inner
// side: so no line crosses a word or another line.
type Spot = { at: [number, number, number]; over: boolean; out: number };
const SPOTS: Record<number, Spot> = {
  8: { at: [-32.3, 29, -32], over: true, out: -36 }, 9: { at: [32.3, 29, -32], over: true, out: 36 },
  6: { at: [-37, 5, -42], over: true, out: -45 }, 7: { at: [37, 5, -42], over: true, out: 45 },
  12: { at: [-42.5, 30, -26.6], over: true, out: -51 }, 3: { at: [42, 29.5, -29.4], over: true, out: 51 },
  4: { at: [-49.2, 20, -41], over: true, out: -61 }, 5: { at: [49.2, 20, -41], over: true, out: 61 },
  15: { at: [-34.5, 30, -12.8], over: false, out: -45 }, 2: { at: [34.8, 29.5, -11.7], over: false, out: 45 },
  13: { at: [-43.8, 30, -4.6], over: false, out: -54 }, 0: { at: [44, 29.5, -1.7], over: false, out: 54 },
  14: { at: [-51.8, 30, -12.8], over: false, out: -63 }, 1: { at: [53.8, 29.5, -11.7], over: false, out: 63 },
  17: { at: [0, 29, -30], over: true, out: 0 }, 16: { at: [0, 29.6, 2.5], over: false, out: 0 },
};
// A stick's starts at its ring, which stays where it is.
const STICKS = { left: { at: [-20.9, 30, 15], x: -20 }, right: { at: [21.1, 30, 15], x: 20 } } as const;

const MAX_SCALE = 3.1; // px a millimetre: no wider than this on a computer
const EDGE = 4;
const EMPTY = -1; // a row with no label on its side

// `x`, `y`: where the words start, end or are centred, at their first line's
// middle. `line`: from the control to them.
export type Placed = PadLabel & { x: number; y: number; align: "left" | "right" | "center"; line: [number, number][] };
export type PadLayout = { width: number; height: number; scale: number; cx: number; cy: number; font: number; labels: Placed[] };

// Its corners from the middle, mm, on the right: a little turned, it is wider
// than as the page opens, and drawn so much smaller that it stays in it.
export const CORNERS: readonly (readonly [number, number, number])[] = [
  [68.9, -8.7, 25.3], [68.3, 4, 14.3], [66.8, 5.3, 3.5], [62.7, 5.5, -13.7], [51.2, 10.1, -33.3], [45.1, 14.8, -29.5], [29.6, 11.6, -38.2],
  [52.8, -16.4, 51.6], [61.9, -15, 50.2], [64.9, -15.2, 46.5], [66, -12.2, 46], [68.1, -10.5, 34.7],
];
export function fitted(turn: Turn): number {
  let most = 0;
  for (const [x, y, z] of CORNERS) for (const side of [-1, 1]) most = Math.max(most, Math.abs(turnedBy([side * x, y, z], turn)[0]));
  return Math.min(1, HALF.width / most);
}

// A control's end of its line once the controller is turned, and how much of
// it is seen: 0 where it is round the back.
export function lineStart({ cx, cy, scale }: PadLayout, part: PadPart, turn: Turn): { x: number; y: number; shown: number } {
  const { at } = typeof part === "number" ? SPOTS[part] : STICKS[part];
  const [mx, my] = seen(TURN_CENTRE);
  const [right, up] = turnedBy([at[0] - TURN_CENTRE[0], at[1] - TURN_CENTRE[1], at[2] - TURN_CENTRE[2]], turn);
  const small = fitted(turn) * scale;
  const near = turnedBy(typeof part === "number" && part >= 4 && part <= 7 ? [0, 0.35, -0.94] : [0, 1, 0], turn)[2];
  return { x: cx + mx * scale + right * small, y: cy + my * scale - up * small, shown: Math.min(1, Math.max(0, (near - 0.05) / 0.25)) };
}

export const lineHeight = (font: number) => Math.round(font * 1.4);
// A stick's words stand one under the other, a button's in a line.
export const wordLines = ({ part, key, text, press }: PadLabel): string[] =>
  typeof part === "number" ? [`${key} ${text}`] : [key, ...(text ? [text] : []), ...(press ? ["Press", press] : [])];
// About as wide as they are set, a letter's width by its kind.
const letters = (text: string) => [...text].reduce((w, c) => w + (/[ ,iljtfr]/.test(c) ? 0.33 : /[A-Z○□△×↑↓←→]/.test(c) ? 0.72 : 0.6), 0);
export const wordsWidth = (label: PadLabel, font: number) => Math.max(...wordLines(label).map(letters)) * font;

export function padLayout(width: number, labels: readonly PadLabel[]): PadLayout {
  const scale = Math.min(MAX_SCALE, (width - 2 * EDGE) / (2 * HALF.width));
  const font = scale > 2.7 ? 15 : 13;
  const row = font * 2;
  const cx = width / 2;
  const rank = (over: boolean, side: number) =>
    labels.filter((l): l is PadLabel & { part: number } => {
      const s = typeof l.part === "number" ? SPOTS[l.part] : undefined;
      return !!s && s.over === over && Math.sign(s.out) === side;
    }).sort((a, b) => Math.abs(SPOTS[a.part].out) - Math.abs(SPOTS[b.part].out)).map((l) => l.part);
  // The middle one (the touchpad, the PS button) has the nearest row to itself.
  // Where a row's words would meet in the middle, the left ones go out a row
  // at a time until none do: past the right ones at the most.
  const rows = (over: boolean) => {
    const mid = rank(over, 0);
    const [first, r] = [-1, 1].map((side) => [...mid.map(() => EMPTY), ...rank(over, side)]);
    const reach = (part: number) => Math.abs(SPOTS[part].out) * scale - 10 - wordsWidth(labels.find((l) => l.part === part)!, font);
    const meet = (l: number[]) => l.some((p, i) => p !== EMPTY && (r[i] ?? EMPTY) !== EMPTY && reach(p) + reach(r[i]) < 8);
    let l = first;
    while (meet(l)) l = [EMPTY, ...l];
    const most = Math.max(l.length, r.length);
    return { of: new Map([...l.map((p, i) => [p, i] as const), ...r.map((p, i) => [p, i] as const), ...mid.map((p) => [p, 0] as const)]), count: most };
  };
  const over = rows(true), under = rows(false);
  const top = over.count * row;
  const cy = top + HALF.top * scale;
  // A stick's press takes two lines more, and what is under them as much.
  const foot = cy + HALF.bottom * scale + (labels.some((l) => l.press) ? 2 * lineHeight(font) : 0);
  const px = (p: readonly [number, number, number]): [number, number] => {
    const [x, y] = seen(p);
    return [cx + x * scale, cy + y * scale];
  };
  const placed = labels.flatMap((label): Placed[] => {
    if (typeof label.part !== "number") {
      const s = STICKS[label.part];
      const [x, y] = [cx + s.x * scale, cy + 49 * scale];
      return [{ ...label, x, y, align: "center", line: [px(s.at), [x, y - font * 0.8]] }];
    }
    const s = SPOTS[label.part];
    if (!s) return [];
    const x = cx + s.out * scale;
    const y = s.over ? top - (over.of.get(label.part)! + 0.5) * row : foot + (under.of.get(label.part)! + 0.5) * row;
    const line: [number, number][] = [px(s.at), [x, s.over ? top : foot]];
    if (!s.out) return [{ ...label, x, y, align: "center", line: [line[0], [x, y + (s.over ? 1 : -1) * font * 0.8]] }];
    const side = Math.sign(s.out);
    return [{ ...label, x: x - side * 10, y, align: side < 0 ? "left" : "right", line: [...line, [x, y], [x - side * 6, y]] }];
  });
  return { width, height: Math.ceil(foot + under.count * row), scale, cx, cy, font, labels: placed };
}
