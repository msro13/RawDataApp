// The two flight decks the 3D cockpit shows, as CockpitCanvas needs them:
// where the pilots' eyes are, where the live displays lie, and the model,
// which is loaded only when it is looked at. Both have the same stations
// and open on the first officer's, looking ahead over the glareshield.
import type { Group, Matrix4, Scene } from "three";

import type { OutsideWeather } from "../outside/scene";
import { a320Faces, a320Stations, hiddenShare } from "./a320Layout";
import { type Aim, type Station, stations } from "./a350Layout";
import { a350Faces, SIDE } from "./glassProjection";
import type { Readings } from "./instruments";

export type Aircraft3D = "A320" | "A350";
// `thrust`: the two thrust levers, which show() moves as one.
export type DeckModel = { cabin: Scene; thrust: Group; show(d: Readings): void; dispose(): void };

export type Deck = {
  stations: Record<Station, Aim>;
  // The live displays' places on the panel: PFD and ND outboard to
  // inboard, the captain's then the first officer's.
  faces: readonly Matrix4[];
  // The share of them the glareshield hides from an eye above it.
  hidden(eye: { y: number; z: number }): number;
  load(weather: OutsideWeather): Promise<DeckModel>;
};

export const DECKS: Record<Aircraft3D, Deck> = {
  A350: {
    stations,
    faces: a350Faces,
    hidden: () => 0,
    load: async (weather) => (await import("./a350")).a350Interior(weather),
  },
  A320: {
    stations: a320Stations,
    faces: a320Faces(SIDE),
    hidden: hiddenShare,
    load: async (weather) => (await import("./a320")).a320Interior(weather),
  },
};
