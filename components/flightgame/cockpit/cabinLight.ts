// The light in both flight decks: the day outside through the windows and
// a soft fill from behind the crew.
import { DirectionalLight, HemisphereLight } from "three";

import type { OutsideWeather } from "../outside/scene";
import { skyFor } from "../outside/sky";

export function cabinLight(weather: OutsideWeather) {
  const sky = skyFor(weather);
  const ambient = Math.min(1.6, sky.ambient);
  const key = new DirectionalLight(sky.sun, sky.direct * 0.5);
  key.position.set(-4, 7, -4);
  const fill = new DirectionalLight(0xfff9f2, 0.36 + ambient * 0.7);
  fill.position.set(1, -3, 6);
  return [new HemisphereLight(0xe4f1ff, 0xc3d2e5, 0.23 + ambient * 1.2), key, fill];
}
