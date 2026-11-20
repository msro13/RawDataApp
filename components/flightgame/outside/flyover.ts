// The windshield drawn by Apple Maps (modules/apple-flyover; decided 20 Nov
// 2026, the user: a test of the scenery with the native Apple Maps,
// satellite and 3D on, at London Heathrow 27L, inside the game's
// windshield). The game's runway (sim/world/ils.ts, defaultILS) is laid
// onto Heathrow's 27L, and the aircraft's pose (scene.ts, OutsidePose)
// turned into MapKit's camera: a point on the ground looked at from a
// distance, pitched from straight down, along a heading.
//
// The line of sight is the game's own windshield's, LOOK_DOWN_DEG below
// the nose (scene.ts). MapKit pitches no further than it allows; when it
// limits the pitch it keeps the point and the distance, which would lift the
// eye. So the camera is asked no flatter than the pitch MapKit last allowed
// (maxPitchDeg; nextPitchCap), and the eye stays at the aircraft's. All of it
// here in JavaScript, so it can be tuned by an over-the-air update; the
// native view only applies it. Pure; tested in
// components/__tests__/flyover.test.ts.
import { defaultILS, type RunwayILS } from "@/sim/world/ils";

import { eyeHeightM, LOOK_DOWN_DEG, type OutsidePose } from "./scene";
import { sillOutline, type Sill } from "./sill";

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
export const EARTH_M = 6_371_000;

export type LatLon = { latitude: number; longitude: number };
export type FlyoverRunway = LatLon & { name: string; elevationFt: number; courseDeg: number };

// The true course from one point to another (degrees), on a flat earth
// round the first (good for a few kilometres).
export function courseDeg(from: LatLon, to: LatLon): number {
  const n = (to.latitude - from.latitude) * D2R * EARTH_M;
  const e = (to.longitude - from.longitude) * D2R * EARTH_M * Math.cos(from.latitude * D2R);
  return (Math.atan2(e, n) * R2D + 360) % 360;
}

// London Heathrow's southern runway, 09R/27L, from OurAirports'
// runways.csv (20 Nov 2026): 27L's end at the east, its threshold (no
// displaced threshold), 77 ft; 09R's end at the west; 12,001 × 164 ft. 27L's
// course is from its threshold to the far end: 269.7° true.
const EGLL_09R_END: LatLon = { latitude: 51.46478, longitude: -0.486808 };
const EGLL_27L_THRESHOLD: LatLon = { latitude: 51.464957, longitude: -0.434048 };
export const HEATHROW_27L: FlyoverRunway = {
  name: "EGLL 27L",
  ...EGLL_27L_THRESHOLD,
  elevationFt: 77,
  courseDeg: courseDeg(EGLL_27L_THRESHOLD, EGLL_09R_END),
};

// A camera looking at a point on the ground from `distance` metres, pitched
// `pitch` degrees from straight down, along `heading` (degrees true); the
// bank turns the picture (the native view's FlyoverCamera).
export type FlyoverCamera = {
  latitude: number;
  longitude: number;
  distance: number;
  pitch: number;
  heading: number;
  bank: number;
};

// The pilots' eyes never lower than this (m), on the runway too.
export const MIN_EYE_M = 2;

// MapKit's camera for the aircraft's pose: the eye where the pilots' are,
// over the point on 27L's approach that matches the game's, looking along
// the heading LOOK_DOWN_DEG below the nose, or as flat as maxPitchDeg
// allows.
export function flyoverCamera(
  pose: OutsidePose,
  maxPitchDeg = 89,
  runway: FlyoverRunway = HEATHROW_27L,
  ils: RunwayILS = defaultILS
): FlyoverCamera {
  // The game's frame (north, east from its threshold) turned onto 27L's.
  const turn = runway.courseDeg - ils.runwayCourseRad * R2D;
  const t = turn * D2R;
  const dn = pose.northM - ils.thresholdX_m;
  const de = pose.eastM - ils.thresholdY_m;
  const n = dn * Math.cos(t) - de * Math.sin(t);
  const e = dn * Math.sin(t) + de * Math.cos(t);
  const heading = (((pose.headingDeg + turn) % 360) + 360) % 360;
  const eye = Math.max(MIN_EYE_M, eyeHeightM(pose));
  const down = Math.min(89, Math.max(90 - Math.min(89, maxPitchDeg), LOOK_DOWN_DEG - pose.pitchDeg));
  const ahead = eye / Math.tan(down * D2R);
  const h = heading * D2R;
  const cn = n + ahead * Math.cos(h);
  const ce = e + ahead * Math.sin(h);
  return {
    latitude: runway.latitude + (cn / EARTH_M) * R2D,
    longitude: runway.longitude + (ce / (EARTH_M * Math.cos(runway.latitude * D2R))) * R2D,
    distance: eye / Math.sin(down * D2R),
    pitch: 90 - down,
    heading,
    bank: pose.bankDeg,
  };
}

// MapKit's pitch limit as found so far, after asking for `asked` and being
// given `used`: lowered to what it gave when it gave less, else kept (or
// raised to what it gave in full). The screen asks for a little more now
// and then (MapKit allows more nearer the ground).
export const PITCH_CAP_START = 75;
export const nextPitchCap = (cap: number, asked: number, used: number): number =>
  used < asked - 0.3 ? used : Math.max(cap, Math.min(89, asked));

// The map's frame in a view w × h before the bank turns it (x, y, width,
// height, then the point it turns about): a margin round the view, so a bank
// of up to about 20° leaves no corner bare, turning about the view's middle.
export function flyoverFrame(w: number, h: number): number[] {
  const m = Math.round(0.15 * Math.max(w, h));
  return [-m, -m, w + 2 * m, h + 2 * m, w / 2, h / 2];
}

// The windshield's outline for the map (x and y in turn): the view's top,
// down its right side to the glareshield's edge, along the edge to the
// left. None (the whole view) without a sill.
export function flyoverOutline(w: number, h: number, sill?: Sill): number[] {
  if (!sill) return [];
  const edge = sillOutline(w, sill);
  const pts: [number, number][] = [[0, 0], [w, 0], ...edge.slice().reverse()];
  return pts.flatMap(([x, y]) => [Math.round(x * 10) / 10, Math.round(Math.min(h, Math.max(0, y)) * 10) / 10]);
}
