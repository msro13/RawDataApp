// The FCU on the glareshield (decided 21 Nov 2026, the user, from three
// sketches: "A, Airbus glareshield"): always in view, so AP1, AP2, A/THR,
// LOC and APPR are a tap away, and never over the windshield.
//
// Its face since 14 Dec 2026 (the user's picture of an FCU: "redo the FCU
// to be like the one on the image"), on the picture's light blue-grey:
// - along the top, the round pushbuttons between their legends: MACH-SPD
//   over the speed, TRUE-MAG over the heading (drawn only), HDG-V/S over
//   TRK-FPA in the middle, METRES over the altitude;
// - two black windows with white digits, SPD and HDG on the left, ALT and
//   V/S on the right;
// - under them the knobs: SPD, HDG (a white star with its triangle), ALT
//   (serrated, the 100 and 1000 steps either side of its top) and V/S (UP
//   and DN beside it); each knob turns from its window as well as from
//   itself (swiped across to turn, tapped to push, swiped down to pull);
// - between the windows a column of square pushbuttons: FD, AP1 and AP2
//   side by side, A/THR;
// - along the foot LOC under the heading knob, ALT under the altitude's
//   (where EXPED was, drawn only as it was) and APPR under the V/S knob.
// The FD pushbutton switches both flight directors (efisFdCommands without
// a side), as the picture has one.
//
// Either side of it (decided 1 Dec 2026, the user): a column each, MASTER
// WARN over LS on the left, MASTER CAUT over LS on the right, so the
// attention getters are a tap away on every page.
//
// Pure geometry, in design units: the FCU is GS_W across and GS_H high,
// with END more each side for the columns. Tested in
// components/__tests__/glareshield.test.ts.

export const GS_W = 1000;
export const GS_H = 270;
export const END = 100;

export type GsPart = "all" | "left" | "right";
export type GsKnob = "SPD" | "HDG" | "ALT" | "VS";
// What the game does rather than the FCU: the attention getters, the LS
// pushbuttons and the FD.
export type GsEnd = "MASTER_WARN" | "MASTER_CAUT" | "FD" | "LS1" | "LS2";
export type GsButton = "SPD_MACH" | "TRK_FPA" | "LOC" | "AP1" | "AP2" | "ATHR" | "EXPED" | "APPR" | "METRIC" | GsEnd;
// The altitude's two steps, either side of its knob's top.
export type GsStep = "ALT_100" | "ALT_1000";
// The pushbuttons at the ends.
export const END_BUTTONS: readonly GsEnd[] = ["MASTER_WARN", "MASTER_CAUT", "LS1", "LS2"];
const GAME_BUTTONS: readonly GsButton[] = [...END_BUTTONS, "FD"];
export const isEnd = (b: GsButton): b is GsEnd => GAME_BUTTONS.includes(b);
export type Rect = { x: number; y: number; w: number; h: number };
export type Slop = { top: number; bottom: number; left: number; right: number };

// The rows: the round pushbuttons, the windows, the knobs, the foot's
// pushbuttons.
export const ROW = {
  top: { cy: 26 },
  win: { y: 50, h: 74 },
  knob: { cy: 176 },
  foot: { cy: 242 },
};
// The square pushbuttons: a face with the three green bars over its name.
export const PB = { w: 76, h: 44 };
// The round pushbuttons' radius, and the knobs'.
export const ROUND_R = 15;
export const KNOB_R = 36;
// A knob's touches: its square, a little larger than it.
const KNOB_BOX = KNOB_R + 4;

// The two windows.
export const LCD = {
  left: { x: 20, y: ROW.win.y, w: 420, h: ROW.win.h },
  right: { x: 580, y: ROW.win.y, w: 400, h: ROW.win.h },
};
// Inside a window: its labels' line and font, the digits' top.
export const WIN = { labelY: 56, labelSize: 15, digitY: 77, pad: 14 };
export const DIGITS = {
  SPD: { w: 25, h: 36, gap: 8 },
  HDG: { w: 25, h: 36, gap: 8 },
  ALT: { w: 25, h: 36, gap: 6 },
  VS: { w: 25, h: 36, gap: 6 },
};
// The managed dots' radius.
export const DOT_R = 6;

// Each knob's half of its window: the part that turns it from there.
export const WINDOWS: Record<GsKnob, Rect> = {
  SPD: { x: LCD.left.x, y: ROW.win.y, w: 200, h: ROW.win.h },
  HDG: { x: LCD.left.x + 208, y: ROW.win.y, w: LCD.left.w - 208, h: ROW.win.h },
  ALT: { x: LCD.right.x, y: ROW.win.y, w: 206, h: ROW.win.h },
  VS: { x: LCD.right.x + 214, y: ROW.win.y, w: LCD.right.w - 214, h: ROW.win.h },
};
// The knobs' centres, under their windows.
export const KNOBS: Record<GsKnob, { cx: number; cy: number }> = {
  SPD: { cx: 120, cy: ROW.knob.cy },
  HDG: { cx: 335, cy: ROW.knob.cy },
  ALT: { cx: 685, cy: ROW.knob.cy },
  VS: { cx: 885, cy: ROW.knob.cy },
};
export const knobRect = (k: GsKnob): Rect => ({
  x: KNOBS[k].cx - KNOB_BOX,
  y: KNOBS[k].cy - KNOB_BOX,
  w: 2 * KNOB_BOX,
  h: 2 * KNOB_BOX,
});

// The middle column between the windows.
const MID_X = 510;
const AP_DX = 44;
// The HDG-V/S/TRK-FPA pushbutton, its legends over and under it.
export const MID_TOP = { cx: MID_X, cy: 40, legendDy: 29 };

// The pushbuttons' centres.
export const BUTTONS: Record<GsButton, { cx: number; cy: number; round?: boolean }> = {
  SPD_MACH: { cx: KNOBS.SPD.cx, cy: ROW.top.cy, round: true },
  TRK_FPA: { cx: MID_TOP.cx, cy: MID_TOP.cy, round: true },
  METRIC: { cx: 650, cy: ROW.top.cy, round: true },
  FD: { cx: MID_X, cy: 106 },
  AP1: { cx: MID_X - AP_DX, cy: 168 },
  AP2: { cx: MID_X + AP_DX, cy: 168 },
  ATHR: { cx: MID_X, cy: ROW.foot.cy },
  LOC: { cx: KNOBS.HDG.cx, cy: ROW.foot.cy },
  EXPED: { cx: KNOBS.ALT.cx, cy: ROW.foot.cy },
  APPR: { cx: KNOBS.VS.cx, cy: ROW.foot.cy },
  // The ends: the attention getters level with the windows, LS with the
  // knobs.
  MASTER_WARN: { cx: -END / 2, cy: ROW.win.y + ROW.win.h / 2 },
  LS1: { cx: -END / 2, cy: ROW.knob.cy },
  MASTER_CAUT: { cx: GS_W + END / 2, cy: ROW.win.y + ROW.win.h / 2 },
  LS2: { cx: GS_W + END / 2, cy: ROW.knob.cy },
};
// The end columns' pushbuttons are a little taller: MASTER WARN on two lines.
export const END_PB = { w: 80, h: 56 };

// The legends either side of the top row's round pushbuttons, and TRUE-MAG,
// whose pushbutton is drawn only.
export const TRUE_MAG = { cx: KNOBS.HDG.cx, cy: ROW.top.cy };
export const TOP_LEGENDS: { cx: number; text: string }[] = [
  { cx: BUTTONS.SPD_MACH.cx - 52, text: "MACH" },
  { cx: BUTTONS.SPD_MACH.cx + 44, text: "SPD" },
  { cx: TRUE_MAG.cx - 52, text: "TRUE" },
  { cx: TRUE_MAG.cx + 46, text: "MAG" },
  { cx: BUTTONS.METRIC.cx + 66, text: "METRES" },
];

// The altitude's steps either side of its knob's top: a tap on one picks it.
export const ALT_STEPS: Record<GsStep, Rect> = {
  ALT_100: { x: KNOBS.ALT.cx - KNOB_BOX - 48, y: 130, w: 42, h: 32 },
  ALT_1000: { x: KNOBS.ALT.cx + KNOB_BOX + 6, y: 130, w: 62, h: 32 },
};

export const pbRect = (b: GsButton): Rect => {
  const p = BUTTONS[b];
  if (p.round) return { x: p.cx - ROUND_R, y: p.cy - ROUND_R, w: 2 * ROUND_R, h: 2 * ROUND_R };
  const size = (END_BUTTONS as readonly string[]).includes(b) ? END_PB : PB;
  return { x: p.cx - size.w / 2, y: p.cy - size.h / 2, w: size.w, h: size.h };
};

// Each part's span of the whole panel's units: the left half to the middle
// column, the right half from the altitude's window.
export const PART: Record<GsPart, { x0: number; x1: number }> = {
  all: { x0: -END, x1: GS_W + END },
  left: { x0: -END, x1: MID_X + AP_DX + PB.w / 2 + 6 },
  right: { x0: LCD.right.x - 6, x1: GS_W + END },
};

export const partWidth = (part: GsPart) => PART[part].x1 - PART[part].x0;

// Whether a rectangle (in the whole panel's units) belongs to a part.
export const inPart = (part: GsPart, r: Rect) => r.x >= PART[part].x0 && r.x + r.w <= PART[part].x1;

// What each part holds.
export const PART_KNOBS: Record<GsPart, GsKnob[]> = {
  all: ["SPD", "HDG", "ALT", "VS"],
  left: ["SPD", "HDG"],
  right: ["ALT", "VS"],
};
export const PART_BUTTONS: Record<GsPart, GsButton[]> = {
  all: ["MASTER_WARN", "LS1", "SPD_MACH", "TRK_FPA", "FD", "LOC", "AP1", "AP2", "ATHR", "METRIC", "EXPED", "APPR", "MASTER_CAUT", "LS2"],
  left: ["MASTER_WARN", "LS1", "SPD_MACH", "TRK_FPA", "FD", "LOC", "AP1", "AP2", "ATHR"],
  right: ["METRIC", "EXPED", "APPR", "MASTER_CAUT", "LS2"],
};
const PART_STEPS: Record<GsPart, GsStep[]> = { all: ["ALT_100", "ALT_1000"], left: [], right: ["ALT_100", "ALT_1000"] };

// Every control's rectangle in a part: the knobs' windows (by the knob's
// name) and the knobs themselves (`<knob>_KNOB`), the pushbuttons and the
// altitude's steps.
export const controlRects = (part: GsPart): [string, Rect][] => [
  ...PART_KNOBS[part].map((k): [string, Rect] => [k, WINDOWS[k]]),
  ...PART_KNOBS[part].map((k): [string, Rect] => [`${k}_KNOB`, knobRect(k)]),
  ...PART_BUTTONS[part].map((b): [string, Rect] => [b, pbRect(b)]),
  ...PART_STEPS[part].map((st): [string, Rect] => [st, ALT_STEPS[st]]),
];

const tapRect = (name: GsButton | GsStep): Rect => (name === "ALT_100" || name === "ALT_1000" ? ALT_STEPS[name] : pbRect(name));

// The touches round a pushbutton or a step, in units each way: to the
// part's edge where nothing lies between, else halfway to the nearest
// control facing it (or facing the touches, a little off to the side), and
// never more than MAX_SLOP into the panel.
export const MAX_SLOP = 30;
export function touchSlop(part: GsPart, name: GsButton | GsStep): Slop {
  const r = tapRect(name);
  const right = r.x + r.w;
  const foot = r.y + r.h;
  const s: Slop = { top: r.y, bottom: GS_H - foot, left: r.x - PART[part].x0, right: PART[part].x1 - right };
  const half = (gap: number) => Math.min(MAX_SLOP, gap / 2);
  for (const [n, o] of controlRects(part)) {
    if (n === name) continue;
    if (o.x < right + MAX_SLOP && r.x - MAX_SLOP < o.x + o.w) {
      if (o.y >= foot) s.bottom = Math.min(s.bottom, half(o.y - foot));
      else if (o.y + o.h <= r.y) s.top = Math.min(s.top, half(r.y - o.y - o.h));
    }
    if (o.y < foot + MAX_SLOP && r.y - MAX_SLOP < o.y + o.h) {
      if (o.x >= right) s.right = Math.min(s.right, half(o.x - right));
      else if (o.x + o.w <= r.x) s.left = Math.min(s.left, half(r.x - o.x - o.w));
    }
  }
  // Into the panel, never more than MAX_SLOP, whatever faces it.
  if (foot < GS_H) s.bottom = Math.min(s.bottom, MAX_SLOP);
  if (r.y > MAX_SLOP) s.top = Math.min(s.top, MAX_SLOP);
  if (r.x > PART[part].x0 + MAX_SLOP) s.left = Math.min(s.left, MAX_SLOP);
  if (right < PART[part].x1 - MAX_SLOP) s.right = Math.min(s.right, MAX_SLOP);
  return s;
}

// The strip the panel lies on, in points round it: its top on the
// windshield's edge, which is drawn over its first points.
export const STRIP_PAD = { top: 6, bottom: 7 };

// The panel's scale (points a unit): as large as fits `maxW` points across
// (the part's width) and `maxH` high, and no larger than `cap`.
export function gsScale(part: GsPart, maxW: number, maxH: number, cap: number): number {
  return Math.max(0, Math.min(maxW / partWidth(part), maxH / GS_H, cap));
}

// The strip's height for a scale: the panel and its padding, whole points.
export const stripHeight = (s: number) => (s > 0 ? Math.ceil(GS_H * s + STRIP_PAD.top + STRIP_PAD.bottom) : 0);

// The largest scales, a phone's and an iPad's. The strip's height at most
// this share of the screen's (in portrait 0.115 until 14 Dec 2026, when the
// panel grew taller, its knobs under its windows: a phone's coaming lets it
// run the width).
export const GS_CAP = { phone: 0.35, tablet: 0.56 };
export const GS_MAX_SHARE = { portrait: 0.125, landscape: 0.19 };
