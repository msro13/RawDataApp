// Bakes the user's A321 (assets/airbus-a321-232, a Blender export) into the
// geometry the landing's replay draws (components/flightgame/outside/three/
// a321.data.ts, used by a321.ts): one static mesh, the nose gear and the two
// main legs, in the replay's axes, with one small texture. As text in the
// bundle, not a file: the replay runs in a web view, which cannot fetch one.
//
//   node scripts/aircraft/bake.mjs        (on a Mac: sips shrinks the texture)
//
// What it changes in the model:
//   - the cartoon eyes and the mouth are left out;
//   - the elevators, the rudder, the ailerons, the flaps, the main legs' side
//     stays and the right wing's flap fairings came out of Blender sheared,
//     off their places: the first three are made again in the notches the
//     fixed surfaces leave for them, the fairings are the left wing's,
//     mirrored; the flaps, which move, are made in a321.ts;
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
const SOURCE = join(root, "assets/airbus-a321-232/source/airbus a321-232.glb");
const OUT = join(root, "components/flightgame/outside/three/a321.data.ts");

const LENGTH_M = 44.51; // the A321's
// The A320's wheels in the flight model (its profile's landingGear), m from
// the centre of gravity: a321.ts's test holds the baked ones to them.
const MAIN = { aft: 1.405, below: 2.996, halfTrack: 3.795 };
const NOSE_BELOW = 2.671;
const CREASE = Math.cos((40 * Math.PI) / 180);
const TEXTURE_PX = 1024;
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

// A part's triangles in the world: corners { p, n, uv }, its colour (linear).
const WHITE_UV = [0.5, 0.4]; // a white place on the texture
const PAINT = [0.86, 0.89, 0.91]; // over the texture's white, which is paper white
function triangles(i) {
  const m = world(i);
  const normal = new Matrix3().getNormalMatrix(m);
  return gltf.meshes[gltf.nodes[i].mesh].primitives.flatMap((prim) => {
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
const mirrored = (tris) =>
  tris.map(({ colour, at }) => ({ colour, at: at.map(({ p, n, uv }) => ({ p: new Vector3(-p.x, p.y, p.z), n: new Vector3(-n.x, n.y, n.z), uv })) }));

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
  // The nose's last ring onto the cabin's first, and one white but for the
  // APU's exhaust.
  const JOIN = 7.86 / 7.34;
  const near = hullTris.flatMap((t) => t.at).filter((c) => Math.abs(c.p.z - JOIN) < 0.01 && Math.hypot(c.p.x, c.p.y) > 0.28);
  const cabin = near.filter((c) => Math.abs(c.p.z - JOIN) < 0.0007).map((c) => c.p.clone());
  for (const c of near) {
    const to = cabin.reduce((a, b) => (b.distanceTo(c.p) < a.distanceTo(c.p) ? b : a));
    if (to.distanceTo(c.p) < 0.02) c.p.copy(to);
  }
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

// ---- The surfaces made again ----

// A wedge between two sections: at each its hinge (upper and lower corner)
// and its trailing edge.
const PLAIN = (colour) => (pts) => {
  const n = new Vector3().subVectors(pts[1], pts[0]).cross(new Vector3().subVectors(pts[2], pts[0])).normalize();
  return { colour, at: pts.map((p) => ({ p: p.clone(), n: n.clone(), uv: WHITE_UV })) };
};
function wedge([u0, l0, t0], [u1, l1, t1], colour) {
  const middle = [u0, l0, t0, u1, l1, t1].reduce((s, p) => s.add(p), new Vector3()).multiplyScalar(1 / 6);
  const quads = [[u0, u1, t1, t0], [l0, l1, t1, t0], [u0, u1, l1, l0]].flatMap(([a, b, c, d]) => [[a, b, c], [a, c, d]]);
  return [...quads, [u0, l0, t0], [u1, l1, t1]].map(PLAIN(colour)).map((t) => {
    // Facing out.
    if (t.at[0].n.dot(new Vector3().subVectors(t.at[0].p, middle)) < 0) t.at.forEach((c) => c.n.negate());
    return t;
  });
}
// A corner of the model's, as read off its meshes: at 7.34 m to its unit, x
// left, y up, z ahead.
const at = (x, y, z) => place([{ at: [{ p: new Vector3(x, y, z).divideScalar(7.34), n: new Vector3() }] }])[0].at[0].p;
const WING_GREY = 168; // sRGB; the model's is 134
const GREY = PAINT.map((v) => v * ((WING_GREY / 255 + 0.055) / 1.055) ** 2.4); // the texture's, on the wing
const both = (make) => [1, -1].flatMap(make);
const surfaces = [
  // The elevators.
  ...both((s) => wedge([at(s * 1.34, 1.31, -28.02), at(s * 1.35, 1.11, -28.02), at(s * 1.32, 1.2, -28.86)], [at(s * 5.74, 1.52, -29.09), at(s * 5.74, 1.43, -29.13), at(s * 5.72, 1.47, -29.67)], GREY)),
  // The rudder, between its sides.
  wedge([at(0.12, 2.2, -27.38), at(-0.11, 2.2, -27.37), at(0, 2.2, -28.89)], [at(0.06, 7.34, -29.06), at(-0.05, 7.34, -28.99), at(0, 7.34, -30.03)], PAINT),
  // The ailerons, up.
  ...both((s) => wedge([at(s * 12.84, 0.33, -12.27), at(s * 12.83, -0.02, -12.27), at(s * 12.83, 0.15, -12.76)], [at(s * 16.22, 0.57, -13.45), at(s * 16.22, 0.35, -13.45), at(s * 16.2, 0.5, -13.87)], GREY)),
].flat();

// ---- The parts ----

const engine = (pylon) => under(named(pylon)).map((i) => gltf.nodes[i].name);
const fairings = ["e7", "e8", "e9", "e 10", " e 11", "e12"].flatMap((n) => triangles(named(n)));
const body = [
  ...place(hullTris),
  ...part("gear and fuel tank bay", "Cube.033", "Cube.034", "window"),
  ...part("horozontal stablizer", "horozontal stabilizer 2", "vertical stabilizer"),
  ...part("wing 1", "wing 2", ...engine("pylon"), ...engine("pylon 2")),
  ...place(mirrored(fairings)),
  ...place(fairings),
  ...surfaces,
];
// Each main leg out to the flight model's track; the nose's wheels where its
// own touch, which is higher than the main ones with their legs extended.
const leg = (strut, side, s) => {
  const [a, b] = spanOf(place(wheelTris(side)), "x");
  const dx = s * MAIN.halfTrack - (a + b) / 2;
  const tris = part(strut, ...WHEELS[side]);
  for (const t of tris) for (const c of t.at) c.p.x += dx;
  return tris;
};
const noseGear = part("gear 1", ...WHEELS.nose, "front gear doors", "front gear doors 2", "front gear main doors 1", "front gear main doors 2");
const noseUp = -NOSE_BELOW - spanOf(noseGear, "y")[0];
for (const t of noseGear) for (const c of t.at) c.p.y += noseUp;

const parts = { body, noseGear, mainLeft: leg("geaqr 2", "left", -1), mainRight: leg("gear 3", "right", 1) };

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

// The texture: the file's own first one (its three are the same but for the
// cockpit's frames; the JPEGs beside it are upside down to its UVs).
const dir = mkdtempSync(join(tmpdir(), "a321-"));
const image = gltf.bufferViews[gltf.images[0].bufferView];
writeFileSync(join(dir, "t.jpg"), bin.subarray(image.byteOffset, image.byteOffset + image.byteLength));
execFileSync("sips", ["-Z", String(TEXTURE_PX), "-s", "format", "bmp", join(dir, "t.jpg"), "--out", join(dir, "t.bmp")], { stdio: "ignore" });
const texture = greyPng(readFileSync(join(dir, "t.bmp"))).toString("base64");
rmSync(dir, { recursive: true });

writeFileSync(
  OUT,
  `// Made by scripts/aircraft/bake.mjs from the user's A321 model
// (assets/airbus-a321-232). Do not edit: run the script.
//
// Each part: its corners' positions (int16, mm from the centre of gravity;
// x right, y up, z aft), normals (int8), places on the texture (uint16) and
// colours (uint8, linear), and its triangles (uint16), in base64.

export type PackedPart = { pos: string; nor: string; uv: string; col: string; index: string };

${Object.entries(packed)
  .map(([k, { corners, triangles: n, ...data }]) => `// ${n} triangles, ${corners} corners\nexport const ${k.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}: PackedPart = ${JSON.stringify(data)};`)
  .join("\n")}

export const TEXTURE_PNG = "data:image/png;base64,${texture}";
`
);
for (const [k, p] of Object.entries(packed)) console.log(k, p.triangles, "triangles", p.corners, "corners");
console.log("texture", Math.round(texture.length / 1024), "KB; file", Math.round(readFileSync(OUT).length / 1024), "KB; scale", size.toFixed(3));
