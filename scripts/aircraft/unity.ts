// The replay's aircraft for Unity, which draws the replay on an iPhone
// (unity/Windshield/Assets/Scripts/Replay.cs): the same meshes and paints as
// Three.js's (outside/three/a320.data.ts, a350.data.ts and liveries/), into
// Assets/Art/Aircraft. WindshieldBuild.cs reads them.
//
//   npx tsx scripts/aircraft/unity.ts
//
// Rerun it when a model or a livery changes (checked by
// components/__tests__/unityReplay.test.ts), and add a new livery to PAINTS.
// It needs ImageMagick's `convert`: Unity reads no WebP.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { A320_PAINTS, HINGES } from "../../components/flightgame/outside/three/a320";
import { parts } from "../../components/flightgame/outside/three/a320.data";
import { A350_PAINTS } from "../../components/flightgame/outside/three/a350";
import { BODY, DOORS, MAIN, NOSE, TYRES } from "../../components/flightgame/outside/three/a350.data";
import { planTriangles, unpack, type PackedMesh } from "../../components/flightgame/outside/three/replayGeometry";
import { FILM_MODELS } from "../../components/flightgame/replay/film";

export const OUT = "unity/Windshield/Assets/Art/Aircraft";
const SHADOW_PX = 256;

// What each part is painted with: a texture of the livery's, or plain.
type Slot = "skin" | "engine" | "detail" | "tyres" | "glass" | "doors";
type Part = { name: string; slot: Slot; mesh: PackedMesh; unitsPerMetre: number; hinge?: number[][] };

const A320_SLOTS: Record<string, Slot> = {
  body: "skin", covers: "skin", detail: "detail", doors: "detail", engines: "engine", reversers: "engine",
  fanL: "engine", fanR: "engine", glass: "glass", main: "tyres", nose: "tyres",
};

const a320: Part[] = Object.entries(parts).map(([name, mesh]) => {
  // flapLI: its kind, its side, inboard or outboard.
  const surface = /^(flap|spoiler)([LR])([IO])$/.exec(name);
  const side = surface?.[2] === "L" ? -1 : 1;
  return {
    name, mesh, unitsPerMetre: 1000,
    slot: A320_SLOTS[name] ?? "skin",
    hinge: surface ? HINGES[(surface[1] + surface[3]) as keyof typeof HINGES].map(([x, y, z]) => [side * x, y, z]) : undefined,
  };
});
const a350: Part[] = ([["body", "skin", BODY], ["main", "tyres", MAIN], ["nose", "tyres", NOSE], ["doors", "doors", DOORS]] as const)
  .map(([name, slot, mesh]) => ({ name, slot, mesh, unitsPerMetre: 500 }));

const mid = (px: number) => px + 0.5;

// The aircraft from above, soft: its shade on the ground under a cloud.
function shade(body: Part, size: number): Buffer {
  const px = SHADOW_PX;
  let map = new Float32Array(px * px);
  const at = (v: number) => (v / size + 0.5) * px;
  for (const t of planTriangles(unpack(body.mesh, body.unitsPerMetre))) {
    const [[ax, az], [bx, bz], [cx, cz]] = t.map(([x, z]) => [at(x), at(z)]);
    const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    if (Math.abs(area) < 1e-6) continue;
    const clamp = (v: number) => Math.max(0, Math.min(px - 1, v));
    for (let y = clamp(Math.floor(Math.min(az, bz, cz))); y <= clamp(Math.ceil(Math.max(az, bz, cz))); y++) {
      for (let x = clamp(Math.floor(Math.min(ax, bx, cx))); x <= clamp(Math.ceil(Math.max(ax, bx, cx))); x++) {
        const u = ((bx - mid(x)) * (cz - mid(y)) - (bz - mid(y)) * (cx - mid(x))) / area;
        const v = ((cx - mid(x)) * (az - mid(y)) - (cz - mid(y)) * (ax - mid(x))) / area;
        if (u >= 0 && v >= 0 && u + v <= 1) map[y * px + x] = 1;
      }
    }
  }
  // Three passes of a box are near enough a Gaussian.
  const r = 3;
  for (let pass = 0; pass < 3; pass++) for (const step of [1, px]) {
    const out = new Float32Array(px * px);
    for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
      const along = step === 1 ? x : y;
      let sum = 0;
      for (let k = -r; k <= r; k++) if (along + k >= 0 && along + k < px) sum += map[y * px + x + k * step];
      out[y * px + x] = sum / (2 * r + 1);
    }
    map = out;
  }
  return Buffer.from(Uint8Array.from(map, (v) => Math.round(v * 255)));
}

// A part count, then each part's name and slot (12 characters each), its
// units a metre, its hinge's two ends (zeros without one), its counts and its
// packed corners and triangles as the .data.ts have them (x right, y up, z
// aft); then the shade's side in px and its bytes, the nose's row first.
export function pack(list: Part[], shadowM: number): Buffer {
  const text = (s: string) => Buffer.from(s.padEnd(12), "ascii");
  const floats = (...v: number[]) => Buffer.from(Float32Array.from(v).buffer);
  const ints = (...v: number[]) => Buffer.from(Int32Array.from(v).buffer);
  const out: Buffer[] = [ints(list.length)];
  for (const { name, slot, mesh, unitsPerMetre, hinge } of list) {
    const [pos, nor, uv, index] = [mesh.pos, mesh.nor, mesh.uv, mesh.index].map((b) => Buffer.from(b, "base64"));
    out.push(text(name), text(slot), floats(unitsPerMetre, ...(hinge?.flat() ?? [0, 0, 0, 0, 0, 0])), ints(pos.length / 6, index.length / 2), pos, nor, uv, index);
  }
  out.push(ints(SHADOW_PX), shade(list.find((p) => p.name === "body")!, shadowM));
  return Buffer.concat(out);
}

export const models = () => ({ A320: pack(a320, FILM_MODELS.A320.shadow), A350: pack(a350, FILM_MODELS.A350.shadow) });

// The textures by their file's name: the livery's own, or the aircraft's.
export const paints: Record<string, string> = {
  "A320-detail": A320_PAINTS.lufthansa.detail,
  "A320-tyres": A320_PAINTS.lufthansa.gear,
  "A350-tyres": TYRES,
  ...Object.fromEntries(Object.entries(A320_PAINTS).flatMap(([livery, p]) => [[livery + "-skin", p.body], [livery + "-engine", p.engine]])),
  ...Object.fromEntries(Object.entries(A350_PAINTS).map(([livery, p]) => [livery + "-skin", p])),
};

if (process.argv[1]?.endsWith("unity.ts")) {
  mkdirSync(OUT, { recursive: true });
  for (const [name, data] of Object.entries(models())) writeFileSync(path.join(OUT, name + ".bytes"), data);
  for (const [name, url] of Object.entries(paints)) {
    const image = Buffer.from(url.split(",")[1], "base64");
    const jpeg = url.startsWith("data:image/jpeg") ? image : execFileSync("convert", ["webp:-", "-quality", "93", "jpg:-"], { input: image, maxBuffer: 1 << 26 });
    writeFileSync(path.join(OUT, name + ".jpg"), jpeg);
  }
}
