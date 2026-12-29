// Where each control of the engine failure practice is on the two flight
// decks (cockpit/a320.ts, a350.ts), what of the model moves with it and how,
// and from where it is looked at. Millimetres on the control's own panel:
// right, up the panel, and out of it toward the crew; the frames bring them
// to the deck's metres. Checked against both models in
// components/__tests__/efatoLook.test.ts. The memory items' flows add theirs
// (components/memoryflow/places.ts). Pure.
import { Matrix4, Vector3 } from "three";

import { panelFrame, type PanelName } from "@/components/flightgame/cockpit/a320Kit";
import { a320Levers } from "@/components/flightgame/cockpit/a320Layout";
import { flapLeverAt, gearLeverAt } from "@/components/flightgame/cockpit/a320Shell";
import { FLAP_GUIDE, FLAP_HANDLE_R, flapTurn, leverOffsets, QUADRANT, THRUST_GRIP_R, thrustTurn } from "@/components/flightgame/cockpit/a350Layout";
import type { EfatoAircraft, Side } from "@/sim/efato/technique";

import type { Control } from "./look";

export type P = readonly [number, number, number];
// [from, to] on each axis: every triangle wholly inside moves.
export type Box = readonly [readonly [number, number], readonly [number, number], readonly [number, number]];
// How far a control is moved (`k`, 0 as it was, 1 as it is left) and
// pressed (`p`, 0..1, let go of again).
export type Moved = { by?: P; turn?: { axis: "right" | "out"; deg: number; about: P } };

export type Spot = {
  frame: Matrix4;
  size: readonly [number, number]; // its face, for the ring and the fingertip
  face: P; // the middle of it
  box?: Box;
  still?: readonly string[]; // materials inside the box that stay
  moves?: readonly string[]; // and those of the deck's own `still` that do not
  move?: (k: number, p: number) => Moved;
  lamp?: Lamp;
};
// A legend lit on its face: the FIRE pushbuttons and the agents.
export type Lamp = { kind: "FIRE" | "AGENT"; w: number; h: number; at: P };

// The levers' and the selectors' places for the readings.
export type Handles = { gear: number; flaps: number; levers: readonly [number, number] }; // gear 0 up … 1 down

export type Shot = { eye: P; at: P; span: readonly [number, number] }; // metres, and mm across and down to show

export type Places = {
  spot(control: Control, side: Side | null, set: Handles): Spot;
  shot(control: Control, side: Side | null): Shot;
  // The model's materials that never move with a control.
  still: readonly string[];
  // The thrust levers part here, metres right of the middle.
  partX: number;
};

const ONE = new Matrix4();
const engine = (side: Side | null) => (side === "R" ? 1 : 0);

// A panel's frame at a point of it, from the way up it and out of it.
export function framed(at: P, up: P, out: P): Matrix4 {
  const v = new Vector3(...up).normalize(), n = new Vector3(...out).normalize();
  return new Matrix4().makeBasis(new Vector3().crossVectors(v, n), v, n).scale(new Vector3(0.001, 0.001, 0.001)).setPosition(...at);
}
export const press = (mm: number) => (_k: number, p: number): Moved => ({ by: [0, 0, -mm * p] });
const clockwise = (deg: number, about: P) => (k: number): Moved => ({ turn: { axis: "out", deg: -deg * k, about } });
// A switch that leans forward as it is and aft as it is left.
export const thrown = (from: number, to: number, about: P, lift: number) => (k: number, p: number): Moved => ({
  by: [0, 0, lift * p],
  turn: { axis: "right", deg: from + (to - from) * k, about },
});

// --- The A350 ----------------------------------------------------------------

export const PEDESTAL: [P, P] = [[0, 0.066, -0.998], [0, 0.998, 0.066]];
export const OVERHEAD: [P, P] = [[0, 0.32, 0.95], [0, -0.95, 0.32]];
export const GLARE: [P, P] = [[0, 1, -0.09], [0, 0.09, 1]];
const GEAR_TILT = (13 * Math.PI) / 180;
// `r` up a lever that leans `a` aft of upright about its shaft, off to `x`.
const swung = (x: number, shaft: { y: number; z: number }, r: number, a: number) =>
  framed([x, shaft.y + r * Math.cos(a), shaft.z + r * Math.sin(a)], ...PEDESTAL);

function a350Spot(control: Control, side: Side | null, set: Handles): Spot {
  const i = engine(side);
  const moved = leverOffsets({ thrust: set.levers[i], flaps: set.flaps, speedbrake: 0, gearDown: true, gearLever: set.gear });
  switch (control) {
    case "GEAR":
      return {
        frame: framed([0.232, 0.777 + moved.gearY, 0.024 + moved.gearZ], [0, Math.cos(GEAR_TILT), -Math.sin(GEAR_TILT)], [0, Math.sin(GEAR_TILT), Math.cos(GEAR_TILT)]),
        size: [14, 32],
        face: [0, 0, 18],
      };
    case "FLAPS":
      return { frame: swung(FLAP_GUIDE.x, FLAP_GUIDE, FLAP_HANDLE_R, flapTurn(moved.flaps)), size: [58, 30], face: [0, 0, 8] };
    case "LEVER":
      return {
        frame: swung(side === null ? 0 : [-0.0395, 0.0395][i], QUADRANT, THRUST_GRIP_R, thrustTurn(moved.thrust)),
        size: [side === null ? 154 : 74, 48],
        face: [0, 0, 14],
      };
    case "MODE":
      return {
        frame: framed([0, 0.613, 0.596], ...PEDESTAL),
        size: [28, 28],
        face: [0, 3.9, 0],
        box: [[-15, 15], [-11, 19], [-18.2, 1]],
        still: ["Tactile • silver"],
        move: clockwise(45, [0, 3.9, 0]),
      };
    case "MASTER":
      return {
        frame: framed([[-0.0866, 0.0866][i], 0.62, 0.585], ...PEDESTAL),
        size: [30, 24],
        face: [0, 11, 9],
        box: [[-15.5, 15.5], [-8, 20.5], [-15.2, 10.5]],
        move: thrown(0, 62, [0, 0, -15], 5),
      };
    case "TCAS":
      return {
        frame: framed([-0.0153, 0.5966, 0.845], ...PEDESTAL),
        size: [26, 16],
        face: [0, 1, 0.5],
        box: [[-13.6, 13.6], [-7.6, 9.8], [-3.4, 1]],
        move: press(1.8),
      };
    case "FIRE":
      return {
        frame: framed([[-0.1257, 0.1244][i], 1.983, 1.019], ...OVERHEAD),
        size: [66, 38],
        face: [0, 1.5, 1],
        box: [[-33, 32.6], [-16.6, 19.6], [-6, 0.3]],
        still: ["Bakelite", "Tactile • silver"],
        move: press(3),
        lamp: { kind: "FIRE", w: 57, h: 27, at: [-0.3, -1.2, 0.3] },
      };
    case "AGENT1":
    case "AGENT2":
      return {
        frame: framed([control === "AGENT1" ? [-0.1489, 0.102][i] : [-0.1034, 0.1462][i], 1.9754, 0.9728], ...OVERHEAD),
        size: [22, 22],
        face: [0, -1.7, 0.5],
        box: [[-11.6, 11.9], [-13.8, 10.4], [-2.4, 0.3]],
        move: press(1.8),
        lamp: { kind: "AGENT", w: 18.6, h: 18.6, at: [0.2, -1.7, 0.4] },
      };
    case "AP":
      return {
        frame: framed([-0.0129, 1.1173, 0.0885], ...GLARE),
        size: [15, 15],
        face: [0.7, -0.7, 0.5],
        box: [[-7, 8.4], [-8.6, 7.2], [-3.2, 0.3]],
        move: press(1.4),
      };
    case "LEVEL":
      return {
        frame: framed([0.0487, 1.0913, 0.0908], ...GLARE),
        size: [15, 9],
        face: [0, -0.3, 0.5],
        box: [[-7.8, 7.8], [-5.2, 4.6], [-3.2, 0.3]],
        move: press(1.6),
      };
    case "ALT":
      return {
        frame: framed([0.0477, 1.1236, 0.1105], ...GLARE),
        size: [19, 19],
        face: [1.1, -3.9, 0],
        box: [[-8.6, 11], [-13.6, 5.8], [-15.8, 0.3]],
        still: ["Bakelite"],
        move: (_k, p) => ({ by: [0, 0, 7 * p] }),
      };
  }
}

// Beside the control, there is room on its own side for the hand.
function a350Shot(control: Control, side: Side | null): Shot {
  const i = engine(side);
  switch (control) {
    case "GEAR":
      return { eye: [0.31, 1.13, 0.62], at: [0.235, 0.8, 0.02], span: [150, 125] };
    case "FLAPS":
      return { eye: [0.112, 1.3, 1.215], at: [0.121, 0.655, 0.802], span: [190, 145] };
    case "LEVER":
      return { eye: [0, 1.42, 1.0], at: [0, 0.69, 0.375], span: [300, 210] };
    case "MODE":
      return { eye: [0, 1.34, 1.02], at: [0, 0.613, 0.585], span: [240, 130] };
    case "MASTER": {
      const x = [-0.052, 0.052][i];
      return { eye: [x, 1.34, 1.02], at: [x, 0.62, 0.58], span: [300, 130] };
    }
    case "TCAS":
      return { eye: [0, 1.32, 1.24], at: [0, 0.597, 0.84], span: [170, 120] };
    case "FIRE": {
      const x = [-0.113, 0.112][i];
      return { eye: [x, 1.2, 1.32], at: [x, 1.98, 1.0], span: [260, 140] };
    }
    case "AGENT1":
    case "AGENT2": {
      const x = control === "AGENT1" ? [-0.129, 0.122][i] : [-0.123, 0.126][i];
      return { eye: [x, 1.2, 1.32], at: [x, 1.977, 0.978], span: [230, 130] };
    }
    case "AP":
      return { eye: [0.1, 1.33, 0.72], at: [0, 1.113, 0.09], span: [120, 90] };
    case "LEVEL":
    case "ALT":
      return { eye: [0.14, 1.33, 0.72], at: [0.06, 1.118, 0.095], span: [130, 90] };
  }
}

// --- The A320 ----------------------------------------------------------------

export const on = (panel: PanelName, x: number, y: number) => panelFrame(panel).multiply(new Matrix4().makeTranslation(x, y, 0));
const slid = (at: Matrix4, y: number) => new Matrix4().copy(at).multiply(new Matrix4().makeTranslation(0, y, 0));
// A thrust lever's grip, from the shaft: up, and aft.
const GRIP = [0.17, 0.031] as const;

function a320Spot(control: Control, side: Side | null, set: Handles): Spot {
  const i = engine(side);
  const moved = a320Levers.at({ thrust: set.levers[i], flaps: set.flaps, speedbrake: 0, gearDown: true, gearLever: set.gear });
  switch (control) {
    case "GEAR":
      return { frame: slid(gearLeverAt, -moved.gearMm), size: [36, 30], face: [0, 0, 36] };
    case "FLAPS":
      return { frame: slid(flapLeverAt, -moved.flapsMm), size: [36, 26], face: [0, 0, 50] };
    case "LEVER": {
      const { pivot } = a320Levers;
      const cos = Math.cos(moved.thrust), sin = Math.sin(moved.thrust);
      return {
        frame: framed([side === null ? -0.0025 : [-0.027, 0.021][i], pivot.y + GRIP[0] * cos - GRIP[1] * sin, pivot.z + GRIP[0] * sin + GRIP[1] * cos], [0, 0, -1], [0, 1, 0]),
        size: [side === null ? 90 : 42, 40],
        face: [0, 0, 26],
      };
    }
    case "MODE":
      return {
        frame: on("engine", -2.6, -427),
        size: [28, 28],
        face: [0, 0, 24],
        box: [[-14.5, 14.5], [-14.5, 14.5], [1.2, 34]],
        move: clockwise(45, [0, 0, 0]),
      };
    case "MASTER":
      return {
        frame: on("engine", [-29.6, 24.6][i], -396),
        size: [21, 21],
        face: [0, 4, 46],
        box: [[-11, 11], [-17, 7], [-7.6, 51.5]],
        move: thrown(-14, 26, [0, 0, -7], 5),
      };
    case "TCAS":
      return {
        frame: on("atc", 205.4, -438.6),
        size: [10, 12],
        face: [0, 2, 8],
        box: [[-2, 2], [-2, 5], [1.5, 10.4]],
        move: thrown(0, 44, [0, 0, 1.6], 0),
      };
    case "FIRE":
      return {
        frame: on("fire", [-104, 86.7][i], 1393.6),
        size: [52, 34],
        face: [0, 0, 6],
        box: [[-21.6, 21.6], [-12.6, 12.6], [-0.3, 5.4]],
        move: press(3.5),
        lamp: { kind: "FIRE", w: 41, h: 23, at: [0, 0, 5.4] },
      };
    case "AGENT1":
    case "AGENT2":
      return {
        frame: on("fire", control === "AGENT1" ? [-148.1, 42.6][i] : [-59.9, 130.9][i], 1407.6),
        size: [20, 20],
        face: [0, 0, 5],
        box: [[-9.6, 9.6], [-9.6, 9.6], [1.4, 5]],
        move: press(2.2),
        lamp: { kind: "AGENT", w: 16.6, h: 16.6, at: [0, 0, 5] },
      };
    case "AP":
      return {
        frame: on("fcu", -22.3, 869.7),
        size: [15, 15],
        face: [0, 0, 5],
        box: [[-7, 7], [-7, 7], [1.4, 5]],
        move: press(2.2),
      };
    case "LEVEL":
      return {
        frame: on("fcu", 86.2, 872.7),
        size: [18, 18],
        face: [0, 0, 18],
        box: [[-8.4, 8.4], [-8.4, 8.4], [2.9, 18.8]],
        move: press(3),
      };
    case "ALT":
      return {
        frame: on("fcu", 34, 872.7),
        size: [21, 21],
        face: [0, 0, 20],
        box: [[-9.9, 9.9], [-9.9, 9.9], [6.9, 20.3]],
        move: (_k, p) => ({ by: [0, 0, 6 * p] }),
      };
  }
}

function a320Shot(control: Control, side: Side | null): Shot {
  const i = engine(side);
  switch (control) {
    case "GEAR":
      return { eye: [0.2, 1, 0.55], at: [0.128, 0.608, -0.02], span: [150, 110] };
    case "FLAPS":
      return { eye: [0.06, 1.06, 0.98], at: [0.07, 0.411, 0.553], span: [180, 130] };
    case "LEVER":
      return { eye: [0, 1.28, 0.92], at: [-0.0025, 0.572, 0.362], span: [250, 180] };
    case "MODE":
      return { eye: [0, 1.06, 0.94], at: [-0.0025, 0.4, 0.485], span: [160, 105] };
    case "MASTER": {
      const x = [-0.014, 0.009][i];
      return { eye: [x, 1.06, 0.94], at: [x, 0.41, 0.465], span: [180, 105] };
    }
    case "TCAS":
      return { eye: [0.19, 1.04, 0.92], at: [0.19, 0.363, 0.505], span: [120, 90] };
    case "FIRE": {
      const x = [-0.104, 0.0867][i];
      return { eye: [x, 1.02, 1.12], at: [x, 1.764, 0.841], span: [190, 105] };
    }
    case "AGENT1":
    case "AGENT2": {
      const x = control === "AGENT1" ? [-0.128, 0.063][i] : [-0.08, 0.111][i];
      return { eye: [x, 1.02, 1.12], at: [x, 1.764, 0.841], span: [190, 105] };
    }
    case "AP":
      return { eye: [0.08, 1.17, 0.64], at: [-0.01, 0.95, 0.079], span: [120, 90] };
    case "LEVEL":
    case "ALT":
      return { eye: [0.13, 1.17, 0.64], at: [0.07, 0.952, 0.079], span: [136, 90] };
  }
}

export const PLACES: Record<EfatoAircraft, Places> = {
  // The unnamed ones are its live displays' and the FCU keys' lights.
  A350: { spot: a350Spot, shot: a350Shot, still: ["", "Elastomer", "Gunmetal", "Enamel", "Recess", "Oxide edge"], partX: 0 },
  A320: { spot: a320Spot, shot: a320Shot, still: [], partX: -0.0025 },
};

// A control's own movement, in the deck's metres.
export function moveMatrix({ frame, move }: Spot, k: number, p: number): Matrix4 {
  if (!move) return ONE;
  const { by = [0, 0, 0], turn } = move(k, p);
  const m = new Matrix4().makeTranslation(...by);
  if (turn) {
    const about = new Matrix4().makeTranslation(...turn.about);
    const deg = (turn.deg * Math.PI) / 180;
    m.multiply(about).multiply(turn.axis === "out" ? new Matrix4().makeRotationZ(deg) : new Matrix4().makeRotationX(deg));
    m.multiply(new Matrix4().makeTranslation(-turn.about[0], -turn.about[1], -turn.about[2]));
  }
  return new Matrix4().copy(frame).multiply(m).multiply(new Matrix4().copy(frame).invert());
}

// Where a fingertip rests on it: its left or right edge, or its middle.
export function touchAt(s: Spot, where: "L" | "R" | "MID", k: number, p: number): Vector3 {
  const [x, y, z] = s.face;
  const dx = where === "MID" ? 0 : (where === "L" ? -0.5 : 0.5) * s.size[0];
  return new Vector3(x + dx, y, z).applyMatrix4(s.frame).applyMatrix4(moveMatrix(s, k, p));
}
