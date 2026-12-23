// Where the A320's flight deck is looked at from, what the lens takes in,
// and how far its levers travel. Metres in the model's frame. Pure.
import { Matrix4, Vector3 } from "three";

import data from "./a320.data.json";
import { DU_GLASS } from "./a320Panels";
import { flightFrame, type FlightFrame, type FlightInsets } from "./a350Layout";
import type { Readings } from "./instruments";
import type { Look } from "./look";

// The pilots' eyes, over each seat; the side of the glareshield just clear
// of the display units' tops, as on the aircraft.
const EYE = { x: 0.53, y: 1.2, z: 0.65 };
export type Seat = 1 | 2; // the captain's, the first officer's
export const eyeAt = (seat: Seat) => [seat === 1 ? -EYE.x : EYE.x, EYE.y, EYE.z] as const;

export const A320_VIEWS = ["Cockpit", "Flight", "Panel", "Deck", "FCU", "Pedestal", "Overhead", "Side"] as const;
export type A320View = (typeof A320_VIEWS)[number];

type Aim = { eye: readonly [number, number, number]; yaw: number; pitch: number };
export function a320Station(view: A320View, seat: Seat): Aim {
  const s = seat === 1 ? -1 : 1;
  return {
    Cockpit: { eye: eyeAt(seat), yaw: 0, pitch: -20 },
    Flight: { eye: eyeAt(seat), yaw: 0, pitch: -20 },
    // Both pilots' own displays, square on.
    Panel: { eye: [s * 0.462, 1.02, 0.44], yaw: 0, pitch: -27 },
    Deck: { eye: [0, 1.24, 1.12], yaw: 0, pitch: -19 },
    FCU: { eye: [0, 1.06, 0.5], yaw: 0, pitch: -16 },
    Pedestal: { eye: [0, 1.12, 0.5], yaw: 0, pitch: -68 },
    Overhead: { eye: [0, 0.741, 0.836], yaw: 0, pitch: 70 },
    Side: { eye: eyeAt(seat), yaw: s * 62, pitch: -46 },
  }[view] as Aim;
}

// How much of the deck a view takes in, degrees across and down.
const FIELD: Record<Exclude<A320View, "Cockpit" | "Flight">, [number, number]> = {
  Panel: [40, 26], Deck: [76, 56], FCU: [40, 14], Pedestal: [40, 56], Overhead: [38, 48], Side: [52, 50],
};
const across = (deg: number) => 2 * Math.tan((deg * Math.PI) / 360);

// Two views look ahead. In Cockpit everything is where the aircraft has it,
// the lens taking in from the runway to the display units; on a phone they
// are then small, so Flight brings the pilot's pair forward (A320Glass).
const PANEL_FOOT = 38.6; // the display units' foot, degrees below the eyes' level
export type A320Frame = FlightFrame & { seat: { focal: number; pitch: number } };
export function a320Frame(w: number, h: number, insets: FlightInsets): A320Frame {
  // The horizon a little under the top bar; the units' foot over the
  // thumbs' controls in portrait, at the screen's foot in landscape.
  const floor = (h > w ? insets.controlsTop : h - insets.bottom) - 8;
  const roof = insets.top + (floor - insets.top) * 0.13;
  const t = (deg: number) => Math.tan((deg * Math.PI) / 180);
  const lens = (p: number) => (floor - roof) / (t(PANEL_FOOT - p) + t(p));
  let lo = 0, hi = PANEL_FOOT; // how far the eyes look down to put both there
  for (let i = 0; i < 40; i++) {
    const p = (lo + hi) / 2;
    if (h / 2 - lens(p) * t(p) > roof) lo = p;
    else hi = p;
  }
  return { ...flightFrame(w, h, insets), seat: { focal: lens(lo), pitch: -lo } };
}

export function a320Look(view: A320View, seat: Seat, frame?: A320Frame): Look {
  const { yaw, pitch } = a320Station(view, seat);
  return { yaw, pitch: view === "Flight" && frame ? frame.pitch : view === "Cockpit" && frame ? frame.seat.pitch : pitch, zoom: 1 };
}

export function a320Focal(view: A320View, w: number, h: number, zoom: number, frame?: A320Frame) {
  if (view === "Flight" || view === "Cockpit") {
    const focal = view === "Flight" ? frame?.focal : frame?.seat.focal;
    return (frame && focal ? (focal * h) / frame.h : h * 1.12) * zoom;
  }
  const [x, y] = FIELD[view];
  return Math.min(w / across(x), h / across(y)) * zoom;
}

// The pilots' four display units on the main panel, from CSS pixels (SIDE
// square, down from the top left) to the cockpit: PFD and ND outboard to
// inboard, the captain's then the first officer's.
const { u, v, n, d, holes } = data.panels.main;
const [U, V, N] = [u, v, n].map((a) => new Vector3(...(a as [number, number, number])));
const UNIT_HOLES = [6, 7, 8, 9]; // in the main panel's cutouts, as a320Panels.ts lists them
export function a320Faces(side: number): Matrix4[] {
  const fitted = holes.filter(([, , w, h]) => w > 5 || h > 5);
  const px = DU_GLASS / side;
  return UNIT_HOLES.map((i) => {
    const [x, y] = fitted[i];
    const at = new Vector3()
      .addScaledVector(U, x - DU_GLASS / 2)
      .addScaledVector(V, y + DU_GLASS / 2)
      .addScaledVector(N, d + 0.4)
      .multiplyScalar(0.001);
    return new Matrix4()
      .makeBasis(U.clone().multiplyScalar(px / 1000), V.clone().multiplyScalar(-px / 1000), N.clone().multiplyScalar(0.001))
      .setPosition(at);
  });
}

// The displays are laid over the picture of the deck, so what the
// glareshield hides of them from an eye above it is cut off: the share of
// a display's height from its top.
const VISOR = { y: 0.917, z: 0.089 }; // the glareshield panels' foot
export function hiddenShare(eye: { y: number; z: number }): number {
  const dy = VISOR.y - eye.y, dz = VISOR.z - eye.z;
  const t = (d / 1000 - (N.y * eye.y + N.z * eye.z)) / (N.y * dy + N.z * dz);
  if (!(t > 1)) return 0;
  const cut = V.y * (eye.y + t * dy) + V.z * (eye.z + t * dz);
  const top = (holes.filter(([, , w, h]) => w > 5 || h > 5)[UNIT_HOLES[0]][1] + DU_GLASS / 2) / 1000;
  return Math.max(0, Math.min(1, (top - cut) / (DU_GLASS / 1000)));
}

// The levers. The thrust levers turn about their shaft, idle leaning aft
// and TOGA as far forward, the reversers further aft; the others slide.
export const a320Levers = {
  pivot: { y: 0.391, z: 0.329 },
  radius: 0.0975, // the quadrant's face
  at(d: Pick<Readings, "thrust" | "flaps" | "speedbrake" | "gearDown">) {
    const deg = d.thrust >= 0 ? 22.5 - 45 * d.thrust : 22.5 - 20 * d.thrust;
    return {
      thrust: (deg * Math.PI) / 180,
      speedbrake: 0.06 * Math.max(0, d.speedbrake),
      flapsMm: 16 * d.flaps,
      gearMm: d.gearDown ? 38 : 0,
    };
  },
};
