// The countryside under short final (15 Dec 2026, the user, on an aerial
// picture of the land beside an airport's approach: "add some features to
// the area around short final to make it more interesting, more detailed and
// with a variety of things to make those seconds less boring"; of three,
// "Countryside like your picture"): small fields in their hedges, a few with
// stone walls, pasture, silage and hay, a barley field, maize, a ploughed
// one, rough grazing and scrub; two country lanes along the final with farms
// and bungalows on them, cows and sheep in the fields, round bales, a
// tractor, woods, a stream with its willows; at the airport's fence its
// perimeter road, the approach lights' meadow and the spotters' viewing
// mound with its car park.
//
// Laid out once, here, for both windshields: the web view draws it in
// outside/three/countryside3d.ts, the Unity windshield from
// unity/Windshield/Assets/Scripts/CountrysideData.cs, baked from this by
// scripts/scenery/countryside.ts (a test keeps the two the same). Pure and
// seeded: the same land every time.
//
// In the runway's axes (outside/three/shapes.ts): a m along the runway from
// its threshold (the approach comes in from a < 0), r m right of its
// centreline, y up; the Unity windshield's z is a, its x r. The land between
// the road that crosses under the final 2 NM out and the airport's fence,
// 1,250 m either side of the centreline.
import { rng } from "./three/textures";

export type P = [a: number, r: number];

// ---- Where it is ----

// The road under the final 2 NM out (surroundings.ts's and Landscape.cs's),
// as a along it at r.
export const crossingRoadA = (r: number) => -3600 - (200 * (r + 1322)) / 2622;
export const FENCE_A = -520; // the airport's fence, as the Unity airport's rough grass
export const AIRFIELD_R: [number, number] = [-860, 590]; // the airport's land across
export const SIDE_M = 1250; // how far either side the countryside reaches
// The approach lights' ground, the airport's strip under them: no field,
// hedge or tree, only its meadow and its gorse, from here to the fence (the
// fields come up to its hedges on either side, so the last kilometre is
// not an empty lawn: Landscape.cs's UnderApproach kept 200 m either side).

export const MEADOW = { a0: -1150, half: 75 };
// The approach lights themselves (900 m, scene.ts): nothing over a metre
// within this of their line.
export const LIGHTS_HALF = 25;
// Nothing built within this of the centreline (a house, a barn, a silo).
export const BUILT_OFF_M = 250;

// The approach surface (ICAO Annex 14's for a precision approach: from 60 m
// before the threshold, 300 m wide there, spreading 15% each side, rising
// 2%): the highest a thing may stand at a, r (Infinity off it). Trees are
// kept under it, a metre to spare.
export function approachLimit(a: number, r: number): number {
  const d = -a - 60;
  if (d < 0) return Infinity;
  return Math.abs(r) <= 150 + 0.15 * d ? 0.02 * d : Infinity;
}

// The other roads it meets: the one to the towns on the right (both
// windshields'), and the one from the airport's landside to them (the
// Unity windshield's; the web view's since this change).
export const RIGHT_ROAD: P[] = [
  [-3800, 1300],
  [-1950, 1500],
];
export const AIRPORT_ROAD: P[] = [
  [300, 420],
  [-300, 900],
  [-1050, 1500],
];
const TOWN = { a: -1500, r: 1500, radius: 450 }; // the town on the right

// Whether a point is the countryside's (the rest of the land keeps off it).
export function inCountryside(a: number, r: number): boolean {
  return a < FENCE_A && a > crossingRoadA(r) + 6 && Math.abs(r) <= SIDE_M + 10;
}

// The lanes: on the left, from the road under the final to a gate in the
// fence by the mound; on the right, along the final to the approach lights'
// meadow, then over to the road from the airport.
export const LANE_W = 6;
const LANE_GAP = LANE_W / 2 + 4; // a field's edge from a lane's middle
export const laneL = (a: number) => -405 + 20 * Math.sin((a + 3900) / 430);
export const laneR = (a: number) => 440 + 16 * Math.sin((a + 3900) / 530 + 1);
const R_TAIL: P[] = [
  [-1050, 560],
  [-955, 760],
  [-870, 975],
  [-800, 1150],
  [-765, 1264],
];

// The viewing mound by the fence, left of the lights, with its car park.
export const MOUND = { a: -705, r: -268, radius: 36, height: 7 };
const CAR_PARK = { a0: -665, a1: -595, r0: -372, r1: -326 };
const MOUND_FIELD_R = -195; // the mound's rough field's right side

// The outer edges at a, left and right: the motorway on the left; on the
// right the town and, near the fence, the road from the airport.
function rightEdge(a: number): number {
  let r = SIDE_M;
  const da = a - TOWN.a;
  const reach = TOWN.radius + 45;
  if (Math.abs(da) < reach) r = Math.min(r, TOWN.r - Math.sqrt(reach * reach - da * da));
  if (a > -1050) r = Math.min(r, 900 + ((a + 300) / -750) * 600 - 14);
  return r;
}
const leftEdge = (_a: number) => -SIDE_M;

// ---- What it is made of ----

// The flat things: fields, yards, gardens, lanes, water; each a list of
// triangles over its points (wound as shapes.ts's flat(): clockwise in
// (a, r)), `along` the way its texture's rows run (rad from a toward r).
export const FLAT = {
  field: 0,
  rows: 1,
  paved: 2,
  water: 3,
  tarmac: 4,
  gravel: 5,
} as const;
export type FlatKind = (typeof FLAT)[keyof typeof FLAT];
export type Flat = {
  kind: FlatKind;
  colour: number;
  pts: P[];
  tris: number[];
  along: number;
  lift: number;
};

// Boxes standing on the ground (`y0` up): walls, hedges, animals' bodies,
// cars, people; `turn` the way w runs (rad from a toward r); `look` what
// the Unity windshield draws them in.
export const LOOK = { plain: 0, house: 1, metal: 2, leafy: 3 } as const;
export type Look = (typeof LOOK)[keyof typeof LOOK];
export type Box = {
  a: number;
  r: number;
  w: number;
  d: number;
  h: number;
  y0: number;
  turn: number;
  colour: number;
  look: Look;
};
// Pitched roofs: the ridge along w, the eaves at y0, rise m high.
export type Roof = {
  a: number;
  r: number;
  w: number;
  d: number;
  y0: number;
  rise: number;
  turn: number;
  colour: number;
};
// Cylinders: silos and tanks standing, bales and wheels lying (along turn).
export type Cylinder = {
  a: number;
  r: number;
  y: number;
  radius: number;
  length: number;
  upright: boolean;
  turn: number;
  colour: number;
};
// Trees: a broadleaf's crown, a conifer, a bush.
export const TREE = { broadleaf: 0, conifer: 1, bush: 2 } as const;
export type TreeKind = (typeof TREE)[keyof typeof TREE];
export type Tree = {
  a: number;
  r: number;
  radius: number;
  height: number;
  kind: TreeKind;
  colour: number;
};
// Anything else, as coloured triangles: the mound.
export type Solid = { tris: [number, number, number][]; colours: number[] };

export type Countryside = {
  flats: Flat[];
  boxes: Box[];
  roofs: Roof[];
  cylinders: Cylinder[];
  trees: Tree[];
  solid: Solid;
};

// The fields' crops (sRGB, times their texture's greys, ~0.92), muted as
// farmland is from the air, as Landscape.cs's: grazed pasture in several
// greens most of all; silage cut in swathes, hay standing; rough grazing,
// rushes and gorse; a ripe barley field, a ploughed one, maize; a reseeded
// field's bright green.
type Crop = { name: string; colours: number[]; rows: boolean; weight: number };
const CROPS: Crop[] = [
  {
    name: "pasture",
    colours: [0x6b7d4a, 0x637a42, 0x6f8448, 0x5e7340, 0x748a4c],
    rows: false,
    weight: 0.42,
  },
  { name: "silage", colours: [0x8f9a5a, 0x96a160], rows: true, weight: 0.13 },
  { name: "hay", colours: [0x808a58, 0x87905c], rows: false, weight: 0.1 },
  { name: "rough", colours: [0x5d6640, 0x626a44], rows: false, weight: 0.12 },
  { name: "barley", colours: [0xb0a067], rows: true, weight: 0.05 },
  { name: "ploughed", colours: [0x76624d], rows: true, weight: 0.04 },
  { name: "maize", colours: [0x4f6632], rows: true, weight: 0.04 },
  { name: "reseeded", colours: [0x7a9449], rows: false, weight: 0.05 },
  { name: "wood", colours: [0x4a5a36], rows: false, weight: 0.035 },
];
const MEADOW_COLOUR = 0x707a4d; // the airport's rough grass
const HEDGE = [0x3d4f2a, 0x445630, 0x364826, 0x4a5a32];
const WALL = [0x8a8a7c, 0x7f8072, 0x949385];
const LEAF = [0x4f6a32, 0x587438, 0x47602c, 0x5d7a3c, 0x66803f];
const CONIFER = [0x2f4a30, 0x34502f];
const GORSE = [0x55602f, 0x8a8a3a, 0x5c6a34];
const WILLOW = [0x7c8f58, 0x86985f];
const COWS = [0x1f1d1b, 0x1f1d1b, 0x2a2622, 0x6b3b22, 0x7a4a2a, 0xe8e2d4, 0xd9cdb5, 0x8a6a4a];
const SHEEP = [0xe9e5da, 0xdcd6c8, 0xf0ece2];
const CARS = [0xeef0f2, 0xb9bec4, 0x7c8187, 0x26292d, 0x2d3e5c, 0x9b2c2c, 0x3b5f8f, 0x355c3a];
const RENDER = [0xf2efe6, 0xebe6d8, 0xf4f1ea, 0xe2dccb, 0xd9d2c0];
const SLATE = [0x4a4e55, 0x55595f, 0x3f4349];
const SHED_WALLS = [0xc9c6b8, 0x9aa39a, 0xb8b6a8, 0x7f8c7d];
const SHED_ROOFS = [0x56625a, 0x8a4a35, 0x6c7378, 0x4d5e4e];
const SHIRTS = [0xd9372b, 0xf2c230, 0x2f6fd0, 0xf4f4f0, 0x2a2a2a, 0x3c9a4b, 0xe07a2a];

// ---- Laying it out ----

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const toSegment = ([a, r]: P, [a0, r0]: P, [a1, r1]: P) => {
  const [da, dr] = [a1 - a0, r1 - r0];
  const t = Math.max(0, Math.min(1, ((a - a0) * da + (r - r0) * dr) / (da * da + dr * dr || 1)));
  return Math.hypot(a - a0 - t * da, r - r0 - t * dr);
};
const toLine = (p: P, pts: P[]) => {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) best = Math.min(best, toSegment(p, pts[i], pts[i + 1]));
  return best;
};
const pick = <T>(list: T[], u: number): T => list[Math.min(list.length - 1, Math.floor(u * list.length))];
// A colour a little lighter or darker.
const shade = (rgb: number, k: number) => {
  const c = [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  return (c[0] << 16) | (c[1] << 8) | c[2];
};

// The lanes' lines.
function laneLine(f: (a: number) => number, a1: number, tail: P[] = []): P[] {
  const out: P[] = [];
  let a = crossingRoadA(f(-3700)) - 2;
  for (; a < a1; a += 40) out.push([a, f(a)]);
  out.push([a1, f(a1)]);
  return [...out, ...tail];
}
export const LANE_L: P[] = laneLine(laneL, FENCE_A - 2);
export const LANE_R: P[] = laneLine(laneR, MEADOW.a0 + 40, R_TAIL);
// The farm lanes, gravel, from the lanes to the yards, and the airport's
// own: the perimeter road inside the fence, the track along the lights.
const TRACKS: [P[], number][] = [];

// Off the lanes, the roads and the mound's car park (a hedge, a tree, a
// cow, a bale or a building): margin m from their edges.
function onWay(p: P, margin: number): boolean {
  if (toLine(p, LANE_L) < LANE_W / 2 + margin) return true;
  if (toLine(p, LANE_R) < LANE_W / 2 + margin) return true;
  if (toLine(p, RIGHT_ROAD) < 5 + margin) return true;
  if (toLine(p, AIRPORT_ROAD) < 5 + margin) return true;
  for (const [pts, w] of TRACKS) if (toLine(p, pts) < w / 2 + margin) return true;
  return false;
}
const inMeadow = ([a, r]: P, margin = 0) => a > MEADOW.a0 - margin && Math.abs(r) < MEADOW.half + margin;
const atMound = ([a, r]: P, margin = 0) =>
  Math.hypot(a - MOUND.a, r - MOUND.r) < MOUND.radius + margin ||
  (a > CAR_PARK.a0 - margin && a < CAR_PARK.a1 + margin && r > CAR_PARK.r0 - margin && r < CAR_PARK.r1 + margin);

type Row = { base: number; at: (r: number) => number };

// A field: its corners in order (bottom row from left, then top row from
// right), its points along its rows' curves, its crop.
type Field = {
  corners: [P, P, P, P];
  bottom: P[];
  top: P[];
  crop: Crop;
  colour: number;
  band: number;
  region: string;
  mid: P;
};

export function layCountryside(): Countryside {
  const rand = rng(3535);
  const flats: Flat[] = [];
  const boxes: Box[] = [];
  const roofs: Roof[] = [];
  const cylinders: Cylinder[] = [];
  const trees: Tree[] = [];
  const solid: Solid = { tris: [], colours: [] };
  TRACKS.length = 0;
  TRACKS.push([
    [
      [-642, laneL(-642)],
      [-642, CAR_PARK.r0 + 2],
    ],
    8,
  ]);

  // -- The rows: the lines across the land the fields lie between, each
  // gently wavy, the first along the road under the final, one at the
  // meadow's end, the last along the fence; one the stream's.
  const rows: Row[] = [{ base: crossingRoadA(0) + 16, at: (r) => crossingRoadA(r) + 16 }];
  let base = rows[0].base;
  const wavy = (b: number, amp: number, len: number, phase: number): Row => ({
    base: b,
    at: (r) => b + amp * Math.sin(r / len + phase),
  });
  while (base < MEADOW.a0 - 150) {
    base += 85 + rand() * 105;
    if (base > MEADOW.a0 - 60) break;
    rows.push(wavy(base, 2 + rand() * 7, 160 + rand() * 260, rand() * 6.3));
  }
  rows.push({ base: MEADOW.a0, at: () => MEADOW.a0 });
  base = MEADOW.a0;
  while (true) {
    base += 110 + rand() * 90;
    if (base > FENCE_A - 90) break;
    rows.push(wavy(base, 2 + rand() * 5, 200 + rand() * 200, rand() * 6.3));
  }
  rows.push({ base: FENCE_A - 4, at: () => FENCE_A - 4 });
  // The stream: down the row nearest 2,350 m out, wavier.
  let streamRow = 1;
  rows.forEach((row, i) => {
    if (i > 0 && i < rows.length - 1 && Math.abs(row.base + 2350) < Math.abs(rows[streamRow].base + 2350)) streamRow = i;
  });
  {
    const b = rows[streamRow].base;
    rows[streamRow] = wavy(b, 16, 95, 1.7);
  }
  const meadowRow = rows.findIndex((row) => row.base === MEADOW.a0);

  // -- The bands: rows grouped by twos to fours, each with its own
  // columns, so hedges do not run straight for kilometres; one ends at the
  // stream and one at the meadow.
  const bands: [number, number][] = [];
  for (let i = 0; i < rows.length - 1; ) {
    let j = Math.min(rows.length - 1, i + 2 + Math.floor(rand() * 3));
    for (const stop of [streamRow, meadowRow]) if (i < stop && j > stop) j = stop;
    bands.push([i, j]);
    i = j;
  }

  // -- The fields.
  const fields: Field[] = [];
  const hash = (...k: number[]) => {
    let h = 0x2f6b1d;
    for (const v of k) h = Math.imul(h ^ Math.round(v * 7919), 0x9e3779b1) >>> 0;
    return (h >>> 8) / (1 << 24);
  };
  bands.forEach(([i0, i1], b) => {
    const last = i0 >= meadowRow;
    const mid = (rows[i0].base + rows[i1].base) / 2;
    // The band's regions across: [left edge, right edge] as functions of a,
    // the number of fields across each, and whether its columns are fixed.
    type Region = {
      name: string;
      lo: (a: number) => number;
      hi: (a: number) => number;
      n: number;
    };
    const regions: Region[] = [];
    const across = (lo: (a: number) => number, hi: (a: number) => number, name: string, n?: number) => {
      const w = hi(mid) - lo(mid);
      if (w > 30)
        regions.push({
          name,
          lo,
          hi,
          n: n ?? Math.max(1, Math.round(w / (95 + rand() * 75))),
        });
    };
    across(leftEdge, (a) => laneL(a) - LANE_GAP, "left");
    if (!last) {
      across(
        (a) => laneL(a) + LANE_GAP,
        (a) => laneR(a) - LANE_GAP,
        "middle"
      );
      across((a) => laneR(a) + LANE_GAP, rightEdge, "right");
    } else {
      across(
        (a) => laneL(a) + LANE_GAP,
        () => MOUND_FIELD_R,
        "mound",
        1
      );
      across(
        () => MOUND_FIELD_R,
        () => -MEADOW.half,
        "left"
      );
      across(
        () => -MEADOW.half,
        () => MEADOW.half,
        "meadow",
        1
      );
      across(() => MEADOW.half, rightEdge, "right");
    }
    for (const reg of regions) {
      // The columns' places across the region, as parts of its width.
      const parts = [0];
      for (let k = 0; k < reg.n; k++) parts.push(parts[k] + 0.35 + rand() * 1.3);
      const sum = parts[reg.n];
      const f = parts.map((x) => x / sum);
      const corner = (i: number, j: number): P => {
        const row = rows[i];
        const jitter = j === 0 || j === reg.n ? 0 : (hash(i, b, j, reg.lo(0)) - 0.5) * 24;
        let a = row.base;
        let r = 0;
        for (let it = 0; it < 3; it++) {
          r = reg.lo(a) + f[j] * (reg.hi(a) - reg.lo(a)) + jitter;
          a = row.at(r);
        }
        return [a, r];
      };
      const along = (i: number, from: P, to: P): P[] => {
        const n = Math.max(1, Math.ceil(Math.abs(to[1] - from[1]) / 35));
        const pts: P[] = [];
        for (let k = 0; k <= n; k++) {
          const r = from[1] + ((to[1] - from[1]) * k) / n;
          pts.push([k === 0 ? from[0] : k === n ? to[0] : rows[i].at(r), r]);
        }
        return pts;
      };
      for (let i = i0; i < i1; i++) {
        for (let j = 0; j < reg.n; j++) {
          const c00 = corner(i, j);
          const c01 = corner(i, j + 1);
          const c10 = corner(i + 1, j);
          const c11 = corner(i + 1, j + 1);
          const midP: P = [(c00[0] + c01[0] + c10[0] + c11[0]) / 4, (c00[1] + c01[1] + c10[1] + c11[1]) / 4];
          let crop: Crop;
          if (reg.name === "meadow")
            crop = {
              name: "meadow",
              colours: [MEADOW_COLOUR],
              rows: false,
              weight: 0,
            };
          else if (reg.name === "mound") crop = CROPS[3];
          else {
            let w = rand();
            // Rougher toward the airport, woods only well off the final.
            const near = smooth(-1600, -700, midP[0]);
            const weights = CROPS.map((c) =>
              c.name === "rough" ? c.weight * (1 + 2 * near) : c.name === "wood" ? (Math.abs(midP[1]) > 480 ? c.weight * 1.6 : 0) : c.weight
            );
            const total = weights.reduce((s, x) => s + x, 0);
            w *= total;
            crop = CROPS[0];
            for (let k = 0; k < CROPS.length; k++) {
              if (w < weights[k]) {
                crop = CROPS[k];
                break;
              }
              w -= weights[k];
            }
          }
          const colour = shade(pick(crop.colours, rand()), 0.94 + rand() * 0.12);
          fields.push({
            corners: [c00, c01, c11, c10],
            bottom: along(i, c00, c01),
            top: along(i + 1, c10, c11),
            crop,
            colour,
            band: b,
            region: reg.name,
            mid: midP,
          });
        }
      }
    }
  });

  // A field's triangles: between its bottom and top rows, zipped.
  const zip = (bottom: P[], top: P[]): { pts: P[]; tris: number[] } => {
    const pts = [...bottom, ...top];
    const tris: number[] = [];
    let i = 0;
    let j = 0;
    const nb = bottom.length;
    const nt = top.length;
    while (i < nb - 1 || j < nt - 1) {
      const advanceBottom = j >= nt - 1 || (i < nb - 1 && (i + 1) / (nb - 1) <= (j + 1) / (nt - 1));
      if (advanceBottom) {
        tris.push(i, i + 1, nb + j);
        i++;
      } else {
        tris.push(i, nb + j + 1, nb + j);
        j++;
      }
    }
    return { pts, tris: faceUp(pts, tris) };
  };

  // -- The farms and the bungalows, on the lanes' fields, off the final:
  // where each stands (`a0` its yard's or garden's near end, `r0` its edge
  // by the lane, `out` the way away from the lane), and the ground it takes.
  type Plot = {
    r0: number;
    a0: number;
    out: number;
    field: Field;
    farm: boolean;
    yw: number;
    yd: number;
  };
  const plots: Plot[] = [];
  const footprints: { a0: number; a1: number; r0: number; r1: number }[] = [];
  const laneSide = (field: Field): { lane: (a: number) => number; side: number } | null => {
    if (field.region === "meadow" || field.region === "mound") return null;
    for (const lane of [laneL, laneR]) {
      if (lane === laneR && field.mid[0] > MEADOW.a0) continue;
      const r = lane(field.mid[0]);
      const [, r0] = field.corners[0];
      const [, r1] = field.corners[1];
      if (Math.abs(r1 - (r - LANE_GAP)) < 2) return { lane, side: -1 };
      if (Math.abs(r0 - (r + LANE_GAP)) < 2) return { lane, side: 1 };
    }
    return null;
  };
  const farmFields = new Set<Field>();
  for (const field of fields) {
    const by = laneSide(field);
    if (!by || field.crop.name === "wood") continue;
    const [a, r] = field.mid;
    if (Math.abs(r) < BUILT_OFF_M + 40 || a > -760 || a < crossingRoadA(r) + 80) continue;
    const aLo = Math.max(field.corners[0][0], field.corners[1][0]);
    const aHi = Math.min(field.corners[2][0], field.corners[3][0]);
    const len = aHi - aLo;
    if (len < 70) continue;
    if (plots.some((p) => Math.abs(p.a0 - a) < 240 && Math.sign(p.r0) === Math.sign(r))) continue;
    if (rand() > 0.6) continue;
    const farm = len > 125 && rand() < 0.65;
    const yw = farm ? Math.min(len - 45, 64 + rand() * 20) : 40;
    const yd = farm ? 50 + rand() * 16 : 34;
    const a0 = farm ? aLo + 30 : aLo + 12 + rand() * (len - 56);
    const r0 = by.lane(a0) + by.side * (LANE_GAP + 2);
    plots.push({ r0, a0, out: by.side, field, farm, yw, yd });
    farmFields.add(field);
    const far = r0 + by.side * (yd + 6);
    footprints.push({
      a0: a0 - (farm ? 32 : 4),
      a1: a0 + yw + (farm ? 22 : 4),
      r0: Math.min(r0 - by.side * 8, far),
      r1: Math.max(r0 - by.side * 8, far),
    });
  }
  const atFarm = ([a, r]: P) => footprints.some((f) => a > f.a0 && a < f.a1 && r > f.r0 && r < f.r1);

  // -- Lay the fields (a farm's field is its yard and paddock).
  for (const field of fields) {
    const { pts, tris } = zip(field.bottom, field.top);
    const crop = field.crop;
    const longA = Math.abs(field.corners[3][0] - field.corners[0][0]) > Math.abs(field.corners[1][1] - field.corners[0][1]);
    flats.push({
      kind: crop.rows ? FLAT.rows : FLAT.field,
      colour: crop.name === "wood" ? shade(field.colour, 0.8) : field.colour,
      pts,
      tris,
      along: longA ? 0 : Math.PI / 2,
      lift: 0,
    });
  }

  // -- Hedges and walls along the rows and down the columns, gaps at the
  // lanes and for gates, none in the meadow nor round the mound.
  const hedgeAt = (from: P, to: P, kind: "hedge" | "wall", u: number, low = false) => {
    const mid: P = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    if (inMeadow(mid, -3) && Math.abs(mid[1]) < MEADOW.half - 6) return;
    if (onWay(from, 1.5) || onWay(to, 1.5) || onWay(mid, 1.5) || atMound(mid, 4) || atFarm(mid)) return;
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (len < 2) return;
    const turn = Math.atan2(to[1] - from[1], to[0] - from[0]);
    if (kind === "wall") {
      boxes.push({
        a: mid[0],
        r: mid[1],
        w: len + 0.6,
        d: 0.8,
        h: 1.1 + u * 0.3,
        y0: 0,
        turn,
        colour: pick(WALL, u),
        look: LOOK.plain,
      });
    } else {
      const h = low ? 1.5 + u * 0.7 : 2.2 + u * 1.6;
      boxes.push({
        a: mid[0],
        r: mid[1],
        w: len + 1.5,
        d: low ? 1.8 + u * 0.6 : 2.4 + u * 1.4,
        h,
        y0: 0,
        turn,
        colour: shade(pick(HEDGE, u), 0.92 + 0.16 * rand()),
        look: LOOK.leafy,
      });
      // A tree grown up out of it, now and then: ash and oak.
      if (rand() < 0.007 * len) {
        const t = rand();
        const at: P = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
        if (!onWay(at, 4) && !(inMeadow(at, 30) && Math.abs(at[1]) < MEADOW.half + 30)) {
          trees.push({
            a: at[0],
            r: at[1],
            radius: 3.5 + rand() * 2.5,
            height: 9 + rand() * 6,
            kind: TREE.broadleaf,
            colour: shade(pick(LEAF, rand()), 0.9 + rand() * 0.2),
          });
        }
      }
    }
  };
  // Along a line of points, in pieces of at most `piece` m, a gate now and
  // then, the kind changing now and then.
  const boundary = (pts: P[], piece: number, seed: number, low = false) => {
    const r = rng(seed);
    // Mostly hedge; a stone wall for a field or two, a wire fence (none).
    let kind: "hedge" | "wall" | "none" = r() < 0.06 ? "wall" : r() < 0.08 ? "none" : "hedge";
    let run = 0;
    for (let k = 0; k + 1 < pts.length; k++) {
      const [p0, p1] = [pts[k], pts[k + 1]];
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const n = Math.max(1, Math.ceil(len / piece));
      for (let s = 0; s < n; s++) {
        run++;
        if ((kind !== "hedge" && run > 3) || r() < 0.03) {
          kind = kind !== "hedge" ? "hedge" : r() < 0.4 ? "wall" : "none";
          run = 0;
        }
        const t0 = s / n;
        const t1 = (s + 1) / n;
        let from: P = [p0[0] + (p1[0] - p0[0]) * t0, p0[1] + (p1[1] - p0[1]) * t0];
        const to: P = [p0[0] + (p1[0] - p0[0]) * t1, p0[1] + (p1[1] - p0[1]) * t1];
        // A gate: the piece's first 5 m left open.
        if (r() < 0.06 && len / n > 14) {
          const g = 5 / Math.hypot(to[0] - from[0], to[1] - from[1]);
          from = [from[0] + (to[0] - from[0]) * g, from[1] + (to[1] - from[1]) * g];
        }
        if (kind !== "none") hedgeAt(from, to, kind, r(), low);
      }
    }
  };
  // The rows' lines from edge to edge (the stream's has willows instead).
  rows.forEach((row, i) => {
    if (i === 0 || i === streamRow || i === rows.length - 1) return;
    const pts: P[] = [];
    const lo = leftEdge(row.base);
    const hi = rightEdge(row.base);
    for (let r = lo; r <= hi; r += 60) pts.push([row.at(r), r]);
    pts.push([row.at(hi), hi]);
    boundary(pts, 60, 900 + i);
  });
  // The columns: each field's left side, and the last's right side,
  // except along the lanes (their own hedges, below) and the edges.
  for (const field of fields) {
    const [c00, c01, c11, c10] = field.corners;
    const sides: [P, P][] = [];
    const isLaneEdge = (r: number, a: number) =>
      Math.abs(r - (laneL(a) - LANE_GAP)) < 0.5 ||
      Math.abs(r - (laneL(a) + LANE_GAP)) < 0.5 ||
      (a < MEADOW.a0 + 1 && (Math.abs(r - (laneR(a) - LANE_GAP)) < 0.5 || Math.abs(r - (laneR(a) + LANE_GAP)) < 0.5));
    if (!isLaneEdge(c00[1], c00[0]) && Math.abs(c00[1] - leftEdge(c00[0])) > 0.5) sides.push([c00, c10]);
    if (Math.abs(c01[1] - rightEdge(c01[0])) < 0.5 && Math.abs(c01[1]) < SIDE_M - 1) sides.push([c01, c11]);
    for (const [p0, p1] of sides) boundary([p0, p1], 200, Math.round(p0[0] * 31 + p0[1] * 17));
  }
  // The lanes' hedges, both sides, high and unbroken but for gateways.
  const laneHedges = (f: (a: number) => number, a0: number, a1: number, seed: number) => {
    for (const side of [-1, 1]) {
      const pts: P[] = [];
      for (let a = a0; a <= a1; a += 40) pts.push([a, f(a) + side * (LANE_GAP - 0.3)]);
      // Trimmed low by the lanes, so the lane shows between them.
      boundary(pts, 40, seed + side, true);
    }
  };

  // -- The lanes, the tracks to the farms, the perimeter road, the track
  // along the lights, the mound's car park.
  const strip = (line: P[], width: number): { pts: P[]; tris: number[] } => {
    const pts: P[] = [];
    const tris: number[] = [];
    line.forEach((p, k) => {
      const prev = line[Math.max(0, k - 1)];
      const next = line[Math.min(line.length - 1, k + 1)];
      const [da, dr] = [next[0] - prev[0], next[1] - prev[1]];
      const len = Math.hypot(da, dr) || 1;
      const [na, nr] = [(-dr / len) * (width / 2), (da / len) * (width / 2)];
      pts.push([p[0] - na, p[1] - nr], [p[0] + na, p[1] + nr]);
      if (k > 0) tris.push(2 * k - 2, 2 * k, 2 * k + 1, 2 * k - 2, 2 * k + 1, 2 * k - 1);
    });
    return { pts, tris: faceUp(pts, tris) };
  };
  const lay = (line: P[], width: number, kind: FlatKind, colour: number, lift: number) => {
    // In pieces of 400 m at most (a GPU can drop a long thin triangle).
    let piece: P[] = [line[0]];
    let len = 0;
    for (let k = 1; k < line.length; k++) {
      len += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]);
      piece.push(line[k]);
      if (len > 360 || k === line.length - 1) {
        flats.push({ kind, colour, ...strip(piece, width), along: 0, lift });
        piece = [line[k]];
        len = 0;
      }
    }
  };
  // The verges, a lighter green, then the tarmac.
  lay(LANE_L, 2 * LANE_GAP, FLAT.field, 0x7a8a52, 1);
  lay(LANE_R, 2 * LANE_GAP, FLAT.field, 0x7a8a52, 1);
  lay(LANE_L, LANE_W, FLAT.tarmac, 0x666763, 3);
  lay(LANE_R, LANE_W, FLAT.tarmac, 0x666763, 3);
  laneHedges(laneL, LANE_L[0][0] + 12, FENCE_A - 14, 7001);
  laneHedges(laneR, LANE_R[0][0] + 12, MEADOW.a0 + 30, 7003);

  // The perimeter road inside the fence, the track to the lights.
  const perimeter: P[] = [
    [80, AIRFIELD_R[0] + 14],
    [FENCE_A + 14, AIRFIELD_R[0] + 14],
    [FENCE_A + 14, AIRFIELD_R[1] - 14],
    [80, AIRFIELD_R[1] - 14],
  ];
  const dense = (pts: P[], step: number): P[] => {
    const out: P[] = [pts[0]];
    for (let k = 1; k < pts.length; k++) {
      const [p0, p1] = [pts[k - 1], pts[k]];
      const n = Math.max(1, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / step));
      for (let s = 1; s <= n; s++) out.push([p0[0] + ((p1[0] - p0[0]) * s) / n, p0[1] + ((p1[1] - p0[1]) * s) / n]);
    }
    return out;
  };
  lay(dense(perimeter, 50), 5, FLAT.tarmac, 0x66676a, 3);
  lay(
    dense(
      [
        [FENCE_A + 14, 30],
        [-905, 30],
      ],
      50
    ),
    3.2,
    FLAT.gravel,
    0xa59f90,
    2
  );
  TRACKS.push([
    [
      [FENCE_A + 14, 30],
      [-905, 30],
    ],
    3.2,
  ]);
  // The fence: posts and wire, as a thin grey wall, its gates at the lane
  // and the track.
  {
    // Open across the lights and their track (a gate).
    for (const fence of [
      dense(
        [
          [80, AIRFIELD_R[0]],
          [FENCE_A, AIRFIELD_R[0]],
          [FENCE_A, -40],
        ],
        60
      ),
      dense(
        [
          [FENCE_A, 40],
          [FENCE_A, AIRFIELD_R[1]],
          [80, AIRFIELD_R[1]],
        ],
        60
      ),
    ])
      for (let k = 0; k + 1 < fence.length; k++) {
        const [p0, p1] = [fence[k], fence[k + 1]];
        const mid: P = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        boxes.push({
          a: mid[0],
          r: mid[1],
          w: len,
          d: 0.12,
          h: 2.4,
          y0: 0,
          turn: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]),
          colour: 0x8d918f,
          look: LOOK.plain,
        });
      }
  }
  // The approach lights' frames, low under each barrette and the crossbar
  // (the lights themselves are the windshields' own: 900 m, a barrette of
  // five every 30 m, the crossbar at 300 m).
  for (let k = 1; k <= 30; k++)
    boxes.push({
      a: -30 * k,
      r: 0,
      w: 0.35,
      d: 9.6,
      h: 0.3,
      y0: 0.05,
      turn: 0,
      colour: 0x4b4e52,
      look: LOOK.plain,
    });
  for (const side of [-1, 1])
    boxes.push({
      a: -300,
      r: side * 18.5,
      w: 0.35,
      d: 24,
      h: 0.3,
      y0: 0.05,
      turn: 0,
      colour: 0x4b4e52,
      look: LOOK.plain,
    });

  // The mound's car park, its way in from the lane and its path up.
  flats.push({
    kind: FLAT.gravel,
    colour: 0xa8a394,
    ...rectFlat(-646, -638, laneL(-642) + 2, CAR_PARK.r0 + 1),
    along: 0,
    lift: 2,
  });
  flats.push({
    kind: FLAT.gravel,
    colour: 0xa8a394,
    ...rectFlat(CAR_PARK.a0, CAR_PARK.a1, CAR_PARK.r0, CAR_PARK.r1),
    along: 0,
    lift: 2,
  });
  lay(
    dense(
      [
        [-655, CAR_PARK.r1],
        [-672, MOUND.r - 20],
        [MOUND.a + 6, MOUND.r - 8],
      ],
      8
    ),
    2.2,
    FLAT.gravel,
    0xb4ae9e,
    2
  );

  // -- The farms: a farmhouse by the lane, its sheds, a silo, a yard,
  // bales stacked; a bungalow now and then instead.
  for (const plot of plots) {
    const { r0, a0, out, yw, yd } = plot;
    if (!plot.farm) {
      // A bungalow: its garden, the house, a car, trees.
      const ga = a0;
      flats.push({
        kind: FLAT.field,
        colour: 0x80984f,
        ...rectFlat(ga, ga + 40, Math.min(r0, r0 + out * 34), Math.max(r0, r0 + out * 34)),
        along: 0,
        lift: 2,
      });
      const ha = ga + 22;
      const hr = r0 + out * 16;
      boxes.push({
        a: ha,
        r: hr,
        w: 15,
        d: 9,
        h: 3.2,
        y0: 0,
        turn: 0,
        colour: pick(RENDER, rand()),
        look: LOOK.house,
      });
      roofs.push({
        a: ha,
        r: hr,
        w: 15.8,
        d: 10.2,
        y0: 3.2,
        rise: 2.6,
        turn: 0,
        colour: pick(SLATE, rand()),
      });
      flats.push({
        kind: FLAT.gravel,
        colour: 0xb0ab9c,
        ...rectFlat(ga + 2, ga + 8, Math.min(r0 - out * 4, hr), Math.max(r0 - out * 4, hr)),
        along: 0,
        lift: 3,
      });
      car(boxes, ga + 5, r0 + out * 8, Math.PI / 2, pick(CARS, rand()));
      for (let k = 0; k < 3; k++) {
        trees.push({
          a: ga + 4 + rand() * 32,
          r: r0 + out * (26 + rand() * 6),
          radius: 2.5 + rand() * 2,
          height: 6 + rand() * 4,
          kind: rand() < 0.3 ? TREE.conifer : TREE.broadleaf,
          colour: pick(LEAF, rand()),
        });
      }
      continue;
    }
    // The yard.
    const ya = a0;
    const [yr0, yr1] = [r0 + out * 2, r0 + out * (2 + yd)];
    flats.push({
      kind: FLAT.paved,
      colour: 0xb8b4a8,
      ...rectFlat(ya, ya + yw, Math.min(yr0, yr1), Math.max(yr0, yr1)),
      along: 0,
      lift: 2,
    });
    // Its gateway from the lane.
    flats.push({
      kind: FLAT.paved,
      colour: 0xb8b4a8,
      ...rectFlat(ya + 2, ya + 10, Math.min(r0 - out * 6, r0), Math.max(r0 - out * 6, r0)),
      along: 0,
      lift: 2,
    });
    // The farmhouse at the yard's lane end, two storeys, its garden.
    const ha = ya - 16;
    const hr = r0 + out * 14;
    flats.push({
      kind: FLAT.field,
      colour: 0x80984f,
      ...rectFlat(ha - 14, ha + 13, Math.min(r0 + out * 2, hr + out * 14), Math.max(r0 + out * 2, hr + out * 14)),
      along: 0,
      lift: 2,
    });
    boxes.push({
      a: ha,
      r: hr,
      w: 12,
      d: 7.5,
      h: 5.8,
      y0: 0,
      turn: 0,
      colour: pick(RENDER, rand()),
      look: LOOK.house,
    });
    roofs.push({
      a: ha,
      r: hr,
      w: 12.6,
      d: 8.6,
      y0: 5.8,
      rise: 2.8,
      turn: 0,
      colour: pick(SLATE, rand()),
    });
    boxes.push({
      a: ha + 2.5,
      r: hr,
      w: 0.7,
      d: 0.7,
      h: 2.2,
      y0: 7.4,
      turn: 0,
      colour: 0x8a8378,
      look: LOOK.plain,
    }); // the chimney
    for (let k = 0; k < 2; k++) {
      trees.push({
        a: ha - 12 + rand() * 6,
        r: hr + out * (rand() * 12 - 6),
        radius: 3 + rand() * 2.5,
        height: 8 + rand() * 5,
        kind: TREE.broadleaf,
        colour: pick(LEAF, rand()),
      });
    }
    car(boxes, ya + 4, r0 + out * 10, 0, pick(CARS, rand()));
    // The sheds round the yard: a cattle shed, a hay barn, one more.
    const sheds = 2 + Math.floor(rand() * 2);
    for (let k = 0; k < sheds; k++) {
      const w = 24 + rand() * 18;
      const d = 13 + rand() * 6;
      const h = 5 + rand() * 2;
      const sa = ya + 6 + w / 2 + ((yw - 12 - w) * k) / Math.max(1, sheds - 1);
      const sr = r0 + out * (2 + yd - d / 2 - 2 - (k % 2) * 4);
      boxes.push({
        a: sa,
        r: sr,
        w,
        d,
        h,
        y0: 0,
        turn: 0,
        colour: pick(SHED_WALLS, rand()),
        look: LOOK.metal,
      });
      roofs.push({
        a: sa,
        r: sr,
        w: w + 0.6,
        d: d + 1,
        y0: h,
        rise: d * 0.16,
        turn: 0,
        colour: pick(SHED_ROOFS, rand()),
      });
    }
    // The silo, the silage pit under its black sheet and tyres, bales.
    if (rand() < 0.7) {
      cylinders.push({
        a: ya + yw - 6,
        r: r0 + out * 14,
        y: 0,
        radius: 2.6,
        length: 13 + rand() * 4,
        upright: true,
        turn: 0,
        colour: rand() < 0.5 ? 0x5f7d9a : 0xb9bdbf,
      });
    }
    boxes.push({
      a: ya + yw / 2,
      r: r0 + out * 22,
      w: 26,
      d: 11,
      h: 1.6,
      y0: 0,
      turn: 0,
      colour: 0x2a2b2c,
      look: LOOK.plain,
    });
    baleStack(cylinders, rand, ya + yw + 10, r0 + out * 16, rand() < 0.5 ? 0x232427 : 0x3d5a35);
    // A tractor in the yard.
    if (rand() < 0.6) tractor(boxes, cylinders, ya + 20, r0 + out * 30, rand() * Math.PI, rand() < 0.5 ? 0x2e6b35 : 0xb8392c);
  }

  // -- What is in the fields: cows and sheep, bales, woods, scrub, a
  // tractor at work.
  let tractors = 0;
  for (const field of fields) {
    if (farmFields.has(field)) continue;
    const name = field.crop.name;
    const [c00, c01, c11, c10] = field.corners;
    // A point in the field, u along its rows' line, v across, 0..1.
    const inField = (u: number, v: number): P => {
      const bot: P = [c00[0] + (c01[0] - c00[0]) * u, c00[1] + (c01[1] - c00[1]) * u];
      const top: P = [c10[0] + (c11[0] - c10[0]) * u, c10[1] + (c11[1] - c10[1]) * u];
      return [bot[0] + (top[0] - bot[0]) * v, bot[1] + (top[1] - bot[1]) * v];
    };
    // Fine things (animals, bales, bushes) thinner far out, where they are
    // under a pixel, thickest over the last 1.5 km.
    const near = 0.45 + 0.55 * smooth(-3500, -1600, field.mid[0]);
    const free = (p: P, m: number) => !onWay(p, m) && !atMound(p, m) && !(inMeadow(p, m) && Math.abs(p[1]) < MEADOW.half + m);
    if (field.region === "meadow") {
      // The lights' meadow: gorse in clumps, clear of the lights' line.
      for (let k = 0; k < 10; k++) {
        const p = inField(rand(), rand());
        if (Math.abs(p[1]) < LIGHTS_HALF + 15 || onWay(p, 4)) continue;
        bushClump(trees, rand, p, 2 + Math.floor(rand() * 4), GORSE);
      }
      continue;
    }
    if (field.region === "mound") {
      for (let k = 0; k < 8; k++) {
        const p = inField(rand(), rand());
        if (!free(p, 8)) continue;
        bushClump(trees, rand, p, 2 + Math.floor(rand() * 4), GORSE);
      }
      continue;
    }
    if (name === "wood") {
      // A wood: broadleaves, or a plantation of conifers, the edge ragged.
      const pines = rand() < 0.35;
      const area = Math.abs((c01[1] - c00[1]) * (c10[0] - c00[0]));
      const n = Math.min(70, Math.round(area / (pines ? 130 : 170)));
      for (let k = 0; k < n; k++) {
        const p = inField(0.04 + rand() * 0.92, 0.04 + rand() * 0.92);
        if (!free(p, 4)) continue;
        const conifer = pines ? rand() < 0.9 : rand() < 0.08;
        trees.push({
          a: p[0],
          r: p[1],
          radius: conifer ? 2.6 + rand() * 1.2 : 4 + rand() * 2.8,
          height: conifer ? 13 + rand() * 7 : 11 + rand() * 7,
          kind: conifer ? TREE.conifer : TREE.broadleaf,
          colour: shade(conifer ? pick(CONIFER, rand()) : pick(LEAF, rand()), 0.85 + rand() * 0.25),
        });
      }
      continue;
    }
    if (name === "rough") {
      for (let k = 0, n = 1 + Math.floor(rand() * 4); k < n; k++) {
        const p = inField(0.05 + rand() * 0.9, 0.05 + rand() * 0.9);
        if (free(p, 5)) bushClump(trees, rand, p, 2 + Math.floor(rand() * 3), GORSE);
      }
      if (rand() < 0.3 * near) herd(boxes, rand, inField, free, "sheep", 8 + Math.floor(rand() * 10));
      continue;
    }
    if (name === "pasture" || name === "reseeded") {
      const u = rand();
      if (u < 0.22 * near) herd(boxes, rand, inField, free, "cows", 5 + Math.floor(rand() * 8));
      else if (u < 0.3 * near) herd(boxes, rand, inField, free, "sheep", 8 + Math.floor(rand() * 8));
      continue;
    }
    if (name === "silage" || name === "hay" || name === "barley") {
      // Round bales where it is cut, in lines along the swathes.
      if (name !== "hay" && rand() < 0.65 * near) {
        const colour = name === "barley" ? 0xc9b36d : rand() < 0.6 ? 0x232427 : rand() < 0.5 ? 0x3d5a35 : 0xe8e8e2;
        const lines = 1 + Math.floor(rand() * 3);
        for (let l = 0; l < lines; l++) {
          const v = (l + 0.5) / lines;
          for (let u = 0.08; u < 0.92; u += 0.15 + rand() * 0.15) {
            const p = inField(u, v + (rand() - 0.5) * 0.05);
            if (!free(p, 3)) continue;
            const along = Math.atan2(c01[1] - c00[1], c01[0] - c00[0]);
            cylinders.push({
              a: p[0],
              r: p[1],
              y: 0.75,
              radius: 0.75,
              length: 1.2,
              upright: false,
              turn: along + (rand() - 0.5) * 0.6,
              colour,
            });
          }
        }
      }
      if (name === "silage" && tractors < 2 && rand() < 0.4) {
        const p = inField(0.3 + rand() * 0.4, 0.3 + rand() * 0.4);
        if (free(p, 6)) {
          tractor(boxes, cylinders, p[0], p[1], Math.atan2(c01[1] - c00[1], c01[0] - c00[0]), tractors === 0 ? 0x2e6b35 : 0xb8392c);
          tractors++;
        }
      }
    }
  }

  // -- The stream down its row: its banks, the water, willows and alders.
  {
    const row = rows[streamRow];
    const line: P[] = [];
    const lo = leftEdge(row.base);
    const hi = rightEdge(row.base);
    for (let r = lo; r <= hi; r += 15) line.push([row.at(r), r]);
    line.push([row.at(hi), hi]);
    lay(line, 16, FLAT.field, 0x56643a, 1);
    lay(line, 4, FLAT.water, 0x3c4f55, 3);
    for (let k = 0; k < line.length; k++) {
      if (rand() > 0.45) continue;
      const side = rand() < 0.5 ? -1 : 1;
      const p: P = [line[k][0] + side * (5 + rand() * 3), line[k][1] + (rand() - 0.5) * 10];
      if (onWay(p, 4) || (inMeadow(p, 30) && Math.abs(p[1]) < MEADOW.half + 30)) continue;
      trees.push({
        a: p[0],
        r: p[1],
        radius: 3 + rand() * 2.5,
        height: 7 + rand() * 6,
        kind: TREE.broadleaf,
        colour: shade(pick(WILLOW, rand()), 0.9 + rand() * 0.2),
      });
    }
  }

  // -- On the lanes: a few cars and a van under way, a tractor and its
  // trailer; on the left lane's side, the bend's bungalows' callers.
  {
    const traffic: [P[], number][] = [
      [LANE_L, 4],
      [LANE_R, 3],
    ];
    for (const [line, n] of traffic) {
      for (let k = 0; k < n; k++) {
        const i = 1 + Math.floor(rand() * (line.length - 3));
        const [p0, p1] = [line[i], line[i + 1]];
        const t = rand();
        const along = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
        const way = rand() < 0.5 ? 0 : Math.PI;
        const keep = way === 0 ? 1.5 : -1.5; // on the left of the lane, as in Ireland
        const [a, r] = [p0[0] + (p1[0] - p0[0]) * t - Math.sin(along) * keep, p0[1] + (p1[1] - p0[1]) * t + Math.cos(along) * keep];
        if (rand() < 0.2) {
          boxes.push({
            a,
            r,
            w: 5.6,
            d: 2,
            h: 1.9,
            y0: 0.3,
            turn: along + way,
            colour: 0xeeeeea,
            look: LOOK.plain,
          }); // a van
        } else car(boxes, a, r, along + way, pick(CARS, rand()));
      }
    }
    const i = Math.floor(LANE_R.length * 0.55);
    const along = Math.atan2(LANE_R[i + 1][1] - LANE_R[i][1], LANE_R[i + 1][0] - LANE_R[i][0]);
    tractor(boxes, cylinders, LANE_R[i][0], LANE_R[i][1] + 1.5, along, 0x2e6b35);
  }

  // -- Inside the fence: the fire service's training ground, a burnt-out
  // mock-up of an airliner on its pad; a ditch with reeds on the right.
  {
    const pad = { a0: -470, a1: -385, r0: -300, r1: -215 };
    flats.push({
      kind: FLAT.paved,
      colour: 0x9d9a92,
      ...rectFlat(pad.a0, pad.a1, pad.r0, pad.r1),
      along: 0,
      lift: 2,
    });
    flats.push({
      kind: FLAT.paved,
      colour: 0x4a4744,
      ...rectFlat(pad.a0 + 18, pad.a1 - 14, pad.r0 + 22, pad.r1 - 22),
      along: 0,
      lift: 3,
    }); // scorched
    const [ma, mr] = [(pad.a0 + pad.a1) / 2, (pad.r0 + pad.r1) / 2];
    const turn = 0.5;
    const [ca, cr] = [Math.cos(turn), Math.sin(turn)];
    cylinders.push({
      a: ma,
      r: mr,
      y: 2.3,
      radius: 2,
      length: 30,
      upright: false,
      turn,
      colour: 0x8a8d90,
    });
    boxes.push({
      a: ma - ca * 1,
      r: mr - cr * 1,
      w: 6,
      d: 26,
      h: 0.4,
      y0: 1.2,
      turn,
      colour: 0x6f7376,
      look: LOOK.plain,
    }); // its wings
    boxes.push({
      a: ma - ca * 13,
      r: mr - cr * 13,
      w: 4,
      d: 0.4,
      h: 5,
      y0: 2.5,
      turn,
      colour: 0x6f7376,
      look: LOOK.plain,
    }); // its fin
    flats.push({
      kind: FLAT.gravel,
      colour: 0xa59f90,
      ...strip(
        dense(
          [
            [FENCE_A + 16, pad.r1 - 30],
            [pad.a0, pad.r1 - 30],
          ],
          20
        ),
        4
      ),
      along: 0,
      lift: 2,
    });
    // The fire tender's water tank by the pad.
    cylinders.push({
      a: pad.a1 + 8,
      r: pad.r0 + 10,
      y: 0,
      radius: 3.2,
      length: 5,
      upright: true,
      turn: 0,
      colour: 0xc2c5c4,
    });
    // The runway's strip before the threshold mown in swathes along it,
    // lighter and darker, streaming past in the last seconds; gulls on the
    // grass beside it.
    const mown = rectFlat(FENCE_A + 22, -6, -150, 150);
    flats.push({
      kind: FLAT.rows,
      colour: 0x6f8248,
      ...mown,
      along: 0,
      lift: 1,
    });
    for (const [ga, gr, n] of [
      [-330, 115, 26],
      [-190, -125, 18],
    ]) {
      for (let k = 0; k < n; k++) {
        const t = rand() * Math.PI * 2;
        boxes.push({
          a: ga + (rand() - 0.5) * 30,
          r: gr + (rand() - 0.5) * 22,
          w: 0.55,
          d: 0.28,
          h: 0.3,
          y0: 0.12,
          turn: t,
          colour: k % 5 === 0 ? 0x9aa0a6 : 0xf2f2ee,
          look: LOOK.plain,
        });
      }
    }
    // The ditch: water between reeds, on the airfield's right.
    const ditch: P[] = [];
    for (let a = FENCE_A + 30; a < -60; a += 20) ditch.push([a, 260 + 18 * Math.sin(a / 90)]);
    lay(ditch, 9, FLAT.field, 0x6f7442, 1);
    lay(ditch, 2.2, FLAT.water, 0x3c4f55, 3);
    for (let k = 0; k < ditch.length; k += 2) bushClump(trees, rand, [ditch[k][0], ditch[k][1] + (rand() < 0.5 ? -4 : 4)], 2, [0x8a8f58, 0x7c8450]);
  }

  // -- The mound: a grassy knoll, its top worn bare where the spotters
  // stand; the spotters, a bench, the board, cars, the coffee van.
  {
    const rings = 6;
    const segs = 20;
    const ringR = (k: number) => MOUND.radius * Math.sin(((rings - k) / rings) * (Math.PI / 2)) ** 0.8;
    const ringY = (k: number) => MOUND.height * (1 - Math.cos((k / rings) * (Math.PI / 2))) ** 0.9 * 1.0;
    const pt = (k: number, s: number): [number, number, number] => {
      const t = (s / segs) * Math.PI * 2;
      const rad = k === rings ? 0 : ringR(k) * (1 + 0.05 * Math.sin(3 * t + 1));
      return [MOUND.a + Math.cos(t) * rad, ringY(k), MOUND.r + Math.sin(t) * rad];
    };
    for (let k = 0; k < rings; k++) {
      for (let s = 0; s < segs; s++) {
        const [p00, p01, p10, p11] = [pt(k, s), pt(k, s + 1), pt(k + 1, s), pt(k + 1, s + 1)];
        const top = k >= rings - 2;
        const colour = top ? (k === rings - 1 ? 0x9a9370 : 0x7d8a52) : shade(0x6f8148, 0.96 + (0.08 * ((s * 7 + k) % 3)) / 2);
        solidTri(solid, p00, p10, p01, colour);
        if (k < rings - 1) solidTri(solid, p01, p10, p11, colour);
      }
    }
    // The spotters on top, one with a long lens.
    for (let k = 0; k < 13; k++) {
      const t = rand() * Math.PI * 2;
      const d = rand() * MOUND.radius * 0.28;
      const a = MOUND.a + Math.cos(t) * d;
      const r = MOUND.r + Math.sin(t) * d;
      const y = MOUND.height - 0.25;
      person(boxes, a, r, y, rand() * Math.PI, pick(SHIRTS, rand()));
    }
    boxes.push({
      a: MOUND.a + 6,
      r: MOUND.r - 4,
      w: 2,
      d: 0.6,
      h: 0.5,
      y0: MOUND.height - 0.4,
      turn: 0.3,
      colour: 0x6b4a2e,
      look: LOOK.plain,
    }); // a bench
    boxes.push({
      a: -650,
      r: CAR_PARK.r1 - 2,
      w: 2.4,
      d: 0.2,
      h: 1.4,
      y0: 0.9,
      turn: 0,
      colour: 0x2b4a7a,
      look: LOOK.plain,
    }); // the board
    // The car park: two rows, fuller at the weekend; the coffee van.
    for (const [r, turn] of [
      [CAR_PARK.r0 + 5, Math.PI / 2],
      [CAR_PARK.r1 - 5, -Math.PI / 2],
    ] as const) {
      for (let a = CAR_PARK.a0 + 4; a < CAR_PARK.a1 - 3; a += 2.8) {
        if (rand() < 0.7) car(boxes, a, r, turn, pick(CARS, rand()));
      }
    }
    boxes.push({
      a: CAR_PARK.a1 - 6,
      r: (CAR_PARK.r0 + CAR_PARK.r1) / 2,
      w: 5.4,
      d: 2.1,
      h: 2.5,
      y0: 0,
      turn: 0,
      colour: 0xf0eee8,
      look: LOOK.plain,
    });
    boxes.push({
      a: CAR_PARK.a1 - 6,
      r: (CAR_PARK.r0 + CAR_PARK.r1) / 2 - 1.2,
      w: 2.6,
      d: 0.3,
      h: 0.9,
      y0: 1.2,
      turn: 0,
      colour: 0xd9542b,
      look: LOOK.plain,
    });
    for (let k = 0; k < 4; k++)
      person(boxes, CAR_PARK.a1 - 9 + rand() * 6, (CAR_PARK.r0 + CAR_PARK.r1) / 2 - 3.5 - rand() * 2, 0, rand() * 6.3, pick(SHIRTS, rand()));
  }

  // Every tree under the approach surface.
  for (const t of trees) t.height = Math.min(t.height, Math.max(1.2, approachLimit(t.a, t.r) - 1));
  return { flats, boxes, roofs, cylinders, trees, solid };
}

// ---- Things ----

function rectFlat(a0: number, a1: number, r0: number, r1: number): { pts: P[]; tris: number[] } {
  const pts: P[] = [
    [a0, r0],
    [a1, r0],
    [a1, r1],
    [a0, r1],
  ];
  return { pts, tris: faceUp(pts, [0, 1, 2, 0, 2, 3]) };
}

// Each triangle wound as shapes.ts's flat() winds them (clockwise in a, r),
// which faces up in three.js; the Unity windshield turns them its way.
export function faceUp(pts: P[], tris: number[]): number[] {
  const out = tris.slice();
  for (let k = 0; k < out.length; k += 3) {
    const [p0, p1, p2] = [pts[out[k]], pts[out[k + 1]], pts[out[k + 2]]];
    const area = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]);
    if (area > 0) [out[k + 1], out[k + 2]] = [out[k + 2], out[k + 1]];
  }
  return out;
}

// A triangle of a solid, wound to face up and out as faceUp's.
function solidTri(solid: Solid, p0: [number, number, number], p1: [number, number, number], p2: [number, number, number], colour: number) {
  const area = (p1[0] - p0[0]) * (p2[2] - p0[2]) - (p2[0] - p0[0]) * (p1[2] - p0[2]);
  solid.tris.push(...(area > 0 ? [p0, p2, p1] : [p0, p1, p2]));
  solid.colours.push(colour);
}

// A car: its body and its cabin.
function car(boxes: Box[], a: number, r: number, turn: number, colour: number) {
  boxes.push({
    a,
    r,
    w: 4.4,
    d: 1.8,
    h: 0.8,
    y0: 0.25,
    turn,
    colour,
    look: LOOK.plain,
  });
  boxes.push({
    a: a - 0.3 * Math.cos(turn),
    r: r - 0.3 * Math.sin(turn),
    w: 2.3,
    d: 1.6,
    h: 0.55,
    y0: 1.05,
    turn,
    colour: shade(colour, 0.75),
    look: LOOK.plain,
  });
}

// A person standing at y: legs, a shirt, a head.
function person(boxes: Box[], a: number, r: number, y: number, turn: number, shirt: number) {
  boxes.push({
    a,
    r,
    w: 0.32,
    d: 0.45,
    h: 0.85,
    y0: y,
    turn,
    colour: 0x2f3440,
    look: LOOK.plain,
  });
  boxes.push({
    a,
    r,
    w: 0.36,
    d: 0.55,
    h: 0.68,
    y0: y + 0.85,
    turn,
    colour: shirt,
    look: LOOK.plain,
  });
  boxes.push({
    a,
    r,
    w: 0.24,
    d: 0.24,
    h: 0.26,
    y0: y + 1.53,
    turn,
    colour: 0xd8b49a,
    look: LOOK.plain,
  });
}

// A herd grazing: loosely together round a spot, a few strays; each animal
// a body, its legs and its head, a little larger than life (as the rest of
// what stands near the runway) so it reads from the flight deck.
function herd(boxes: Box[], rand: () => number, inField: (u: number, v: number) => P, free: (p: P, m: number) => boolean, kind: "cows" | "sheep", n: number) {
  const cu = 0.2 + rand() * 0.6;
  const cv = 0.2 + rand() * 0.6;
  const spread = kind === "cows" ? 0.22 : 0.16;
  const herdColour = kind === "cows" ? pick(COWS, rand()) : 0;
  for (let k = 0; k < n; k++) {
    const stray = rand() < 0.15;
    const u = Math.min(0.95, Math.max(0.05, cu + (rand() - 0.5) * (stray ? 0.9 : spread * 2)));
    const v = Math.min(0.95, Math.max(0.05, cv + (rand() - 0.5) * (stray ? 0.9 : spread * 2)));
    const [a, r] = inField(u, v);
    if (!free([a, r], 3)) continue;
    const turn = rand() * Math.PI * 2;
    const [ca, cr] = [Math.cos(turn), Math.sin(turn)];
    const s = 1.25;
    // A part of the animal: f m ahead of its middle, w long, d wide, h high
    // from y0 (times s).
    const part = (f: number, w: number, d: number, h: number, y0: number, colour: number) =>
      boxes.push({ a: a + ca * f * s, r: r + cr * f * s, w: w * s, d: d * s, h: h * s, y0: y0 * s, turn, colour, look: LOOK.plain });
    // Its legs where they can be told apart; beyond, its body down to the
    // grass.
    const legs = a > -1900;
    if (kind === "cows") {
      const colour = rand() < 0.7 ? herdColour : pick(COWS, rand());
      if (legs) {
        part(0, 2.3, 0.85, 0.62, 0.62, colour);
        part(0, 1.9, 0.6, 0.64, 0, shade(colour, 0.7));
      } else part(0, 2.3, 0.85, 0.94, 0.3, colour);
      // The head, down to the grass or up.
      const up = rand() < 0.35;
      part(1.35, 0.62, 0.42, 0.42, up ? 0.9 : 0.25, shade(colour, 0.9));
    } else {
      const colour = pick(SHEEP, rand());
      if (legs) {
        part(0, 1.15, 0.62, 0.5, 0.38, colour);
        part(0, 0.8, 0.38, 0.4, 0, 0x2b2824);
      } else part(0, 1.15, 0.62, 0.68, 0.2, colour);
      part(0.68, 0.3, 0.24, 0.28, 0.3, 0x2b2824);
    }
  }
}

// Gorse, broom and blackthorn: a clump of bushes.
function bushClump(trees: Tree[], rand: () => number, [a, r]: P, n: number, colours: number[]) {
  for (let k = 0; k < n; k++) {
    trees.push({
      a: a + (rand() - 0.5) * 9,
      r: r + (rand() - 0.5) * 9,
      radius: 1.4 + rand() * 1.6,
      height: 1.6 + rand() * 1.8,
      kind: TREE.bush,
      colour: shade(pick(colours, rand()), 0.88 + rand() * 0.24),
    });
  }
}

// Round bales stacked in a pyramid by the yard: three, two, one.
function baleStack(cylinders: Cylinder[], rand: () => number, a: number, r: number, colour: number) {
  const len = 6 + Math.floor(rand() * 5);
  for (let layer = 0; layer < 3; layer++) {
    for (let k = 0; k < 3 - layer; k++) {
      const rr = r + (k - (2 - layer) / 2) * 1.5;
      cylinders.push({
        a,
        r: rr,
        y: 0.75 + layer * 1.3,
        radius: 0.75,
        length: len * 1.25,
        upright: false,
        turn: 0,
        colour,
      });
    }
  }
}

// A tractor: its body, cab and wheels, a trailer behind.
function tractor(boxes: Box[], cylinders: Cylinder[], a: number, r: number, turn: number, colour: number) {
  const [ca, cr] = [Math.cos(turn), Math.sin(turn)];
  const at = (f: number, s: number): P => [a + ca * f - cr * s, r + cr * f + ca * s];
  const [ba, br] = at(0.4, 0);
  boxes.push({
    a: ba,
    r: br,
    w: 3.2,
    d: 1.3,
    h: 1.1,
    y0: 0.7,
    turn,
    colour,
    look: LOOK.plain,
  });
  const [ka, kr] = at(-0.6, 0);
  boxes.push({
    a: ka,
    r: kr,
    w: 1.6,
    d: 1.6,
    h: 1.4,
    y0: 1.8,
    turn,
    colour: 0x2a2d30,
    look: LOOK.plain,
  });
  for (const [f, s, rad] of [
    [-0.7, 1.05, 0.85],
    [-0.7, -1.05, 0.85],
    [1.4, 0.95, 0.5],
    [1.4, -0.95, 0.5],
  ]) {
    const [wa, wr] = at(f, s);
    cylinders.push({
      a: wa,
      r: wr,
      y: rad,
      radius: rad,
      length: 0.5,
      upright: false,
      turn: turn + Math.PI / 2,
      colour: 0x1d1d1d,
    });
  }
  const [ta, tr] = at(-4.6, 0);
  boxes.push({
    a: ta,
    r: tr,
    w: 5,
    d: 2.3,
    h: 1.1,
    y0: 0.8,
    turn,
    colour: 0x7a6a52,
    look: LOOK.plain,
  });
}
