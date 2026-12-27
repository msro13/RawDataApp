// Where the A320's flight deck is looked at from, where its displays are,
// and how far its levers travel. Metres in the model's frame. Pure.
import { Matrix4, Vector3 } from "three";

import data from "./a320.data.json";
import { DU_GLASS } from "./a320Panels";
import { type Aim, type Station, stations } from "./a350Layout";
import type { Readings } from "./instruments";

// The A350's stations (a350Layout.ts), with the A320's glareshield brought
// to theirs: the same eye and the same angle over it from the seat. The
// A320's cockpit is narrower, so the seats are further in.
const DOWN = 0.17, AFT = 0.02;
const at = (view: Station, x: number): Aim => {
  const { eye: [, y, z], yaw, pitch } = stations[view];
  return { eye: [x, y - DOWN, z + AFT], yaw, pitch };
};
const SEAT = 0.555; // abreast of the pilots' own displays
export const a320Stations: Record<Station, Aim> = {
  Flight: at("Flight", SEAT),
  Captain: at("Captain", -0.62),
  Deck: at("Deck", 0),
  Overhead: at("Overhead", 0),
  Pedestal: at("Pedestal", 0),
  Right: at("Right", SEAT),
  Stowage: at("Stowage", 0.835),
  Left: at("Left", -0.53),
};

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
  at(d: Pick<Readings, "thrust" | "flaps" | "speedbrake" | "gearDown" | "gearLever">) {
    const deg = d.thrust >= 0 ? 22.5 - 45 * d.thrust : 22.5 - 20 * d.thrust;
    return {
      thrust: (deg * Math.PI) / 180,
      speedbrake: 0.06 * Math.max(0, d.speedbrake),
      flapsMm: 16 * d.flaps,
      gearMm: 38 * (d.gearLever ?? (d.gearDown ? 1 : 0)),
    };
  },
};
