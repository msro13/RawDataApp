// The two flight decks the 3D cockpit shows, as CockpitCanvas needs them:
// their views, the lens, where the live displays lie, and the model, which
// is loaded only when it is looked at.
import type { Matrix4, Scene } from "three";

import type { OutsideWeather } from "../outside/scene";
import { A320_VIEWS, a320Faces, a320Focal, type A320Frame, a320Look, a320Station, type A320View, hiddenShare, type Seat } from "./a320Layout";
import { type FlightFrame, stationFocal, stationLook, stations, type Station, views } from "./a350Layout";
import { a350Faces, flightGlass, SIDE } from "./glassProjection";
import type { Readings } from "./instruments";
import type { Look } from "./look";

export type Aircraft3D = "A320" | "A350";
export type Framing = FlightFrame & Partial<Pick<A320Frame, "seat">>;
type Eye = readonly [number, number, number];
export type DeckModel = { cabin: Scene; show(d: Readings): void; dispose(): void };

export type Deck = {
  views: readonly string[]; // the first is the one it opens on
  ahead: readonly string[]; // those that look ahead: a double tap goes back to the last
  eye(view: string): Eye;
  look(view: string, frame: Framing): Look;
  focal(view: string, w: number, h: number, zoom: number, frame: Framing): number;
  // Where each of the glass's displays lies (A320Glass, A350Glass), and the
  // share of them hidden from an eye above.
  planes(view: string, frame: Framing): Matrix4[];
  hidden(eye: { y: number; z: number }, view: string): number;
  load(weather: OutsideWeather): Promise<DeckModel>;
};

const a350: Deck = {
  views,
  ahead: ["Flight"],
  eye: (v) => stations[v as Station].eye,
  look: (v, frame) => stationLook(v as Station, frame),
  focal: (v, w, h, zoom, frame) => stationFocal(v as Station, w, h, zoom, frame),
  planes: (v, frame) => (v === "Flight" ? [a350Faces[0], flightGlass(frame, stations.Flight.eye)] : a350Faces),
  hidden: () => 0,
  load: async (weather) => (await import("./a350")).a350Interior(weather),
};

function a320(seat: Seat): Deck {
  const faces = a320Faces(SIDE);
  return {
    views: A320_VIEWS,
    ahead: ["Cockpit", "Flight"],
    eye: (v) => a320Station(v as A320View, seat).eye,
    look: (v, frame) => a320Look(v as A320View, seat, frame as A320Frame),
    focal: (v, w, h, zoom, frame) => a320Focal(v as A320View, w, h, zoom, frame as A320Frame),
    planes: (v, frame) => (v === "Flight" ? [flightGlass(frame, a320Station("Flight", seat).eye)] : faces),
    hidden: (eye, v) => (v === "Flight" ? 0 : hiddenShare(eye)),
    load: async (weather) => (await import("./a320")).a320Interior(weather),
  };
}

export const deckOf = (aircraft: Aircraft3D, seat: Seat): Deck => (aircraft === "A350" ? a350 : a320(seat));
