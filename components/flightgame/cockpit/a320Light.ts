// The light in the A320's deck: the sun through the windshields, its
// shadows drawn once and kept, the sky's soft light, and what polished
// things reflect: bright windows ahead, the pale ceiling, a dark floor.
import { CanvasTexture, DirectionalLight, EquirectangularReflectionMapping, HemisphereLight, SRGBColorSpace } from "three";

import type { OutsideWeather } from "../outside/scene";
import { skyFor } from "../outside/sky";

function surroundings() {
  const page = document.createElement("canvas");
  page.width = 128;
  page.height = 64;
  const c = page.getContext("2d")!;
  const down = c.createLinearGradient(0, 0, 0, 64);
  down.addColorStop(0, "#b9c0c6");
  down.addColorStop(0.42, "#6d7f90");
  down.addColorStop(0.6, "#33404d");
  down.addColorStop(1, "#14191f");
  c.fillStyle = down;
  c.fillRect(0, 0, 128, 64);
  // The windshields, right ahead (a quarter of the way round), and the
  // side windows.
  c.fillStyle = "#f4f8fb";
  for (const [x, w] of [[18, 11], [30, 11], [6, 9], [44, 9]]) c.fillRect(x, 17, w, 13);
  const map = new CanvasTexture(page);
  map.mapping = EquirectangularReflectionMapping;
  map.colorSpace = SRGBColorSpace;
  return map;
}

export function a320Light(weather: OutsideWeather) {
  const sky = skyFor(weather);
  const ambient = Math.min(1.6, sky.ambient);
  const sun = new DirectionalLight(sky.sun, sky.direct * 1.15);
  sun.position.set(-1.7, 3.6, -2.9);
  sun.target.position.set(0, 0.8, 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -1.7, right: 1.7, top: 1.7, bottom: -1.7, near: 0.5, far: 7 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.004;
  sun.shadow.radius = 3;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  const fill = new DirectionalLight(0xf4f7ff, 0.12 + ambient * 0.3);
  fill.position.set(1.5, 3, 4);
  const around = surroundings();
  return {
    lights: [new HemisphereLight(0xeaf3ff, 0xa9b6c4, 0.3 + ambient * 1.5), sun, sun.target, fill],
    around,
    shine: 0.15 + ambient * 0.35,
    redraw() {
      sun.shadow.needsUpdate = true;
    },
    dispose() {
      around.dispose();
      sun.dispose();
    },
  };
}
