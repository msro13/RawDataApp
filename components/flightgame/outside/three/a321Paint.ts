// The replay aircraft's finishes (15 Dec 2026, the user's, first made on the
// A321ceo, here on the A321neo): the livery under a clear coat, the windows'
// glass, the intakes' polished lips, the dark ducts behind the fans, the
// exhausts' bare metal, the fans, and the gear's metal, chrome and rubber.
// Each reflects a small panorama of the weather's sky over the airport's
// horizon (`reflections`), which stays level as the aircraft banks and the
// camera swings round it; the sun's own light comes from Windshield3D.
//
// Which triangles take which finish is the bake's (scripts/aircraft/
// bake.mjs: a321.data.ts's groups); the livery's colours are a321.ts's
// (`livery`), here the paint's, the ducts' and the gear's colour.
import { CanvasTexture, Color, DoubleSide, EquirectangularReflectionMapping, SRGBColorSpace, type Material, type Texture, type Vector3 } from "three";
import { MeshPhysicalNodeMaterial, MeshStandardNodeMaterial, type Node } from "three/webgpu";

import { LIVERY } from "@/components/flightgame/theme";

import type { OutsideWeather } from "../scene";
import type { Finishes } from "./a321Parts";

const PANORAMA = [512, 256] as const; // px: all round, and from straight up to straight down

// The sky and the ground all round, for the clear coat and the bare metal
// (three prefilters it once for every roughness). Headroom left over the sky
// for the bright band of haze at the horizon; the materials' envMapIntensity
// exposes it, so that the white keeps its gloss where it does not catch the
// sun. Over the horizon the terminal's and the hangars' dark outlines.
export function reflections(weather: OutsideWeather, sun: Vector3): CanvasTexture {
  const [w, h] = PANORAMA;
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  const cloudy = weather.cloudBaseFt !== undefined;
  const haze = weather.visibilityM < 5000;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, cloudy ? "#545558" : "#334967");
  sky.addColorStop(0.33, cloudy ? "#66696e" : "#5c738d");
  sky.addColorStop(0.416, cloudy ? "#818688" : "#74879b");
  sky.addColorStop(0.446, haze ? "#969b9e" : cloudy ? "#c9cdcf" : "#fffdf5");
  sky.addColorStop(0.467, "#71767a");
  sky.addColorStop(0.49, "#9da4a5");
  sky.addColorStop(0.5, "#454c55");
  sky.addColorStop(0.502, "#161c1b");
  sky.addColorStop(0.54, "#414131");
  sky.addColorStop(0.58, "#2a2929");
  sky.addColorStop(1, "#1a1b1c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  if (!cloudy) {
    // Where the sun is in the panorama (three's: across from atan2(z, x),
    // up from its height).
    const x = w / 2 + (Math.atan2(sun.z, sun.x) * w) / (2 * Math.PI);
    const y = h / 2 - (Math.asin(sun.y) * h) / Math.PI;
    const glare = ctx.createRadialGradient(x, y, 1, x, y, 55);
    glare.addColorStop(0, "#fffdf5");
    glare.addColorStop(1, "#fffdf500");
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, w, h / 2);
  }
  for (const [x, width, height] of [[12, 38, 5], [53, 12, 3], [104, 52, 7], [159, 26, 5], [287, 64, 6], [370, 18, 4], [454, 41, 3]]) {
    ctx.fillStyle = "#222631";
    ctx.fillRect(x, h / 2 + 2 - height, width, height);
    ctx.fillStyle = "#878e95";
    ctx.fillRect(x, h / 2 + 2 - height, width, 1);
  }
  const t = new CanvasTexture(ctx.canvas);
  t.colorSpace = SRGBColorSpace;
  t.mapping = EquirectangularReflectionMapping;
  return t;
}

type Look = {
  colour?: Node<"vec4">; // over the colour: the livery's, from the texture and the corners
  color?: string;
  metalness: number;
  roughness: number;
  env: number; // the panorama's brightness on it
};

// The finishes by what they are, and the moving panels' materials besides.
export function finishes(livery: Node<"vec4">, envMap: Texture): { finish: Finishes; panel: Material; cowl: Material; cascade: Material; sleeve: Material } {
  const standard = ({ colour, color, metalness, roughness, env }: Look) => {
    const m = new MeshStandardNodeMaterial({ side: DoubleSide, color: new Color(color ?? "#ffffff"), metalness, roughness, envMap, envMapIntensity: env });
    if (colour) m.colorNode = colour;
    return m;
  };
  // A paint under its clear coat, glossy even where the sun is not.
  const coat = (colour: Node<"vec4"> | null, color = "#ffffff") => {
    const m = new MeshPhysicalNodeMaterial({ side: DoubleSide, color: new Color(color), roughness: 0.35, clearcoat: 0.97, clearcoatRoughness: 0.15, envMap, envMapIntensity: 1.95 });
    if (colour) m.colorNode = colour;
    return m;
  };
  return {
    finish: {
      paint: coat(livery),
      glass: standard({ color: "#233749", metalness: 0.33, roughness: 0.16, env: 2.5 }),
      lip: standard({ color: "#e1e5eb", metalness: 0.78, roughness: 0.27, env: 3.3 }),
      duct: standard({ color: "#181c23", metalness: 0.28, roughness: 0.68, env: 0.25 }),
      exhaust: standard({ color: "#646165", metalness: 0.74, roughness: 0.37, env: 2.35 }),
      fan: standard({ colour: livery, metalness: 0.65, roughness: 0.49, env: 0.5 }),
      metal: standard({ colour: livery, metalness: 0.65, roughness: 0.35, env: 1.35 }),
      chrome: standard({ colour: livery, metalness: 0.9, roughness: 0.14, env: 2 }),
      rubber: standard({ colour: livery, metalness: 0, roughness: 0.72, env: 0.24 }),
    },
    panel: standard({ color: "#bcc3cc", metalness: 0.25, roughness: 0.39, env: 2.35 }), // the spoilers, seen against the wing
    cowl: coat(null, LIVERY.sky), // the reversers' sleeves, in the nacelles' paint
    cascade: standard({ color: "#2b2f33", metalness: 0.3, roughness: 0.7, env: 0.3 }),
    sleeve: standard({ color: "#9c9fa0", metalness: 0.65, roughness: 0.35, env: 1.35 }), // where the main legs slide up, under the wing
  };
}
