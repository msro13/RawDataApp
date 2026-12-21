// The A350 deck lives entirely in the DOM renderer. Its geometry and PNG
// atlases are bundled by Metro, including in an offline native build.
import {
  BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Group, HemisphereLight,
  Mesh, MeshStandardMaterial, PlaneGeometry, Scene, SRGBColorSpace, Texture,
} from "three";
import { gunzipSync } from "three/examples/jsm/libs/fflate.module.js";

import type { OutsideWeather } from "../outside/scene";
import { skyFor } from "../outside/sky";
import data from "./a350.data.json";
import { a350Displays } from "./a350Displays";
import { leverOffsets } from "./a350Layout";
import { cockpitSide } from "./sides";
import { sideGraphics } from "./sideGraphics";
import type { Readings } from "./instruments";

// Mirrors scripts/aircraft/bake-a350.py. Expand to floats for identical
// vertex formats on the Metal and WebGL backends.
export function unpack(p: (typeof data.parts)[number]) {
  const binary = atob(p.data);
  const zipped = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) zipped[i] = binary.charCodeAt(i);
  const bytes = gunzipSync(zipped);
  const g = new BufferGeometry();
  const buf = bytes.buffer;
  let start = bytes.byteOffset;
  g.setIndex(new BufferAttribute(new Uint32Array(buf, start, p.indices), 1));
  start += p.indices * 4;
  const pos = new Int16Array(buf, start, p.count * 3);
  g.setAttribute("position", new BufferAttribute(Float32Array.from(pos, n => n / 10000), 3));
  start += pos.byteLength;
  if (data.materials[p.material].image >= 0) {
    const uv = new Uint16Array(buf, start, p.count * 2);
    g.setAttribute("uv", new BufferAttribute(Float32Array.from(uv, n => n / 65535), 2));
    start += uv.byteLength;
  }
  const norm = new Int8Array(buf, start, p.count * 3);
  g.setAttribute("normal", new BufferAttribute(Float32Array.from(norm, n => n / 127), 3));
  return g;
}

async function atlas(src: string) {
  const image = new Image();
  image.src = "data:image/png;base64," + src;
  await image.decode();
  const map = new Texture(image);
  map.flipY = false;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

// The GLB batches the placeholder sticks, tillers and cup rests with
// unrelated hardware of the same material. Omit only complete triangles
// within their envelopes, keeping the seat, pillars and console supports.
function removeStockConsoles(g: BufferGeometry, material: string) {
  if (material === "Upholstery") return;
  const pos = g.getAttribute("position");
  const inside = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = Math.abs(pos.getX(i)), y = pos.getY(i), z = pos.getZ(i);
    const top = material === "Enamel" && x > 1.05 && z > 0.15;
    const fittings = x > 1.03 && x < 1.322 && y > 0.835 && y < 1.12 && z > 0.14 && z < 1.32
      && (y < 1 || x < 1.17);
    if (top || fittings) inside[i] = 1;
  }
  const ix = g.getIndex()!.array;
  let end = 0;
  for (let i = 0; i < ix.length; i += 3) {
    if (inside[ix[i]] && inside[ix[i + 1]] && inside[ix[i + 2]]) continue;
    ix[end++] = ix[i];
    ix[end++] = ix[i + 1];
    ix[end++] = ix[i + 2];
  }
  g.setDrawRange(0, end);
}

export async function a350Interior(weather: OutsideWeather) {
  const cabin = new Scene();
  const maps = await Promise.all(data.images.map(atlas));
  const materials = data.materials.map(m => {
    const map = maps[m.image] ?? null;
    return new MeshStandardMaterial({
      name: m.name, map, color: new Color().fromArray(m.color), side: DoubleSide,
      metalness: m.metal, roughness: m.rough, emissive: new Color().fromArray(m.glow), emissiveMap: map,
    });
  });
  const levers = { thrust: new Group(), flaps: new Group(), speedbrake: new Group(), gear: new Group() };
  cabin.add(...Object.values(levers));
  const geometry = data.parts.map(p => {
    const geo = unpack(p);
    if (!p.motion) removeStockConsoles(geo, materials[p.material].name);
    const parent = p.motion ? levers[p.motion as keyof typeof levers] : cabin;
    parent.add(new Mesh(geo, materials[p.material]));
    return geo;
  });
  const legends = sideGraphics();
  const sides = [cockpitSide(1, legends), cockpitSide(-1, legends)];
  for (const side of sides) cabin.add(side.mesh);
  // Close the aft edge of the display model so the sky stays outside the windows.
  const lining = new MeshStandardMaterial({ color: 0x8292a5, roughness: 0.9, side: DoubleSide });
  const roof = new Mesh(new PlaneGeometry(3.2, 1.65), lining);
  roof.rotation.x = Math.PI / 2;
  roof.position.set(0, 2.26, 1.94);
  const bulkhead = new Mesh(new PlaneGeometry(3.2, 2.36), lining);
  bulkhead.position.set(0, 1.12, 1.92);
  cabin.add(roof, bulkhead);
  const sky = skyFor(weather);
  const ambient = Math.min(1.6, sky.ambient);
  const key = new DirectionalLight(sky.sun, sky.direct * 0.5);
  key.position.set(-4, 7, -4);
  const fill = new DirectionalLight(0xfff9f2, 0.36 + ambient * 0.7);
  fill.position.set(1, -3, 6);
  cabin.add(new HemisphereLight(0xe4f1ff, 0xc3d2e5, 0.23 + ambient * 1.2), key, fill);
  const displays = a350Displays(cabin);
  return {
    cabin,
    show(d: Readings) {
      const o = leverOffsets(d);
      levers.thrust.position.z = o.thrust;
      levers.flaps.position.z = o.flaps;
      levers.speedbrake.position.z = o.speedbrake;
      levers.gear.position.set(0, o.gearY, o.gearZ);
      for (const side of sides) side.update(d.stick);
      displays.update(d);
    },
    dispose() {
      for (const side of sides) side.dispose();
      legends.dispose();
      displays.dispose();
      roof.geometry.dispose();
      bulkhead.geometry.dispose();
      lining.dispose();
      geometry.forEach(g => g.dispose());
      materials.forEach(m => m.dispose());
      maps.forEach(t => t.dispose());
      cabin.clear();
    },
  };
}
