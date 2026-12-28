// The cue, the moving part and the tap all use the same measured cutout.
// Panel coordinates are in mm. The three fire TEST buttons are extras.
import { PerspectiveCamera, Vector3 } from "three";

import { cutouts, panelFrame, type PanelName } from "../a320Kit";
import { EXTRAS } from "../a320Panels";
import type { Action, StepId } from "./flow";

const mounts = {
  bat1: ["elec", 1], bat2: ["elec", 2], ext: ["elec", 10],
  oxygen: ["leftOps", 14], ground: ["leftOps", 9], cvr: ["leftOps", 11],
  ir1: ["adirs", 18], ir2: ["adirs", 20], ir3: ["adirs", 19],
  strobe: ["lights", 12], nav: ["lights", 15], belts: ["lights", 22],
  smoking: ["lights", 23], exit: ["lights", 25],
  master: ["lights", 16], start: ["lights", 21], bleed: ["air", 9],
  eng1: ["fire", 0], apuTest: ["fire", 1], eng2: ["fire", 2],
} as const satisfies Record<Action, [PanelName, number]>;

export function mount(id: Action) {
  const [panel, index] = mounts[id];
  if (panel === "fire") {
    const [, x, y, w, h] = EXTRAS.fire![index];
    return { panel, index, x, y, w, h };
  }
  return { panel, index, ...cutouts(panel).fittings[index] };
}

// Keep related controls together, including all three mode selectors.
// The first two values are the centre of the frame on the panel, then
// its minimum width and height in mm. Narrow windows show more vertically.
type Framing = readonly [number, number, number, number];
const electric = [-12, 1184, 161, 119] as const;
const recorder = [-113, 1052, 146, 122] as const;
const adirs = [-126, 1326, 148, 106] as const;
const lights = [-100, 926, 142, 90] as const;
const signs = [75, 909, 141, 84] as const;
const apu = [-10, 922, 115, 98] as const;
const frame: Record<Action, Framing> = {
  bat1: electric, bat2: electric, ext: electric,
  oxygen: recorder, ground: recorder, cvr: recorder,
  ir1: adirs, ir2: adirs, ir3: adirs,
  strobe: lights, nav: lights, belts: signs, smoking: signs, exit: signs,
  apuTest: [-9, 1400, 120, 106], master: apu, start: apu,
  eng1: [-104, 1400, 152, 108], eng2: [87, 1400, 152, 108],
  bleed: [-9, 1051, 142, 98],
};

export const focusOf = (id: StepId): Action =>
  id === "ac" ? "ext" : id === "fwc" ? "apuTest" : id === "avail" ? "start" : id;

export function viewOf(id: StepId | null, w: number, h: number) {
  if (!id) return { eye: new Vector3(0, 1.31, 1.74), pitch: -15, focal: Math.min(w / 0.96, h / 1.05) };
  const action = focusOf(id);
  const { panel } = mount(action);
  // Pull back during initialisation so the whole overhead scan is visible.
  const [x, y, width, height] = id === "fwc" ? [-10, 1160, 680, 650] : frame[action];
  // Look up from just aft of the overhead, keeping the lettering upright.
  const eye = new Vector3(x, y, 0).applyMatrix4(panelFrame(panel));
  const distance = 0.55, pitch = 65;
  eye.y -= distance * Math.sin(pitch * Math.PI / 180);
  eye.z += distance * Math.cos(pitch * Math.PI / 180);
  return { eye, pitch, focal: distance * 1000 * Math.min(w / width, h / height) };
}

export type View = ReturnType<typeof viewOf>;
export function aim(camera: PerspectiveCamera, view: View, w: number, h: number) {
  camera.position.copy(view.eye);
  camera.rotation.set(view.pitch * Math.PI / 180, 0, 0, "YXZ");
  camera.aspect = w / h;
  camera.fov = Math.atan(h / (2 * view.focal)) * 360 / Math.PI;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

export function cue(camera: PerspectiveCamera, id: Action, w: number, h: number) {
  const part = mount(id);
  const frame = panelFrame(part.panel);
  const p = new Vector3(part.x, part.y, 5).applyMatrix4(frame).project(camera);
  const edge = new Vector3(part.x + part.w / 2, part.y, 5).applyMatrix4(frame).project(camera);
  const radius = Math.max(22, (edge.x - p.x) * w * (part.panel === "lights" && part.w < 14 ? 0.76 : 0.5) + 6);
  return { x: (1 + p.x) * w / 2, y: (1 - p.y) * h / 2, radius };
}

export function hit(target: ReturnType<typeof cue>, x: number, y: number) {
  return Math.hypot(x - target.x, y - target.y) <= target.radius;
}
