// What the controls under the pilots' hands are made of: polished black that
// mirrors the windows, satin plastic and paint, matt rubber, the soft shadow
// under them. The mirrored cockpit is drawn here, on no other material: the
// deck's own light (cabinLight.ts) is all the rest gets.
import { CanvasTexture, DoubleSide, EquirectangularReflectionMapping, MeshBasicMaterial, MeshStandardMaterial, SRGBColorSpace } from "three";

import type { OutsideWeather } from "../outside/scene";
import { skyFor } from "../outside/sky";

function page(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, c: canvas.getContext("2d")! };
}

// All round the crew: the floor and the pedestal dark, the ceiling pale, the
// windshields bright ahead and a side window on each hand.
function windows() {
  const { canvas, c } = page(512, 256);
  const down = c.createLinearGradient(0, 0, 0, 256);
  down.addColorStop(0, "#39434d");
  down.addColorStop(0.3, "#2a333c");
  down.addColorStop(0.5, "#12181e");
  down.addColorStop(0.62, "#080b0e");
  down.addColorStop(1, "#030405");
  c.fillStyle = down;
  c.fillRect(0, 0, 512, 256);
  // Soft at their edges, as a window is in anything but a mirror.
  c.shadowColor = c.fillStyle = "#ffffff";
  c.shadowBlur = 5;
  // Ahead at a quarter of the way across, to the right at a half.
  for (const [x, w, y, h] of [[70, 52, 68, 44], [134, 52, 68, 44], [2, 44, 78, 36], [210, 44, 78, 36], [276, 40, 60, 42], [452, 40, 60, 42], [350, 68, 26, 7]]) c.fillRect(x, y, w, h);
  // What the daylight falls on behind the crew, low down: seen in what
  // stands upright, looked down on.
  c.shadowColor = c.fillStyle = "#a9b8c4";
  c.shadowBlur = 9;
  for (const x of [46, 188, 326, 416]) c.fillRect(x, 136, 24, 66);
  const map = new CanvasTexture(canvas);
  map.mapping = EquirectangularReflectionMapping;
  map.colorSpace = SRGBColorSpace;
  return map;
}

// Black, thinning out to nothing at the edges.
function softness() {
  const n = 64;
  const { canvas, c } = page(n, n);
  const image = c.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const far = (v: number) => Math.max(0, Math.abs((v + 0.5) / n - 0.5) * 2 - 0.3) / 0.7;
    const t = Math.max(0, 1 - Math.hypot(far(x), far(y)));
    image.data[(y * n + x) * 4 + 3] = 150 * t * t * (3 - 2 * t);
  }
  c.putImageData(image, 0, 0);
  return new CanvasTexture(canvas);
}

export function finishes(weather: OutsideWeather) {
  const around = windows(), soft = softness();
  const ambient = Math.min(1.6, skyFor(weather).ambient);
  const solid = { vertexColors: true, side: DoubleSide };
  const all = {
    // Black takes no light but what it mirrors: that can be strong.
    gloss: new MeshStandardMaterial({ ...solid, roughness: 0.14, envMap: around, envMapIntensity: 0.7 + 4.8 * ambient }),
    satin: new MeshStandardMaterial({ ...solid, roughness: 0.46 }),
    matt: new MeshStandardMaterial({ ...solid, roughness: 0.88 }),
    shadow: new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, toneMapped: false }),
  };
  return {
    ...all,
    dispose() {
      for (const m of Object.values(all)) m.dispose();
      around.dispose();
      soft.dispose();
    },
  };
}
export type Finishes = ReturnType<typeof finishes>;
