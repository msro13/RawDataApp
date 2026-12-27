// The airport fringe, inspired by the junctions, villages and freight parks
// on final at CDG. Both windshields use the same ground plan.
import {
  car, faceUp, FLAT, laneL, laneR, LOOK, rectFlat, shade, solidTri, strip, toLine, TREE,
  type Countryside, type FlatKind, type Look, type P,
} from "./countrysideGeometry";
import { rng } from "./three/textures";

// u along the divided road, v along the flyover, both at 45° to final.
const crossing = (u: number, v: number): P => [-1400 + (u - v) * Math.SQRT1_2, (u + v) * Math.SQRT1_2];
const main: P[] = [
  [-2260, -1319], [-2200, -1080], [-2110, -830], [-2010, -660],
  crossing(-680, 0), crossing(-320, 0), crossing(0, 0), crossing(320, 0),
  crossing(390, 0), [-1110, 322], [-1106, 378], [-1110, laneR(-1110)],
];
const link: P[] = [
  [-820, -1307], [-832, -1030], [-872, -775], [-945, -515],
  crossing(0, -530), crossing(0, -138), crossing(0, 138), crossing(0, 530),
  [-1930, 576], [-2070, 790], [-2170, 1050], [-2220, 1471],
];
type Site = [a0: number, a1: number, r0: number, r1: number];
const depots: Site[] = [
  [-2910, -2490, -785, -418],
  [-2890, -2550, -376, -254],
  [-967, -785, -387, -255],
];
const village: Site = [-2960, -2510, 267, 427];
// Reserve the roadside strip as far as the lane too, so no hedge closes
// the warehouse entrances or the ends of the village streets.
const sites: Site[] = [
  [village[0], village[1], village[2], 456],
  ...depots.map(([a0, a1, r0, r1]): Site =>
    [a0, a1, Math.min(r0, laneL(a0), laneL(a1)), Math.max(r1, laneL(a0), laneL(a1))]
  ),
];
const pond: P = [-805, 234];

// Leave room for complete plots, verges and banks before growing hedges,
// scattering livestock or siting farms. The lanes remain open through them.
export function atLandmark(p: P, margin: number): boolean {
  const [a, r] = p;
  if (Math.max(Math.abs(a + 1400), Math.abs(r)) < 277 + margin) return true;
  if (toLine(p, main) < 23 + margin || toLine(p, link) < 15 + margin) return true;
  if (Math.hypot((a - pond[0]) / (231 + margin), (r - pond[1]) / (139 + margin)) < 1) return true;
  return sites.some(([a0, a1, r0, r1]) =>
    a >= a0 - margin && a <= a1 + margin && r >= r0 - margin && r <= r1 + margin
  );
}

// A smooth curve through the ends, tangent to each road where it joins.
function curve(p: P, q: P, s: P, t: P, steps: number): P[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const x = i / steps, y = 1 - x;
    const at = (k: number) => y ** 3 * p[k] + 3 * y * y * x * q[k] + 3 * y * x * x * s[k] + x ** 3 * t[k];
    return [at(0), at(1)];
  });
}

export function layLandmarks(land: Countryside) {
  const rand = rng(104);
  const band = (line: P[], width: number, kind: FlatKind, colour: number, lift: number) =>
    land.flats.push({ kind, colour, ...strip(line, width), along: 0, lift });
  const lot = (site: Site, colour: number, kind: FlatKind = FLAT.paved) =>
    land.flats.push({ kind, colour, ...rectFlat(...site), along: 0, lift: 1 });
  const block = ([a, r]: P, w: number, d: number, h: number, colour: number, y0 = 0, turn = 0, look: Look = LOOK.plain) =>
    land.boxes.push({ a, r, w, d, h, colour, y0, turn, look });
  const tree = ([a, r]: P, size: number) => {
    const radius = size * (0.72 + 0.4 * rand());
    land.trees.push({ a, r, radius, height: radius * (1.6 + rand()), kind: TREE.broadleaf, colour: shade(0x486136, 0.8 + 0.5 * rand()) });
  };

  // Cut grass across the whole junction, including the land inside the loops.
  lot([-1656, -1144, -256, 256], 0x617142, FLAT.field);
  // Grass verges, concrete shoulders and asphalt. The short ramps share
  // the carriageways' surface, with a second, tighter curve inside each.
  const road = (line: P[], width: number) => {
    band(line, width + 10, FLAT.field, 0x617142, 1);
    band(line, width + 2.6, FLAT.paved, 0xe7dfc9, 2);
    band(line, width, FLAT.tarmac, 0x858889, 3);
  };
  road(main, 26);
  road(link.slice(0, 6), 16);
  road(link.slice(6), 16);
  band(main.slice(0, -1), 3.5, FLAT.paved, 0x8c966a, 4);
  for (const side of [-1, 1]) {
    for (let u = -650; u < 374; u += 20) {
      band([crossing(u, side * 7.5), crossing(u + 8, side * 7.5)], 0.55, FLAT.paved, 0xfffce9, 4);
    }
    for (const way of [-1, 1]) {
      const turn = ([u, v]: P) => crossing(side * u, way * v);
      const outer = curve([360, 10], [226, 10], [5, 245], [5, 365], 16).map(turn);
      road(outer, 8);
      const loop = [
        ...curve([36, 10], [114, 13], [141, 54], [108, 99], 9),
        ...curve([108, 99], [76, 144], [5, 205], [5, 143], 11).slice(1),
      ].map(turn);
      road(loop, 7);
      // A low copse in each of the four islands.
      for (let k = 0; k < 13; k++) tree(turn([43 + rand() * 45, 50 + rand() * 38]), 4.8);
      const i = side === way ? 6 : 12;
      const [a, r] = loop[i], [na, nr] = loop[i + 1];
      car(land.boxes, a, r, Math.atan2(nr - r, na - a), 0xe0e1dc);
      // Shrubs along the outside bank, broken up by gaps in the planting.
      for (let k = 0; k < 18; k++) {
        const p = turn([110 + rand() * 50, 182 + rand() * 30]);
        if (toLine(p, outer) > 12 && toLine(p, loop) > 14) tree(p, 4);
      }
    }
  }

  // The link climbs on grass banks to a concrete bridge. The deck clears
  // both carriageways, with piers outside the hard shoulders.
  type Vertex = [number, number, number];
  const point = (u: number, v: number, h: number): Vertex => {
    const [a, r] = crossing(u, v);
    return [a, h, r];
  };
  const quad = (a: Vertex, b: Vertex, c: Vertex, d: Vertex, colour: number) => {
    solidTri(land.solid, a, b, c, colour);
    solidTri(land.solid, a, c, d, colour);
  };
  const deck = 7.4;
  const angle = -Math.PI / 4;
  block(crossing(0, 0), 72, 18, 1.25, 0x777878, deck - 1.25, angle);
  for (const side of [-1, 1]) {
    const base = side * 138, top = side * 36;
    const ramp = (u: number, offset = 0) => point(u, base, 0.04 + offset);
    const crest = (u: number, offset = 0) => point(u, top, deck + offset);
    quad(ramp(-9), ramp(9), crest(9), crest(-9), 0x595b5e);
    quad(ramp(-0.3, 0.05), ramp(0.3, 0.05), crest(0.3, 0.05), crest(-0.3, 0.05), 0xe6dec4);
    block(crossing(0, side * 24), 2, 15, deck - 1.2, 0xbcbab1, 0, angle);
    block(crossing(0, top), 3, 18, deck - 0.05, 0x9b9b93, 0, angle);
    block(crossing(side * 8.7, 0), 72, 0.6, 1, 0xeae3d5, deck, angle);
    for (const sign of [-1, 1]) {
      const edge = sign * 9;
      quad(ramp(edge), ramp(sign * 13), point(sign * 23, top, 0), crest(edge), 0x72804b);
      quad(ramp(edge, 0.1), ramp(sign * 8, 0.1), crest(sign * 8, 0.1), crest(edge, 0.1), 0xe0dac9);
    }
  }
  block(crossing(0, 0), 72, 0.6, 0.07, 0xe6dec4, deck, angle);
  const truck = (u: number, v: number, turn: number, y: number, colour: number) => {
    const [a, r] = crossing(u, v);
    block([a, r], 13, 2.7, 3.4, 0xe8e8e4, y + 0.5, turn);
    block([a, r], 13, 2.4, 0.6, 0x353639, y, turn);
    block([a + 8 * Math.cos(turn), r + 8 * Math.sin(turn)], 3, 2.6, 2.9, colour, y + 0.5, turn);
  };
  truck(4, -9, angle, deck, 0xcd482e);
  truck(-224, 10, Math.PI / 4, 0, 0x266896);
  truck(135, -10, -3 * Math.PI / 4, 0, 0xa53c30);
  for (const u of [-498, -375, -285, -178, -86, 73, 176, 232, 315]) {
    const side = rand() < 0.5 ? 1 : -1;
    car(land.boxes, ...crossing(u, side * 5), side > 0 ? Math.PI / 4 : -3 * Math.PI / 4, rand() < 0.5 ? 0x30485a : 0xe7e6db);
  }

  // Warehouses either side of the left lane. Raised roof lights, a fascia,
  // loading doors, backed-in trailers and small offices distinguish them
  // from the farm sheds, even at the shallow angle of the glide path.
  for (const site of depots) {
    lot(site, 0xbab9b1);
    const [a0, a1, r0, r1] = site;
    const r = r1 < -400 ? r1 : r0;
    for (const a of [a0 + 13, a1 - 13]) band([[a, r], [a, laneL(a)]], 10, FLAT.paved, 0xbab9b1, 2);
  }
  function warehouse(a: number, r: number, w: number, d: number, h: number, trim: number) {
    const front = r + d / 2;
    block([a, r], w, d, h, 0xadb7be, 0, 0, LOOK.metal);
    block([a, r], w + 1.5, d + 1.5, 1.6, trim, h - 1.6);
    block([a, r], w + 2, d + 2, 0.55, 0xd5d9d8, h);
    for (let k = -1; k <= 1; k++) block([a, r + k * d / 4], w - 12, 3, 0.4, 0x8798a4, h + 0.55);
    for (let i = 0; i < 5; i++) {
      const bay = a + (i - 2) * w / 6;
      block([bay, front], 5.2, 0.7, 5, 0x384554);
      if (i % 2 === 0) {
        block([bay, front + 7], 2.7, 13, 3.5, i === 2 ? trim : 0xe6e5dc, 0.55);
        block([bay, front + 7], 2.4, 12, 0.6, 0x31343a);
      }
      band([[bay - 3.5, front], [bay - 3.5, front + 17]], 0.4, FLAT.paved, 0xfff0a2, 2);
    }
    block([a - w / 2, r + d / 4], 13, 25, 7, 0xe0dfd6);
    block([a - w / 2, r + d / 4], 13.4, 25.4, 1.5, 0x456375, 4);
  }
  warehouse(-2805, -690, 145, 130, 15, 0x374e68);
  warehouse(-2610, -690, 168, 130, 12, 0x477786);
  warehouse(-2765, -520, 208, 82, 11, 0x9d503d);
  warehouse(-2715, -332, 235, 63, 13, 0x374e68);
  warehouse(-875, -343, 127, 65, 12, 0x325d7e);
  for (const a of [-2640, -2630, -2620, -2610, -2600, -2590, -2580, -2570]) {
    block([a, -455], 8, 24, 3.4, rand() > 0.5 ? 0x974737 : 0x405e75);
  }
  for (const a of [-2610, -2575, -2540]) {
    for (const r of [-534, -500]) {
      land.cylinders.push({ a, r, y: 0, radius: 13, length: 10, upright: true, turn: 0, colour: 0xe1e0d8 });
    }
  }

  // A village along the opposite lane. Three side streets and a green by
  // the church, with small groups of tiled and slate roofs.
  lot(village, 0x7d8956, FLAT.field);
  band([[-2940, 289], [-2530, 289]], 7, FLAT.tarmac, 0x898989, 3);
  for (const a of [-2890, -2750, -2580]) {
    band([[a, 289], [a, laneR(a)]], 7, FLAT.tarmac, 0x898989, 3);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const ha = a + side * (19 + rand() * 7), r = 311 + k * 24;
        const h = rand() < 0.5 ? 4 : 6;
        block([ha, r], 10, 15, h, 0xe1d7c6, 0, 0, LOOK.house);
        land.roofs.push({ a: ha, r, w: 16.5, d: 11, y0: h, rise: 3.4, turn: Math.PI / 2, colour: rand() < 0.6 ? 0x9d5038 : 0x555761 });
        block([ha - 5, r], 0.3, 10, 1.5, 0x808689, h - 2);
        if (k % 2 === 0) tree([ha + side * 16, r], 5);
        else car(land.boxes, ha - side * 11, r + 4, Math.PI / 2, rand() < 0.5 ? 0x9d302a : 0xe9e9e9);
      }
    }
  }
  block([-2672, 345], 18, 43, 9, 0xdad1bc, 0, 0, LOOK.house);
  land.roofs.push({ a: -2672, r: 345, w: 45, d: 19, y0: 9, rise: 7, turn: Math.PI / 2, colour: 0x454954 });
  block([-2672, 321], 11, 11, 22, 0xd6c6ac);
  land.roofs.push({ a: -2672, r: 321, w: 12, d: 12, y0: 22, rise: 8, turn: 0, colour: 0x454954 });

  // A balancing pond between the approach lights and the airport road.
  // Three concentric outlines give the water a muddy shore and grass bank.
  const n = 36;
  const rim = (i: number, scale: number): P => {
    const t = i * 2 * Math.PI / n;
    const f = scale * (1 + 0.11 * Math.sin(3 * t) + 0.05 * Math.cos(5 * t));
    return [pond[0] + 186 * f * Math.cos(t), pond[1] + 108 * f * Math.sin(t)];
  };
  for (const [scale, kind, colour, lift] of [
    [1, FLAT.field, 0x53643b, 1], [0.87, FLAT.gravel, 0xaba080, 2], [0.82, FLAT.water, 0x466976, 3],
  ] as const) {
    const pts = [pond], tris: number[] = [];
    for (let i = 0; i < n; i++) {
      pts.push(rim(i, scale));
      tris.push(0, 1 + i, 1 + (i + 1) % n);
    }
    land.flats.push({ kind, colour, pts, tris: faceUp(pts, tris), along: 0, lift, shore: kind === FLAT.water ? pts.slice(1) : undefined });
  }
  for (let i = 0; i < n; i++) {
    if (i % 7 < 2) continue;
    tree(rim(i, 0.96), 3.5 + rand() * 3);
    tree(rim(i + 0.4, 1.04), 3 + rand() * 2);
    for (let j = 0; j < 5; j++) {
      const [a, r] = rim(i + rand(), 0.84 + rand() * 0.045);
      land.trees.push({ a, r, radius: 2 + rand(), height: 1.7 + rand(), kind: TREE.bush, colour: shade(0x758245, 0.8 + rand() * 0.4) });
    }
  }

  // Inside the fence, the rescue apron joins the east service road.
  // Keep the hangar, helicopter and emergency vehicles well away from
  // the glideslope mast at (300, 157) and the approach lights.
  lot([24, 225, 228, 368], 0xbabbb9);
  band([[205, 366], [205, 415], [300, 415]], 10, FLAT.tarmac, 0x898989, 3);
  const red = 0xb83326, glass = 0x324855, white = 0xeff0eb;
  block([105, 343], 134, 49, 12, 0xb8c1c6, 0, 0, LOOK.metal);
  block([105, 343], 136, 51, 2, red, 11);
  block([105, 343], 138, 53, 0.6, 0xe1e4e6, 13);
  for (const a of [64, 112, 145]) {
    block([a, 318], a === 64 ? 36 : 24, 1, 9.5, glass);
    block([a, 317.4], a === 64 ? 35 : 23, 0.5, 2, 0x899aa3, 5);
    block([a, 342], 6, 31, 0.5, 0x8c999d, 13.6);
  }
  block([181, 341], 18, 30, 17, 0xe1dfd4);
  block([181, 341], 19, 31, 3, glass, 14);
  block([181, 341], 20, 32, 0.9, white, 17);
  block([181, 341], 0.6, 0.6, 8, 0x939699, 17.9);
  for (const a of [110, 125, 140]) {
    const paint = a === 125 ? 0xd7e34a : red;
    block([a, 298], 3.2, 10, 2.9, paint, 0.6);
    block([a, 294], 3.3, 2.3, 1.35, glass, 2);
    block([a, 298], 3.25, 10.1, 0.45, white, 1.4);
    block([a, 294], 2.5, 0.55, 0.35, 0x2679a4, 3.5);
    for (const r of [295, 301]) block([a, r], 3.35, 1.8, 1.15, 0x242628);
  }
  // Twin pads. The nearer one has a rescue helicopter on its skids.
  for (const a of [66, 169]) {
    const circle = Array.from({ length: 33 }, (_, i): P => [a + 23 * Math.cos(i * Math.PI / 16), 265 + 23 * Math.sin(i * Math.PI / 16)]);
    band(circle, 1.4, FLAT.paved, 0xffffac, 2);
    band([[a, 258], [a, 272]], 3, FLAT.paved, 0xffffff, 2);
    for (const r of [258, 272]) band([[a - 11, r], [a + 11, r]], 3, FLAT.paved, 0xffffff, 2);
  }
  for (const r of [263.8, 266.2]) {
    block([66, r], 6, 0.2, 0.25, glass);
    for (const a of [64, 68]) block([a, r], 0.22, 0.22, 1.4, glass);
  }
  land.cylinders.push({ a: 66, r: 265, y: 2.25, radius: 1.55, length: 6, upright: false, turn: 0, colour: red });
  land.cylinders.push({ a: 62.4, r: 265, y: 2.3, radius: 1.35, length: 1.8, upright: false, turn: 0, colour: glass });
  block([66, 265], 4.5, 3, 1, white, 2.3);
  block([73, 265], 9, 0.65, 0.75, red, 2.3);
  block([77, 265], 1, 0.3, 3.4, red, 1.6);
  block([66, 265], 0.45, 0.45, 1.5, glass, 3.4);
  for (const turn of [0.4, 0.4 + Math.PI / 2]) block([66, 265], 15, 0.33, 0.12, 0x24262a, 4.9, turn);
}
