// The A320's flight deck: the user's model (Sketchfab's A320 Part Cockpit
// by CloudHub, CC BY 4.0, baked by scripts/aircraft/bake-a320-cockpit.py),
// every empty cutout of its panels filled (a320Panels.ts, a320Fittings.ts,
// a320Displays.ts), and the cabin round it, the A350 deck's own drawn in to
// fit (a320Cabin.ts, a320Shell.ts, sides.ts). It all lives in the DOM
// renderer, bundled by Metro for an offline build.
import { BufferAttribute, BufferGeometry, Color, Group, Matrix4, Mesh, MeshStandardMaterial, Scene } from "three";

import type { OutsideWeather } from "../outside/scene";
import data from "./a320.data.json";
import { CABIN, cabinPart, lit, modelSeen, modelShade } from "./a320Cabin";
import { a320Breakers } from "./a320Breakers";
import { a320Displays } from "./a320Displays";
import { a320Fittings, type MovingParts } from "./a320Fittings";
import { kit, softShadows } from "./a320Kit";
import { a320Levers } from "./a320Layout";
import { a320Light } from "./a320Light";
import { a320Markings } from "./a320Markings";
import { deckMaterials, FINISH, PAINT, panelOverlay, sorted, texturePlanes } from "./a320Materials";
import { A320_SIDE, a320Shell, flapLever, flapLeverAt, gearLever, gearLeverAt, lining } from "./a320Shell";
import { finishes } from "./finishes";
import type { Readings } from "./instruments";
import type { Hardware } from "./sideGeometry";
import { sideGraphics } from "./sideGraphics";
import { cockpitSide } from "./sides";
import { inflate } from "./unpack";

export function unpack(p: (typeof data.parts)[number], shade?: Uint8Array, seen?: (triangle: number) => boolean) {
  const bytes = inflate(p.data);
  const g = new BufferGeometry();
  let at = bytes.byteOffset;
  const index = new Uint32Array(bytes.buffer, at, p.indices);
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
  paint.forEach((k, i) => {
    const open = shade ? lit(shade[i] / 255) : 1;
    for (let c = 0; c < 3; c++) col[i * 3 + c] = inks[k].toArray()[c] * open;
  });
  g.setAttribute("color", new BufferAttribute(col, 3));
  sorted(g, seen ? index.filter((_, i) => seen((i / 3) | 0)) : index, (v) => FINISH[data.paints[paint[v]]]);
  return g;
}

function one(build: (h: Hardware) => void) {
  const k = kit();
  k.solids(new Matrix4(), build);
  const { solid, legends, shadows, map } = k.finish();
  for (const unused of [legends, shadows, map]) unused.dispose();
  return solid;
}

export async function a320Interior(weather: OutsideWeather, parked?: { moving: MovingParts }) {
  const cabin = new Scene();
  const finish = deckMaterials();
  const geometry: BufferGeometry[] = [];
  const add = (g: BufferGeometry, parent: Scene | Group, material: MeshStandardMaterial | MeshStandardMaterial[] = finish.list) => {
    texturePlanes(g);
    geometry.push(g);
    const mesh = new Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const levers = { thrust: new Group(), speedbrake: new Group() };
  cabin.add(...Object.values(levers));
  // The thrust levers turn about their shaft in the quadrant.
  const { y, z } = a320Levers.pivot;
  levers.thrust.position.set(0, y, z);
  data.parts.forEach((p, i) => {
    const g = unpack(p, modelShade(i), i ? undefined : modelSeen());
    if (p.motion === "thrust") g.translate(0, -y, -z);
    add(g, p.motion ? levers[p.motion as keyof typeof levers] : cabin);
  });
  for (const p of CABIN) add(cabinPart(p), cabin, finish.cabin(p));
  add(lining(), cabin, finish.lining);

  const k = kit();
  a320Fittings(k, parked?.moving);
  a320Markings(k);
  a320Breakers(k);
  a320Shell(k);
  const { solid, legends, shadows, map } = k.finish();
  add(solid, cabin);
  geometry.push(legends, shadows);
  // Under the legends, the shadows of what stands on the panels.
  const soft = softShadows();
  const dusk = panelOverlay(soft);
  const shade = new Mesh(shadows, dusk);
  shade.renderOrder = 1;
  cabin.add(shade);
  const print = panelOverlay(map);
  const words = new Mesh(legends, print);
  words.renderOrder = 2;
  cabin.add(words);

  const hung = (build: (h: Hardware) => void, at: Matrix4) => {
    const mount = new Group();
    mount.applyMatrix4(at);
    cabin.add(mount);
    return add(one(build), mount);
  };
  const flaps = hung(flapLever, flapLeverAt);
  const gear = hung(gearLever, gearLeverAt);
  const art = sideGraphics();
  const hands = finishes(weather);
  const sides = [1, -1].map((sign) => cockpitSide(sign, art, A320_SIDE, hands));
  for (const { mesh } of sides) {
    mesh.traverse((o) => {
      const { material } = o as Mesh;
      o.castShadow = material !== hands.shadow;
      o.receiveShadow = o.castShadow && material !== hands.gloss; // black already
    });
    cabin.add(mesh);
  }
  const light = a320Light(weather);
  cabin.add(...light.lights);
  cabin.environment = light.around;
  cabin.environmentIntensity = light.shine;
  // The preparation exercise supplies its own cold and powered faces.
  const displays = parked ? null : a320Displays(cabin);
  if (parked) {
    const o = a320Levers.at({ thrust: 0, speedbrake: 0, flaps: 0, gearDown: true });
    levers.thrust.rotation.x = o.thrust;
    gear.position.y = -o.gearMm;
  }
  let moved = "";
  return {
    cabin,
    thrust: levers.thrust,
    show(d: Readings) {
      const o = a320Levers.at(d);
      levers.thrust.rotation.x = o.thrust;
      levers.speedbrake.position.z = o.speedbrake;
      flaps.position.y = -o.flapsMm;
      gear.position.y = -o.gearMm;
      for (const side of sides) side.update(d.stick);
      displays?.update(d);
      // The sun's shadows are drawn again only when a lever has moved.
      const now = [o.thrust.toFixed(2), o.speedbrake.toFixed(3), o.flapsMm, o.gearMm].join();
      if (now !== moved) light.redraw();
      moved = now;
    },
    dispose() {
      displays?.dispose();
      soft.dispose();
      dusk.dispose();
      for (const side of sides) side.dispose();
      hands.dispose();
      art.dispose();
      light.dispose();
      geometry.forEach((g) => g.dispose());
      finish.dispose();
      print.dispose();
      map.dispose();
      cabin.clear();
    },
  };
}
