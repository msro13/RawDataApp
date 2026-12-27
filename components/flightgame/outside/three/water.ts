// The same surface as Unity's Water.shader. Sky and sun follow the eye,
// waves travel in world metres and the lake bed stays in runway coordinates.
// The map's other two channels let us trace a short reflection to the bank
// without rendering a second camera on a phone.
import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshBasicNodeMaterial, RepeatWrapping, Vector3,
  type Node,
} from "three/webgpu";
import { abs, atan, cameraPosition, clamp, dot, float, max, mix, normalize, positionLocal, positionWorld, pow, reflect, smoothstep, texture, uniform, vec2, vec3 } from "three/tsl";

import { hillHeight } from "./surroundings";
import type { Countryside } from "../countrysideGeometry";
import { WATER_H, WATER_W, waterMap } from "../waterMap";

export function lakeUniforms() {
  return { seconds: uniform(0), wind: uniform(new Vector3()) };
}

type Light = {
  horizon: Node<"color">;
  mid: Node<"color">;
  top: Node<"color">;
  sun: Node<"color">;
  direction: Node<"vec3">;
  direct: Node<"float">;
  wet: Node<"float">;
};

export function lakeWater(land: Countryside, { seconds, wind }: ReturnType<typeof lakeUniforms>, light: Light, course: number) {
  const data = waterMap(land);
  // Uppermost row of alpha, beyond both banks: the height of the actual
  // skyline as seen from mid-lake. Unity uses its valley in the same slot.
  for (let i = 0; i < WATER_W; i++) {
    const theta = (i + 0.5) * 2 * Math.PI / WATER_W;
    let rise = 0;
    for (let d = 4500; d < 38000; d += 600) {
      rise = Math.max(rise, hillHeight(1250 + d * Math.cos(theta), 950 + d * Math.sin(theta)) / d);
    }
    data[4 * ((WATER_H - 1) * WATER_W + i) + 3] = Math.min(255, Math.round(1020 * rise));
  }
  const map = new DataTexture(data, WATER_W, WATER_H);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const p = positionWorld.xz;
  const along = dot(p, wind.xy);
  const across = dot(p, vec2(wind.y.negate(), wind.x));
  const tile = vec2(along, across.mul(0.42));
  const time = seconds.mul(wind.z.mul(0.65).add(0.55));
  const wave = (at: Node<"vec2">, scale: number, speed: number, drift: number) =>
    texture(map, at.sub(vec2(speed, drift).mul(time)).div(scale)).rg.sub(0.5);
  // Long ripples carry the smaller ones. The finest wind chop disappears
  // into the mip levels at distance, leaving streaks of smoother water.
  const variation = texture(map, p.mul(0.00019)).rg.sub(0.5);
  const swell = wave(tile.add(variation.mul(32)), 680, 4.1, 0.16);
  const chop = wave(tile.add(swell.mul(3.2)), 121, 2.3, -0.21);
  const fine = wave(tile.add(chop.mul(0.55)), 26, 1.1, 0.12);
  const strength = wind.z.mul(0.23).add(0.14).add(light.wet.mul(0.1)).mul(variation.x.mul(1.65).add(1));
  const slopes = swell.mul(0.42).add(chop.mul(0.76)).add(fine).mul(strength);
  const tilt = wind.xy.mul(slopes.x).add(vec2(wind.y.negate(), wind.x).mul(slopes.y));
  const n = normalize(vec3(tilt.x, 1, tilt.y));
  const v = normalize(cameraPosition.sub(positionWorld));
  const reflection = reflect(v.negate(), n);
  const up = max(reflection.y, 0);
  const grazing = clamp(abs(dot(n, v)), 0, 1);
  const fresnel = pow(grazing.oneMinus(), 5).mul(0.98).add(0.02);

  const local = positionLocal.zx;
  const at = (point: Node<"vec2">) => texture(map, point.add(vec2(0, 1024)).div(vec2(2048, 4096))).ba;
  const distance = at(local).x.mul(192);
  const sn = Math.sin(course), cs = Math.cos(course);
  const ray = vec2(dot(reflection.xz, vec2(cs, sn)), dot(reflection.xz, vec2(sn, -cs)));
  const step = distance.add(12);
  const bank = at(local.add(ray.mul(step)));
  const step2 = step.add(bank.x.mul(192));
  const trees = at(local.add(ray.mul(step2)));
  const canopy = max(bank.y.mul(24).sub(step.mul(up)), trees.y.mul(24).sub(step2.mul(up)));
  const shade = smoothstep(0, 5, canopy).mul(smoothstep(90, 180, distance).oneMinus());

  // A low reflection sees the dark hills. At steeper angles the blue of
  // the sky gives way to the submerged gravel in the shallows.
  const sky = mix(mix(light.horizon, light.mid, smoothstep(0, 0.26, up)), light.top, smoothstep(0.14, 0.85, up));
  const bearing = atan(ray.x, ray.y).div(2 * Math.PI);
  const ridge = texture(map, vec2(bearing, 1 - 0.5 / WATER_H)).level(float(0)).a.mul(0.25);
  const hills = smoothstep(-0.033, 0.042, reflection.y.sub(ridge));
  const reflected = mix(light.mid.rgb.mul(vec3(0.21, 0.32, 0.34)), sky, hills).mul(shade.mul(-0.84).add(1));
  const shallow = smoothstep(0, 76, distance.add(variation.x.mul(32))).oneMinus();
  const bed = mix(vec3(0.012, 0.097, 0.13), vec3(0.135, 0.355, 0.265), shallow);
  const water = mix(bed.mul(light.horizon), reflected, fresnel.mul(0.79));
  const alignment = clamp(dot(reflection, light.direction), 0, 1);
  const glint = pow(alignment, 1900).mul(8).add(pow(alignment, 55).mul(0.18));
  const material = new MeshBasicNodeMaterial();
  material.colorNode = water.add(light.sun.mul(glint).mul(light.direct).mul(shade.oneMinus()));
  return { material, map };
}
