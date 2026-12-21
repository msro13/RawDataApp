// The land round the made-up airport (30 Nov 2026, the user: the light
// airport back for everyone, with "some 3D shapes to make it feel like a
// pro game"): hills on the horizon, towns, a city and an industrial park,
// the roads between them; at the airport its car park and hotel, the
// apron's vehicles, the windsock (showing the setup's wind), the PAPI's
// boxes, the ILS's antennas, the holding points' signs and a turning
// radar. Light, for older iPhones: each kind of thing is one mesh,
// instanced or merged, about a dozen draw calls in all.
//
// In the runway's axes (shapes.ts): a m along the runway from its
// threshold, r m right of its centreline (the terminal's side, left,
// negative), y up. The approach comes in from a < 0: nothing stands within
// 300 m of its centreline, and the hills keep off the approach and stay
// low ahead, where a go-around climbs, all well under the game's 3,000 ft
// (the simulation's ground is flat: the hills are only seen).
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  Quaternion,
  Vector3,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { AIRPORT_ROAD } from "../countryside";
import { PAPI_A, RWY_HALF, RWY_LEN, smoothstep, WIDE } from "../scene";
import { box, coloured, flat, lambert, layer, LAYER, rect, standing, strip, type P } from "./shapes";
import { rng } from "./textures";

const D2R = Math.PI / 180;
const UP = new Vector3(0, 1, 0);

// ---- Where things are ----

// The towns, where the windshield sees them on final (it sees 25° either
// side of the nose): two before the runway, seen from further out, three
// round its far end, seen down to the touchdown, one far out.
type Town = { a: number; r: number; radius: number; turn: number; seed: number };
const TOWNS: Town[] = [
  { a: -2400, r: -2100, radius: 600, turn: 0.35, seed: 1 },
  { a: -1500, r: 1500, radius: 450, turn: -0.2, seed: 2 },
  { a: 3000, r: 2600, radius: 550, turn: 0.15, seed: 3 },
  { a: 6400, r: -2900, radius: 650, turn: 0.55, seed: 4 },
  { a: 5200, r: 2200, radius: 650, turn: -0.35, seed: 5 },
  { a: -9300, r: -2600, radius: 450, turn: 0.8, seed: 6 },
  { a: -6800, r: 2400, radius: 500, turn: 0.1, seed: 7 },
];
// The city, ahead and to the left on final: towers on the horizon, off the
// go-around's climb.
const CITY = { a: 9200, r: -3300, radius: 700 };
const INDUSTRY = { a0: 1700, a1: 2950, r0: -1180, r1: -700 };
const RADAR = { a: 2650, r: 400 };
const WINDSOCK = { a: 150, r: -115 };

// The roads: a motorway along the airport's landside, the links to the
// towns, the city, the terminal and the industrial park, and a road that
// crosses under the approach 2 NM out to the towns on the right.
const MOTORWAY: P[] = [
  [-14000, -1800],
  [-6000, -1350],
  [0, -1300],
  [6000, -1300],
  [11000, -1650],
  [16000, -2400],
];
const ROADS: [P[], number][] = [
  [MOTORWAY.map(([a, r]) => [a, r - 9] as P), 11],
  [MOTORWAY.map(([a, r]) => [a, r + 9] as P), 11],
  [[[9600, -1552], [9300, -2600]], 12],
  [[[6400, -1324], [6400, -2250]], 10],
  [[[-2400, -1319], [-2400, -1500]], 10],
  [[[-9300, -1542], [-9300, -2150]], 10],
  [[[1000, -1300], [1000, -620]], 14],
  [[[250, -620], [2900, -620]], 14],
  [[[2900, -620], [2900, -1300]], 12],
  [[[1700, -930], [2900, -930]], 12],
  [[[640, -505], [1460, -505]], 12],
  [[[640, -505], [640, -620]], 10],
  [[[1460, -505], [1460, -620]], 10],
  [[[-3600, -1322], [-3800, 1300], [-6300, 2300]], 10],
  [[[-3800, 1300], [-1950, 1500]], 10],
  [[[-1050, 1500], [2450, 2550]], 10],
  [[[3550, 2600], [4560, 2250]], 10],
  // From the airport's landside to the towns on the right, past the
  // approach lights (the Unity windshield's; the countryside's lane joins it).
  [AIRPORT_ROAD, 9],
];
const CAR_PARK = { a0: 640, a1: 1350, r0: -590, r1: -515 };

// Where the woods do not grow: the towns, the city, the industrial park,
// the car park, the radar, along the roads, and on the hills (their slopes
// are wooded in their colours).
export function builtUp(a: number, r: number): boolean {
  if (hillHeight(a, r) > 1) return true;
  for (const t of TOWNS) if (Math.hypot(a - t.a, r - t.r) < t.radius + 40) return true;
  if (Math.hypot(a - CITY.a, r - CITY.r) < CITY.radius + 60) return true;
  if (a > INDUSTRY.a0 - 30 && a < INDUSTRY.a1 + 30 && r > INDUSTRY.r0 - 30 && r < INDUSTRY.r1 + 30) return true;
  if (Math.hypot(a - RADAR.a, r - RADAR.r) < 60) return true;
  for (const [pts, width] of ROADS) {
    for (let i = 0; i + 1 < pts.length; i++) if (toSegment([a, r], pts[i], pts[i + 1]) < width / 2 + 20) return true;
  }
  return false;
}

function toSegment([a, r]: P, [a0, r0]: P, [a1, r1]: P): number {
  const [da, dr] = [a1 - a0, r1 - r0];
  const t = Math.max(0, Math.min(1, ((a - a0) * da + (r - r0) * dr) / (da * da + dr * dr || 1)));
  return Math.hypot(a - a0 - t * da, r - r0 - t * dr);
}

// A road along a line of points, in pieces 400 m long at most (a GPU can
// drop a long thin triangle as it clips it).
function road(pts: P[], width: number, out: P[][]) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[a0, r0], [a1, r1]] = [pts[i], pts[i + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(a1 - a0, r1 - r0) / 400));
    for (let k = 0; k < n; k++) {
      const t0 = k / n;
      const t1 = (k + 1) / n;
      out.push(strip([a0 + (a1 - a0) * t0, r0 + (r1 - r0) * t0], [a0 + (a1 - a0) * t1, r0 + (r1 - r0) * t1], width));
    }
  }
}

// ---- The hills ----

// Value noise, 0..1, smooth between whole numbers.
function valueNoise(seed: number) {
  const hash = (i: number, j: number) => {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed, 0x27d4eb2d);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  return (x: number, y: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const [h00, h10, h01, h11] = [hash(i, j), hash(i + 1, j), hash(i, j + 1), hash(i + 1, j + 1)];
    return h00 + (h10 - h00) * sx + (h01 - h00) * sy + (h00 - h10 - h01 + h11) * sx * sy;
  };
}

export const HILLS_MAX_M = 760;
// Straight ahead, where a go-around climbs to the game's 3,000 ft (914 m).
export const HILLS_AHEAD_MAX_M = 0.68 * HILLS_MAX_M;
const HILL_RINGS = [5000, 6000, 7000, 8000, 9000, 10000, 11000, 12500, 14000, 15500, 17000, 19000, 21000, 23500, 26000, 29000, 32500, 36000, 40000];
const HILL_SEGMENTS = 200;

const HILL_NOISE = valueNoise(911);

// The hills' height at a point, m: from 5 km abeam and 11 km ahead and
// behind (from the runway's middle), gone by 40 km; none within 18° of the
// approach's course (the game starts at most 15 NM out, 3 NM to its side,
// and joins the localizer from at most 3 NM away), lower straight ahead.
export function hillHeight(a: number, r: number, noise = HILL_NOISE): number {
  const x = a - RWY_LEN / 2;
  const d = Math.hypot(x, r);
  const theta = Math.atan2(r, x); // 0 ahead, ±π back down the approach
  const across = Math.abs(Math.sin(theta));
  const inner = 11000 - 6000 * across * across;
  const envelope = smoothstep(inner, inner + 5000, d) * (1 - smoothstep(32000, 40000, d));
  const offApproach = smoothstep(18 * D2R, 50 * D2R, Math.PI - Math.abs(theta));
  const offAhead = 0.68 + 0.32 * smoothstep(10 * D2R, 40 * D2R, Math.abs(theta));
  const n = 0.55 * noise(a / 9000, r / 9000) + 0.3 * noise(a / 4200 + 17.3, r / 4200 + 5.1) + 0.15 * noise(a / 1900 + 3.7, r / 1900 + 41.9);
  const shaped = Math.pow(smoothstep(0.22, 0.86, n), 1.15);
  return HILLS_MAX_M * envelope * offApproach * offAhead * shaped;
}

// The hills as one mesh, a ring round the runway's middle; its colours
// multiply the land's (Windshield3D draws them in its material, so they
// rise out of it without a seam): darker green where the woods are, up the
// slopes. Where the ring lies flat it is left out (the land shows).
export function hillsGeometry(): BufferGeometry {
  const n = HILL_SEGMENTS;
  const pos: number[] = [];
  const col: number[] = [];
  const heights: number[] = [];
  const woods = new Color(0.6, 0.72, 0.56);
  const tops = new Color(0.82, 0.8, 0.74);
  const c = new Color();
  for (const radius of HILL_RINGS) {
    for (let j = 0; j < n; j++) {
      const t = (j / n) * Math.PI * 2;
      const a = RWY_LEN / 2 + radius * Math.cos(t);
      const r = radius * Math.sin(t);
      const h = hillHeight(a, r);
      pos.push(a, h, r);
      heights.push(h);
      c.setRGB(1, 1, 1).lerp(woods, smoothstep(40, 320, h)).lerp(tops, smoothstep(520, 760, h));
      col.push(c.r, c.g, c.b);
    }
  }
  const index: number[] = [];
  const at = (k: number, j: number) => k * n + (j % n);
  for (let k = 0; k + 1 < HILL_RINGS.length; k++) {
    for (let j = 0; j < n; j++) {
      // Wound to face up (seen from above, anticlockwise).
      for (const tri of [
        [at(k, j), at(k, j + 1), at(k + 1, j)],
        [at(k, j + 1), at(k + 1, j + 1), at(k + 1, j)],
      ]) {
        if (Math.max(...tri.map((i) => heights[i])) > 0.5) index.push(...tri);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// ---- Buildings, cars and vehicles: boxes ----

// A box a metre each way standing on its base, without its floor; its top
// a little darker than its sides (a roof).
function unitBox(): BufferGeometry {
  const g = new BoxGeometry(1, 1, 1).toNonIndexed();
  g.translate(0, 0.5, 0);
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  const keep: number[] = [];
  for (let i = 0; i < pos.count; i += 3) if (nor.getY(i) > -0.5) keep.push(i, i + 1, i + 2);
  const out = new BufferGeometry();
  const p: number[] = [];
  const n: number[] = [];
  const c: number[] = [];
  for (const i of keep) {
    p.push(pos.getX(i), pos.getY(i), pos.getZ(i));
    n.push(nor.getX(i), nor.getY(i), nor.getZ(i));
    const shade = nor.getY(i) > 0.5 ? 0.74 : 1;
    c.push(shade, shade, shade);
  }
  out.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  out.setAttribute("normal", new BufferAttribute(new Float32Array(n), 3));
  out.setAttribute("color", new BufferAttribute(new Float32Array(c), 3));
  return out;
}

// A pitched roof a metre each way, its ridge along x, standing on y = 0.
function roofPrism(): BufferGeometry {
  type V = [number, number, number];
  const v: V[] = [];
  const quad = (p0: V, p1: V, p2: V, p3: V) => v.push(p0, p1, p2, p0, p2, p3);
  // The slopes, then the gables, each wound to face out.
  quad([-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0], [-0.5, 1, 0]);
  quad([0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, 0], [0.5, 1, 0]);
  v.push([0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 1, 0]);
  v.push([-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, 0]);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(v.flat()), 3));
  g.computeVertexNormals();
  return g;
}

type Thing = { a: number; r: number; turn: number; w: number; d: number; h: number; colour: string; y0?: number };

const thing = new Matrix4();
const q = new Quaternion();
const s = new Vector3();
const p = new Vector3();
const tint = new Color();

// Boxes of one geometry, each placed, sized and coloured: one draw call.
function instanced(geometry: BufferGeometry, list: Thing[], roof = false): InstancedMesh {
  const mesh = new InstancedMesh(geometry, new MeshLambertMaterial({ vertexColors: geometry.hasAttribute("color") }), list.length);
  list.forEach((t, i) => {
    q.setFromAxisAngle(UP, -t.turn); // its x along the turn (a toward r)
    if (roof) thing.compose(p.set(t.a, (t.y0 ?? 0) + t.h, t.r), q, s.set(t.w * 1.08, t.d * 0.3 + 1.2, t.d * 1.12));
    else thing.compose(p.set(t.a, t.y0 ?? 0, t.r), q, s.set(t.w, t.h, t.d));
    mesh.setMatrixAt(i, thing);
    mesh.setColorAt(i, tint.set(t.colour));
  });
  mesh.frustumCulled = false;
  return standing(mesh);
}

const WALLS = ["#efe9dc", "#e8e1d1", "#f3f0ea", "#ddd2bd", "#e6dbc8", "#d8d3ca", "#efe4d0"];
const ROOFS = ["#a4553c", "#8f4a36", "#b5654a", "#5b5f66", "#6d6259", "#7a4a3a", "#9c5b43"];
const BLOCKS = ["#d9d4ca", "#c9c2b5", "#e6e2da", "#b8b3aa", "#a9b4be", "#d1cbc0"];
const GLASS = ["#7f93a6", "#5d6e7e", "#9fb0bf", "#c8ccd0", "#e3e1db", "#6f8496"];
const CARS = ["#eef0f2", "#eef0f2", "#b9bec4", "#b9bec4", "#7c8187", "#26292d", "#26292d", "#2d3e5c", "#9b2c2c", "#3b5f8f", "#cbbf9f"];
const pick = <T,>(list: T[], u: number): T => list[Math.min(list.length - 1, Math.floor(u * list.length))];

// A town: streets on a grid, houses along them, flats and a church tower
// in its middle; fewer houses toward its edge.
function town(t: Town, houses: Thing[], blocks: Thing[], streets: P[][]) {
  const rand = rng(1000 + t.seed);
  const [cu, su] = [Math.cos(t.turn), Math.sin(t.turn)];
  const at = (u: number, v: number): P => [t.a + u * cu - v * su, t.r + u * su + v * cu];
  const BU = 110; // the blocks, along and across
  const BV = 80;
  const reach = t.radius * 0.88;
  for (let u = -Math.floor(reach / BU) * BU; u <= reach; u += BU) {
    const half = Math.sqrt(Math.max(0, reach * reach - u * u));
    if (half > 40) road([at(u, -half), at(u, half)], 8, streets);
  }
  for (let v = -Math.floor(reach / BV) * BV; v <= reach; v += BV) {
    const half = Math.sqrt(Math.max(0, reach * reach - v * v));
    if (half > 40) road([at(-half, v), at(half, v)], 8, streets);
  }
  for (let u0 = -Math.ceil(t.radius / BU) * BU; u0 < t.radius; u0 += BU) {
    for (let v0 = -Math.ceil(t.radius / BV) * BV; v0 < t.radius; v0 += BV) {
      const dc = Math.hypot(u0 + BU / 2, v0 + BV / 2);
      if (dc > t.radius) continue;
      if (dc < t.radius * 0.3 && rand() < 0.55) {
        // Flats and shops.
        const n = 1 + Math.floor(rand() * 2);
        for (let k = 0; k < n; k++) {
          const w = 34 + rand() * 30;
          const [a, r] = at(u0 + 8 + w / 2 + rand() * (BU - 16 - w), v0 + 16 + k * 40 + rand() * 6);
          blocks.push({ a, r, turn: t.turn, w, d: 14 + rand() * 4, h: 10 + rand() * 14, colour: pick(BLOCKS, rand()) });
        }
        continue;
      }
      const fill = 0.9 * (1 - smoothstep(t.radius * 0.5, t.radius, dc));
      for (const side of [0, 1]) {
        for (let i = 0; i < 5; i++) {
          if (rand() > fill) continue;
          const w = 10 + rand() * 5;
          const d = 8 + rand() * 3;
          const u = u0 + 4 + 20.4 * (i + 0.5) + (rand() - 0.5) * 3;
          const v = side === 0 ? v0 + 9 + d / 2 : v0 + BV - 9 - d / 2;
          const [a, r] = at(u, v);
          houses.push({ a, r, turn: t.turn, w, d, h: rand() < 0.5 ? 3.4 : 6.2, colour: pick(WALLS, rand()) });
        }
      }
    }
  }
  const [a, r] = at(BU / 2, -BV / 2);
  blocks.push({ a, r, turn: t.turn, w: 7, d: 7, h: 34, colour: "#d8cfbf" });
}

// The city: towers in its middle, lower blocks round them.
function city(blocks: Thing[]) {
  const rand = rng(4242);
  const cell = 60;
  const R = CITY.radius;
  for (let u = -R; u <= R; u += cell) {
    for (let v = -R; v <= R; v += cell) {
      const d = Math.hypot(u, v);
      if (d > R || rand() > 0.8) continue;
      const a = CITY.a + u + (rand() - 0.5) * 10;
      const r = CITY.r + v + (rand() - 0.5) * 10;
      const core = d < R * 0.35;
      if (core && rand() < 0.6) {
        const w = 22 + rand() * 16;
        blocks.push({ a, r, turn: 0.1, w, d: w * (0.8 + rand() * 0.4), h: 45 + 150 * (1 - d / (R * 0.35)) * (0.4 + 0.6 * rand()), colour: pick(GLASS, rand()) });
      } else {
        blocks.push({ a, r, turn: 0.1, w: 26 + rand() * 22, d: 22 + rand() * 20, h: 10 + 30 * rand() * (1.3 - d / R), colour: pick(BLOCKS, rand()) });
      }
    }
  }
}

// The industrial park's warehouses, the airport's hotel, offices and
// multi-storey car park.
const WAREHOUSES: [number, number, number, number, number, string][] = [
  [1760, 2020, -905, -775, 13, "#d7dadd"],
  [2060, 2340, -900, -770, 12, "#c5ccd3"],
  [2380, 2760, -910, -780, 14, "#e2e1dc"],
  [1760, 1980, -1120, -955, 11, "#b9c4cd"],
  [2010, 2380, -1100, -950, 15, "#d0d3d0"],
  [2420, 2860, -1140, -955, 12, "#c8ccd1"],
  [1480, 1545, -552, -520, 34, "#e7e1d6"], // the hotel
  [560, 625, -552, -518, 22, "#9fb3c2"], // offices
  [1360, 1455, -600, -518, 12, "#b8b8b2"], // the multi-storey car park
];

// The car park's cars, in double rows either side of their aisles, fuller
// nearer the terminal.
function cars(list: Thing[]) {
  const rand = rng(515);
  for (let k = 0; k < 4; k++) {
    const r0 = CAR_PARK.r1 - 2 - 18 * k;
    for (const row of [r0 - 2.5, r0 - 7.5]) {
      for (let a = CAR_PARK.a0 + 6; a < CAR_PARK.a1 - 6; a += 2.6) {
        if (rand() > 0.62 - 0.1 * k) continue;
        list.push({ a, r: row, turn: Math.PI / 2, w: 4.4, d: 1.8, h: 1.45, colour: pick(CARS, rand()) });
      }
    }
  }
}

// The apron's vehicles round the aircraft at the stands (at `stands`, r of
// their centres, the noses toward −r, the right wing toward +a): a baggage
// tug and its carts behind the left wing, a catering truck at the front
// right door, a fuel truck behind the right wing, a ground power unit.
function apronVehicles(stands: number[], r: number, list: Thing[]) {
  const kit: [number, number, number, number, number, string][] = [
    [-6, 8, 2.2, 3.4, 1.8, "#d9b23b"],
    [-6, 13, 2, 3.6, 1.6, "#8e949a"],
    [-6, 17.5, 2, 3.6, 1.6, "#8e949a"],
    [5.5, -8, 2.6, 7, 3.8, "#e8ebee"],
    [8, 9.5, 2.6, 9, 2.8, "#f0f0ee"],
    [-4, -12, 1.5, 2.5, 1.5, "#d9b23b"],
  ];
  for (const a of stands) {
    for (const [da, dr, w, d, h, colour] of kit) list.push({ a: a + da, r: r + dr, turn: 0, w, d, h, colour });
  }
}

// ---- The airport's small things ----

// The PAPI's boxes, the glideslope's mast, the localizer's aerial, the
// holding points' signs (`connectors`: none in Home's still, which has its
// own, airport.ts), the windsock's pole and the radar's tower: one mesh,
// coloured through its vertices.
function details(connectors: number[]): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const add = (g: BufferGeometry, colour: string) => parts.push(coloured(g, colour));
  for (let i = 0; i < 4; i++) {
    const r = -(RWY_HALF + (15 + 9 * i) * WIDE);
    add(box(PAPI_A + 0.4, PAPI_A + 1.8, r - 1.3, r + 1.3, 1.1), "#d6d9dc");
  }
  // The glideslope: a mast with its three aerials, a shelter.
  const gs = { a: 300, r: RWY_HALF + 112 };
  add(box(gs.a - 0.45, gs.a + 0.45, gs.r - 0.45, gs.r + 0.45, 16), "#c3c7cb");
  for (const y of [4.5, 9, 13.5]) add(box(gs.a - 1, gs.a - 0.45, gs.r - 0.9, gs.r + 0.9, 1, y), "#e2e4e6");
  add(box(gs.a + 3, gs.a + 7, gs.r + 2, gs.r + 5.5, 2.8), "#e8e6e0");
  // The localizer, beyond the far end: its aerials on a bar, a shelter.
  const loc = RWY_LEN + 300;
  add(box(loc, loc + 0.6, -26, 26, 0.5, 2.4), "#a3a9af");
  for (let k = 0; k < 14; k++) {
    const r = -24 + (48 * k) / 13;
    add(box(loc + 0.1, loc + 0.5, r - 0.15, r + 0.15, 3.4), "#c9cdd1");
  }
  add(box(loc + 20, loc + 26, 32, 36, 2.8), "#e8e6e0");
  // The holding points: a red runway sign and a black location sign.
  for (const c of connectors) {
    add(box(c + 15, c + 15.4, -RWY_HALF - 63, -RWY_HALF - 60.4, 1.1, 0.3), "#b8312f");
    add(box(c + 15, c + 15.4, -RWY_HALF - 64.8, -RWY_HALF - 63.2, 1.1, 0.3), "#2a2a2a");
  }
  // The windsock's pole.
  const pole = new CylinderGeometry(0.12, 0.18, 8, 6);
  pole.translate(WINDSOCK.a, 4, WINDSOCK.r);
  add(pole, "#d9dcdf");
  // The radar's tower and platform.
  add(box(RADAR.a - 1.6, RADAR.a + 1.6, RADAR.r - 1.6, RADAR.r + 1.6, 18), "#c8cbcf");
  const deck = new CylinderGeometry(3.4, 3.4, 0.8, 12);
  deck.translate(RADAR.a, 18.4, RADAR.r);
  add(deck, "#9aa0a6");
  return mergeGeometries(parts)!;
}

// The windsock: orange and white, pointing downwind, filling out with the
// wind (horizontal from 15 kt, each band 3 kt), limp in calm air. Twice a
// real one's size, as everything across the runway (scene.ts's WIDE).
export type Windsock = { pivot: Object3D; setWind(wind?: { fromDeg: number; speedKt: number }): void };

function windsock(courseRad: number): Windsock {
  const len = 7.2;
  const g = new CylinderGeometry(0.45, 0.9, len, 12, 5, true).toNonIndexed();
  g.rotateZ(-Math.PI / 2); // along +x, its mouth at −x
  g.translate(len / 2, 0, 0);
  const pos = g.getAttribute("position");
  const orange = new Color("#e8641e");
  const white = new Color("#f2f2f0");
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 3) {
    const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const c = Math.floor((x / len) * 5) % 2 === 0 ? orange : white;
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.setAttribute("color", new BufferAttribute(col, 3));
  const sock = standing(new Mesh(g, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })));
  const pivot = new Object3D();
  pivot.position.set(WINDSOCK.a, 7.8, WINDSOCK.r);
  pivot.add(sock);
  const setWind = (wind?: { fromDeg: number; speedKt: number }) => {
    const kt = wind ? Math.max(0, wind.speedKt) : 0;
    // Downwind, from the runway's course toward its right.
    const rel = (((wind?.fromDeg ?? 0) + 180) * D2R) - courseRad;
    const droop = (2 + 73 * (1 - Math.min(kt, 15) / 15)) * D2R;
    pivot.rotation.set(0, -rel, -droop, "YZX");
  };
  setWind();
  return { pivot, setWind };
}

// The radar's aerial, turning once every 4 s.
function radarAerial(): Object3D {
  const turning = new Object3D();
  turning.position.set(RADAR.a, 18.8, RADAR.r);
  const dish = box(-0.3, 0.3, -6, 6, 2.6, 0.6);
  dish.rotateZ(-10 * D2R);
  const arm = box(-1.2, 0.3, -0.3, 0.3, 0.6);
  turning.add(standing(new Mesh(mergeGeometries([coloured(dish, "#e1e4e7"), coloured(arm, "#9aa0a6")])!, new MeshLambertMaterial({ vertexColors: true }))));
  return turning;
}
export const RADAR_TURN_MS = 4000;

// ---- All of it ----

export type Surroundings = { group: Group; radar: Object3D; windsock: Windsock };

// The land round the airport and the airport's small things; `stands` the
// stands with an aircraft, `standR` how far right of the centreline they
// are; `connectors` the taxiways onto the runway, `holdingSigns` whether
// their signs are these (Home's still has its own).
export function surroundings(
  courseRad: number,
  {
    asphalt,
    stands,
    standR,
    connectors,
    holdingSigns = true,
  }: { asphalt: Texture; stands: number[]; standR: number; connectors: number[]; holdingSigns?: boolean }
): Surroundings {
  const group = new Group();

  const streets: P[][] = [];
  for (const [pts, width] of ROADS) road(pts, width, streets);
  const houses: Thing[] = [];
  const blocks: Thing[] = [];
  for (const t of TOWNS) town(t, houses, blocks, streets);
  group.add(layer(flat(streets), lambert("#d2d2cc", asphalt), LAYER.road));
  group.add(layer(flat([rect(CAR_PARK.a0, CAR_PARK.a1, CAR_PARK.r0, CAR_PARK.r1)]), lambert("#a9a9a4", asphalt), LAYER.road));

  city(blocks);
  for (const [a0, a1, r0, r1, h, colour] of WAREHOUSES) {
    blocks.push({ a: (a0 + a1) / 2, r: (r0 + r1) / 2, turn: 0, w: a1 - a0, d: r1 - r0, h, colour });
  }
  cars(blocks);
  apronVehicles(stands, standR, blocks);
  // Maintenance bays and rescue trucks on the east aprons. Batch them
  // with the other buildings and vehicles.
  for (const a of [482, 640]) {
    blocks.push(
      { a, r: 339, w: 121, d: 85, h: 23, turn: 0, colour: "#d1d6d9" },
      { a, r: 296, w: 104, d: 2, h: 18, turn: 0, colour: "#586671" },
    );
    for (let k = -2; k <= 2; k++) blocks.push({ a: a + 21 * k, r: 294, w: 20, d: 2, h: 16, turn: 0, colour: "#98a5ac" });
  }
  for (const a of [1390, 1410, 1430]) blocks.push({ a, r: 243, w: 3.5, d: 10, h: 3.4, turn: 0, colour: "#ce3c26" });
  group.add(instanced(unitBox(), blocks));

  // The houses: their walls, then their roofs (two meshes, so each has its
  // own colours).
  const rand = rng(77_777);
  group.add(instanced(unitBox(), houses));
  group.add(instanced(roofPrism(), houses.map((h) => ({ ...h, colour: pick(ROOFS, rand()) })), true));

  group.add(standing(new Mesh(details(holdingSigns ? connectors : []), new MeshLambertMaterial({ vertexColors: true }))));
  const sock = windsock(courseRad);
  group.add(sock.pivot);
  const radar = radarAerial();
  group.add(radar);
  return { group, radar, windsock: sock };
}
