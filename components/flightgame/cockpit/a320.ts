// The A320's flight deck: the user's model (Sketchfab's A320 Part Cockpit
// by CloudHub, CC BY 4.0, baked by scripts/aircraft/bake-a320-cockpit.py),
// every empty cutout of its panels filled (a320Panels.ts, a320Fittings.ts,
// a320Displays.ts), and what it lacks built round it (a320Shell.ts). It all
// lives in the DOM renderer, bundled by Metro for an offline build.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Scene } from "three";

import type { OutsideWeather } from "../outside/scene";
import data from "./a320.data.json";
import { a320Displays } from "./a320Displays";
import { a320Fittings, BLACK, FRAME, PANEL } from "./a320Fittings";
import { kit } from "./a320Kit";
import { a320Levers } from "./a320Layout";
import { a320Shell, flapLever, flapLeverAt, gearLever, gearLeverAt, grip, gripAt, lining } from "./a320Shell";
import { cabinLight } from "./cabinLight";
import type { Readings } from "./instruments";
import type { Hardware } from "./sideGeometry";
import { inflate } from "./unpack";

// The model's paints, by the bake's names.
const PAINT: Record<string, number> = {
  panel: PANEL, frame: FRAME, black: BLACK, core: 0x1d2124, steel: 0x9aa4ab, red: 0xb52a21, white: 0xe4e8ea,
};

export function unpack(p: (typeof data.parts)[number]) {
  const bytes = inflate(p.data);
  const g = new BufferGeometry();
  let at = bytes.byteOffset;
  g.setIndex(new BufferAttribute(new Uint32Array(bytes.buffer, at, p.indices), 1));
  at += p.indices * 4;
  const pos = new Int16Array(bytes.buffer, at, p.count * 3);
  g.setAttribute("position", new BufferAttribute(Float32Array.from(pos, (n) => n / 10000), 3));
  at += pos.byteLength;
  const nor = new Int8Array(bytes.buffer, at, p.count * 3);
  g.setAttribute("normal", new BufferAttribute(Float32Array.from(nor, (n) => n / 127), 3));
  at += nor.byteLength;
  const paint = new Uint8Array(bytes.buffer, at, p.count);
  const inks = data.paints.map((name) => new Color(PAINT[name]));
  const col = new Float32Array(p.count * 3);
  paint.forEach((k, i) => inks[k].toArray(col, i * 3));
  g.setAttribute("color", new BufferAttribute(col, 3));
  return g;
}

function one(build: (h: Hardware) => void) {
  const k = kit();
  k.solids(new Matrix4(), build);
  const { solid, legends, map } = k.finish();
  legends.dispose();
  map.dispose();
  return solid;
}

export async function a320Interior(weather: OutsideWeather) {
  const cabin = new Scene();
  const paint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.05, side: DoubleSide });
  const geometry: BufferGeometry[] = [];
  const add = (g: BufferGeometry, parent: Scene | Group) => {
    geometry.push(g);
    const mesh = new Mesh(g, paint);
    parent.add(mesh);
    return mesh;
  };
  const levers = { thrust: new Group(), speedbrake: new Group() };
  cabin.add(...Object.values(levers));
  // The thrust levers turn about their shaft in the quadrant.
  const { y, z } = a320Levers.pivot;
  levers.thrust.position.set(0, y, z);
  for (const p of data.parts) {
    const g = unpack(p);
    if (p.motion === "thrust") g.translate(0, -y, -z);
    add(g, p.motion ? levers[p.motion as keyof typeof levers] : cabin);
  }
  add(lining(), cabin);
  const k = kit();
  a320Fittings(k);
  a320Shell(k);
  const { solid, legends, map } = k.finish();
  add(solid, cabin);
  geometry.push(legends);
  const print = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 });
  cabin.add(new Mesh(legends, print));

  const hung = (build: (h: Hardware) => void, at: Matrix4) => {
    const mount = new Group();
    mount.applyMatrix4(at);
    cabin.add(mount);
    const mesh = add(one(build), mount);
    return mesh;
  };
  const flaps = hung(flapLever, flapLeverAt);
  const gear = hung(gearLever, gearLeverAt);
  const grips = [-1, 1].map((sign) => ({ sign, mesh: hung(grip, gripAt(sign)) }));
  cabin.add(...cabinLight(weather));
  const displays = a320Displays(cabin);
  return {
    cabin,
    show(d: Readings) {
      const o = a320Levers.at(d);
      levers.thrust.rotation.x = o.thrust;
      levers.speedbrake.position.z = o.speedbrake;
      flaps.position.y = -o.flapsMm;
      gear.position.y = -o.gearMm;
      for (const { sign, mesh } of grips) {
        const flying = d.stick?.side === (sign > 0 ? 2 : 1) ? d.stick : undefined;
        mesh.rotation.set(flying ? flying.pitch * 0.28 : 0, flying ? sign * flying.roll * 0.32 : 0, 0);
      }
      displays.update(d);
    },
    dispose() {
      displays.dispose();
      geometry.forEach((g) => g.dispose());
      paint.dispose();
      print.dispose();
      map.dispose();
      cabin.clear();
    },
  };
}
