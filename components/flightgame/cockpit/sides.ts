import {
  CatmullRomCurve3,
  ExtrudeGeometry,
  Mesh,
  MeshStandardMaterial,
  Path,
  Shape,
  TubeGeometry,
  Vector3,
  type Texture,
} from "three";
import type { Readings } from "./instruments";
import { hardware, type Point } from "./sideGeometry";

type XYZ = [number, number, number];
const half = Math.PI / 2;
const panel = 0x7890a3,
  light = 0x9aafbf,
  lining = 0x748b9e,
  trim = 0x405669,
  shade = 0x293d50,
  seal = 0x192630,
  black = 0x111921,
  grip = 0x202935,
  rubber = 0x33404e,
  silver = 0xbfced5,
  white = 0xe6eced;

// Mount both consoles in the GLB frame. Mirror the hardware but keep the
// legends readable on the captain's side.
export function cockpitSide(sign: number, map: Texture) {
  const { at, loft, rounded, block, disc, axle, spindle, append, decal, geometry } = hardware();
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
    tag(9, 0, 0, 54.3, 40, 7);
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
  mesh.name = sign > 0 ? "A350 first officer side" : "A350 captain side";
  mesh.position.set(sign * 0.765, 1.5, 0.911);
  mesh.scale.set(sign * 0.001, 0.001, 0.001);
  mesh.rotation.x = -half;
  gripGeometry();
  const stick = new Mesh(geometry(), mesh.material);
  stick.position.set(398, 292, -552);
  mesh.add(stick);
  return {
    mesh,
    update(input: Readings["stick"]) {
      const active = input?.side === (sign > 0 ? 2 : 1);
      stick.rotation.set(active ? input.pitch * 0.28 : 0, active ? sign * input.roll * 0.32 : 0, 0);
    },
    dispose() {
      shape.dispose();
      stick.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
