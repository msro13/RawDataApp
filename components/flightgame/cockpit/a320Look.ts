// The A321's free-look cabin: the whole flight deck of A320 Cockpit 2
// (davidmarton1987, CC BY 4.0), baked by scripts/aircraft/bake-a320-cockpit.py
// into a320Look.data.json and bundled by Metro, as a web view cannot fetch
// a file. Drawn in the DOM renderer by CockpitCanvas.tsx: the PFDs and NDs
// are A350Glass's, laid over the screens (a320Layout.ts's faces); the
// upper and lower ECAM displays and the gear lever are here.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, Scene, SRGBColorSpace, Texture,
} from "three";
import { gunzipSync } from "three/examples/jsm/libs/fflate.module.js";

import type { OutsideWeather } from "../outside/scene";
import { skyFor } from "../outside/sky";
import data from "./a320Look.data.json";
import { ecamScreens, GEAR_DOWN_RAD, GEAR_PIVOT } from "./a320Layout";
import { PANEL_TILT } from "./deckLayout";
import { engines, label, type Readings } from "./instruments";

type Part = (typeof data.parts)[number];

// Mirrors the bake: indices, positions, texture coordinates (textured
// materials only), normals; expanded to floats, as a350.ts does, for the
// same vertex formats on Metal and WebGL.
export function unpackA320(p: Part) {
  const binary = atob(p.data);
  const zipped = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) zipped[i] = binary.charCodeAt(i);
  const bytes = gunzipSync(zipped);
  const buf = bytes.buffer;
  let start = bytes.byteOffset;
  const g = new BufferGeometry();
  g.setIndex(new BufferAttribute(Uint16Array.from(new Uint16Array(buf, start, p.indices)), 1));
  start += p.indices * 2;
  const pos = new Int16Array(buf.slice(start, start + p.count * 6));
  g.setAttribute("position", new BufferAttribute(Float32Array.from(pos, n => n / data.units), 3));
  start += p.count * 6;
  if (p.uv) { // textured materials only
    const [u0, v0, u1, v1] = p.uv;
    const uv = new Uint16Array(buf.slice(start, start + p.count * 4));
    g.setAttribute("uv", new BufferAttribute(Float32Array.from(uv, (n, i) => i % 2
      ? v0 + n / 65535 * (v1 - v0)
      : u0 + n / 65535 * (u1 - u0)), 2));
    start += p.count * 4;
  }
  const norm = new Int8Array(buf, start, p.count * 3);
  g.setAttribute("normal", new BufferAttribute(Float32Array.from(norm, n => n / 127), 3));
  return g;
}

async function texture(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const map = new Texture(image);
  map.flipY = false; // glTF's texture coordinates
  map.wrapS = map.wrapT = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

const green = "#47ff9a", amber = "#ffb556";

export async function a320Interior(weather: OutsideWeather) {
  const cabin = new Scene();
  const maps = await Promise.all(data.images.map(texture));
  // No environment to reflect: plain surfaces, as the fixed deck's.
  const materials = data.materials.map(m => new MeshStandardMaterial({
    name: m.name, map: maps[m.image] ?? null, color: new Color().fromArray(m.color), side: DoubleSide,
    metalness: 0, roughness: 0.69,
  }));
  const lever = new Group();
  lever.position.set(...GEAR_PIVOT);
  cabin.add(lever);
  const geometry = data.parts.map(p => {
    const geo = unpackA320(p);
    if ("motion" in p && p.motion === "gear") {
      geo.translate(-GEAR_PIVOT[0], -GEAR_PIVOT[1], -GEAR_PIVOT[2]);
      lever.add(new Mesh(geo, materials[p.material]));
    } else {
      cabin.add(new Mesh(geo, materials[p.material]));
    }
    return geo;
  });

  // The light of the fixed deck's (A320Canvas.tsx), without its shadows.
  const light = skyFor(weather);
  const sky = new HemisphereLight(0xdbebff, 0x8895aa, light.night ? 0.34 : 0.78 + 0.76 * light.ambient);
  const sun = new DirectionalLight(light.sun, 2.45 * light.direct);
  sun.position.set(light.az > 180 ? 2 : -2, 1.65, -2.6);
  const fill = new DirectionalLight(0xffeedb, light.night ? 0.48 : 1.08);
  fill.position.set(-1, 1, 3);
  cabin.add(sky, sun, fill);

  // The ECAM's two displays, painted on canvases over the model's dark glass.
  const glass: PlaneGeometry[] = [];
  const faces: MeshBasicMaterial[] = [];
  const paints: ((d: Readings) => void)[] = [];
  function screen(at: (typeof ecamScreens)["upper"], paint: (c: CanvasRenderingContext2D, d: Readings) => void) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const c = canvas.getContext("2d", { alpha: false })!;
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 2;
    const material = new MeshBasicMaterial({ map, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const geo = new PlaneGeometry(at.width, at.height);
    const face = new Mesh(geo, material);
    face.position.set(at.x, at.y, at.z + 0.0002);
    face.rotation.x = -PANEL_TILT;
    cabin.add(face);
    glass.push(geo);
    faces.push(material);
    paints.push(d => {
      c.fillStyle = "#080d13";
      c.fillRect(0, 0, 512, 512);
      paint(c, d);
      map.needsUpdate = true;
    });
  }
  const gear = (d: Readings) => d.panel.gearPos >= 0.99 ? "DOWN" : d.panel.gearPos <= 0.01 ? "UP" : "TRANSIT";
  screen(ecamScreens.upper, (c, d) => {
    engines(c, d);
    label(c, "FLAP", 256, 330, 24);
    label(c, d.panel.conf, 256, 372, 34, green);
    if (d.speedbrake > 0) label(c, "SPEED BRK", 256, 440, 27, amber);
  });
  screen(ecamScreens.lower, (c, d) => {
    label(c, "WHEEL", 256, 60, 30);
    label(c, "L/G  " + gear(d), 256, 200, 34, green);
    label(c, "FLAPS  " + d.panel.conf, 256, 290, 34, green);
    if (d.speedbrake > 0) label(c, "SPEED BRK", 256, 380, 30, amber);
  });

  return {
    cabin,
    show(d: Readings) {
      lever.rotation.x = d.gearDown ? GEAR_DOWN_RAD : 0;
      paints.forEach(paint => paint(d));
    },
    dispose() {
      glass.forEach(g => g.dispose());
      faces.forEach(m => {
        m.map?.dispose();
        m.dispose();
      });
      geometry.forEach(g => g.dispose());
      materials.forEach(m => m.dispose());
      maps.forEach(t => t.dispose());
      cabin.clear();
    },
  };
}
