// The countryside under short final (../countryside.ts) in the web view:
// its fields, yards, lanes and water as flat layers over the land, each
// kind one mesh; its hedges, walls, buildings, animals, cars and people as
// instanced boxes, its roofs, bales and silos, trees and bushes instanced,
// the mound and flyover in one mesh.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  OctahedronGeometry,
  Quaternion,
  Vector3,
  type Material,
  type Texture,
} from "three";

import { FLAT, LOOK, TREE, type Box, type Countryside, type FlatKind } from "../countryside";
import { layer, LAYER, repeat, standing } from "./shapes";
import { concreteTexture, fieldTexture, rowsTexture } from "./textures";

const UP = new Vector3(0, 1, 0);
const SIDEWAYS = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 2); // y onto x

// The flat things of one kind and level as one mesh: their colours in the
// vertices, their texture by the metre along their rows.
function flats(c: Countryside, kind: FlatKind, lift: number, map: Texture | null, tileM: number, water: Material): Mesh | null {
  const list = c.flats.filter((f) => f.kind === kind && f.lift === lift);
  if (!list.length) return null;
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const tint = new Color();
  for (const f of list) {
    tint.setHex(f.colour);
    const [ca, cr] = [Math.cos(f.along), Math.sin(f.along)];
    for (const i of f.tris) {
      const [a, r] = f.pts[i];
      pos.push(a, 0, r);
      // u across the rows, v along them.
      uv.push((-a * cr + r * ca) / tileM, (a * ca + r * cr) / tileM);
      col.push(tint.r, tint.g, tint.b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute(
    "normal",
    new BufferAttribute(
      new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3
    )
  );
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  const mat = kind === FLAT.water ? water : new MeshLambertMaterial({ vertexColors: true, map });
  return layer(g, mat, LAYER.fields + lift * 0.02);
}

// A box a metre each way standing on its base, without its floor; a
// hedge's without its ends too (they are never seen).
function unitBox(ends: boolean): BufferGeometry {
  type V = [number, number, number];
  const v: V[] = [];
  const n: V[] = [];
  const quad = (p: V[], nrm: V) => {
    v.push(p[0], p[1], p[2], p[0], p[2], p[3]);
    for (let k = 0; k < 6; k++) n.push(nrm);
  };
  // Each wound counter-clockwise seen from outside.
  quad(
    [
      [-0.5, 1, -0.5],
      [-0.5, 1, 0.5],
      [0.5, 1, 0.5],
      [0.5, 1, -0.5],
    ],
    [0, 1, 0]
  );
  quad(
    [
      [-0.5, 0, 0.5],
      [0.5, 0, 0.5],
      [0.5, 1, 0.5],
      [-0.5, 1, 0.5],
    ],
    [0, 0, 1]
  );
  quad(
    [
      [0.5, 0, -0.5],
      [-0.5, 0, -0.5],
      [-0.5, 1, -0.5],
      [0.5, 1, -0.5],
    ],
    [0, 0, -1]
  );
  if (ends) {
    quad(
      [
        [0.5, 0, 0.5],
        [0.5, 0, -0.5],
        [0.5, 1, -0.5],
        [0.5, 1, 0.5],
      ],
      [1, 0, 0]
    );
    quad(
      [
        [-0.5, 0, -0.5],
        [-0.5, 0, 0.5],
        [-0.5, 1, 0.5],
        [-0.5, 1, -0.5],
      ],
      [-1, 0, 0]
    );
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(v.flat()), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(n.flat()), 3));
  return g;
}

// A pitched roof a metre each way, its ridge along x, standing on y = 0.
function roofPrism(): BufferGeometry {
  type V = [number, number, number];
  const v: V[] = [];
  const quad = (p0: V, p1: V, p2: V, p3: V) => v.push(p0, p1, p2, p0, p2, p3);
  quad([-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0], [-0.5, 1, 0]);
  quad([0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, 0], [0.5, 1, 0]);
  v.push([0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 1, 0]);
  v.push([-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, 0]);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(v.flat()), 3));
  g.computeVertexNormals();
  return g;
}

const m = new Matrix4();
const q = new Quaternion();
const s = new Vector3();
const p = new Vector3();
const tint = new Color();

// Many of one geometry, each placed by `place` and coloured: one draw call.
function instanced<T>(geometry: BufferGeometry, list: T[], place: (t: T) => number): InstancedMesh {
  const mesh = new InstancedMesh(geometry, new MeshLambertMaterial({ flatShading: true }), list.length);
  list.forEach((t, i) => {
    const colour = place(t);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, tint.setHex(colour));
  });
  mesh.frustumCulled = false;
  return standing(mesh);
}

const placeBox = (b: Box) => {
  q.setFromAxisAngle(UP, -b.turn); // its x along the turn (a toward r)
  m.compose(p.set(b.a, b.y0, b.r), q, s.set(b.w, b.h, b.d));
  return b.colour;
};

export function countryside3d(c: Countryside, water: Material): Group {
  const group = new Group();

  // The flat things, level by level.
  const field = repeat(fieldTexture(), 1, 1);
  const rows = rowsTexture();
  const concrete = concreteTexture();
  for (let lift = 0; lift <= 4; lift++) {
    for (const [kind, map, tile] of [
      [FLAT.field, field, 40],
      [FLAT.rows, rows, 24],
      [FLAT.paved, concrete, 20],
      [FLAT.gravel, field, 12],
      [FLAT.water, null, 1],
      [FLAT.tarmac, concrete, 30],
    ] as [FlatKind, Texture | null, number][]) {
      const mesh = flats(c, kind, lift, map, tile, water);
      if (mesh) group.add(mesh);
    }
  }

  // Hedges (no ends), then everything else that is a box.
  group.add(
    instanced(
      unitBox(false),
      c.boxes.filter((b) => b.look === LOOK.leafy),
      placeBox
    )
  );
  group.add(
    instanced(
      unitBox(true),
      c.boxes.filter((b) => b.look !== LOOK.leafy),
      placeBox
    )
  );
  group.add(
    instanced(roofPrism(), c.roofs, (r) => {
      q.setFromAxisAngle(UP, -r.turn);
      m.compose(p.set(r.a, r.y0, r.r), q, s.set(r.w, r.rise, r.d));
      return r.colour;
    })
  );
  const cyl = new CylinderGeometry(1, 1, 1, 8);
  group.add(
    instanced(cyl, c.cylinders, (k) => {
      if (k.upright) {
        q.identity();
        m.compose(p.set(k.a, k.y + k.length / 2, k.r), q, s.set(k.radius, k.length, k.radius));
      } else {
        q.setFromAxisAngle(UP, -k.turn).multiply(SIDEWAYS);
        m.compose(p.set(k.a, k.y, k.r), q, s.set(k.radius, k.length, k.radius));
      }
      return k.colour;
    })
  );

  // Trees and bushes: crowns sitting on the ground, as the airport's woods.
  const crown = new IcosahedronGeometry(1, 0);
  crown.translate(0, 1, 0);
  const cone = new ConeGeometry(1, 1, 6);
  cone.translate(0, 0.5, 0);
  const bush = new OctahedronGeometry(1, 0);
  bush.translate(0, 1, 0);
  const turned = (k: number) => q.setFromAxisAngle(UP, (k * 2.399) % (Math.PI * 2));
  const kind = (k: number) => c.trees.filter((t) => t.kind === k);
  group.add(
    instanced(crown, kind(TREE.broadleaf), (t) => {
      m.compose(p.set(t.a, 0, t.r), turned(t.a + t.r), s.set(t.radius, t.height / 2, t.radius));
      return t.colour;
    })
  );
  group.add(
    instanced(cone, kind(TREE.conifer), (t) => {
      m.compose(p.set(t.a, 0, t.r), turned(t.a), s.set(t.radius, t.height, t.radius));
      return t.colour;
    })
  );
  group.add(
    instanced(bush, kind(TREE.bush), (t) => {
      m.compose(p.set(t.a, 0, t.r), turned(t.r), s.set(t.radius, t.height / 2, t.radius));
      return t.colour;
    })
  );

  // The mound and flyover.
  const pos: number[] = [];
  const col: number[] = [];
  c.solid.tris.forEach((v, i) => {
    pos.push(v[0], v[1], v[2]);
    tint.setHex(c.solid.colours[Math.floor(i / 3)]);
    col.push(tint.r, tint.g, tint.b);
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  g.computeVertexNormals();
  group.add(standing(new Mesh(g, new MeshLambertMaterial({ vertexColors: true, flatShading: true }))));
  return group;
}
