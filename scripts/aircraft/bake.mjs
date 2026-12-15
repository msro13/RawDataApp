// Bakes the user's A321neo (assets/airbus-a321-271nx, a Blender export; 15
// Dec 2026, in the place of the A321ceo of 11 Dec) into the geometry the
// landing's replay draws (components/flightgame/outside/three/a321.data.ts,
// used by a321.ts): one static mesh, the nose gear, the two main legs and the
// four flaps, in the replay's axes, with one small texture. As text in the
// bundle, not a file: the replay runs in a web view, which cannot fetch one.
//
//   node scripts/aircraft/bake.mjs   (sips shrinks the texture on a Mac,
//                                     ImageMagick's convert elsewhere)
//
// What it changes in the model:
//   - the cartoon eyes (on the nose, and the hull's "eyes" material) and the
//     mouth are left out;
//   - the flaps are parts of their own, each with its hinge (the ends of its
//     leading edge), so that a321.ts can run them out and down;
//   - the gear stands where the flight model's wheels are (its track; the
//     nose wheels' height at rest);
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

// A part's triangles in the world: corners { p, n, uv }, its colour (linear).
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
    const index = accessor(prim.indices).flat();
    const tris = [];
    for (let k = 0; k < index.length; k += 3) {
      tris.push({ colour, at: [0, 1, 2].map((c) => ({ p: pos[index[k + c]].clone(), n: nor[index[k + c]].clone(), uv: pbr.baseColorTexture ? uv[index[k + c]] : WHITE_UV })) });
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

const ENGINES = [
  ["engine fan\\", "green thing", "reverse thrust", "reverse thing.", "engine thing 1", "inner engine thing 1", "fin.", "fin 2.", "pylon 2"],
  ["engine fan 2", "green thing 2", "reverse thrust 2", "reverse thing", "engine thing 2", "inner engine thingy 2", "fin", "fin 2", "pylon"],
].flat();
// The nacelles' skin one white, for the livery's paint (the texture's greys
// streak it).
const nacelles = ["engine 1", "engine 2"].flatMap((n) => triangles(named(n)));
for (const t of nacelles) if (t.colour === PAINT) for (const c of t.at) c.uv = WHITE_UV;
const FAIRINGS = ["e 1", "e 2", "e 3", "e 4", "e 5", "e6", "e7", "e8", "e9", "e 10", " e 11", "e12"];
const body = [
  ...place(hullTris),
  ...part("gear and fuel tank bay", "Cube.033", "Cube.034", "window"),
  // The tail: the stabilisers, the elevators (Cube.002 and .005), the fin
  // and the rudder (Cube.001).
  ...part("horozontal stablizer", "horozontal stabilizer 2", "Cube.002", "Cube.005", "vertical stabilizer", "Cube.001"),
  ...part("wing 1", "wing 2", "aileron 1", "aileron 2", ...FAIRINGS, ...ENGINES),
  ...place(nacelles),
];
// Each main leg (its side stay too) out to the flight model's track; the
// nose's wheels where its own touch, which is higher than the main ones with
// their legs extended.
const leg = (strut, stay, side, s) => {
  const [a, b] = spanOf(place(wheelTris(side)), "x");
  const dx = s * MAIN.halfTrack - (a + b) / 2;
  const tris = part(strut, stay, ...WHEELS[side]);
  for (const t of tris) for (const c of t.at) c.p.x += dx;
  return tris;
};
const noseGear = part("gear 1", ...WHEELS.nose, "front gear doors", "front gear doors 2", "front gear main doors 1", "front gear main doors 2");
const noseUp = -NOSE_BELOW - spanOf(noseGear, "y")[0];
for (const t of noseGear) for (const c of t.at) c.p.y += noseUp;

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
  noseGear,
  mainLeft: leg("geaqr 2", "Cylinder.022", "left", -1),
  mainRight: leg("gear 3", "Cylinder.025", "right", 1),
  ...Object.fromEntries(Object.entries(flaps).map(([k, f]) => [k, f.tris])),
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
  const whole = tris.filter(({ at: [a, b, c] }) => new Vector3().subVectors(b.p, a.p).cross(new Vector3().subVectors(c.p, a.p)).length() > 1e-7);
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
  return { corners: seen.size, triangles: index.length / 3, pos: b64(Int16Array.from(pos)), nor: b64(Int8Array.from(nor)), uv: b64(Uint16Array.from(uvs)), col: b64(Uint8Array.from(col)), index: b64(Uint16Array.from(index)) };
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
if (process.platform === "darwin") execFileSync("sips", ["-Z", String(TEXTURE_PX), "-s", "format", "bmp", join(dir, "t.jpg"), "--out", join(dir, "t.bmp")], { stdio: "ignore" });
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
// colours (uint8, linear), and its triangles (uint16), in base64.

export type PackedPart = { pos: string; nor: string; uv: string; col: string; index: string };

${Object.entries(packed)
  .map(([k, { corners, triangles: n, ...data }]) => `// ${n} triangles, ${corners} corners\nexport const ${k.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}: PackedPart = ${JSON.stringify(data)};`)
  .join("\n")}

// Each flap's hinge: its leading edge's inboard and outboard ends (m: x, y, z).
export const FLAP_HINGES: Record<"flapLeftInner" | "flapLeftOuter" | "flapRightInner" | "flapRightOuter", number[]> = ${JSON.stringify(Object.fromEntries(Object.entries(flaps).map(([k, f]) => [k, f.hinge])))};

export const TEXTURE_PNG = "data:image/png;base64,${texture}";
`
);
for (const [k, p] of Object.entries(packed)) console.log(k, p.triangles, "triangles", p.corners, "corners");
console.log("texture", Math.round(texture.length / 1024), "KB; file", Math.round(readFileSync(OUT).length / 1024), "KB; scale", size.toFixed(3));
