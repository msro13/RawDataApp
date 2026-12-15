// The replay aircraft's finishes. The maps are drawn once, in the model's
// metres (scripts/aircraft/bake.mjs). Mipmaps keep the fine seams and window
// frames from flickering as the camera swings round to the nose.
import {
  CanvasTexture,
  DoubleSide,
  EquirectangularReflectionMapping,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Texture,
  type Vector3,
} from "three";

import { LIVERY } from "@/components/flightgame/theme";

import type { OutsideWeather } from "../scene";
import { LAYOUT, type Surface } from "./a321.data";

type Brush = CanvasRenderingContext2D;
const WHITE = "#faf9f8";
const SEAM = "#28374735";

function canvas(width: number, height: number) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c.getContext("2d")!;
}

// A small panorama for the clear coat and bare metal. Three prefilters
// the same map for all roughnesses. The horizon stays in the world when
// the plane banks or the camera moves. Direct sun comes from Windshield3D.
function reflections(weather: OutsideWeather, sun: Vector3) {
  const ctx = canvas(512, 256);
  const cloudy = weather.cloudBaseFt !== undefined;
  const haze = weather.visibilityM < 5000;
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  // Leave headroom above the sky for the bright band of haze, and
  // expose the map with envMapIntensity. This keeps white enamel glossy
  // even at angles where it doesn't reflect the sun directly.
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
  ctx.fillRect(0, 0, 512, 256);
  if (!cloudy) {
    const x = 256 + Math.atan2(sun.z, sun.x) * 256 / Math.PI;
    const y = 128 - Math.asin(sun.y) * 256 / Math.PI;
    const glare = ctx.createRadialGradient(x, y, 1, x, y, 55);
    glare.addColorStop(0, "#fffdf5");
    glare.addColorStop(1, "#fffdf500");
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, 512, 128);
  }
  // Broken silhouettes of the terminal and hangars along the horizon.
  for (const [x, w, h] of [[12, 38, 5], [53, 12, 3], [104, 52, 7], [159, 26, 5], [287, 64, 6], [370, 18, 4], [454, 41, 3]]) {
    ctx.fillStyle = "#222631";
    ctx.fillRect(x, 130 - h, w, h);
    ctx.fillStyle = "#878e95";
    ctx.fillRect(x, 130 - h, w, 1);
  }
  const t = new CanvasTexture(ctx.canvas);
  t.colorSpace = SRGBColorSpace;
  t.mapping = EquirectangularReflectionMapping;
  return t;
}

function paint(surface: keyof typeof LAYOUT, width: number, draw: (ctx: Brush, right: boolean) => void) {
  const [left, top, w, h] = LAYOUT[surface];
  const sides = surface === "fuselage" ? 2 : 1;
  const height = Math.round(width * h / w);
  const ctx = canvas(width, height * sides);
  for (let i = 0; i < sides; i++) {
    ctx.save();
    ctx.setTransform(width / w, 0, 0, -height / h, -left * width / w, height * (i + top / h));
    ctx.beginPath();
    ctx.rect(left, top - h, w, h);
    ctx.clip();
    ctx.fillStyle = WHITE;
    ctx.fillRect(left, top - h, w, h);
    draw(ctx, i === 1);
    ctx.restore();
  }
  const t = new CanvasTexture(ctx.canvas);
  t.colorSpace = SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = 4;
  return t;
}

function line(ctx: Brush, colour: string, width: number, x: number, y: number, endX: number, endY: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}

function panel(ctx: Brush, x: number, y: number, w: number, h: number, r: number, colour: string, stroke: number) {
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, r);
  ctx.strokeStyle = colour;
  ctx.lineWidth = stroke;
  ctx.stroke();
}

function fuselage(ctx: Brush, right: boolean) {
  // The blue line under the windows sweeps up to meet the fin.
  ctx.fillStyle = LIVERY.sky;
  ctx.beginPath();
  ctx.moveTo(-17.3, 1.29);
  ctx.lineTo(-15.6, 1.39);
  ctx.lineTo(4, 1.39);
  ctx.bezierCurveTo(11, 1.39, 15, 2.7, 20, 4);
  ctx.lineTo(24, 4);
  ctx.lineTo(24, 1.45);
  ctx.bezierCurveTo(13, 0.3, 10, 1.2, 4, 1.2);
  ctx.lineTo(-15.6, 1.2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-15.6, 1.13);
  ctx.lineTo(4, 1.13);
  ctx.bezierCurveTo(10, 1.13, 13, 0.23, 24, 1.38);
  ctx.strokeStyle = LIVERY.ground;
  ctx.lineWidth = 0.045;
  ctx.stroke();

  // Reflected light drops off below the cabin floor, especially where
  // the wing and fairing keep the sky off the lower fuselage.
  const belly = ctx.createLinearGradient(0, 1.2, 0, -1.1);
  belly.addColorStop(0, "#12202e00");
  belly.addColorStop(0.64, "#1a253731");
  belly.addColorStop(1, "#15253559");
  ctx.fillStyle = belly;
  ctx.fillRect(-22, -1.5, 46, 2.7);

  // Radome, skin joints, service hatches and the wing root's soft shadow.
  line(ctx, "#69768477", 0.025, -20.57, -0.6, -20.27, 1.86);
  for (const z of [-17.6, -13.9, -10, -6.1, -2.2, 1.7, 5.6, 9.5, 13.4, 17.3, 20.2]) {
    line(ctx, "#25344720", 0.015, z, -1, z, 3.6);
  }
  panel(ctx, -19.4, 0.68, 0.42, 0.48, 0.04, SEAM, 0.03);
  panel(ctx, -17.65, -0.04, 0.66, 0.31, 0.04, SEAM, 0.03);
  for (const [z, y] of [[-18.6, 0.26], [-17.26, 0.59], [-16.7, 0.92]]) {
    ctx.beginPath();
    ctx.arc(z, y, 0.049, 0, 2 * Math.PI);
    ctx.fillStyle = "#515861";
    ctx.fill();
    line(ctx, "#e4e8ed", 0.026, z - 0.12, y + 0.02, z, y + 0.02);
  }
  if (right) {
    for (const z of [-11.6, 10.9]) {
      panel(ctx, z, 0.04, 1.87, 1.16, 0.13, "#515d6d88", 0.028);
      panel(ctx, z, -0.17, 0.26, 0.16, 0.03, "#516272", 0.02);
    }
  }
  ctx.save();
  ctx.scale(6.3, 1.5);
  const shade = ctx.createRadialGradient(0.05, -0.15, 0, 0.05, -0.15, 1);
  shade.addColorStop(0, "#142030db");
  shade.addColorStop(0.53, "#14203069");
  shade.addColorStop(1, "#14203000");
  ctx.fillStyle = shade;
  ctx.fillRect(-1, -1, 2.1, 2);
  ctx.restore();

  const glass = ctx.createLinearGradient(0, 1.54, 0, 2.01);
  glass.addColorStop(0, "#101d2b");
  glass.addColorStop(0.72, "#304556");
  glass.addColorStop(1, "#788b99");
  for (const [from, to, n] of [[-14.48, -6, 15], [-4.1, 5.52, 17], [7.42, 14.05, 12]]) {
    for (let i = 0; i < n; i++) {
      const z = from + (to - from) * i / (n - 1);
      panel(ctx, z, 1.78, 0.284, 0.432, 0.13, "#b6bfc7", 0.055);
      panel(ctx, z, 1.78, 0.252, 0.404, 0.115, "#121d2c", 0.025);
      ctx.fillStyle = glass;
      ctx.fill();
    }
  }
  for (const z of [-15.62, -5.04, 6.46, 15.14]) {
    panel(ctx, z, 1.51, 1, 2.05, 0.16, "#ffffffb0", 0.088);
    panel(ctx, z, 1.51, 1, 2.05, 0.16, "#454f5c", 0.043);
    panel(ctx, z, 1.51, 0.9, 1.95, 0.13, SEAM, 0.018);
    line(ctx, "#657381", 0.07, z - 0.42, 0.45, z + 0.42, 0.45);
    line(ctx, "#354152", 0.046, z - 0.27, 1.53, z - 0.06, 1.53);
    line(ctx, "#b94731", 0.024, z - 0.25, 1.65, z - 0.09, 1.65);
    ctx.beginPath();
    ctx.arc(z + 0.13, 1.78, 0.083, 0, 2 * Math.PI);
    ctx.fillStyle = "#233649";
    ctx.fill();
  }
  ctx.save();
  ctx.translate(-13.57, 2.16);
  ctx.scale(right ? -0.01 : 0.01, -0.01);
  ctx.fillStyle = "#31455a";
  ctx.font = "bold 64px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("A321", 0, 0);
  ctx.restore();
}

function fin(ctx: Brush) {
  ctx.fillStyle = LIVERY.sky;
  ctx.fillRect(14, 2, 9, 8);
  line(ctx, WHITE, 1.2, 14, 2.5, 24, 7);
  line(ctx, LIVERY.ground, 0.43, 14, 2.25, 24, 6.75);
  line(ctx, "#d8e2ed", 0.22, 15.64, 3.5, 20.6, 9.1);
  line(ctx, "#15304070", 0.04, 19.69, 3.5, 21.45, 8.67);
  line(ctx, SEAM, 0.025, 19, 8.65, 22.5, 8.65);
}

function nacelle(ctx: Brush) {
  ctx.fillStyle = LIVERY.sky;
  ctx.fillRect(-5, -2, 5.5, 2.75);
  const shade = ctx.createLinearGradient(0, 0.6, 0, -1.86);
  shade.addColorStop(0, "#0a233ca8");
  shade.addColorStop(0.28, "#0a233c00");
  shade.addColorStop(0.78, "#0a233c21");
  shade.addColorStop(1, "#0a233c63");
  ctx.fillStyle = shade;
  ctx.fillRect(-5, -2, 5.5, 2.75);
  for (const z of [-4.3, -3.13, -1.97, -0.87]) {
    line(ctx, "#0c233b99", 0.024, z, -2, z, 1);
    line(ctx, "#ffffff60", 0.015, z + 0.02, -2, z + 0.02, 1);
  }
  line(ctx, "#192c4399", 0.018, -4.55, -1.14, -0.6, -1.14);
  for (const z of [-4, -3.64, -3.28]) {
    panel(ctx, z, -1.14, 0.098, 0.18, 0.02, "#152a3a99", 0.026);
  }
  line(ctx, WHITE, 0.05, -3.94, -0.88, -3.64, -0.88);
  line(ctx, "#ea5b47", 0.03, -3.94, -0.94, -3.78, -0.94);
}

function wing(ctx: Brush) {
  ctx.fillStyle = "#bdc4cb";
  ctx.fillRect(0, -8, 19, 11);
  line(ctx, "#73818f", 0.035, 2, 1.83, 17, -5.64);
  for (let x = 3.5; x < 17; x += 1.55) {
    line(ctx, SEAM, 0.022, x, 2.7 - x * 0.5, x, -7);
  }
  line(ctx, "#dadee2", 0.5, 2, 2.48, 17, -5.13);
  ctx.fillStyle = LIVERY.sky;
  ctx.fillRect(17.24, -8, 2, 4);
  line(ctx, WHITE, 0.095, 17.61, -6.89, 18.36, -6.21);
  line(ctx, LIVERY.ground, 0.055, 17.64, -6.97, 18.39, -6.29);
}

export function aircraftMaterials(weather: OutsideWeather, sun: Vector3) {
  const envMap = reflections(weather, sun);
  const coat = (map: Texture | null, color = "#f3f1f0") => new MeshPhysicalMaterial({
    color, map, side: DoubleSide, envMap, envMapIntensity: 1.95,
    roughness: 0.35, clearcoat: 0.97, clearcoatRoughness: 0.15,
  });
  const metal = (color: string, metalness: number, roughness: number, envMapIntensity = 2.35) =>
    new MeshStandardMaterial({ side: DoubleSide, color, metalness, roughness, envMap, envMapIntensity });
  const body = {
    fuselage: coat(paint("fuselage", 3072, fuselage)),
    glass: metal("#233749", 0.33, 0.16, 2.5),
    fin: coat(paint("fin", 512, fin)),
    wing: coat(paint("wing", 1024, wing)),
    panel: metal("#a2acb5", 0.32, 0.38),
    nacelle: coat(paint("nacelle", 512, nacelle)),
    lip: metal("#e1e5eb", 0.78, 0.27, 3.3),
    fan: metal("#30343a", 0.65, 0.49, 0.5),
    duct: metal("#181c23", 0.28, 0.68, 0.25),
    exhaust: metal("#646165", 0.74, 0.37),
  } satisfies Record<Surface, MeshStandardMaterial>;
  return { body, cowl: coat(null, LIVERY.sky), spoiler: metal("#bcc3cc", 0.25, 0.39), envMap };
}
