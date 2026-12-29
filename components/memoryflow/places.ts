// Where the memory items' controls are on the two flight decks, beyond the
// engine failure practice's (components/efato/look/places.ts, whose terms
// and panels these are): the sidestick and its takeover pushbutton, the
// speedbrake, the flight directors, A/THR, the SPD and HDG knobs, the signs,
// the oxygen mask, PA and VHF, the anti-skid, the pedals, the triple
// indicator, the parking brake and the other pilot's seat; and from where
// each is looked at. Checked against both models in
// components/__tests__/memoryFlow.test.ts. Pure.
import { Matrix4 } from "three";

import type { GameAircraft } from "@/components/aircraft/choice";
import { a320Levers } from "@/components/flightgame/cockpit/a320Layout";
import { A320_SIDE } from "@/components/flightgame/cockpit/a320Shell";
import { leverOffsets } from "@/components/flightgame/cockpit/a350Layout";
import { SIDE } from "@/components/flightgame/cockpit/glassProjection";
import { A350_SIDE } from "@/components/flightgame/cockpit/sides";
import { DECKS } from "@/components/flightgame/cockpit/decks";
import { TAKEOVER_AT } from "@/components/flightgame/cockpit/stick";
import { framed, GLARE, on, OVERHEAD, type P, PEDESTAL, PLACES, press, type Shot, type Spot, thrown } from "@/components/efato/look/places";
import type { FlowControl } from "@/data/memoryFlows";
import type { CardActor } from "@/data/memoryitems";

import type { Shown } from "./craft";

// Taken out of the deck's meshes, to be pressed, pulled or thrown.
export const PIECES = ["AP", "FD1", "FD2", "ATHR", "SPD", "HDG", "ALT", "SIGNS", "ASKID", "PARK", "PEDALS", "PA", "VHF"] as const;
export type Piece = (typeof PIECES)[number];

// The pilot flying sits on the right; the captain and the pilot monitoring
// on the left. The cabin crew's hands are not shown.
export const sideOf = (actor: CardActor): "L" | "R" | null => (actor === "PF" ? "R" : actor === "CABIN" ? null : "L");
export function pieceOf(control: FlowControl, actor: CardActor): Piece | null {
  if (control === "FD") return sideOf(actor) === "L" ? "FD1" : "FD2";
  return (PIECES as readonly string[]).includes(control) ? (control as Piece) : null;
}

export type Worked = Pick<Shown, "thrust" | "flaps" | "gear" | "speedbrake" | "roll" | "pull" | "signs" | "askid" | "park" | "pedals">;
// How far a switch is thrown.
export function thrownBy(piece: Piece, c: Worked): number {
  if (piece === "SIGNS") return c.signs;
  if (piece === "ASKID") return 1 - c.askid;
  if (piece === "PARK") return c.park;
  return piece === "PEDALS" ? c.pedals : 0;
}

const pull = (mm: number) => (_k: number, p: number) => ({ by: [0, 0, mm * p] as const });
const MAIN: [P, P] = [[0, 0.976, -0.228], [0, 0.228, 0.976]]; // the A350's main panel
// The pedals' plates lean away from the shoes.
const PLATE: [P, P] = [[0, 0.928, -0.371], [0, 0.371, 0.928]];
const UPRIGHT: [P, P] = [[0, 1, 0], [0, 0, 1]];

// The sidestick's grip as it leans (cockpit/sides.ts): pulled aft, rolled right.
function grip([x, y, z]: readonly [number, number, number], c: Worked, at: P): Matrix4 {
  return framed([x + 0.398, y - 0.552, z - 0.292], ...UPRIGHT)
    .multiply(new Matrix4().makeRotationX(c.pull * 0.28))
    .multiply(new Matrix4().makeRotationZ(-c.roll * 0.32))
    .multiply(new Matrix4().makeTranslation(...at));
}
const GRIP: P = [-8, 100, -12];
const TAKEOVER: P = [...TAKEOVER_AT];
const TOES = { turn: { axis: "right", about: [0, -30, -20] } } as const;
const toes = (k: number) => ({ turn: { ...TOES.turn, deg: -15 * k } });
const PEDAL_BOX = [[-245, 245], [-60, 195], [-60, 30]] as const;

function a350Spot(control: FlowControl, side: "L" | "R" | null, c: Worked): Spot | null {
  switch (control) {
    case "STICK":
      return { frame: grip(A350_SIDE, c, GRIP), size: [58, 80], face: [0, 0, 20] };
    case "AP_OFF":
      return { frame: grip(A350_SIDE, c, TAKEOVER), size: [16, 16], face: [0, 0, 0] };
    case "SPEEDBRAKE": {
      const { speedbrake } = leverOffsets({ thrust: 0, flaps: 0, gearDown: true, speedbrake: c.speedbrake });
      return { frame: framed([-0.1285, 0.655, 0.772 + speedbrake], ...PEDESTAL), size: [34, 28], face: [0, 0, 10] };
    }
    case "FD": // one for both sides, on the AFS CP
      return { frame: framed([0, 1.1391, 0.0866], ...GLARE), size: [15, 15], face: [0, -0.6, 0.5], box: [[-7.8, 7.8], [-8.5, 7.2], [-3.2, 0.3]], move: press(1.4) };
    case "ATHR":
      return { frame: framed([0, 1.096, 0.0903], ...GLARE), size: [15, 15], face: [0, -0.2, 0.5], box: [[-7.8, 7.8], [-8, 7.7], [-3.2, 0.5]], move: press(1.4) };
    case "SPD":
      return {
        frame: framed([-0.1024, 1.1233, 0.1105], ...GLARE), size: [19, 19], face: [-2.5, -3.6, 0],
        box: [[-11.6, 6.6], [-12.8, 5.5], [-16, 0.4]], still: ["Bakelite"], move: pull(7),
      };
    case "HDG":
      return {
        frame: framed([-0.0464, 1.1233, 0.1105], ...GLARE), size: [20, 20], face: [-1.2, -3.6, 0],
        box: [[-11, 8.7], [-13.5, 6.3], [-16, 1]], still: ["Bakelite"], move: pull(7),
      };
    case "SIGNS":
      return {
        frame: framed([0.0384, 1.7685, 0.3781], ...OVERHEAD), size: [12, 20], face: [0, 0, 11],
        box: [[-3.2, 3.2], [-6, 2], [-1, 12]], move: thrown(30, -24, [0, 0, -1], 1),
      };
    case "MASK":
      return { frame: framed([1.27, 0.89, 1.58], [0, 0, -1], [0, 1, 0]), size: [90, 90], face: [-10, 0, 8] };
    case "PA":
      return { frame: framed([0.2411, 0.5966, 0.6893], ...PEDESTAL), size: [17, 13], face: [0, 2, 0.5], box: [[-8.9, 8.3], [-4.5, 8.4], [-3.3, 0.4]], move: press(1.6) };
    case "VHF":
      return side === "L"
        ? { frame: framed([-0.2414, 0.5966, 0.6317], ...PEDESTAL), size: [17, 13], face: [0, 1.6, 0.5], box: [[-8.6, 8.6], [-4.4, 7.6], [-3.3, 0.4]], move: press(1.6) }
        : { frame: framed([0.1434, 0.5966, 0.6317], ...PEDESTAL), size: [17, 13], face: [0, 1.6, 0.5], box: [[-7.8, 8.3], [-4.4, 7.6], [-3.3, 0.4]], move: press(1.6) };
    case "ASKID":
      return {
        frame: framed([0.2618, 0.9697, -0.0253], ...MAIN), size: [14, 22], face: [2.5, -4, 8],
        box: [[-1.5, 7.4], [-11.2, 1.2], [-0.5, 8.6]], move: thrown(-32, 26, [3, -1, -0.5], 1),
      };
    case "PEDALS":
    case "PRESS":
      return { frame: framed([0.658, 0.135, 0.225], ...PLATE), size: [440, 150], face: [0, 75, 12], box: PEDAL_BOX, moves: ["Elastomer", "Gunmetal"], move: toes };
    case "PARK":
      return {
        frame: framed([-0.1832, 0.6172, 0.9093], ...PEDESTAL), size: [38, 38], face: [-2.5, 1.4, -2],
        box: [[-21.5, 16.4], [-17.5, 20.4], [-23, 6]], moves: ["Elastomer", "Gunmetal"], move: (k) => ({ turn: { axis: "out", deg: -90 * k, about: [-2.5, 1.4, 0] } }),
      };
    case "SEAT":
      return { frame: framed([-0.6, 1.0, 1.0], ...UPRIGHT), size: [420, 420], face: [0, 0, 0] };
    default:
      return null;
  }
}

function a350Shot(control: FlowControl, side: "L" | "R" | null): Shot | null {
  switch (control) {
    case "STICK":
    case "AP_OFF":
      return { eye: [0.75, 1.42, 1.0], at: [1.17, 1.03, 0.6], span: [330, 270] };
    case "SPEEDBRAKE":
      return { eye: [-0.1, 1.3, 1.22], at: [-0.125, 0.66, 0.81], span: [200, 170] };
    case "FD":
    case "ATHR":
      return { eye: [0.05, 1.33, 0.72], at: [0, 1.114, 0.09], span: [150, 110] };
    case "SPD":
    case "HDG":
      return { eye: [-0.03, 1.33, 0.72], at: [-0.07, 1.118, 0.095], span: [150, 110] };
    case "SIGNS":
      return { eye: [0.05, 1.15, 1.05], at: [0.045, 1.775, 0.38], span: [170, 130] };
    case "MASK":
      return { eye: [0.95, 1.5, 1.25], at: [1.2, 0.9, 1.68], span: [560, 460] };
    case "PA":
      return { eye: [0.2, 1.3, 1.0], at: [0.215, 0.6, 0.685], span: [170, 130] };
    case "VHF":
      return side === "L" ? { eye: [-0.2, 1.3, 0.96], at: [-0.215, 0.6, 0.65], span: [170, 130] } : { eye: [0.17, 1.3, 0.96], at: [0.17, 0.6, 0.65], span: [170, 130] };
    case "ASKID":
      return { eye: [0.3, 1.24, 0.62], at: [0.255, 0.965, -0.025], span: [170, 130] };
    case "PEDALS":
    case "PRESS":
      return { eye: [0.6, 0.95, 0.66], at: [0.65, 0.24, 0.15], span: [620, 420] };
    case "PARK":
      return { eye: [-0.1, 1.3, 1.25], at: [-0.17, 0.62, 0.92], span: [200, 160] };
    case "SEAT":
      return { eye: [0.5, 1.5, 0.95], at: [-0.6, 1.0, 0.9], span: [1200, 1000] };
    default:
      return null;
  }
}

function a320Spot(control: FlowControl, side: "L" | "R" | null, c: Worked): Spot | null {
  switch (control) {
    case "STICK":
      return { frame: grip(A320_SIDE, c, GRIP), size: [58, 80], face: [0, 0, 20] };
    case "AP_OFF":
      return { frame: grip(A320_SIDE, c, TAKEOVER), size: [16, 16], face: [0, 0, 0] };
    case "SPEEDBRAKE": {
      const { speedbrake } = a320Levers.at({ thrust: 0, flaps: 0, gearDown: true, speedbrake: c.speedbrake });
      return { frame: framed([-0.0868, 0.405, 0.537 + speedbrake], [0, 0.166, -0.986], [0, 0.986, 0.166]), size: [34, 34], face: [0, 0, 14] };
    }
    case "FD":
      return {
        frame: side === "L" ? on("efisL", -272.9, 843.7) : on("efisR", 250.6, 843.7), size: [16, 12], face: [0, 0, 5],
        box: [[-7.8, 7.8], [-5.7, 5.7], [1.2, 5.2]], move: press(2.2),
      };
    case "ATHR":
      return { frame: on("fcu", -11.1, 847.7), size: [15, 15], face: [0, 0, 5], box: [[-7.4, 7.4], [-7.4, 7.4], [1.3, 5.2]], move: press(2.2) };
    case "SPD":
      return { frame: on("fcu", -101.5, 872.7), size: [19, 19], face: [0, 0, 17], box: [[-9.6, 9.6], [-9.6, 9.6], [2.8, 17]], move: pull(6) };
    case "HDG":
      return { frame: on("fcu", -56.3, 872.7), size: [19, 19], face: [0, 0, 17], box: [[-9.4, 9.4], [-9.4, 9.4], [2.8, 17]], move: pull(6) };
    case "SIGNS":
      return { frame: on("lights", 27.5, 897.9), size: [12, 20], face: [0, 0, 14], box: [[-3.2, 3.2], [-2, 8.5], [1.3, 16.5]], move: thrown(26, 0, [0, 0, 1.4], 0) };
    case "MASK":
      return { frame: framed([1.105, 0.72, 1.6], [0, 0, -1], [0, 1, 0]), size: [90, 90], face: [-10, 0, 8] };
    case "PA":
      return { frame: on("acpR", 235, -299.1), size: [14, 10], face: [0, 0, 3], box: [[-7, 7], [-4.9, 4.9], [-0.2, 3.2]], move: press(1.6) };
    case "VHF":
      return { frame: side === "L" ? on("acpL", -240, -280.6) : on("acpR", 132.7, -280.6), size: [12, 12], face: [0, 0, 10], box: [[-5.4, 5.4], [-5.4, 5.4], [0.8, 10]], move: press(2.5) };
    case "ASKID":
      return { frame: on("main", 214, 744), size: [14, 22], face: [0, 0, 14], box: [[-3.2, 3.2], [-2, 8.5], [1.3, 16.5]], move: thrown(0, 52, [0, 0, 1.4], 1) };
    case "PRESS":
      return { frame: on("main", 217.3, 553.3), size: [60, 60], face: [0, 0, 2] };
    case "PEDALS":
      return { frame: framed([0.568, -0.0105, 0.2365], ...PLATE), size: [440, 150], face: [0, 75, 12], box: PEDAL_BOX, move: toes };
    case "PARK":
      return {
        frame: on("aft", 15.1, -702.7), size: [26, 56], face: [0, 0, 24],
        box: [[-9, 24.6], [-29.6, 29.6], [11.5, 24.8]], move: (k) => ({ turn: { axis: "out", deg: -90 * k, about: [0, 0, 0] } }),
      };
    case "SEAT":
      return { frame: framed([-0.55, 0.85, 1.0], ...UPRIGHT), size: [420, 420], face: [0, 0, 0] };
    default:
      return null;
  }
}

function a320Shot(control: FlowControl, side: "L" | "R" | null): Shot | null {
  switch (control) {
    case "STICK":
    case "AP_OFF":
      return { eye: [0.6, 1.28, 1.02], at: [1.0, 0.87, 0.62], span: [330, 270] };
    case "SPEEDBRAKE":
      return { eye: [-0.06, 1.06, 0.98], at: [-0.085, 0.41, 0.565], span: [200, 170] };
    case "FD":
      return side === "L" ? { eye: [-0.26, 1.2, 0.66], at: [-0.268, 0.945, 0.08], span: [170, 120] } : { eye: [0.25, 1.2, 0.66], at: [0.246, 0.945, 0.08], span: [170, 120] };
    case "ATHR":
      return { eye: [0.05, 1.17, 0.64], at: [-0.01, 0.945, 0.079], span: [150, 110] };
    case "SPD":
    case "HDG":
      return { eye: [-0.04, 1.17, 0.64], at: [-0.08, 0.95, 0.079], span: [150, 110] };
    case "SIGNS":
      return { eye: [0.04, 1.0, 0.95], at: [0.035, 1.6, 0.373], span: [160, 120] };
    case "MASK":
      return { eye: [0.8, 1.3, 1.3], at: [1.03, 0.73, 1.7], span: [560, 460] };
    case "PA":
      return { eye: [0.22, 1.05, 0.82], at: [0.222, 0.395, 0.365], span: [170, 130] };
    case "VHF":
      return side === "L" ? { eye: [-0.2, 1.05, 0.8], at: [-0.222, 0.395, 0.345], span: [180, 130] } : { eye: [0.185, 1.05, 0.8], at: [0.19, 0.395, 0.355], span: [180, 130] };
    case "ASKID":
      return { eye: [0.25, 1.0, 0.62], at: [0.205, 0.745, -0.04], span: [170, 130] };
    case "PRESS":
      return { eye: [0.25, 0.86, 0.62], at: [0.217, 0.555, -0.03], span: [130, 110] };
    case "PEDALS":
      return { eye: [0.5, 0.78, 0.66], at: [0.565, 0.08, 0.15], span: [620, 420] };
    case "PARK":
      return { eye: [0.05, 1.1, 1.0], at: [0.02, 0.372, 0.7], span: [180, 140] };
    case "SEAT":
      return { eye: [0.5, 1.33, 0.95], at: [-0.55, 0.85, 0.9], span: [1200, 1000] };
    default:
      return null;
  }
}

const EFATO = { LEVERS: "LEVER", FLAPS: "FLAPS", GEAR: "GEAR", AP: "AP", ALT: "ALT" } as const;
const known = (control: FlowControl) => (control in EFATO ? EFATO[control as keyof typeof EFATO] : null);

// Where the control is now, with the levers and the stick where they are.
export function spotOf(aircraft: GameAircraft, control: FlowControl, actor: CardActor, c: Worked): Spot | null {
  const theirs = known(control);
  if (theirs) return PLACES[aircraft].spot(theirs, null, { gear: c.gear, flaps: c.flaps, levers: [c.thrust, c.thrust] });
  return (aircraft === "A350" ? a350Spot : a320Spot)(control, sideOf(actor), c);
}

// Each piece where it stands at rest: what is cut out of the deck.
const REST: Worked = { thrust: 0, flaps: 0, gear: 1, speedbrake: 0, roll: 0, pull: 0, signs: 0, askid: 1, park: 0, pedals: 0 };
export function pieceSpots(aircraft: GameAircraft): [Piece, Spot][] {
  return PIECES.flatMap((id): [Piece, Spot][] => {
    // The A350 has one FD pushbutton for both sides.
    if (id === "FD1" && aircraft === "A350") return [];
    const spot = spotOf(aircraft, id === "FD1" || id === "FD2" ? "FD" : id, id === "FD1" || id === "VHF" ? "PM" : "PF", REST);
    return spot?.box ? [[id, spot]] : [];
  });
}

// A display is looked at square on, from where it fills the view.
function facing(aircraft: GameAircraft, face: number): Shot {
  const at = DECKS[aircraft].faces[face].clone().multiply(new Matrix4().makeTranslation(SIDE / 2, SIDE / 2, 0));
  const { elements: e } = at;
  const len = (i: number) => Math.hypot(e[i], e[i + 1], e[i + 2]);
  // Out of it, toward the crew: across it by down it, turned about.
  const [x, y] = [[e[0], e[1], e[2]], [e[4], e[5], e[6]]];
  const n = [y[1] * x[2] - y[2] * x[1], y[2] * x[0] - y[0] * x[2], y[0] * x[1] - y[1] * x[0]].map((v) => v / (len(0) * len(4)));
  const away = 0.46;
  const mm = SIDE * 1000 * 1.06;
  return {
    eye: [e[12] + n[0] * away, e[13] + n[1] * away, e[14] + n[2] * away],
    at: [e[12], e[13], e[14]],
    span: [len(0) * mm, len(4) * mm],
  };
}

// The thrust levers' way, from TOGA back to reverse, is longer than the view
// is tall over the card: the eye goes most of the way with them.
function levers(aircraft: GameAircraft, c?: Worked): Shot {
  const shot = PLACES[aircraft].shot("LEVER", null);
  if (!c) return shot;
  const z = spotOf(aircraft, "LEVERS", "PF", c)!.frame.elements[14];
  const by = (z - shot.at[2]) * 0.75;
  return { ...shot, eye: [shot.eye[0], shot.eye[1], shot.eye[2] + by], at: [shot.at[0], shot.at[1], shot.at[2] + by] };
}

// Null for ahead: from the pilot's seat.
export function shotOf(aircraft: GameAircraft, control: FlowControl, actor: CardActor, c?: Worked): Shot | null {
  if (control === "PFD") return facing(aircraft, 3);
  if (control === "ND") return facing(aircraft, 2);
  const theirs = known(control);
  if (control === "LEVERS") return levers(aircraft, c);
  if (theirs) return PLACES[aircraft].shot(theirs, null);
  return (aircraft === "A350" ? a350Shot : a320Shot)(control, sideOf(actor));
}
