// The EFIS control panel's geometry (EfisPanel.tsx), pure so it can be
// tested: where a knob's legends and ROSE bracket sit, how wide a knob is,
// and how big the knobs are in a panel of a given size, side by side (under
// the ND) or one over the other (an iPad's landscape, left of the displays).

// In knob diameters: the arc's radius and width, the legends' radius, the
// leader lines out to the legends level with the knob's centre, the font.
export const ARC_R = 0.56;
export const ARC_W = 0.07;
export const LEGEND_R = 0.86;
export const LEADER = 0.15;
export const FONT = 0.31;
export const TICK = 0.1;
// ROSE where VOR would be, on the legends' circle a little out; its
// bracket over it from above LS to above NAV, with a tick down at each end.
export const ROSE_AT = -48;
export const ROSE_LABEL_R = 0.97;
export const ROSE_R = 1.16;
export const ROSE_FROM = -75;
export const ROSE_TO = -8;
export const ROSE_TICK = 0.1;

// The knobs' positions, in degrees from straight up, clockwise: the mode
// knob's at the aircraft's angles (LS and ARC where they are, VOR and PLAN
// left out), the range's five over the aircraft's ten-to-160 sweep.
const MODE_ANGLES = [-90, 0, 45];
const RANGE_ANGLES = [-90, -45, 0, 45, 90];
export const modeAngles = (n: number) => Array.from({ length: n }, (_, i) => MODE_ANGLES[i] ?? MODE_ANGLES[MODE_ANGLES.length - 1]);
export const rangeAngles = (n: number) =>
  Array.from({ length: n }, (_, i) => (n === RANGE_ANGLES.length ? RANGE_ANGLES[i] : -90 + (180 * i) / Math.max(1, n - 1)));

export type Pt = { x: number; y: number };
export const polar = (r: number, deg: number): Pt => ({
  x: r * Math.sin((deg * Math.PI) / 180),
  y: -r * Math.cos((deg * Math.PI) / 180),
});
export const textW = (text: string, font: number) => (text.length * 0.66 + 0.3) * font;

// Where each legend sits, centred on the knob: level with the centre at
// ±90° (after a leader line), else on the legends' circle.
export function legendBox(angle: number, text: string, d: number) {
  const font = FONT * d;
  const w = textW(text, font);
  if (Math.abs(Math.abs(angle) - 90) < 1) {
    const x0 = (ARC_R + LEADER + 0.05) * d;
    return { x: angle < 0 ? -x0 - w : x0, y: -font * 0.62, w, h: font * 1.24 };
  }
  const p = polar(LEGEND_R * d, angle);
  return { x: p.x - w / 2, y: p.y - font * 0.62, w, h: font * 1.24 };
}

// A knob's view around its centre, d across: its legends, and the ROSE
// bracket over them on the mode knob. The panel sizes its knobs by it.
export function knobExtent(d: number, labels: readonly string[], angles: readonly number[], rose: boolean) {
  const boxes = labels.map((text, i) => legendBox(angles[i], text, d));
  const xs = boxes.flatMap((b) => [b.x, b.x + b.w]).concat([-d / 2, d / 2]);
  const ys = boxes.flatMap((b) => [b.y, b.y + b.h]).concat([-d / 2, d / 2 + 2]);
  if (rose) {
    xs.push(polar(ROSE_R * d, ROSE_FROM).x - 2);
    ys.push(polar(ROSE_R * d, ROSE_TO).y - 2);
  }
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { boxes, left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

// The panel's sides (and its top and foot, stacked), the least room
// between its knobs, and its smallest and largest knob (its legends then 7
// and 14 pt).
export const PAD_X = 8;
export const PAD_Y = 4;
export const MIN_GAP = 6;
export const D_MIN = 22;
export const D_MAX = 46;

export type EfisKnobs = {
  modeLabels: readonly string[];
  modeAngles: readonly number[];
  rangeLabels: readonly string[];
  rangeAngles: readonly number[];
};

// The room the two knobs take at diameter d: side by side, or the mode
// knob over the range knob.
export function efisSize(d: number, k: EfisKnobs, stacked: boolean): { width: number; height: number } {
  const mode = knobExtent(d, k.modeLabels, k.modeAngles, true);
  const range = knobExtent(d, k.rangeLabels, k.rangeAngles, false);
  return stacked
    ? { width: 2 * PAD_X + Math.max(mode.width, range.width), height: 2 * PAD_Y + mode.height + MIN_GAP + range.height }
    : { width: 2 * PAD_X + mode.width + MIN_GAP + range.width, height: 1.72 * d + 5 };
}

// The knobs' size for a panel width × height: as large as it allows, never
// under D_MIN. Side by side the height sets it (the knob with its arc,
// legends and the ROSE bracket over them fills it), smaller to fit the
// width; stacked, the larger that fits both ways. (Until 14 Dec 2026 the FD
// and LS pushbuttons stood between the knobs, making way where the ND was
// narrow; the user crossed them out: they are at the FCU's ends.)
export function efisLayout(width: number, height: number, k: EfisKnobs, stacked = false): { d: number } {
  // Side by side the height's knob (rounded: its arc's foot has room in
  // the panel's), stacked the largest.
  const dMax = stacked ? D_MAX : Math.round(Math.max(D_MIN, Math.min(D_MAX, (height - 5) / 1.72)));
  for (let d = dMax; d > D_MIN; d--) {
    const s = efisSize(d, k, stacked);
    if (s.width <= width && (!stacked || s.height <= height)) return { d };
  }
  return { d: D_MIN };
}
