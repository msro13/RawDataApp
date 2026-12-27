// Bakes the user's controller (assets/ps5-controller, Fred Drabble's "ps5
// controller", CC BY 4.0; 27 Dec 2026) into the parts the Game controller
// page moves (components/flightgame/controls/pad/pad.data.ts, drawn by
// PadCanvas.tsx). As text in the bundle, not a file: the page's 3D runs in a
// web view, which cannot fetch one.
//
//   node scripts/controller/bake.mjs
//
// The parts are named by the browser's standard order (w3.org/TR/gamepad):
// b0 to b17 the buttons, left and right the sticks' caps, the rest what
// stands still, by its colour. What it changes in the model:
//   - Create and Options, one mesh there, are two;
//   - the PS button, which the model lacks, is a plain disc (no logo);
//   - the buttons on its face stand a little higher, so that a press shows;
//   - the lines inside the cable's socket are left out.
import { Buffer } from "node:buffer";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Raycaster, Vector3 } from "three";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SOURCE = join(root, "assets/ps5-controller");
const OUT = join(root, "components/flightgame/controls/pad/pad.data.ts");

const gltf = JSON.parse(readFileSync(join(SOURCE, "scene.gltf"), "utf8"));
const bin = readFileSync(join(SOURCE, "scene.bin"));

// A mesh's part, by its node's name and its material's. A function splits
// the mesh by the side its triangles are on.
const PARTS = {
  "Box001": "b12", "Box002": "b13", "Box003": "b14", "Box004": "b15",
  "Cylinder001": "b3", "Cylinder002": "b0", "Cylinder003": "b2", "Cylinder004": "b1",
  "touchpad": "b17",
  "Cylinder007": "right", "Cylinder008": "left",
  "Box005": (x) => (x < 0 ? "b8" : "b9"),
  "topbuttons": "b5", "topbuttons001": "b4", "bottombuttons": "b7", "bottombuttons001": "b6",
  "Cylinder005": "rings", "Cylinder006": "rings",
};
const BODY = { "10_-_Default": "body", "11_-_Default": "plates", "16_-_Default": "light", ultrablack: "socket", standard_steel: null };

const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function accessor(index) {
  const a = gltf.accessors[index];
  const v = gltf.bufferViews[a.bufferView];
  const n = SIZE[a.type];
  const read = { 5126: ["readFloatLE", 4], 5125: ["readUInt32LE", 4], 5123: ["readUInt16LE", 2], 5121: ["readUInt8", 1] }[a.componentType];
  const stride = v.byteStride ?? n * read[1];
  const at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const out = [];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out.push(bin[read[0]](at + i * stride + k * read[1]));
  return out;
}

const parts = {};
function add(name, positions, normals, index) {
  const part = (parts[name] ??= { positions: [], normals: [], index: [] });
  const seen = new Map();
  for (const i of index) {
    let j = seen.get(i);
    if (j === undefined) {
      j = part.positions.length / 3;
      seen.set(i, j);
      part.positions.push(...positions.slice(i * 3, i * 3 + 3));
      part.normals.push(...normals.slice(i * 3, i * 3 + 3));
    }
    part.index.push(j);
  }
}

function mesh(node, matrix) {
  const label = gltf.nodes[node].name;
  const { primitives } = gltf.meshes[gltf.nodes[node].mesh];
  for (const p of primitives) {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(accessor(p.attributes.POSITION)), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(accessor(p.attributes.NORMAL)), 3));
    g.applyMatrix4(matrix);
    const material = gltf.materials[p.material].name;
    const owner = Object.keys(PARTS).filter((k) => label.startsWith(k + "_")).pop();
    let to = owner ? PARTS[owner] : BODY[material];
    if (to === "rings" && material === "ultrablack") to = "wells";
    if (to === null) continue;
    if (to === undefined) throw new Error(`No part for ${label}, ${material}`);
    const pos = Array.from(g.attributes.position.array), nor = Array.from(g.attributes.normal.array);
    const index = accessor(p.indices);
    const split = new Map();
    for (let t = 0; t < index.length; t += 3) {
      const tri = index.slice(t, t + 3);
      const name = typeof to === "function" ? to(tri.reduce((s, i) => s + pos[i * 3], 0) / 3) : to;
      split.set(name, [...(split.get(name) ?? []), ...tri]);
    }
    for (const [name, tris] of split) add(name, pos, nor, tris);
  }
}

// The model's own axes, x right, y up out of its face, z toward the player,
// are its "RootNode"'s; what stands over that turns and scales it.
function walk(node, matrix) {
  const n = gltf.nodes[node];
  const local = n.matrix
    ? new Matrix4().fromArray(n.matrix)
    : new Matrix4().compose(new Vector3(...(n.translation ?? [0, 0, 0])), new Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new Vector3(...(n.scale ?? [1, 1, 1])));
  const m = n.name === "RootNode" ? new Matrix4() : matrix.clone().multiply(local);
  if (n.mesh !== undefined) mesh(node, m);
  for (const c of n.children ?? []) walk(c, m);
}
for (const node of gltf.scenes[gltf.scene ?? 0].nodes) walk(node, new Matrix4());

// How high the shell stands at a place on its face.
const shell = ["body", "plates"].map((name) => {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(parts[name].positions), 3));
  g.setIndex(parts[name].index);
  return new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }));
});
const faceAt = (x, z) => new Raycaster(new Vector3(x, 100, z), new Vector3(0, -1, 0)).intersectObjects(shell)[0].point.y;

// The PS button, on the body between the sticks, under the touchpad.
const disc = new CylinderGeometry(4, 4.3, 5, 32).translate(0, faceAt(0, 2.5) - 1, 2.5);
add("b16", Array.from(disc.attributes.position.array), Array.from(disc.attributes.normal.array), Array.from(disc.index.array));

// The buttons on the face stand PROUD of it, so that one going in shows.
const PROUD = 3;
for (const name of ["b0", "b1", "b2", "b3", "b8", "b9", "b12", "b13", "b14", "b15", "b16"]) {
  const p = parts[name].positions;
  const mid = (k) => { const v = p.filter((_, i) => i % 3 === k); return (Math.min(...v) + Math.max(...v)) / 2; };
  const top = Math.max(...p.filter((_, i) => i % 3 === 1));
  const lift = Math.max(0, faceAt(mid(0), mid(2)) + PROUD - top);
  for (let i = 1; i < p.length; i += 3) p[i] += lift;
  console.log(name, "lifted", lift.toFixed(2));
}

const names = Object.keys(parts).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
const b64 = (array) => Buffer.from(array.buffer, array.byteOffset, array.byteLength).toString("base64");
const lines = names.map((name) => {
  const { positions, normals, index } = parts[name];
  // Hundredths of the model's millimetres; the normals in 127ths.
  const p = b64(Int16Array.from(positions, (v) => Math.round(v * 100)));
  const n = b64(Int8Array.from(normals, (v) => Math.round(v * 127)));
  const i = b64(Uint16Array.from(index));
  return `  ${name}: { p: "${p}", n: "${n}", i: "${i}" },`;
});
writeFileSync(OUT, `// Written by scripts/controller/bake.mjs from assets/ps5-controller ("ps5
// controller" by Fred Drabble, CC BY 4.0, adapted): positions in hundredths
// of a millimetre (int16), normals in 127ths (int8), triangles (uint16), in
// base64. x right, y up out of the face, z toward the player.
export const PAD_PARTS = {
${lines.join("\n")}
} as const;
`);
for (const name of names) {
  const p = parts[name].positions;
  const range = [0, 1, 2].map((k) => { const v = p.filter((_, i) => i % 3 === k); return `${Math.min(...v).toFixed(1)}..${Math.max(...v).toFixed(1)}`; });
  console.log(name.padEnd(8), String(parts[name].index.length / 3).padStart(5), "triangles ", range.join("  "));
}
