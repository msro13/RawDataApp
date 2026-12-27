// Shared geometry for the two windshields. Positions are metres along the
// runway from the threshold (a) and right of the centreline (r).
export type P = [a: number, r: number];

export const laneL = (a: number) => -405 + 20 * Math.sin((a + 3900) / 430);
export const laneR = (a: number) => 440 + 16 * Math.sin((a + 3900) / 530 + 1);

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
  shore?: P[]; // waterline used to bake the shallows in waterMap.ts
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
// The mound and flyover, as coloured triangles.
export type Solid = { tris: [number, number, number][]; colours: number[] };

export type Countryside = {
  flats: Flat[];
  boxes: Box[];
  roofs: Roof[];
  cylinders: Cylinder[];
  trees: Tree[];
  solid: Solid;
};

const toSegment = ([a, r]: P, [a0, r0]: P, [a1, r1]: P) => {
  const [da, dr] = [a1 - a0, r1 - r0];
  const t = Math.max(0, Math.min(1, ((a - a0) * da + (r - r0) * dr) / (da * da + dr * dr || 1)));
  return Math.hypot(a - a0 - t * da, r - r0 - t * dr);
};
export const toLine = (p: P, pts: P[]) => {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) best = Math.min(best, toSegment(p, pts[i], pts[i + 1]));
  return best;
};

export const strip = (line: P[], width: number): { pts: P[]; tris: number[] } => {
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

// A colour a little lighter or darker.
export const shade = (rgb: number, k: number) => {
  const c = [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  return (c[0] << 16) | (c[1] << 8) | c[2];
};

export function rectFlat(a0: number, a1: number, r0: number, r1: number): { pts: P[]; tris: number[] } {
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
export function solidTri(solid: Solid, p0: [number, number, number], p1: [number, number, number], p2: [number, number, number], colour: number) {
  const area = (p1[0] - p0[0]) * (p2[2] - p0[2]) - (p2[0] - p0[0]) * (p1[2] - p0[2]);
  solid.tris.push(...(area > 0 ? [p0, p2, p1] : [p0, p1, p2]));
  solid.colours.push(colour);
}

// A car: its body and its cabin.
export function car(boxes: Box[], a: number, r: number, turn: number, colour: number) {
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
