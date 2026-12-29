import {
  type BufferGeometry,
  ExtrudeGeometry,
  type Material,
  Mesh,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Shape,
  type Texture,
} from "three";
import type { Finishes } from "./finishes";
import type { Readings } from "./instruments";
import { hardware, type Point, type XYZ } from "./sideGeometry";
import { FOLD_LEANS, stickParts } from "./stick";

type Point3 = readonly [number, number, number];
const half = Math.PI / 2;
const panel = 0x7890a3,
  light = 0x9aafbf,
  lining = 0x748b9e,
  trim = 0x405669,
  shade = 0x293d50,
  seal = 0x192630,
  black = 0x111921,
  grip = 0x202935,
  silver = 0xbfced5,
  white = 0xe6eced;

// Mount both consoles in the deck's frame, by default the A350's (the
// A320's stand further in and lower, a320Shell.ts). Mirror the hardware
// but keep the legends readable on the captain's side. The sidestick is of
// the deck's `finishes`, or as plain as the console without them.
export const A350_SIDE: Point3 = [0.765, 1.5, 0.911];
export function cockpitSide(sign: number, map: Texture, [x0, y0, z0] = A350_SIDE, finishes?: Finishes) {
  const tools = hardware();
  const { at, block, disc, axle, spindle, append, decal, geometry, finished } = tools;
  function tag(id: number, x: number, y: number, z: number, w: number, h: number) {
    decal(
      x,
      y,
      z,
      w,
      h,
      [(122 + 360 * (id % 2)) / 1024, (658 + 44 * Math.floor(id / 2)) / 1024, 348 / 1024, 36 / 1024],
      sign < 0,
    );
  }
  const { tube, bolt, corners, sidestick, fold, gripGeometry, gripFittings, tiller } = stickParts(tools, () => tag(9, 0, 0, 54.3, 40, 7));
  function knob(x: number, y: number, z: number, r: number) {
    disc(x, y, z, r + 4, 2, shade);
    disc(x, y, z + 2, r + 1, 3, silver);
    spindle(
      x,
      y,
      z + 5,
      [
        [0, r],
        [12, r],
        [15, r - 2],
      ],
      white,
    );
    block(x, y - r * 0.47, z + 20, 2, r * 0.83, 0.6, 0.5, seal);
  }
  // The inward facing sidewall. In this frame u runs aft, v down.
  function wall(x: number, y: number, z: number, build: () => void) {
    at(x, y, z, "Z", half, () => at(0, 0, 0, "X", -half, build));
  }
  function windows() {
    // Continue the glazed frame to the rear bulkhead and bridge the sill.
    block(671, 302, -1500, 110, 1420, 988, 23, trim);
    block(681, 770, -545, 147, 536, 1309, 28, lining);
    block(559, 786, 295, 270, 520, 482, 24, lining);
    block(619, 160, -557, 105, 1140, 136, 12, lining);
    block(612, 95, -442, 122, 968, 23, 8, trim);
    // Stowed blind, guide rail and end caps.
    wall(459, 165, 345, () => {
      block(0, 0, 0, 588, 61, 13, 9, trim);
      block(0, 0, 13, 576, 53, 8, 7, panel);
      block(0, 11, 21, 531, 7, 2, 2, shade);
      block(0, 12, 23, 111, 12, 10, 5, trim);
      for (const x of [-266, 266]) bolt(x, 0, 21);
    });
    block(585, -145, -419, 45, 349, 3, 2, shade);
    for (let i = 0; i < 26; i++) block(585, -310 + i * 13, -416, 40, 4, 3, 1, lining);
    wall(548, -186, -482, () => {
      block(0, 0, 0, 350, 59, 5, 7, trim);
      block(0, 0, 5, 344, 53, 4, 5, lining);
      corners(0, 0, 9, 324, 33);
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 21; j++) block(-154 + 15 * j, -9 + 18 * i, 9, 10, 11, 2, 2, shade);
    });
    // A circular eyeball vent in the forward sidewall.
    wall(538, -374, -486, () => {
      disc(0, 0, 0, 39, 9, trim);
      disc(0, 0, 9, 34, 5, light);
      disc(0, 0, 14, 30, 4, seal);
      for (let j = -2; j <= 2; j++) block(0, 10 * j, 18, 2 * Math.sqrt(825 - 100 * j * j), 2, 3, 1, panel);
      block(0, 0, 21, 3, 55, 3, 1, panel);
    });
    // Sliding window release and latch hardware.
    wall(553, 110, -479, () => {
      block(0, 0, 0, 219, 66, 8, 8, trim);
      block(0, 0, 8, 211, 59, 4, 6, panel);
      corners(0, 0, 12, 192, 42);
      tag(13, -36, -13, 12.5, 73, 11);
      disc(63, 0, 12, 23, 11, shade);
      block(3, 6, 22, 146, 17, 19, 8, grip);
      block(65, 0, 24, 17, 20, 7, 5, 0xb7433e);
    });
    wall(553, 371, -482, () => {
      block(0, 0, 0, 222, 89, 6, 7, seal);
      block(0, 0, 6, 216, 83, 4, 5, trim);
      corners(0, 0, 10, 199, 66);
      tag(3, 39, -27, 10.5, 98, 11);
      tag(4, -58, -27, 10.5, 44, 10);
      disc(44, 5, 10, 29, 6, seal);
      disc(44, 5, 16, 24, 4, 0x2764a5);
      for (const [x, y] of [
        [34, 10],
        [54, 10],
        [44, -6],
      ])
        disc(x, y, 20, 3.8, 1, black);
      disc(-56, 5, 10, 20, 7, black);
      block(-56, 5, 17, 22, 9, 1, 2, silver);
      block(-56, 5, 18, 19, 6, 1, 1, seal);
    });
  }
  function storage() {
    block(449, 420, -1370, 351, 706, 770, 29, trim, 12);
    block(449, 420, -605, 352, 700, 70, 21, shade);
    // Recesses have open mouths and actual side walls. The two metal
    // collars sit proud of the tray and the larger bottle well sits flush.
    const wells = [
      [544, 165, 33],
      [542, 277, 49],
      [540, 396, 35],
      [452, 397, 35],
    ];
    const slab = new Shape();
    slab.moveTo(276, 82);
    slab.lineTo(617, 82);
    slab.lineTo(617, 475);
    slab.lineTo(276, 475);
    slab.closePath();
    for (const [x, y, r] of wells) {
      const hole = new Path();
      hole.absarc(x, y, r, 0, Math.PI * 2, true);
      slab.holes.push(hole);
      disc(x, y, -531, r + 1, 2, black);
      const rim: XYZ[] = Array.from({ length: 24 }, (_, i) => [
        x + r * Math.cos((i * Math.PI) / 12),
        y + r * Math.sin((i * Math.PI) / 12),
        -487,
      ]);
      tube(rim, r > 40 ? 3 : 5, r > 40 ? trim : silver, true);
    }
    at(0, 0, -570, "Z", 0, () =>
      append(
        new ExtrudeGeometry(slab, {
          depth: 80,
          bevelThickness: 3,
          bevelSize: 3,
          bevelSegments: 2,
          curveSegments: 12,
        }),
        panel,
      ),
    );
    // Document recess with a waisted retaining bridge.
    block(381, 220, -487, 186, 259, 4, 13, trim);
    block(381, 220, -483, 175, 245, 3, 11, seal);
    const bridge = new Shape();
    const profile: Point[] = [
      [295, 111],
      [466, 111],
      [466, 143],
      [422, 189],
      [422, 253],
      [466, 297],
      [466, 327],
      [295, 327],
      [295, 297],
      [340, 253],
      [340, 189],
      [295, 143],
    ];
    bridge.moveTo(...profile[0]);
    for (const [x, y] of profile.slice(1)) bridge.lineTo(x, y);
    bridge.closePath();
    at(0, 0, -480, "Z", 0, () =>
      append(new ExtrudeGeometry(bridge, { depth: 12, bevelSize: 3, bevelThickness: 3, bevelSegments: 3 }), lining),
    );
    at(381, 220, -464, "Z", half, () => tag(2, 0, 0, 0, 63, 14));
    // Finger pulls, hinge barrels and separate lids at the rear.
    for (const [x, y, w, d, id] of [
      [349, 554, 155, 355, 0],
      [523, 552, 180, 145, 1],
      [522, 680, 178, 101, 12],
    ]) {
      block(x, y, -570, w, d, 78, 12, shade);
      block(x, y, -495, w - 6, d - 6, 13, 10, panel, 5);
      block(x, y - d / 2 + 9, -482, 50, 12, 1, 6, seal);
      axle(x, y + d / 2 - 9, -482, w * 0.6, 4, trim);
      at(x, y, -481, "Z", id === 0 ? half : 0, () => tag(id, 0, 0, 0, id === 0 ? 129 : 103, 17));
    }
    // Oxygen regulator and status indicators immediately behind the tray.
    block(444, 821, -1370, 368, 167, 888, 15, shade);
    block(444, 821, -490, 355, 150, 9, 10, trim);
    block(362, 821, -481, 147, 86, 5, 7, seal);
    corners(362, 821, -476, 130, 69);
    for (const s of [-1, 1]) {
      block(340 + s * 24, 821, -476, 33, 45, 9, 4, grip);
      disc(340 + s * 24, 835, -467, 3, 2, 0x68d498);
    }
    block(404, 821, -476, 24, 54, 4, 3, silver);
    wall(272, 474, -752, () => {
      block(0, 0, 0, 441, 302, 9, 14, lining);
      corners(0, 0, 9, 414, 272);
      block(-56, 10, 9, 202, 48, 5, 8, trim);
      block(-56, 10, 14, 179, 25, 4, 7, seal);
    });
  }
  function consoleBody() {
    block(459, -360, -1034, 342, 871, 493, 34, trim, 14);
    block(456, -363, -576, 350, 875, 54, 25, shade, 7);
    block(457, -364, -528, 352, 873, 35, 22, panel, 10);
    wall(292, -363, -785, () => {
      block(0, 0, 0, 726, 469, 19, 17, lining);
      corners(0, 0, 19, 694, 438);
      block(215, 97, 19, 163, 168, 4, 7, shade);
      block(215, 97, 23, 149, 154, 4, 5, trim);
      corners(215, 97, 27, 135, 140);
    });
    decal(457, -364, -492.1, 323, 844, [780 / 1024, 10 / 1024, 233 / 1024, 608 / 1024], false);
    at(398, -292, -493, "Z", 0, sidestick);
    at(497, -28, -493, "Z", 0, tiller);
    // Hand microphone, orange PTT and hanging cord returning to its jack.
    at(276, -158, -526, "Y", 0.15, () => {
      block(24, 0, -13, 82, 66, 34, 11, trim);
      spindle(
        0,
        0,
        -61,
        [
          [0, 10],
          [14, 15],
          [33, 19],
          [110, 20],
          [122, 22],
          [143, 22],
          [147, 18],
        ],
        black,
      );
      wall(-21, 0, 52, () => disc(0, 0, 0, 9, 6, 0xe06b1b));
      tag(11, 0, 0, 87, 26, 8);
    });
    tube(
      [
        [267, -158, -585],
        [247, -145, -795],
        [241, -84, -954],
        [239, 154, -983],
        [240, 218, -932],
        [243, 221, -708],
        [278, 221, -631],
      ],
      5,
      black,
    );
    // Sliding ledge release and the slim pull beside the armrest.
    block(298, -60, -493, 25, 136, 3, 6, shade);
    block(298, -60, -490, 12, 127, 11, 5, black);
  }
  function outboard() {
    // Forward speaker grille and independent console lighting controls.
    at(424, -522, -578, "X", -1.23, () => {
      block(0, 0, -68, 239, 119, 70, 10, lining);
      block(0, 0, 2, 228, 98, 5, 6, trim);
      block(0, 0, 7, 222, 91, 5, 6, panel);
      corners(0, 0, 12, 207, 79);
      decal(-35, 0, 12.3, 133, 84, [0.125, 0.125, 0.5, 0.25], false);
      for (const [y, id] of [
        [-21, 5],
        [21, 6],
      ]) {
        knob(50, y, 12, 13);
        tag(id, 86, y, 12.5, 41, 9);
      }
    });
  }
  windows();
  outboard();
  at(0, 0, -135, "Z", 0, () => {
    consoleBody();
    storage();
  });
  const shape = geometry();
  // Shade the floor and the recess beneath the side ledge. No shadow
  // pass on the mobile renderer.
  const { position, color } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    const height = position.getZ(i);
    const falloff = Math.max(0, Math.min(1, (-height - 630) / 490));
    const k = 1 - 0.58 * falloff;
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k);
  }
  const mesh = new Mesh(shape, new MeshStandardMaterial({ map, vertexColors: true, roughness: 0.61 }));
  mesh.name = sign > 0 ? "First officer's side" : "Captain's side";
  mesh.position.set(sign * x0, y0, z0);
  mesh.scale.set(sign * 0.001, 0.001, 0.001);
  mesh.rotation.x = -half;
  const made: BufferGeometry[] = [shape];
  const piece = (g: BufferGeometry, material: Material = mesh.material) => {
    made.push(g);
    return new Mesh(g, material);
  };
  gripGeometry();
  const stick = piece(finished(0.6), finishes?.gloss);
  gripFittings();
  stick.add(piece(finished(0.6), finishes?.satin));
  mesh.add(stick);
  const folds = FOLD_LEANS.map((_, i) => {
    fold(i);
    return piece(finished(0.9), finishes?.matt);
  });
  mesh.add(...folds);
  for (const o of [stick, ...folds]) o.position.set(398, 292, -552);
  if (finishes) {
    // The boot's shadow on the console.
    const dusk = piece(new PlaneGeometry(236, 254), finishes.shadow);
    dusk.position.set(398, 286, -626);
    dusk.renderOrder = 1;
    mesh.add(dusk);
  }
  return {
    mesh,
    update(input: Readings["stick"]) {
      const active = input?.side === (sign > 0 ? 2 : 1);
      const pitch = active ? input.pitch * 0.28 : 0, roll = active ? sign * input.roll * 0.32 : 0;
      stick.rotation.set(pitch, roll, 0);
      // The boot gives with it, less the lower the fold.
      folds.forEach((f, i) => f.rotation.set(pitch * FOLD_LEANS[i], roll * FOLD_LEANS[i], 0));
    },
    dispose() {
      for (const g of made) g.dispose();
      mesh.material.dispose();
    },
  };
}
