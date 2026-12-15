// Bakes the user's A321neo (assets/airbus-a321-271nx, a Blender export; 15
// Dec 2026, in the place of the A321ceo of 11 Dec) into the geometry the
// landing's replay draws (components/flightgame/outside/three/a321.data.ts,
// used by a321.ts): one static mesh, the nose gear, the two main legs, their
// tyres and hubs, the four flaps and the two fans, in the replay's axes, with
// one small texture. Each part's triangles are grouped by their finish (the
// paint, glass, the intakes' polished lips…), a material each in a321.ts.
// As text in the bundle, not a file: the replay runs in a web view, which
// cannot fetch one.
//
//   node scripts/aircraft/bake.mjs   (sips shrinks the texture on a Mac,
//                                     ImageMagick's convert elsewhere)
//
// What it changes in the model:
//   - the cartoon eyes (on the nose, and the hull's "eyes" material) and the
//     mouth are left out;
//   - the flaps are parts of their own, each with its hinge (the ends of its
//     leading edge), so that a321.ts can run them out and down;
//   - the gear is made again with volume (tyres with round shoulders and
//     hubs, oleos and their pistons, axles, torque links) at the model's
//     wheels' places and sizes, where the flight model's wheels are (its
//     track; the nose wheels' height at rest); each leg's tyres and hubs
//     are parts of their own, round their axle (WHEELS), for a321Gear.ts to
//     squash the tyres and turn the hubs;
//   - the fans are parts of their own, with their axes, to turn;
//   - the nose is joined to the cabin (a step of a few cm between them), and
//     the normals are smoothed over the seams;
//   - the wing's grey is lighter, as the replay's light leaves its underside
//     nearly black, and the strokes of paint on the fuselage are gone.
import { Buffer } from "node:buffer";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

import { Matrix3, Matrix4, Quaternion, Vector3 } from "three";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SOURCE = join(root, "assets/airbus-a321-271nx/source/Airbus a321-271nx.glb");
const OUT = join(root, "components/flightgame/outside/three/a321.data.ts");

const LENGTH_M = 44.51; // the A321's
// The A320's wheels in the flight model (its profile's landingGear), m from
// the centre of gravity: a321.ts's test holds the baked ones to them.
const MAIN = { aft: 1.405, below: 2.996, halfTrack: 3.795 };
const NOSE_BELOW = 2.671;
const CREASE = Math.cos((40 * Math.PI) / 180);
const TEXTURE_PX = 1024;
const SCALE = 1000; // positions in mm (int16: up to 32 m)
const WING_GREY = 168; // sRGB, on the texture; the model's is 134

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

// What each triangle is finished in: a321Paint.ts's materials, in this order
// in each part. The model's own glass and its intakes' lips ("engine
// cowling") by their materials, the rest by their parts.
const FINISHES = ["paint", "glass", "lip", "duct", "exhaust", "fan", "metal", "chrome", "rubber"];
const MATERIAL_FINISH = { "cockpit glass": "glass", "engine cowling": "lip" };
const as = (finish, tris) => {
  for (const t of tris) t.finish = finish;
  return tris;
};

// A part's triangles in the world: corners { p, n, uv }, its colour (linear)
// and its finish.
const WHITE_UV = [0.5, 0.4]; // a white place on the texture
const PAINT = [0.86, 0.89, 0.91]; // over the texture's white, which is paper white
function triangles(i) {
  const m = world(i);
  const normal = new Matrix3().getNormalMatrix(m);
  return gltf.meshes[gltf.nodes[i].mesh].primitives.flatMap((prim) => {
    if (gltf.materials[prim.material].name.startsWith("eyes")) return [];
    const pbr = gltf.materials[prim.material].pbrMetallicRoughness;
    const pos = accessor(prim.attributes.POSITION).map((v) => new Vector3(...v).applyMatrix4(m));
    const nor = accessor(prim.attributes.NORMAL).map((v) => new Vector3(...v).applyMatrix3(normal).normalize());
    const uv = accessor(prim.attributes.TEXCOORD_0);
    const colour = pbr.baseColorTexture ? PAINT : pbr.baseColorFactor.slice(0, 3);
    const finish = MATERIAL_FINISH[gltf.materials[prim.material].name] ?? "paint";
    const index = accessor(prim.indices).flat();
    const tris = [];
    for (let k = 0; k < index.length; k += 3) {
      tris.push({ colour, finish, at: [0, 1, 2].map((c) => ({ p: pos[index[k + c]].clone(), n: nor[index[k + c]].clone(), uv: pbr.baseColorTexture ? uv[index[k + c]] : WHITE_UV })) });
    }
    return tris;
  });
}
// ---- Into the replay's axes: metres, the nose along −z ----

const spanOf = (tris, axis) => {
  const v = tris.flatMap((t) => t.at.map((c) => c.p[axis]));
  return [Math.min(...v), Math.max(...v)];
};
const hull = named("airbus a321-271 neo ");
const hullTris = triangles(hull);
const [tail, nose] = spanOf(hullTris, "z");
const size = LENGTH_M / (nose - tail);
{
  // The nose's last ring onto the cabin's first, and one white but for the
  // APU's exhaust.
  const JOIN = 7.86 / 7.34;
  const near = hullTris.flatMap((t) => t.at).filter((c) => Math.abs(c.p.z - JOIN) < 0.01 && Math.hypot(c.p.x, c.p.y) > 0.28);
  const cabin = near.filter((c) => Math.abs(c.p.z - JOIN) < 0.0007).map((c) => c.p.clone());
  let joined = 0;
  for (const c of near) {
    const to = cabin.reduce((a, b) => (b.distanceTo(c.p) < a.distanceTo(c.p) ? b : a));
    if (to.distanceTo(c.p) < 0.02) {
      c.p.copy(to);
      joined++;
    }
  }
  console.log("nose joined at", joined, "corners");
  for (const t of hullTris) if (t.at.some((c) => c.p.z > -3)) for (const c of t.at) c.uv = WHITE_UV;
}
const WHEELS = { right: ["Cylinder.024", "Cylinder.027"], left: ["Cylinder.019", "Cylinder.023"], nose: ["Cylinder.018", "Cylinder.020"] };
const wheelTris = (side) => WHEELS[side].flatMap((n) => triangles(named(n)));
const [wheelAft, wheelFwd] = spanOf(wheelTris("left"), "z");
const axle = (wheelAft + wheelFwd) / 2;
const ground = spanOf(wheelTris("left"), "y")[0];
const place = (tris, dx = 0, dy = 0) => {
  for (const { at } of tris) {
    for (const c of at) {
      c.p.set(-c.p.x * size + dx, (c.p.y - ground) * size - MAIN.below + dy, -(c.p.z - axle) * size + MAIN.aft);
      c.n.set(-c.n.x, c.n.y, -c.n.z);
    }
  }
  return tris;
};
const part = (...names) => place(names.flatMap((n) => triangles(named(n))));

// ---- The parts ----

// The engines: the pylons and the nacelles' strakes painted; the intake's
// barrel and the fan duct behind the fan dark; the core's nozzle and its
// plug bare metal.
const PYLONS = ["fin.", "fin 2.", "pylon 2", "fin", "fin 2", "pylon"];
const DUCTS = ["green thing", "reverse thrust", "reverse thing.", "green thing 2", "reverse thrust 2", "reverse thing"];
const EXHAUSTS = ["engine thing 1", "inner engine thing 1", "engine thing 2", "inner engine thingy 2"];
// The nacelles' skin one white, for the livery's paint (the texture's greys
// streak it).
const nacelles = ["engine 1", "engine 2"].flatMap((n) => triangles(named(n)));
for (const t of nacelles) if (t.colour === PAINT) for (const c of t.at) c.uv = WHITE_UV;
const FAIRINGS = ["e 1", "e 2", "e 3", "e 4", "e 5", "e6", "e7", "e8", "e9", "e 10", " e 11", "e12"];
const body = [
  ...place(hullTris),
  ...part("gear and fuel tank bay", "Cube.033", "Cube.034"),
  ...as("glass", part("window")),
  // The tail: the stabilisers, the elevators (Cube.002 and .005), the fin
  // and the rudder (Cube.001).
  ...part("horozontal stablizer", "horozontal stabilizer 2", "Cube.002", "Cube.005", "vertical stabilizer", "Cube.001"),
  ...part("wing 1", "wing 2", "aileron 1", "aileron 2", ...FAIRINGS, ...PYLONS),
  ...as("duct", part(...DUCTS)),
  ...as("exhaust", part(...EXHAUSTS)),
  ...place(nacelles),
];
// ---- The gear made again, with volume ----

// The model's wheels are plain cylinders on thin poles: here tyres with
// round shoulders, recessed hubs, oleo struts with their chromed pistons,
// axles and torque links, at the model's wheels' places and sizes.
const RUBBER = [0.022, 0.022, 0.025]; // linear
const HUB = [0.38, 0.39, 0.41];
const STRUT = [0.6, 0.61, 0.62];
const CHROME = [0.78, 0.8, 0.83];
const finishOf = (colour) => (colour === RUBBER ? "rubber" : colour === CHROME ? "chrome" : "metal");
const solid = (colour, pts) => {
  const n = new Vector3().subVectors(pts[1], pts[0]).cross(new Vector3().subVectors(pts[2], pts[0])).normalize();
  return { colour, finish: finishOf(colour), at: pts.map((p) => ({ p: p.clone(), n: n.clone(), uv: WHITE_UV })) };
};
// A surface turned round an axis (a unit vector) through c: its profile's
// points [r, a], r from the axis and a along it.
function lathe(c, axis, profile, colour, sides = 28) {
  const e1 = new Vector3().crossVectors(axis, Math.abs(axis.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)).normalize();
  const e2 = new Vector3().crossVectors(axis, e1);
  const at = (r, a, k) => {
    const t = (2 * Math.PI * k) / sides + Math.PI / sides;
    return c.clone().addScaledVector(axis, a).addScaledVector(e1, r * Math.cos(t)).addScaledVector(e2, r * Math.sin(t));
  };
  const tris = [];
  for (let i = 0; i + 1 < profile.length; i++) {
    const [[r0, a0], [r1, a1]] = [profile[i], profile[i + 1]];
    for (let k = 0; k < sides; k++) {
      const q = [at(r0, a0, k), at(r0, a0, k + 1), at(r1, a1, k + 1), at(r1, a1, k)];
      if (r0 > 0) tris.push(solid(colour, [q[0], q[1], q[2]]));
      if (r1 > 0) tris.push(solid(colour, [q[0], q[2], q[3]]));
    }
  }
  return tris;
}
const X = new Vector3(1, 0, 0);
// A round tube of radius r from a to b.
const tube = (a, b, r, colour, sides = 8) => lathe(a, b.clone().sub(a).normalize(), [[0, 0], [r, 0], [r, a.distanceTo(b)], [0, a.distanceTo(b)]], colour, sides);
// A wheel as big as the model's (its box: the axle along x).
function wheel(tris) {
  const [[x0, x1], [y0, y1], [z0, z1]] = ["x", "y", "z"].map((a) => spanOf(tris, a));
  const c = new Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const R = (y1 - y0) / 2;
  const W = x1 - x0;
  const rim = 0.6 * R;
  // The tread with its two grooves, the shoulders rounded down to the bead.
  const grooves = [-0.12, 0.12].flatMap((g) => [[R, (g - 0.02) * W], [0.975 * R, g * W], [R, (g + 0.02) * W]]);
  const tyre = [[rim, -W / 2], [0.84 * R, -W / 2], [0.95 * R, -0.44 * W], [R, -0.3 * W], ...grooves, [R, 0.3 * W], [0.95 * R, 0.44 * W], [0.84 * R, W / 2], [rim, W / 2]];
  const hub = (s) => [[rim, (s * W) / 2], [0.96 * rim, s * 0.44 * W], [0.9 * rim, s * 0.3 * W], [0.5 * R, s * 0.3 * W], [0.46 * R, s * 0.37 * W], [0.3 * R, s * 0.37 * W], [0.15 * R, s * 0.44 * W], [0, s * 0.44 * W]];
  // The wheel nuts round the hub's face (the side seen, outboard: gearLeg).
  const nuts = (side) =>
    Array.from({ length: 8 }, (_, k) => {
      const t = (2 * Math.PI * k) / 8;
      const at = c.clone().add(new Vector3(side * 0.37 * W, 0.38 * R * Math.cos(t), 0.38 * R * Math.sin(t)));
      return lathe(at, X.clone().multiplyScalar(side), [[0.045 * R, 0], [0.045 * R, 0.05 * W], [0, 0.05 * W]], CHROME, 6);
    }).flat();
  // The hub's face seen is recessed and stepped, the inboard one plain.
  const inboard = (s) => [[rim, (s * W) / 2], [0.9 * rim, s * 0.4 * W], [0, s * 0.4 * W]];
  return { c, R, tyre: () => lathe(c, X, tyre, RUBBER, 24), hub: (side) => [...lathe(c, X, hub(side), HUB, 16), ...lathe(c, X, inboard(-side), HUB, 16), ...nuts(side)] };
}
// A leg: the oleo from its top down to the axle between its two wheels, r
// the oleo's radius, and the torque link's scissors ahead of the piston; its
// tyres and its hubs apart, and its axle: the middle, the wheels' radius and
// how far each wheel's middle is from it.
function gearLeg(wheels, top, r) {
  const [a, b] = wheels.map((w) => w.c);
  const axle = a.clone().add(b).multiplyScalar(0.5);
  const up = new Vector3(0, 1, 0);
  const sleeve = 0.55 * (r / 0.15) + 0.2;
  const at = (dy, dz = 0) => axle.clone().add(new Vector3(0, dy, dz));
  const leg = [
    ...lathe(axle, X, [[0, -a.distanceTo(b) / 2], [0.45 * r, -a.distanceTo(b) / 2], [0.45 * r, a.distanceTo(b) / 2], [0, a.distanceTo(b) / 2]], HUB, 12),
    ...lathe(axle, up, [[0, -0.6 * r], [0.75 * r, -0.6 * r], [0.75 * r, sleeve], [r, sleeve], [r, top - axle.y], [0, top - axle.y]], STRUT, 12),
    ...lathe(axle, up, [[0.66 * r, 0.4 * r], [0.66 * r, sleeve + 0.05]], CHROME, 12),
    ...tube(at(sleeve - 0.05, -0.8 * r), at((sleeve + 0.2) / 2, -2.2 * r), 0.22 * r, STRUT),
    ...tube(at((sleeve + 0.2) / 2, -2.2 * r), at(0.2, -0.9 * r), 0.22 * r, STRUT),
    ...lathe(at((sleeve + 0.2) / 2, -2.2 * r), X, [[0, -0.3 * r], [0.3 * r, -0.3 * r], [0.3 * r, 0.3 * r], [0, 0.3 * r]], CHROME, 8),
  ];
  return {
    leg,
    tyres: wheels.flatMap((w) => w.tyre()),
    hubs: wheels.flatMap((w) => w.hub(Math.sign(w.c.x - axle.x))),
    axle,
    radius: (wheels[0].R + wheels[1].R) / 2,
    offset: a.distanceTo(b) / 2,
  };
}
// The parts of a gear moved by (dx, dy), and its axle with them.
function moved({ axle, ...gear }, dx, dy) {
  for (const k of ["leg", "tyres", "hubs"]) for (const t of gear[k]) for (const c of t.at) c.p.add(new Vector3(dx, dy, 0));
  return { ...gear, axle: axle.clone().add(new Vector3(dx, dy, 0)) };
}
// Each main leg (its side stay too) out to the flight model's track; the
// nose's wheels where its own touch, which is higher than the main ones with
// their legs extended.
const leg = (strut, stay, side, s) => {
  const [a, b] = spanOf(place(wheelTris(side)), "x");
  const dx = s * MAIN.halfTrack - (a + b) / 2;
  const top = spanOf(part(strut), "y")[1];
  const gear = gearLeg(WHEELS[side].map((n) => wheel(part(n))), top, 0.15);
  return moved({ ...gear, leg: [...as("metal", part(stay)), ...gear.leg] }, dx, 0);
};
// The nose leg's drag brace runs forward from its middle to the bay's front
// edge, where the model's leg does.
const noseWheels = WHEELS.nose.map((n) => wheel(part(n)));
const [noseTop, noseFront] = [spanOf(part("gear 1"), "y")[1], spanOf(part("gear 1"), "z")[0]];
const noseAxle = noseWheels[0].c.clone().add(noseWheels[1].c).multiplyScalar(0.5);
const noseBrace = (y) => new Vector3(noseAxle.x, y, noseFront);
const noseLeg = gearLeg(noseWheels, noseTop, 0.1);
const noseGear = moved(
  {
    ...noseLeg,
    leg: [
      ...part("front gear doors", "front gear doors 2", "front gear main doors 1", "front gear main doors 2"),
      ...noseLeg.leg,
      ...[-0.06, 0.06].flatMap((dx) => tube(new Vector3(noseAxle.x + dx, (noseAxle.y + noseTop) / 2, noseAxle.z), noseBrace(noseTop).add(new Vector3(dx, 0, 0)), 0.04, STRUT)),
    ],
  },
  0,
  -NOSE_BELOW - spanOf([...noseLeg.leg, ...noseLeg.tyres, ...noseLeg.hubs], "y")[0]
);
const mains = { mainLeft: leg("geaqr 2", "Cylinder.022", "left", -1), mainRight: leg("gear 3", "Cylinder.025", "right", 1) };
const gears = { ...mains, nose: noseGear };

// The fans, which turn (a321.ts): each round its own axis, along z.
const fanOf = (name) => {
  const tris = part(name);
  const [[x0, x1], [y0, y1]] = ["x", "y"].map((a) => spanOf(tris, a));
  return { tris, axis: [(x0 + x1) / 2, (y0 + y1) / 2].map((v) => Math.round(v * 1000) / 1000) };
};
const fans = { fanLeft: fanOf("engine fan 2"), fanRight: fanOf("engine fan\\") };
for (const { tris } of Object.values(fans)) as("fan", tris);

// The flaps, each hinged along its leading edge: the middle of its depth at
// its inboard end and at its outboard one (m, the replay's axes).
const flap = (name) => {
  const tris = part(name);
  const corners = tris.flatMap((t) => t.at.map((c) => c.p));
  const ends = spanOf(tris, "x").map((x) => corners.filter((p) => Math.abs(p.x - x) < 0.15));
  const hinge = ends.flatMap((end) => {
    const front = Math.min(...end.map((p) => p.z));
    const edge = end.filter((p) => p.z < front + 0.05);
    const y = edge.reduce((s, p) => s + p.y, 0) / edge.length;
    return [edge[0].x, y, front].map((v) => Math.round(v * 1000) / 1000);
  });
  return { tris, hinge };
};
const flaps = { flapLeftInner: flap("flaps 1"), flapLeftOuter: flap("flaps 2"), flapRightInner: flap("flaps 1 2"), flapRightOuter: flap("flaps 2 2") };

const parts = {
  body,
  noseGear: noseGear.leg,
  noseTyres: noseGear.tyres,
  noseHubs: noseGear.hubs,
  ...Object.fromEntries(Object.entries(mains).flatMap(([k, g]) => [[k, g.leg], [`${k}Tyres`, g.tyres], [`${k}Hubs`, g.hubs]])),
  ...Object.fromEntries(Object.entries(flaps).map(([k, f]) => [k, f.tris])),
  ...Object.fromEntries(Object.entries(fans).map(([k, f]) => [k, f.tris])),
};
// What a321.ts's livery and reversers are measured from: each nacelle (its
// axis, radius, intake's lip and exhaust), in the replay's axes. The model's
// left side stands 9 cm further out than its right.
for (const n of ["engine 2", "engine 1"]) {
  const nacelle = part(n);
  const [[x0, x1], [y0, y1], [z0, z1]] = ["x", "y", "z"].map((a) => spanOf(nacelle, a));
  console.log(n, "axis", ((x0 + x1) / 2).toFixed(3), ((y0 + y1) / 2).toFixed(3), "r", ((x1 - x0) / 2).toFixed(2), "z", z0.toFixed(2), "to", z1.toFixed(2));
}
console.log("flap hinges", JSON.stringify(Object.fromEntries(Object.entries(flaps).map(([k, f]) => [k, f.hinge]))));

// ---- Smoothed, indexed and packed ----

const keyOf = (p) => `${Math.round(p.x * 200)},${Math.round(p.y * 200)},${Math.round(p.z * 200)}`;
function pack(tris) {
  const whole = tris
    .filter(({ at: [a, b, c] }) => new Vector3().subVectors(b.p, a.p).cross(new Vector3().subVectors(c.p, a.p)).length() > 1e-7)
    .sort((a, b) => FINISHES.indexOf(a.finish) - FINISHES.indexOf(b.finish));
  if (whole.some((t) => !FINISHES.includes(t.finish))) throw new Error("a triangle without a finish");
  const groups = FINISHES.map((finish) => ({ finish, count: 3 * whole.filter((t) => t.finish === finish).length })).filter((g) => g.count);
  const meeting = new Map();
  for (const { at } of whole) for (const c of at) (meeting.get(keyOf(c.p)) ?? meeting.set(keyOf(c.p), []).get(keyOf(c.p))).push(c.n);
  const pos = [];
  const nor = [];
  const uvs = [];
  const col = [];
  const index = [];
  const seen = new Map();
  for (const { colour, at } of whole) {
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
        ...c.uv.map((q) => Math.round(Math.min(1, Math.max(0, q)) * 65535)),
        ...colour.map((q) => Math.round(q * 255)),
      ];
      const key = v.join();
      if (!seen.has(key)) {
        seen.set(key, seen.size);
        pos.push(...v.slice(0, 3));
        nor.push(...v.slice(3, 6));
        uvs.push(...v.slice(6, 8));
        col.push(...v.slice(8, 11));
      }
      index.push(seen.get(key));
    }
  }
  if (seen.size > 65535) throw new Error("too many corners for a 16-bit index");
  const b64 = (a) => Buffer.from(a.buffer).toString("base64");
  return { corners: seen.size, triangles: index.length / 3, groups, pos: b64(Int16Array.from(pos)), nor: b64(Int8Array.from(nor)), uv: b64(Uint16Array.from(uvs)), col: b64(Uint8Array.from(col)), index: b64(Uint16Array.from(index)) };
}

const packed = Object.fromEntries(Object.entries(parts).map(([k, t]) => [k, pack(t)]));

// A BMP as a PNG in greys (nothing the model uses has a colour), the wing's
// corner of it lighter.
function greyPng(bmp) {
  const from = bmp.readUInt32LE(10);
  const w = bmp.readInt32LE(18);
  const h = bmp.readInt32LE(22); // upwards when positive
  const px = bmp.readUInt16LE(28) / 8;
  const row = Math.ceil((w * px) / 4) * 4;
  const rows = Buffer.alloc((w + 1) * Math.abs(h));
  for (let y = 0; y < Math.abs(h); y++) {
    const line = from + (h > 0 ? h - 1 - y : y) * row;
    for (let x = 0; x < w; x++) {
      const v = bmp[line + x * px + 1];
      const wing = x / w < 0.42 && y / Math.abs(h) > 0.73;
      rows[y * (w + 1) + 1 + x] = wing ? Math.round(255 - ((255 - v) * (255 - WING_GREY)) / (255 - 134)) : v > 250 ? 255 : v;
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(Math.abs(h), 4);
  head[8] = 8; // bits, in greys
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(rows, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

// The texture: the file's own (the JPEG beside it in the user's download is
// another encoding of it).
const dir = mkdtempSync(join(tmpdir(), "a321-"));
const image = gltf.bufferViews[gltf.images[0].bufferView];
writeFileSync(join(dir, "t.jpg"), bin.subarray(image.byteOffset, image.byteOffset + image.byteLength));
if (process.platform === "darwin") execFileSync("sips", ["-z", String(TEXTURE_PX), String(TEXTURE_PX), "-s", "format", "bmp", join(dir, "t.jpg"), "--out", join(dir, "t.bmp")], { stdio: "ignore" });
else execFileSync("convert", [join(dir, "t.jpg"), "-resize", `${TEXTURE_PX}x${TEXTURE_PX}`, "-type", "TrueColor", `BMP3:${join(dir, "t.bmp")}`], { stdio: "ignore" });
const texture = greyPng(readFileSync(join(dir, "t.bmp"))).toString("base64");
rmSync(dir, { recursive: true });

writeFileSync(
  OUT,
  `// Made by scripts/aircraft/bake.mjs from the user's A321neo model
// (assets/airbus-a321-271nx). Do not edit: run the script.
//
// Each part: its corners' positions (int16, mm from the centre of gravity;
// x right, y up, z aft), normals (int8), places on the texture (uint16) and
// colours (uint8, linear), and its triangles (uint16), in base64; the
// triangles in runs of one finish each (groups: how many corners of the
// index each run takes, in order).

export type Finish = ${FINISHES.map((f) => JSON.stringify(f)).join(" | ")};
export type PackedPart = { groups: { finish: Finish; count: number }[]; pos: string; nor: string; uv: string; col: string; index: string };

${Object.entries(packed)
  .map(([k, { corners, triangles: n, ...data }]) => `// ${n} triangles, ${corners} corners\nexport const ${k.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}: PackedPart = ${JSON.stringify(data)};`)
  .join("\n")}

// Each flap's hinge: its leading edge's inboard and outboard ends (m: x, y, z).
export const FLAP_HINGES: Record<"flapLeftInner" | "flapLeftOuter" | "flapRightInner" | "flapRightOuter", number[]> = ${JSON.stringify(Object.fromEntries(Object.entries(flaps).map(([k, f]) => [k, f.hinge])))};

// Each gear's axle (m: x, y, z, the legs extended), its wheels' radius and
// how far each wheel's middle is from the axle's (m), across.
export const WHEELS: Record<"mainLeft" | "mainRight" | "nose", { axle: number[]; radius: number; offset: number }> = ${JSON.stringify(
  Object.fromEntries(Object.entries(gears).map(([k, g]) => [k, { axle: g.axle.toArray().map((v) => Math.round(v * 1000) / 1000), radius: Math.round(g.radius * 1000) / 1000, offset: Math.round(g.offset * 1000) / 1000 }]))
)};

// Each fan's axis (m: x, y), along z.
export const FAN_AXES: Record<"fanLeft" | "fanRight", number[]> = ${JSON.stringify(Object.fromEntries(Object.entries(fans).map(([k, f]) => [k, f.axis])))};

export const TEXTURE_PNG = "data:image/png;base64,${texture}";
`
);
for (const [k, p] of Object.entries(packed)) console.log(k, p.triangles, "triangles", p.corners, "corners");
console.log("texture", Math.round(texture.length / 1024), "KB; file", Math.round(readFileSync(OUT).length / 1024), "KB; scale", size.toFixed(3));
