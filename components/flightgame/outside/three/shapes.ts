// The 3D windshield's building blocks, for the airport (airport.ts) and the
// land round it (surroundings.ts): the order the flat things are drawn in,
// flat polygons, boxes, plain materials, geometry coloured by its vertices.
//
// In the runway's own axes: x along it from the threshold (a), z right of
// its centreline (r), y up. The flat things (the land, the paving, the
// markings, the roads) are drawn in layers, each over the last, without the
// depth test: the depth buffer cannot tell a marking 2 cm above the runway
// from the runway a few kilometres away. Everything standing on them is
// drawn after, with the depth test.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  type Material,
  type Object3D,
  type Texture,
} from "three";

// The layers of flat things, drawn in this order.
export const LAYER = {
  sky: -10,
  cloud: -5,
  ground: 0,
  fields: 0.1, // the countryside's fields, yards and lanes (countryside3d.ts), up to 0.18
  woods: 0.25, // the woods' floor
  road: 0.5,
  apron: 1,
  taxiway: 2,
  runway: 3,
  rubber: 4,
  marking: 5,
  standing: 10, // buildings, aircraft, trees, hills: depth-tested
  lights: 50,
  inCloud: 100,
} as const;

export type P = [a: number, r: number];

// Flat polygons (convex, corners in order) at height 0, as one geometry;
// the texture `tile` m a repeat, in the runway's axes.
export function flat(polys: P[][], tile = 20): BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  for (const given of polys) {
    // Wound to face up, whichever way the corners were given.
    let area = 0;
    given.forEach(([a, r], i) => {
      const [a2, r2] = given[(i + 1) % given.length];
      area += a * r2 - a2 * r;
    });
    const poly = area > 0 ? given : [...given].reverse();
    for (let i = 1; i < poly.length - 1; i++) {
      for (const [a, r] of [poly[0], poly[i + 1], poly[i]]) {
        pos.push(a, 0, r);
        uv.push(r / tile, a / tile);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  return g;
}

export const rect = (a0: number, a1: number, r0: number, r1: number): P[] => [
  [a0, r0],
  [a1, r0],
  [a1, r1],
  [a0, r1],
];

// A strip `width` m wide from one point to another (a road).
export function strip([a0, r0]: P, [a1, r1]: P, width: number): P[] {
  const len = Math.hypot(a1 - a0, r1 - r0) || 1;
  const [na, nr] = [(-(r1 - r0) / len) * (width / 2), ((a1 - a0) / len) * (width / 2)];
  return [
    [a0 - na, r0 - nr],
    [a1 - na, r1 - nr],
    [a1 + na, r1 + nr],
    [a0 + na, r0 + nr],
  ];
}

export function layer(geometry: BufferGeometry, material: Material, order: number): Mesh {
  material.depthTest = false;
  const m = new Mesh(geometry, material);
  m.renderOrder = order;
  m.frustumCulled = false;
  return m;
}

export function box(a0: number, a1: number, r0: number, r1: number, h: number, y0 = 0): BoxGeometry {
  const g = new BoxGeometry(a1 - a0, h, r1 - r0);
  g.translate((a0 + a1) / 2, y0 + h / 2, (r0 + r1) / 2);
  return g;
}

export function lambert(colour: string, map?: Texture): MeshLambertMaterial {
  return new MeshLambertMaterial({ color: new Color(colour), map: map ?? null });
}

export function repeat(t: Texture, x: number, y: number): Texture {
  const c = t.clone();
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
}

export function standing<T extends Mesh | InstancedMesh | Object3D>(m: T): T {
  m.renderOrder = LAYER.standing;
  return m;
}

// A geometry painted one colour through its vertices (to be merged with
// others into one mesh, drawn with `vertexColors`).
export function coloured(g: BufferGeometry, colour: string): BufferGeometry {
  const gi = g.index ? g.toNonIndexed() : g;
  const c = new Color(colour);
  const n = gi.getAttribute("position").count;
  gi.setAttribute("color", new BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
  // Only what every part has, so they merge.
  for (const name of Object.keys(gi.attributes)) if (!["position", "normal", "color"].includes(name)) gi.deleteAttribute(name);
  return gi;
}
