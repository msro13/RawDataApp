// The Airbus sidestick, its boot and the nosewheel's tiller, on both
// flight decks' side consoles (sides.ts, a320Shell.ts). Millimetres in the
// hardware's frame: x outboard, y aft, z up.
import { CatmullRomCurve3, TubeGeometry, Vector3 } from "three";

import type { Hardware, Point } from "./sideGeometry";

type XYZ = [number, number, number];
const half = Math.PI / 2;
const light = 0x9aafbf,
  trim = 0x405669,
  shade = 0x293d50,
  black = 0x111921,
  grip = 0x202935,
  rubber = 0x33404e,
  silver = 0xbfced5;

export function stickParts({ at, loft, rounded, block, disc, spindle, append }: Hardware, legend: () => void) {
  function tube(points: XYZ[], r: number, color: number, closed = false) {
    const curve = new CatmullRomCurve3(
      points.map((p) => new Vector3(...p)),
      closed,
    );
    append(new TubeGeometry(curve, Math.max(12, points.length * 4), r, 10, closed), color);
  }
  function bolt(x: number, y: number, z: number) {
    disc(x, y, z, 3.8, 1.3, trim);
    disc(x, y, z + 1, 3, 1.3, light);
    block(x, y, z + 2.25, 4.7, 0.8, 0.3, 0.3, shade);
  }
  function corners(x: number, y: number, z: number, w: number, d: number) {
    for (const i of [-1, 1]) for (const j of [-1, 1]) bolt(x + (i * w) / 2, y + (j * d) / 2, z);
  }
  function sidestick() {
    // Layered bellows with deep valleys under the metal pivot flange.
    block(0, 0, 0, 158, 177, 6, 21, shade);
    for (let i = 0; i < 5; i++) {
      const w = 154 - 16 * i,
        z = 5 + 12 * i;
      loft(
        0,
        0,
        [
          [z, rounded(w - 10, w + 5, 18)],
          [z + 2, rounded(w, w + 15, 18)],
          [z + 5, rounded(w, w + 15, 18)],
          [z + 12, rounded(w - 29, w - 14, 16)],
        ],
        i % 2 ? 0x394756 : 0x435361,
      );
    }
    block(0, 0, 64, 76, 85, 6, 12, black);
    corners(0, 0, 70, 58, 66);
    disc(0, 0, 70, 30, 4, silver);
    disc(0, 0, 74, 27, 4, black);
  }
  // Build the grip about its universal joint, once. Updating the flight
  // controls then only requires rotating this child of the console.
  function gripGeometry() {
    at(0, 0, -67, "Z", 0, () => {
      // The stalk curves forward, flares toward the thumb and rolls inward.
      const rib = (w: number, d: number, r: number, x: number, y: number): Point[] =>
        rounded(w, d, r).map(([u, v]) => [x + u, y + v]);
      loft(
        0,
        0,
        [
          [65, rib(46, 45, 16, 0, 0)],
          [79, rib(40, 42, 15, 0, 0)],
          [112, rib(34, 40, 14, 0, -6)],
          [144, rib(36, 43, 15, -2, -18)],
          [157, rib(53, 50, 16, -7, -24)],
          [179, rib(61, 56, 17, -10, -29)],
          [202, rib(57, 49, 15, -9, -30)],
          [209, rib(45, 40, 13, -8, -30)],
        ],
        grip,
      );
      block(-1, -51, 132, 22, 17, 36, 7, black);
      at(-25, -8, 173, "Z", 0.58, () =>
        at(0, 0, 0, "X", -half, () => {
          disc(0, 0, 0, 15, 5, black);
          disc(0, 0, 5, 12, 2, silver);
          disc(0, 0, 7, 10, 6, 0xe22529);
        }),
      );
      at(5, -7, 188, "X", -1.19, () => {
        disc(0, 0, 0, 13, 6, black);
        disc(0, 0, 6, 10, 3, rubber);
      });
      tube(
        [
          [13, 17, 72],
          [13, 10, 108],
          [12, 3, 135],
          [19, -1, 162],
          [20, -14, 183],
        ],
        1.3,
        0x546273,
      );
    });
  }
  function tiller() {
    disc(0, 0, 0, 71, 3, trim);
    disc(0, 0, 3, 66, 4, shade);
    for (let i = -6; i <= 6; i++) at(0, 0, 7, "Z", i * 0.2, () => block(0, 58, 0, 1.7, i % 3 ? 6 : 11, 1, 0.4, silver));
    spindle(
      0,
      0,
      7,
      [
        [0, 42],
        [12, 38],
        [23, 28],
        [28, 49],
        [37, 47],
        [42, 34],
      ],
      grip,
    );
    disc(0, 0, 49, 24, 5, black);
    legend();
    tube(
      [
        [-32, 0, 34],
        [-65, -7, 45],
        [-78, -42, 58],
        [-46, -70, 62],
        [0, -78, 62],
        [46, -70, 62],
        [78, -42, 58],
        [65, -7, 45],
        [32, 0, 34],
      ],
      13,
      grip,
    );
  }
  return { tube, bolt, corners, sidestick, gripGeometry, tiller };
}
