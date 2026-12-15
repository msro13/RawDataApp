// Bakes the user's A321 (assets/airbus-a321-232, a Blender export) into the
// geometry the landing's replay draws (components/flightgame/outside/three/
// a321.data.ts). One indexed body, grouped by finish. The new UVs map the
// livery in a321Paint.ts. The moving gear is made separately in a321Gear.ts.
//
//   node scripts/aircraft/bake.mjs
//
// What it changes in the model:
//   - the cartoon eyes and the mouth are left out;
//   - the elevators, the rudder, the ailerons, the flaps, the main legs' side
//     stays and the right wing's flap fairings came out of Blender sheared,
//     off their places: the first three are made again in the notches the
//     fixed surfaces leave for them, the fairings are the left wing's,
//     mirrored; the flaps, which move, are made in a321.ts;
//   - the exported wheels place the body relative to the flight model;
//     the cabin windows are painted into the skin with their frames;
//   - the nose is joined to the cabin (a step of a few cm between them), and
//     the normals are smoothed over the seams.
import { Buffer } from "node:buffer";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { LatheGeometry, Matrix3, Matrix4, Quaternion, Vector2, Vector3 } from "three";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SOURCE = join(root, "assets/airbus-a321-232/source/airbus a321-232.glb");
const OUT = join(root, "components/flightgame/outside/three/a321.data.ts");

const LENGTH_M = 44.51; // the A321's
// The A320's main wheels in the flight model, m from the centre of gravity.
const MAIN = { aft: 1.405, below: 2.996 };
const CREASE = Math.cos((40 * Math.PI) / 180);
const SCALE = 1000; // positions in mm (int16: up to 32 m)

// ---- The file ----

const file = readFileSync(SOURCE);
const jsonLen = file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20, 20 + jsonLen).toString("utf8"));
const bin = file.subarray(20 + jsonLen + 8);
const KIND = { 5126: ["readFloatLE", 4], 5125: ["readUInt32LE", 4], 5123: ["readUInt16LE", 2] };
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3 };
function accessor(i) {
  const a = gltf.accessors[i];
  const view = gltf.bufferViews[a.bufferView];
  const [read, bytes] = KIND[a.componentType];
  const n = SIZE[a.type];
  const step = view.byteStride ?? n * bytes;
  const from = (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return Array.from({ length: a.count }, (_, k) => Array.from({ length: n }, (_, c) => bin[read](from + k * step + c * bytes)));
}

const parent = new Map(gltf.nodes.flatMap((n, i) => (n.children ?? []).map((c) => [c, i])));
function world(i) {
  const n = gltf.nodes[i];
  const m = new Matrix4().compose(new Vector3(...(n.translation ?? [0, 0, 0])), new Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new Vector3(...(n.scale ?? [1, 1, 1])));
  return parent.has(i) ? world(parent.get(i)).multiply(m) : m;
}
const named = (name) => {
  const i = gltf.nodes.findIndex((n) => n.name === name);
  if (i < 0) throw new Error(`no part "${name}" in the model`);
  return i;
};
const under = (i) => [i, ...(gltf.nodes[i].children ?? []).flatMap(under)];

// Use the original material to tell glass from paint and the intake lips
// from the cowl. The export's texture has no useful surface detail.
function triangles(i) {
  const m = world(i);
  const normal = new Matrix3().getNormalMatrix(m);
  return gltf.meshes[gltf.nodes[i].mesh].primitives.flatMap((prim) => {
    const material = gltf.materials[prim.material].name;
    const pos = accessor(prim.attributes.POSITION).map((v) => new Vector3(...v).applyMatrix4(m));
    const nor = accessor(prim.attributes.NORMAL).map((v) => new Vector3(...v).applyMatrix3(normal).normalize());
    const index = accessor(prim.indices).flat();
    const tris = [];
    for (let k = 0; k < index.length; k += 3) {
      tris.push({ material, at: [0, 1, 2].map((c) => ({ p: pos[index[k + c]].clone(), n: nor[index[k + c]].clone() })) });
    }
    return tris;
  });
}
const mirrored = (tris) =>
  tris.map(({ at }) => ({ at: at.map(({ p, n }) => ({ p: new Vector3(-p.x, p.y, p.z), n: new Vector3(-n.x, n.y, n.z) })) }));

// ---- Into the replay's axes: metres, the nose along −z ----

const spanOf = (tris, axis) => {
  const v = tris.flatMap((t) => t.at.map((c) => c.p[axis]));
  return [Math.min(...v), Math.max(...v)];
};
const hull = named("airbus a321");
const hullTris = triangles(hull);
const [tail, nose] = spanOf(hullTris, "z");
const size = LENGTH_M / (nose - tail);
{
  // Move the nose's last ring onto the cabin's first.
  const JOIN = 7.86 / 7.34;
  const near = hullTris.flatMap((t) => t.at).filter((c) => Math.abs(c.p.z - JOIN) < 0.01 && Math.hypot(c.p.x, c.p.y) > 0.28);
  const cabin = near.filter((c) => Math.abs(c.p.z - JOIN) < 0.0007).map((c) => c.p.clone());
  for (const c of near) {
    const to = cabin.reduce((a, b) => (b.distanceTo(c.p) < a.distanceTo(c.p) ? b : a));
    if (to.distanceTo(c.p) < 0.02) c.p.copy(to);
  }
}
// Original left wheel pair, before changing axes.
const wheels = ["Cylinder.019", "Cylinder.023"].flatMap((n) => triangles(named(n)));
const [wheelAft, wheelFwd] = spanOf(wheels, "z");
const axle = (wheelAft + wheelFwd) / 2;
const ground = spanOf(wheels, "y")[0];
const place = (tris) => {
  for (const { at } of tris) {
    for (const c of at) {
      c.p.set(-c.p.x * size, (c.p.y - ground) * size - MAIN.below, -(c.p.z - axle) * size + MAIN.aft);
      c.n.set(-c.n.x, c.n.y, -c.n.z);
    }
  }
  return tris;
};
const part = (...names) => place(names.flatMap((n) => triangles(named(n))));

// ---- The surfaces made again ----

// A wedge between two sections: at each its hinge (upper and lower corner)
// and its trailing edge.
const plain = (pts) => {
  const n = new Vector3().subVectors(pts[1], pts[0]).cross(new Vector3().subVectors(pts[2], pts[0])).normalize();
  return { at: pts.map((p) => ({ p: p.clone(), n: n.clone() })) };
};
function wedge([u0, l0, t0], [u1, l1, t1]) {
  const middle = [u0, l0, t0, u1, l1, t1].reduce((s, p) => s.add(p), new Vector3()).multiplyScalar(1 / 6);
  const quads = [[u0, u1, t1, t0], [l0, l1, t1, t0], [u0, u1, l1, l0]].flatMap(([a, b, c, d]) => [[a, b, c], [a, c, d]]);
  return [...quads, [u0, l0, t0], [u1, l1, t1]].map(plain).map((t) => {
    // Facing out.
    if (t.at[0].n.dot(new Vector3().subVectors(t.at[0].p, middle)) < 0) t.at.forEach((c) => c.n.negate());
    return t;
  });
}
// A corner of the model's, as read off its meshes: at 7.34 m to its unit, x
// left, y up, z ahead.
const at = (x, y, z) => place([{ at: [{ p: new Vector3(x, y, z).divideScalar(7.34), n: new Vector3() }] }])[0].at[0].p;
const both = (make) => [1, -1].flatMap(make);
const surfaces = {
  // The elevators.
  elevators: both((s) => wedge([at(s * 1.34, 1.31, -28.02), at(s * 1.35, 1.11, -28.02), at(s * 1.32, 1.2, -28.86)], [at(s * 5.74, 1.52, -29.09), at(s * 5.74, 1.43, -29.13), at(s * 5.72, 1.47, -29.67)])),
  // The rudder, between its sides.
  rudder: wedge([at(0.12, 2.2, -27.38), at(-0.11, 2.2, -27.37), at(0, 2.2, -28.89)], [at(0.06, 7.34, -29.06), at(-0.05, 7.34, -28.99), at(0, 7.34, -30.03)]),
  // The ailerons, up.
  ailerons: both((s) => wedge([at(s * 12.84, 0.33, -12.27), at(s * 12.83, -0.02, -12.27), at(s * 12.83, 0.15, -12.76)], [at(s * 16.22, 0.57, -13.45), at(s * 16.22, 0.35, -13.45), at(s * 16.2, 0.5, -13.87)])),
};

// ---- Finishes and UVs ----

// In metres, [left, top, width, height]. The fuselage's two sides occupy
// separate halves of one map so that its lettering reads on both sides.
const layout = {
  fuselage: [-22, 4.25, 46, 5.75],
  fin: [14, 9.5, 9, 7.5],
  nacelle: [-5, 0.75, 5.5, 2.75],
  wing: [0, 3, 19, 11],
};
const parts = {};
function add(surface, tris) {
  (parts[surface] ??= []).push(...tris);
}
// The radome has only a few rings. Split long edges once along the
// curve given by the endpoint tangents, so a glint follows a round nose.
function roundNose(t) {
  if (t.at.every(({ p }) => p.z > -20.7)) return [t];
  const midpoint = (a, b) => {
    const p = a.p.clone().lerp(b.p, 0.5);
    const d = b.p.clone().sub(a.p);
    if (Math.abs(d.z) > 0.2) {
      p.addScaledVector(a.n, -d.dot(a.n) / 8).addScaledVector(b.n, d.dot(b.n) / 8);
    }
    return { p, n: a.n.clone().add(b.n).normalize() };
  };
  const [a, b, c] = t.at;
  const u = midpoint(a, b);
  const v = midpoint(b, c);
  const w = midpoint(c, a);
  return [[a, u, w], [u, b, v], [v, c, w], [u, v, w]].map((at) => ({ material: t.material, at }));
}
for (const t of place(hullTris).flatMap(roundNose)) {
  const exhaust = t.at.every(({ p }) => p.z > 22.8);
  // The front and side cockpit panes have different material names.
  const glass = t.material === "cockpit glass" || t.material === "eyes (togglable)";
  add(exhaust ? "duct" : glass ? "glass" : "fuselage", [t]);
}
add("fuselage", part("gear and fuel tank bay", "Cube.033", "Cube.034", "front gear main doors 1", "front gear main doors 2"));
add("fin", [...part("vertical stabilizer"), ...surfaces.rudder]);
add("wing", [...part("wing 1", "wing 2"), ...surfaces.ailerons]);
const fairings = part("e7", "e8", "e9", "e 10", " e 11", "e12");
add("panel", [...part("horozontal stablizer", "horozontal stabilizer 2"), ...surfaces.elevators, ...fairings, ...mirrored(fairings)]);

// Aerials along the crown. The wedge runs from the foot to the tip.
for (const z of [-15.7, -7.1, 8.9]) {
  const section = (y, a, b) => [new Vector3(0.03, y, a), new Vector3(-0.03, y, a), new Vector3(0, y, b)];
  add("fuselage", wedge(section(3.46, z, z + 0.45), section(3.87, z + 0.26, z + 0.4)));
}

// The export's lip is a single thin edge. Roll it back into the intake,
// matching the cowl's 32-sided elliptical section at z = -4.55 m. The
// dark lining ends in a disc just behind the fan, closing the see-through
// gaps between blades.
function intake(x, surface, profile) {
  const g = new LatheGeometry(profile.map(([r, z]) => new Vector2(r, z)), 32);
  g.rotateX(Math.PI / 2).scale(1, 1.032, 1).translate(x, -0.605, 0);
  const at = Array.from(g.index.array, (i) => ({
    p: new Vector3().fromBufferAttribute(g.attributes.position, i),
    n: new Vector3().fromBufferAttribute(g.attributes.normal, i).normalize(),
  }));
  for (let i = 0; i < at.length; i += 3) add(surface, [{ at: at.slice(i, i + 3) }]);
}
for (const [pylon, x] of [["pylon", -5.895], ["pylon 2", 5.85]]) {
  intake(x, "lip", [[0.913, -4.54], [0.906, -4.65], [0.916, -4.714], [0.94, -4.744],
    [0.969, -4.742], [0.994, -4.708], [1.013, -4.633], [1.024, -4.55]]);
  intake(x, "duct", [[0, -3.6], [1.012, -3.6], [1.008, -3.84], [0.913, -4.54]]);
  for (const i of under(named(pylon))) {
    const name = gltf.nodes[i].name;
    for (const t of place(triangles(i))) {
      if (name === pylon || name.startsWith("fin")) add("panel", [t]);
      else if (name.startsWith("Cube") || name.startsWith("Cone")) {
        const spiral = t.material === "Material.009" || t.material === "Material.2167";
        add(spiral ? "panel" : "fan", [t]);
      } else if (t.material.startsWith("airbus a321")) add("nacelle", [t]);
      else if (t.material.startsWith("engine cowling")) {
        if (t.at[0].p.z > -4) add("exhaust", [t]); // skip the old intake lip
      } else add("duct", [t]);
    }
  }
}

function project(surface, p, right) {
  if (!layout[surface]) return [0, 0];
  const [left, top, width, height] = layout[surface];
  const [x, y] = surface === "wing" ? [Math.abs(p.x), -p.z] : [p.z, p.y];
  const v = (top - y) / height;
  return [(x - left) / width, surface === "fuselage" ? (v + Number(right)) / 2 : v];
}

// ---- Smoothed, indexed and packed ----

const keyOf = (p) => `${Math.round(p.x * 200)},${Math.round(p.y * 200)},${Math.round(p.z * 200)}`;
function pack(parts) {
  const tris = Object.entries(parts).flatMap(([surface, ts]) => ts.map((t) => ({ ...t, surface })));
  const whole = tris.filter(({ at: [a, b, c] }) => new Vector3().subVectors(b.p, a.p).cross(new Vector3().subVectors(c.p, a.p)).length() > 1e-7);
  const meeting = new Map();
  for (const { at } of whole) for (const c of at) (meeting.get(keyOf(c.p)) ?? meeting.set(keyOf(c.p), []).get(keyOf(c.p))).push(c.n);
  const pos = [];
  const nor = [];
  const uvs = [];
  const groups = [];
  const index = [];
  const seen = new Map();
  for (const { surface, at } of whole) {
    if (groups.at(-1)?.surface !== surface) groups.push({ surface, count: 0 });
    groups.at(-1).count += 3;
    const right = at[0].p.x + at[1].p.x + at[2].p.x > 0;
    // Wound to face the way its normals do (the model's are mixed).
    const face = new Vector3().subVectors(at[1].p, at[0].p).cross(new Vector3().subVectors(at[2].p, at[0].p));
    const out = new Vector3().add(at[0].n).add(at[1].n).add(at[2].n);
    for (const c of face.dot(out) < 0 ? [at[0], at[2], at[1]] : at) {
      const n = new Vector3();
      for (const o of meeting.get(keyOf(c.p))) if (o.dot(c.n) > CREASE) n.add(o);
      n.normalize();
      const v = [
        ...[c.p.x, c.p.y, c.p.z].map((q) => Math.round(q * SCALE)),
        ...[n.x, n.y, n.z].map((q) => Math.round(q * 127)),
        ...project(surface, c.p, right).map((q) => Math.round(Math.min(1, Math.max(0, q)) * 65535)),
      ];
      const key = v.join();
      if (!seen.has(key)) {
        seen.set(key, seen.size);
        pos.push(...v.slice(0, 3));
        nor.push(...v.slice(3, 6));
        uvs.push(...v.slice(6, 8));
      }
      index.push(seen.get(key));
    }
  }
  if (seen.size > 65535) throw new Error("too many corners for a 16-bit index");
  const b64 = (a) => Buffer.from(a.buffer).toString("base64");
  return { corners: seen.size, triangles: index.length / 3, pos: b64(Int16Array.from(pos)), nor: b64(Int8Array.from(nor)), uv: b64(Uint16Array.from(uvs)), groups, index: b64(Uint16Array.from(index)) };
}

const { corners, triangles: count, ...body } = pack(parts);
writeFileSync(
  OUT,
  `// Made by scripts/aircraft/bake.mjs from the user's A321 model
// (assets/airbus-a321-232). Do not edit: run the script.
//
// ${count} triangles, ${corners} corners. Positions (int16, mm from the centre of
// gravity, x right, y up, z aft), normals (int8), UVs and indices (uint16).

export const LAYOUT = ${JSON.stringify(layout)} as const;
export type Surface = ${Object.keys(parts).map((s) => JSON.stringify(s)).join(" | ")};
export type PackedPart = { pos: string; nor: string; uv: string; groups: { surface: Surface; count: number }[]; index: string };

export const BODY: PackedPart = ${JSON.stringify(body)};
`
);
console.log(count, "triangles", corners, "corners", Math.round(readFileSync(OUT).length / 1024), "KB");
