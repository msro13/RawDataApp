// What moves on the flight deck of the engine failure practice, beyond what
// the game's own deck moves (cockpit/decks.ts): the engine masters, the mode
// selector, the FIRE pushbuttons, the agents, the FCU's keys and knobs and
// the TCAS selector, each taken out of the deck's meshes by the box round it
// (places.ts), the two thrust levers apart, and the lights of the FIRE
// pushbuttons and the agents. Lives in the web view.
import { BufferAttribute, BufferGeometry, CanvasTexture, Group, type Material, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from "three";

import { a320Levers } from "@/components/flightgame/cockpit/a320Layout";
import { leverOffsets, thrustTurn } from "@/components/flightgame/cockpit/a350Layout";
import type { DeckModel } from "@/components/flightgame/cockpit/decks";
import { COLORS, GPWS_PB } from "@/components/flightgame/theme";
import type { EfatoAircraft, Side } from "@/sim/efato/technique";

import type { Control } from "./look";
import { type Handles, type Lamp, moveMatrix, PLACES, type Spot } from "./places";

export const SIDES = ["L", "R"] as const;
const TWO: readonly Control[] = ["MASTER", "FIRE", "AGENT1", "AGENT2"];
const ONE: readonly Control[] = ["MODE", "TCAS", "AP", "LEVEL", "ALT"];
export type PartId = string;
export const partId = (control: Control, side: Side | null): PartId => (TWO.includes(control) ? `${control}:${side ?? "L"}` : control);
const REST: Handles = { gear: 1, flaps: 0, levers: [0, 0] };

// The triangles of a mesh by the box they are wholly inside: its own index
// without them, and one of theirs for each box. `boxes` bring the mesh's
// corners to each box's unit cube.
export function parted(g: BufferGeometry, boxes: readonly (Matrix4 | null)[]): Map<number, BufferGeometry> {
  const out = new Map<number, BufferGeometry>();
  const index = g.getIndex();
  const pos = g.getAttribute("position");
  if (!index || !boxes.some(Boolean)) return out;
  const inside = new Uint16Array(pos.count);
  const v = new Vector3();
  boxes.forEach((m, b) => {
    if (!m) return;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      if (v.x >= 0 && v.x <= 1 && v.y >= 0 && v.y <= 1 && v.z >= 0 && v.z <= 1) inside[i] |= 1 << b;
    }
  });
  type Sorted = { index: number[]; groups: { start: number; count: number; material: number }[] };
  const kept: Sorted = { index: [], groups: [] };
  const taken = new Map<number, Sorted>();
  const groups = g.groups.length ? g.groups : [{ start: 0, count: index.count, materialIndex: 0 }];
  for (const { start, count, materialIndex = 0 } of groups) {
    const add = (to: Sorted, i: number) => {
      const last = to.groups[to.groups.length - 1];
      if (last?.material === materialIndex) last.count += 3;
      else to.groups.push({ start: to.index.length, count: 3, material: materialIndex });
      to.index.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
    };
    for (let i = start; i < start + count; i += 3) {
      const all = inside[index.getX(i)] & inside[index.getX(i + 1)] & inside[index.getX(i + 2)];
      if (!all) {
        add(kept, i);
        continue;
      }
      const b = 31 - Math.clz32(all & -all);
      const to = taken.get(b) ?? { index: [], groups: [] };
      taken.set(b, to);
      add(to, i);
    }
  }
  if (!taken.size) return out;
  const grouped = g.groups.length > 0;
  const set = (to: BufferGeometry, s: Sorted) => {
    to.setIndex(new BufferAttribute(new Uint32Array(s.index), 1));
    to.clearGroups();
    if (grouped) for (const { start, count, material } of s.groups) to.addGroup(start, count, material);
  };
  for (const [b, s] of taken) {
    const part = new BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) part.setAttribute(name, a);
    set(part, s);
    out.set(b, part);
  }
  set(g, kept);
  return out;
}

// From a mesh's corners to the unit cube of a spot's box.
function cubeOf({ frame, box }: Spot, world: Matrix4): Matrix4 | null {
  if (!box) return null;
  const [x, y, z] = box;
  const cube = new Matrix4().makeTranslation(x[0], y[0], z[0]).multiply(new Matrix4().makeScale(x[1] - x[0], y[1] - y[0], z[1] - z[0]));
  return new Matrix4().copy(frame).multiply(cube).invert().multiply(world);
}

export type Lights = {
  fire: readonly [boolean, boolean]; // the engine's fire warning
  squib: readonly [boolean, boolean]; // its agents armed
  disch: readonly [readonly [boolean, boolean], readonly [boolean, boolean]]; // agent 1 and 2, of each engine
};

export type Rig = {
  // How far each control is moved (k) and pressed (p), and the levers.
  move(id: PartId, k: number, p: number): void;
  levers(aircraft: EfatoAircraft, base: number, at: readonly [number, number]): void;
  light(l: Lights): void;
  dispose(): void;
};

// The parts of a deck that move by their own: each spot's box taken out of
// the cabin's meshes into a group. `like` makes another piece of a mesh.
export function carve(cabin: DeckModel["cabin"], list: readonly { spot: Spot; group: Group }[], still: readonly string[]) {
  const made: BufferGeometry[] = [];
  cabin.updateMatrixWorld(true);
  const meshes: Mesh[] = [];
  cabin.traverse((o) => {
    if ((o as Mesh).isMesh) meshes.push(o as Mesh);
  });
  const nameOf = (m: Material | Material[]) => (Array.isArray(m) ? null : m.name);
  const like = (from: Mesh, g: BufferGeometry) => {
    made.push(g);
    const m = new Mesh(g, from.material);
    m.castShadow = from.castShadow;
    m.receiveShadow = from.receiveShadow;
    m.renderOrder = from.renderOrder;
    // Its corners are all of the mesh it came from: never culled by them.
    m.frustumCulled = false;
    return m;
  };
  for (const mesh of meshes) {
    const name = nameOf(mesh.material);
    const boxes = list.map(({ spot }) =>
      name !== null && (spot.still?.includes(name) || (still.includes(name) && !spot.moves?.includes(name))) ? null : cubeOf(spot, mesh.matrixWorld)
    );
    for (const [b, g] of parted(mesh.geometry, boxes)) {
      const m = like(mesh, g);
      m.matrixAutoUpdate = false;
      m.matrix.copy(mesh.matrixWorld);
      list[b].group.add(m);
    }
  }
  for (const { group } of list) {
    group.matrixAutoUpdate = false;
    cabin.add(group);
  }
  return { like, dispose: () => made.forEach((g) => g.dispose()) };
}

export function rigOf(aircraft: EfatoAircraft, deck: DeckModel): Rig {
  const places = PLACES[aircraft];
  const parts = new Map<PartId, { spot: Spot; group: Group }>();
  for (const c of TWO) for (const side of SIDES) parts.set(partId(c, side), { spot: places.spot(c, side, REST), group: new Group() });
  for (const c of ONE) parts.set(c, { spot: places.spot(c, null, REST), group: new Group() });
  const { like, dispose } = carve(deck.cabin, [...parts.values()], places.still);

  // The thrust levers, one engine's from the other's.
  const pair = [new Group(), new Group()];
  const right = new Matrix4().makeScale(0.25, 0.05, 0.05).setPosition(-places.partX * 0.25, 0.5, 0.5);
  for (const child of [...deck.thrust.children] as Mesh[]) {
    const part = parted(child.geometry, [right]).get(0);
    pair[0].add(child);
    if (part) pair[1].add(like(child, part));
  }
  deck.thrust.add(...pair);

  // The legends that light.
  const lamps = new Map<PartId, ReturnType<typeof lampOf>>();
  for (const [id, { spot, group }] of parts) {
    if (!spot.lamp) continue;
    const lamp = lampOf(spot.lamp, id.endsWith("L") ? 1 : 2);
    lamp.mesh.matrixAutoUpdate = false;
    lamp.mesh.matrix.copy(spot.frame).multiply(new Matrix4().makeTranslation(...spot.lamp.at));
    group.add(lamp.mesh);
    lamps.set(id, lamp);
  }

  return {
    move(id, k, p) {
      const part = parts.get(id);
      if (part) part.group.matrix.copy(moveMatrix(part.spot, k, p));
    },
    levers(kind, base, at) {
      const rest = { flaps: 0, speedbrake: 0, gearDown: true };
      at.forEach((t, i) => {
        if (kind === "A350") pair[i].rotation.x = thrustTurn(leverOffsets({ ...rest, thrust: t }).thrust) - thrustTurn(leverOffsets({ ...rest, thrust: base }).thrust);
        else pair[i].rotation.x = a320Levers.at({ ...rest, thrust: t }).thrust - a320Levers.at({ ...rest, thrust: base }).thrust;
      });
    },
    light({ fire, squib, disch }) {
      SIDES.forEach((s, i) => {
        lamps.get(`FIRE:${s}`)?.show(fire[i] ? "FIRE" : "");
        lamps.get(`AGENT1:${s}`)?.show(`${squib[i] ? "SQUIB" : ""}${disch[0][i] ? "DISCH" : ""}`);
        lamps.get(`AGENT2:${s}`)?.show(`${squib[i] ? "SQUIB" : ""}${disch[1][i] ? "DISCH" : ""}`);
      });
    },
    dispose() {
      for (const l of lamps.values()) l.dispose();
      dispose();
    },
  };
}

const PX = 6; // a millimetre
const SANS = '"Helvetica Neue", Arial, sans-serif';

// A FIRE pushbutton lit red, or an agent's SQUIB and DISCH, over the
// legends printed on the model.
function lampOf({ kind, w, h }: Lamp, engine: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * PX);
  canvas.height = Math.round(h * PX);
  const c = canvas.getContext("2d")!;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const material = new MeshBasicMaterial({ map, toneMapped: false });
  const geometry = new PlaneGeometry(w, h);
  const mesh = new Mesh(geometry, material);
  mesh.visible = false;
  mesh.renderOrder = 3; // over the printing
  let shown = "";
  const put = (text: string, y: number, mm: number, ink: string) => {
    c.fillStyle = ink;
    c.font = `700 ${mm * PX}px ${SANS}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, canvas.width / 2, y * canvas.height);
  };
  return {
    mesh,
    show(what: string) {
      mesh.visible = what !== "";
      if (what === shown || !what) {
        shown = what;
        return;
      }
      shown = what;
      c.fillStyle = kind === "FIRE" ? GPWS_PB.red : GPWS_PB.face;
      c.fillRect(0, 0, canvas.width, canvas.height);
      if (kind === "FIRE") {
        put(`ENG ${engine}`, 0.3, h * 0.24, COLORS.white);
        put("FIRE", 0.64, h * 0.34, COLORS.white);
      } else {
        const lit = (on: boolean, ink: string) => (on ? ink : COLORS.grey);
        put("SQUIB", 0.3, h * 0.25, lit(what.includes("SQUIB"), COLORS.white));
        put("DISCH", 0.72, h * 0.25, lit(what.includes("DISCH"), COLORS.amber));
      }
      map.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
