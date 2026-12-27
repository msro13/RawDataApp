// What the A320's deck is made of: the panels' powder-coated paint, black
// plastic, ivory knobs, steel, the glareshield's cloth, leather. Each keeps
// its colour in its corners and has a grain of its own, laid on by the
// face it lies on, so that nothing needs a texture's coordinates.
import { BufferAttribute, type BufferGeometry, CanvasTexture, Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

import type { CABIN } from "./a320Cabin";

// The kit already places ink and soft shadows above their surfaces. A negative
// slope bias pushes them behind the panels at oblique angles with reversed depth.
// Keep the depth test so a lever or guard in front still hides the printing.
export function panelOverlay(map: Texture) {
  return new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
}

export const PANEL = 0x74899b, FRAME = 0x687d8f, BLACK = 0x15181c;
export const SILVER = 0xb9c2c8, IVORY = 0xd8d6cc, GUARD = 0xc8371c, GREY = 0xb3b7b5;

// The model's paints, by the bake's names.
export const PAINT: Record<string, number> = {
  panel: PANEL, frame: FRAME, black: BLACK, core: 0x23292f, steel: 0x9aa4ab, red: 0xc23a22, white: IVORY,
};

// The four finishes one mesh may have, in the order of its groups.
export const ENAMEL = 0, PLASTIC = 1, METAL = 2, KNOB = 3;
export const FINISH: Record<string, number> = {
  panel: ENAMEL, frame: ENAMEL, black: PLASTIC, core: PLASTIC, steel: METAL, red: KNOB, white: KNOB,
};

// The finish of a fitting's colour: anything not named is black plastic.
const OF_COLOR = new Map<number, number>([
  [PANEL, ENAMEL], [FRAME, ENAMEL], [SILVER, METAL], [IVORY, KNOB], [GUARD, KNOB], [GREY, KNOB],
]);
export const finishOf = (hex: number) => OF_COLOR.get(hex) ?? PLASTIC;

// The index put in order of finish, a group for each.
export function sorted(g: BufferGeometry, index: ArrayLike<number>, finishOf: (vertex: number) => number) {
  const by: number[][] = [[], [], [], []];
  for (let i = 0; i < index.length; i += 3) by[finishOf(index[i])].push(index[i], index[i + 1], index[i + 2]);
  const all = new Uint32Array(index.length);
  let at = 0;
  g.clearGroups();
  by.forEach((list, finish) => {
    if (!list.length) return;
    all.set(list, at);
    g.addGroup(at, list.length, finish);
    at += list.length;
  });
  g.setIndex(new BufferAttribute(all, 1));
}

const GRAIN_M = 0.24; // the grain's square, on the deck

// Coordinates across the face a point lies on: the grain's.
export function texturePlanes(g: BufferGeometry) {
  const p = g.getAttribute("position"), n = g.getAttribute("normal");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
    const [a, b] = x > y && x > z ? [p.getZ(i), p.getY(i)] : y > z ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = a / GRAIN_M;
    uv[i * 2 + 1] = b / GRAIN_M;
  }
  g.setAttribute("uv", new BufferAttribute(uv, 2));
}

// A seamless square of grain about white: fine specks, `cloud` of broad
// mottling, `weave` of cross threads.
function grain(speck: number, cloud: number, weave = 0) {
  const size = 256;
  const page = document.createElement("canvas");
  page.width = page.height = size;
  const c = page.getContext("2d")!;
  const image = c.createImageData(size, size);
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  // Broad patches from a coarse field that meets itself at the edges.
  const n = 8;
  const field = Array.from({ length: n * n }, random);
  const soft = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y);
    const s = (t: number) => t * t * (3 - 2 * t);
    const a = s(x - i), b = s(y - j);
    const f = (u: number, v: number) => field[((v % n) * n) + (u % n)];
    return (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const thread = weave ? weave * (Math.sin((x * Math.PI) / 4) * Math.sin((y * Math.PI) / 4)) : 0;
    const v = 238 + speck * random() * 2 + cloud * soft((x * n) / size, (y * n) / size) * 2 + thread;
    const k = (y * size + x) * 4;
    image.data[k] = image.data[k + 1] = image.data[k + 2] = Math.max(0, Math.min(255, v));
    image.data[k + 3] = 255;
  }
  c.putImageData(image, 0, 0);
  const map = new CanvasTexture(page);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function deckMaterials() {
  const paint = grain(7, 3), hide = grain(14, 7), cloth = grain(16, 4, 12);
  const made: MeshStandardMaterial[] = [];
  const make = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => {
    const m = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, ...o });
    made.push(m);
    return m;
  };
  const list = [
    make({ map: paint, roughness: 0.58, metalness: 0.08 }),
    make({ roughness: 0.42, metalness: 0 }),
    make({ roughness: 0.3, metalness: 0.75 }),
    make({ roughness: 0.4, metalness: 0 }),
  ];
  const surface: Record<string, CanvasTexture> = { Upholstery: hide, Sheepskin: cloth, "Interior trim": paint, Slate: paint, Anthracite: cloth };
  return {
    list,
    lining: make({ map: paint, roughness: 0.75 }),
    // A part of the A350's cabin keeps that deck's material.
    cabin: (p: (typeof CABIN)[number]) =>
      make({ map: surface[p.name] ?? null, color: new Color().fromArray(p.color), metalness: p.metal, roughness: p.rough }),
    dispose() {
      for (const m of made) m.dispose();
      for (const t of [paint, hide, cloth]) t.dispose();
    },
  };
}
