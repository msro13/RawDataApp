// The replay's aircraft (11 Dec 2026, the user: "a simple 3d shape you
// create" until they find an A320 model): an A320 of plain shapes, about
// its size (37.6 m long, 34.1 m across), with what moves in a landing: the
// main legs on their shock absorbers, the flaps, the spoilers and the
// CFM56's reverser doors.
//
// A model in its place must do as this one does: an Object3D whose origin is
// the centre of gravity and whose nose points along −z (y up, metres), the
// wheels where the A320's profile has them (the main ones 1.4 m behind the
// origin and 3.0 m under it with the legs extended, the nose one 11.2 m
// ahead), and set() to move its parts, or to leave them.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  SphereGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { ReplayFrame } from "@/sim/game/replay";

import { coloured, standing } from "./shapes";

const D2R = Math.PI / 180;
const GEAR = A320CEO_CFM56.landingGear!;
const WHITE = "#eef1f3";
const GREY = "#c3c9ce";
const DARK = "#23282d";
const METAL = "#9aa1a8";
const FIN = "#1d4f7c";

const NOSE_Z = -16.3; // the nose's tip, m ahead of the centre of gravity
const LINE_Y = 0.95; // the fuselage's centreline over it
const R = 1.975;

// The fuselage's radius by the distance from the nose, and how far its
// middle is off the centreline (the nose droops, the tail sweeps up).
const HULL: [z: number, r: number][] = [
  [0, 0.02], [0.25, 0.5], [0.8, 0.92], [1.6, 1.3], [2.6, 1.6], [3.8, 1.82], [5.6, R], [12, R], [18, R], [24.5, R],
  [27, 1.86], [29.5, 1.56], [32, 1.16], [34.5, 0.74], [36.6, 0.36], [37.5, 0.16], [37.57, 0.02],
];
const hullShift = (z: number, r: number) => (z < 5.6 ? -0.28 * (R - r) : z > 24.5 ? 0.72 * (R - r) : 0);
function hullAt(z: number): { r: number; y: number } {
  const i = Math.max(1, HULL.findIndex(([at]) => at >= z));
  const [z0, r0] = HULL[i - 1];
  const [z1, r1] = HULL[i];
  const r = r0 + ((r1 - r0) * (z - z0)) / (z1 - z0);
  return { r, y: LINE_Y + hullShift(z, r) };
}

// A length of the fuselage's skin, or a patch of it: from `from` to `to`
// round it (radians from straight up, right +), `out` m proud.
function skin(stations: number[], from: number, to: number, segments: number, out = 0): BufferGeometry {
  const pos: number[] = [];
  const at = (z: number, a: number) => {
    const { r, y } = hullAt(z);
    return [(r + out) * Math.sin(a), y + (r + out) * Math.cos(a), NOSE_Z + z];
  };
  for (let i = 0; i < stations.length - 1; i++) {
    for (let k = 0; k < segments; k++) {
      const a0 = from + ((to - from) * k) / segments;
      const a1 = from + ((to - from) * (k + 1)) / segments;
      const [p, q, r, s] = [at(stations[i], a0), at(stations[i], a1), at(stations[i + 1], a1), at(stations[i + 1], a0)];
      pos.push(...p, ...r, ...q, ...p, ...s, ...r);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  // Smooth round the fuselage: each normal straight out from its middle.
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  for (let i = 0; i < p.count; i++) {
    const c = hullAt(p.getZ(i) - NOSE_Z);
    const len = Math.hypot(p.getX(i), p.getY(i) - c.y) || 1;
    const nz = n.getZ(i);
    const flat = Math.sqrt(Math.max(0, 1 - nz * nz));
    n.setXYZ(i, (p.getX(i) / len) * flat, ((p.getY(i) - c.y) / len) * flat, nz);
  }
  return g;
}

// A wing, a tailplane or a fin: its sections from root to tip, each where
// its leading edge is, its chord along z and its thickness (across `up`).
type Section = { x: number; y: number; z: number; chord: number; thick: number };
function loft(sections: Section[], up: "x" | "y" = "y"): BufferGeometry {
  const PROFILE: [c: number, h: number][] = [[0, 0], [0.08, 0.36], [0.35, 0.5], [0.7, 0.28], [1, 0.02], [0.7, -0.2], [0.35, -0.42], [0.08, -0.32]];
  const ring = (s: Section) =>
    PROFILE.map(([c, h]) => (up === "y" ? [s.x, s.y + h * s.thick, s.z + c * s.chord] : [s.x + h * s.thick, s.y, s.z + c * s.chord]));
  const pos: number[] = [];
  for (let i = 0; i < sections.length - 1; i++) {
    const [a, b] = [ring(sections[i]), ring(sections[i + 1])];
    for (let k = 0; k < a.length; k++) {
      const j = (k + 1) % a.length;
      pos.push(...a[k], ...b[k], ...b[j], ...a[k], ...b[j], ...a[j]);
    }
  }
  const tip = ring(sections[sections.length - 1]);
  for (let k = 1; k < tip.length - 1; k++) pos.push(...tip[0], ...tip[k], ...tip[k + 1]);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}

const cylinder = (r: number, len: number, seg = 14, r2 = r) => new CylinderGeometry(r, r2, len, seg);
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new BoxGeometry(w, h, d).translate(x, y, z);

// ---- Where the wing is ----

const DIHEDRAL = Math.tan(5.1 * D2R);
const wingY = (x: number) => -0.62 + Math.max(0, x - 2) * DIHEDRAL;
const wingLead = (x: number) => NOSE_Z + 11.9 + (x - 2) * 0.52;
const KINK = 6.4;
const wingTrail = (x: number) => (x < KINK ? NOSE_Z + 18.7 : NOSE_Z + 18.7 + (x - KINK) * 0.245);
const wingThick = (x: number) => 0.85 - 0.62 * Math.min(1, (x - 1) / 16);
const WING_X = [1, 2, KINK, 11, 15, 17];
// A point on the wing at x, this part of its chord back.
const onWing = (x: number, part: number, dy = 0) => new Vector3(x, wingY(x) + dy, wingLead(x) + part * (wingTrail(x) - wingLead(x)));

const ENGINE_X = 5.75;
const ENGINE_Y = -1.12;
const ENGINE_Z = NOSE_Z + 10.7; // its lip

// A panel hinged along a line from a to b (a to the left of b): its own z
// runs aft of the hinge, so turning it about x by + lowers it, by − raises it.
function hinged(a: Vector3, b: Vector3, depth: number, thick: number, material: Material): { hinge: Group; panel: Mesh } {
  const along = b.clone().sub(a);
  const width = along.length();
  const hinge = new Group();
  hinge.position.copy(a).add(b).multiplyScalar(0.5);
  hinge.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), along.normalize()));
  const panel = standing(new Mesh(new BoxGeometry(width, thick, depth).translate(0, 0, depth / 2), material));
  hinge.add(panel);
  return { hinge, panel };
}

// ---- The aircraft ----

function body(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const add = (g: BufferGeometry, colour: string) => parts.push(coloured(g, colour));
  const zs = HULL.map(([z]) => z);
  add(skin(zs, -Math.PI, Math.PI, 28), WHITE);
  // The cockpit's windows, either side of their middle post.
  for (const s of [-1, 1]) {
    const [a, b] = [s * 4 * D2R, s * 66 * D2R];
    add(skin([2.0, 2.3, 2.7, 3.1], Math.min(a, b), Math.max(a, b), 6, 0.025), DARK);
  }
  // The cabin's, and its doors' outlines.
  for (const s of [-1, 1]) {
    for (let z = 6.6; z < 29; z += 0.533) {
      const { r, y } = hullAt(z);
      const up = y + 0.5 * (r / R);
      add(box(0.05, 0.34, 0.24, s * (Math.sqrt(Math.max(0, r * r - (up - y) ** 2)) + 0.005), up, NOSE_Z + z), DARK);
    }
    for (const z of [5.2, 29.9]) {
      const { r, y } = hullAt(z);
      for (const dz of [-0.42, 0.42]) add(box(0.04, 1.8, 0.05, s * (r * 0.985 + 0.01), y + 0.05, NOSE_Z + z + dz), GREY);
    }
  }
  // The belly's fairing, round the wing's root.
  add(new SphereGeometry(1, 24, 12).scale(2.02, 0.98, 5.6).translate(0, LINE_Y - R + 0.62, NOSE_Z + 15.6), GREY);

  for (const s of [-1, 1]) {
    add(loft(WING_X.map((x) => ({ x: s * x, y: wingY(x), z: wingLead(x), chord: wingTrail(x) - wingLead(x), thick: wingThick(x) }))), GREY);
    // The wingtip's fence.
    const tip = onWing(17, 0.35);
    add(
      loft(
        [
          { x: s * 17.03, y: tip.y - 0.75, z: tip.z + 0.55, chord: 0.5, thick: 0.05 },
          { x: s * 17.03, y: tip.y, z: tip.z - 0.45, chord: 1.6, thick: 0.1 },
          { x: s * 17.03, y: tip.y + 0.95, z: tip.z + 0.6, chord: 0.55, thick: 0.05 },
        ],
        "x"
      ),
      WHITE
    );
    // The flap tracks' fairings.
    for (const x of [KINK - 0.2, 9.4, 12.6]) {
      const p = onWing(x, 0.86, -0.3);
      add(new CylinderGeometry(0.05, 0.2, 3, 8).rotateX(Math.PI / 2).translate(s * x, p.y, p.z), GREY);
    }
    // The engine: its nacelle, lip, fan, spinner, core and pylon.
    const nacelle = new LatheGeometry(
      [[0.98, 0.05], [1.1, 0.35], [1.17, 1.2], [1.14, 2.3], [0.98, 3.3], [0.84, 3.75]].map(([r, z]) => new Vector2(r, z)),
      24
    ).rotateX(Math.PI / 2);
    add(nacelle.translate(s * ENGINE_X, ENGINE_Y, ENGINE_Z), WHITE);
    const lip = new LatheGeometry([[0.88, 0.22], [0.9, 0.04], [0.95, 0], [1.0, 0.07], [1.07, 0.26]].map(([r, z]) => new Vector2(r, z)), 24).rotateX(Math.PI / 2);
    add(lip.translate(s * ENGINE_X, ENGINE_Y, ENGINE_Z), METAL);
    add(cylinder(0.89, 0.06, 24).rotateX(Math.PI / 2).translate(s * ENGINE_X, ENGINE_Y, ENGINE_Z + 0.55), DARK);
    add(cylinder(0.02, 0.5, 12, 0.26).rotateX(-Math.PI / 2).translate(s * ENGINE_X, ENGINE_Y, ENGINE_Z + 0.3), METAL);
    add(cylinder(0.36, 1.5, 16, 0.62).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(s * ENGINE_X, ENGINE_Y, ENGINE_Z + 4.2), METAL);
    add(
      loft(
        [
          { x: s * ENGINE_X, y: ENGINE_Y + 0.9, z: ENGINE_Z + 1.1, chord: 3.9, thick: 0.34 },
          { x: s * ENGINE_X, y: wingY(ENGINE_X) + 0.05, z: ENGINE_Z + 2.6, chord: 4.6, thick: 0.34 },
        ],
        "x"
      ),
      GREY
    );
    // The tailplane.
    add(
      loft([
        { x: s * 0.5, y: LINE_Y + 0.95, z: NOSE_Z + 31.3, chord: 4.1, thick: 0.4 },
        { x: s * 6.22, y: LINE_Y + 1.55, z: NOSE_Z + 34.9, chord: 1.4, thick: 0.14 },
      ]),
      GREY
    );
  }
  add(
    loft(
      [
        { x: 0, y: LINE_Y + 1.5, z: NOSE_Z + 27.6, chord: 8.0, thick: 0.5 },
        { x: 0, y: LINE_Y + 2.3, z: NOSE_Z + 29.2, chord: 6.1, thick: 0.46 },
        { x: 0, y: LINE_Y + 8.05, z: NOSE_Z + 33.9, chord: 2.2, thick: 0.2 },
      ],
      "x"
    ),
    FIN
  );
  return mergeGeometries(parts)!;
}

const wheel = (r: number, w: number, x: number, y: number, z: number) => [
  coloured(cylinder(r, w, 20).rotateZ(Math.PI / 2).translate(x, y, z), DARK),
  coloured(cylinder(r * 0.48, w + 0.03, 14).rotateZ(Math.PI / 2).translate(x, y, z), METAL),
];

export class ReplayAircraft {
  readonly object = new Group();
  private painted = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  private grey = new MeshLambertMaterial({ color: GREY, side: DoubleSide });
  private white = new MeshLambertMaterial({ color: WHITE, side: DoubleSide });
  private gear = new Group();
  private legs: Group[] = []; // the main gear's sliding tubes and wheels
  private flaps: { hinge: Group; panel: Mesh }[] = [];
  private spoilers: Mesh[] = [];
  private doors: Mesh[] = [];

  constructor() {
    const o = this.object;
    o.add(standing(new Mesh(body(), this.painted)));

    // The gear: the nose's leg and wheels (rigid in the flight model); each
    // main leg's cylinder, and in it the tube that the touchdown pushes up.
    const { main, nose } = GEAR;
    const noseY = -nose.belowM;
    const fixed = [
      coloured(cylinder(0.1, 1.5, 10).translate(0, noseY + 1.1, -nose.fwdM), METAL),
      ...[-0.25, 0.25].flatMap((x) => wheel(0.38, 0.22, x, noseY + 0.38, -nose.fwdM)),
    ];
    for (const s of [-1, 1]) {
      const x = s * main.halfTrackM;
      fixed.push(coloured(cylinder(0.17, 1.35, 12).translate(x, -main.belowM + 1.95, main.aftM), METAL));
      const leg = new Group();
      const moving = mergeGeometries([
        coloured(cylinder(0.11, 1.5, 12).translate(x, -main.belowM + 1.3, main.aftM), WHITE),
        coloured(box(1.0, 0.16, 0.16, x, -main.belowM + 0.58, main.aftM), METAL),
        ...[-0.46, 0.46].flatMap((dx) => wheel(0.58, 0.4, x + dx, -main.belowM + 0.58, main.aftM)),
      ])!;
      leg.add(standing(new Mesh(moving, this.painted)));
      this.legs.push(leg);
      this.gear.add(leg);
    }
    this.gear.add(standing(new Mesh(mergeGeometries(fixed)!, this.painted)));
    o.add(this.gear);

    for (const s of [-1, 1]) {
      const pair = (x0: number, x1: number, part: number, dy: number): [Vector3, Vector3] => {
        const [a, b] = [onWing(x0, part, dy), onWing(x1, part, dy)].map((p) => p.setX(p.x * s));
        return s > 0 ? [a, b] : [b, a];
      };
      for (const [x0, x1, depth] of [[2.1, KINK - 0.05, 1.75], [KINK + 0.05, 13.2, 1.15]]) {
        const f = hinged(...pair(x0, x1, 0.86, -0.1), depth, 0.11, this.grey);
        this.flaps.push(f);
        o.add(f.hinge);
      }
      for (const [x0, x1] of [[4.3, 6.2], [6.75, 8.25], [8.35, 9.85], [9.95, 11.45], [11.55, 13.05]]) {
        const p = hinged(...pair(x0, x1, 0.68, 0.16), 0.8, 0.05, this.white);
        this.spoilers.push(p.panel);
        o.add(p.hinge);
      }
      // The reverser's four doors round the nacelle, hinged at their aft
      // edge, their fronts swinging out.
      for (let k = 0; k < 4; k++) {
        const round = new Group();
        round.position.set(s * ENGINE_X, ENGINE_Y, ENGINE_Z + 3.1);
        round.rotation.z = (45 + 90 * k) * D2R;
        const door = standing(new Mesh(new BoxGeometry(1.05, 0.06, 1.15).translate(0, 0, -0.575), this.white));
        door.position.y = 1.0;
        this.doors.push(door);
        round.add(door);
        o.add(round);
      }
    }
  }

  set(f: ReplayFrame): void {
    this.gear.visible = f.gear > 0.5;
    for (const leg of this.legs) leg.position.y = f.strut;
    // CONF 1 to FULL: the ladder's six places, the flaps' angle at each.
    const ANGLE = [0, 0, 10, 15, 20, 35];
    const i = Math.min(4, Math.floor(f.conf));
    const deg = ANGLE[i] + (ANGLE[i + 1] - ANGLE[i]) * (f.conf - i);
    for (const { hinge, panel } of this.flaps) {
      hinge.visible = deg > 0.5;
      panel.position.z = 0.35 * Math.min(1, deg / 15); // they run aft first
      panel.rotation.x = deg * D2R;
    }
    for (const p of this.spoilers) {
      p.visible = f.spoilers > 0.01;
      p.rotation.x = -50 * f.spoilers * D2R;
    }
    for (const d of this.doors) {
      d.visible = f.rev > 0.01;
      d.rotation.x = 52 * f.rev * D2R;
    }
  }
}

// Its outline from above, as polygons (x right, z aft, from the centre of
// gravity): what its shadow is painted from.
export function planOutline(): [x: number, z: number][][] {
  const hull = HULL.map(([z, r]): [number, number] => [r, NOSE_Z + z]);
  const out: [number, number][][] = [[...hull, ...[...hull].reverse().map(([x, z]): [number, number] => [-x, z])]];
  for (const s of [-1, 1]) {
    out.push([...WING_X.map((x): [number, number] => [s * x, wingLead(x)]), ...[...WING_X].reverse().map((x): [number, number] => [s * x, wingTrail(x)])]);
    out.push([[s * 0.5, NOSE_Z + 31.3], [s * 6.22, NOSE_Z + 34.9], [s * 6.22, NOSE_Z + 36.3], [s * 0.5, NOSE_Z + 35.4]]);
    out.push([[s * (ENGINE_X - 1.1), ENGINE_Z], [s * (ENGINE_X + 1.1), ENGINE_Z], [s * (ENGINE_X + 1.1), ENGINE_Z + 4], [s * (ENGINE_X - 1.1), ENGINE_Z + 4]]);
  }
  return out;
}
