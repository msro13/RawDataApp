// The EFIS control panel's geometry (EfisPanel.tsx), pure so it can be
// tested: where a knob's legends and ROSE bracket sit, how wide a knob is,
// and how big the knobs are and whether the FD and LS pushbuttons fit in a
// panel of a given size.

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

// The panel's sides, the least room between its parts, and its smallest
// knob (its legends then 7 pt).
export const PAD_X = 8;
export const MIN_GAP = 6;
export const D_MIN = 22;
export const BUTTON_GAP = 8;
// With less room than this knob for the pushbuttons too, they make way.
export const D_WITH_BUTTONS = 28;
export const pushButtonW = (h: number) => Math.round(h * 1.35);

// The knobs' size, and whether the FD and LS pushbuttons are drawn, for a
// panel width × height (7 Dec 2026, the user: in landscape, where the ND
// is narrow, FD and LS lay over the knobs). The knobs as large as the
// height allows, smaller to fit the width; where even that leaves them
// under D_WITH_BUTTONS with the pushbuttons, the pushbuttons are left out
// (the game has them at the FCU's ends, fcu/glareshield.ts) and the knobs
// keep their size; never narrower than D_MIN.
export function efisLayout(
  width: number,
  height: number,
  modeLabels: readonly string[],
  modeAngles: readonly number[],
  rangeLabels: readonly string[],
  rangeAngles: readonly number[],
  buttonsOptional: boolean
): { d: number; pb: number; buttons: boolean } {
  const dMax = Math.round(Math.max(D_MIN, Math.min(46, (height - 5) / 1.72)));
  const pbFor = (d: number) => Math.round(Math.min(d * 0.95, height * 0.55));
  const need = (d: number, buttons: boolean) =>
    2 * PAD_X +
    knobExtent(d, modeLabels, modeAngles, true).width +
    knobExtent(d, rangeLabels, rangeAngles, false).width +
    (buttons ? 2 * pushButtonW(pbFor(d)) + BUTTON_GAP + 2 * MIN_GAP : MIN_GAP);
  const largest = (buttons: boolean) => {
    for (let d = dMax; d > D_MIN; d--) if (need(d, buttons) <= width) return d;
    return D_MIN;
  };
  const withButtons = largest(true);
  if (!buttonsOptional || (withButtons >= Math.min(dMax, D_WITH_BUTTONS) && need(withButtons, true) <= width)) {
    return { d: withButtons, pb: pbFor(withButtons), buttons: true };
  }
  const d = largest(false);
  return { d, pb: pbFor(d), buttons: false };
}
