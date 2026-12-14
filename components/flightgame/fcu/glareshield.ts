// The FCU on the glareshield (decided 21 Nov 2026, the user, from three
// sketches: "A, Airbus glareshield"): always in view, so AP1, AP2, A/THR,
// LOC and APPR are a tap away, and never over the windshield.
//
// Its face since 14 Dec 2026 (the user's photo of an A320 FCU: "make the
// FCU exactly like this one"), measured off the photo, a little shorter:
// - along the top, one black strip of two windows, their legends over the
//   orange digits: SPD MACH and HDG TRK LAT on the left, ALT LVL/CH V/S FPA
//   on the right, the HDG-V/S and TRK-FPA indications where they meet;
// - under it, left to right: the SPD MACH pushbutton over its legend, the
//   speed knob, the heading knob with its blue triangle; between two white
//   lines the HDG-V/S/TRK-FPA pushbutton between its legends, AP1 and AP2
//   side by side, A/THR under them; the altitude knob, dark and serrated,
//   100 and 1000 over it, the METRIC ALT pushbutton over its legend, the V/S
//   knob with UP and DN arrows and PUSH TO LEVEL OFF;
// - along the foot LOC, EXPED and APPR under the heading, altitude and V/S
//   knobs; four screws.
// Each knob turns from itself and from its window (swiped across to turn,
// tapped to push, swiped down to pull).
//
// Either side of it (decided 1 Dec 2026, the user: as the EFIS control
// panels sit either side of the FCU): a column each, MASTER WARN over FD1
// and LS on the left, MASTER CAUT over FD2 and LS on the right.
//
// Pure geometry, in design units: the FCU is GS_W across and GS_H high,
// with END more each side for the columns. Tested in
// components/__tests__/glareshield.test.ts.

export const GS_W = 1000;
export const GS_H = 292;
export const END = 110;

// Whole (the halves either side of the PFD went with the A320's layout of
// 28 Nov 2026; every layout shows it whole since 7 Dec 2026).
export type GsPart = "all";
export type GsKnob = "SPD" | "HDG" | "ALT" | "VS";
// The ends' pushbuttons and lights.
export type GsEnd = "MASTER_WARN" | "MASTER_CAUT" | "FD1" | "FD2" | "LS1" | "LS2";
export type GsButton = "SPD_MACH" | "TRK_FPA" | "LOC" | "AP1" | "AP2" | "ATHR" | "EXPED" | "APPR" | "METRIC" | GsEnd;
// The altitude's two steps, over its knob.
export type GsStep = "ALT_100" | "ALT_1000";
export const END_BUTTONS: readonly GsEnd[] = ["MASTER_WARN", "MASTER_CAUT", "FD1", "FD2", "LS1", "LS2"];
export const isEnd = (b: GsButton): b is GsEnd => (END_BUTTONS as readonly string[]).includes(b);
export type Rect = { x: number; y: number; w: number; h: number };
export type Slop = { top: number; bottom: number; left: number; right: number };

// The rows: the windows, the round pushbuttons, the knobs, the foot.
export const ROW = {
  win: { y: 26, h: 54 },
  round: { cy: 120 },
  knob: { cy: 165 },
  foot: { cy: 262 },
};
// The windows: two, meeting in the middle.
export const LCD = {
  left: { x: 87, y: ROW.win.y, w: 404, h: ROW.win.h },
  right: { x: 511, y: ROW.win.y, w: 402, h: ROW.win.h },
};
// Inside a window: its legends' line and font, the digits' top.
export const WIN = { labelY: 30, labelSize: 13, digitY: 47 };
export const DIGITS = {
  SPD: { x: 101, w: 22, h: 27, gap: 7 },
  HDG: { x: 262, w: 22, h: 27, gap: 7 },
  ALT: { x: 572, w: 22, h: 27, gap: 5 },
  VS: { x: 790, w: 20, h: 27, gap: 4 },
};
// The managed dots' centres across, and their radius.
export const DOTS = { SPD: 204, HDG: 365, ALT: 728 };
export const DOT_R = 5.5;
// The HDG-V/S and TRK-FPA indications where the windows meet.
export const MODE_IND = { hdgTrk: 466, vsFpa: 536 };

// Each knob's part of the windows: the part that turns it from there.
export const WINDOWS: Record<GsKnob, Rect> = {
  SPD: { x: LCD.left.x, y: ROW.win.y, w: 144, h: ROW.win.h },
  HDG: { x: LCD.left.x + 150, y: ROW.win.y, w: LCD.left.w - 150, h: ROW.win.h },
  ALT: { x: LCD.right.x, y: ROW.win.y, w: 259, h: ROW.win.h },
  VS: { x: LCD.right.x + 265, y: ROW.win.y, w: LCD.right.w - 265, h: ROW.win.h },
};
// The knobs: their centres, the white ring's radius round each, the cap's.
export const RING_R = 44;
export const KNOB_R = 33;
export const KNOBS: Record<GsKnob, { cx: number; cy: number }> = {
  SPD: { cx: 151, cy: ROW.knob.cy },
  HDG: { cx: 312, cy: ROW.knob.cy },
  ALT: { cx: 672, cy: ROW.knob.cy },
  VS: { cx: 884, cy: ROW.knob.cy },
};
// A knob's touches: the square round its ring.
export const knobRect = (k: GsKnob): Rect => ({
  x: KNOBS[k].cx - RING_R,
  y: KNOBS[k].cy - RING_R,
  w: 2 * RING_R,
  h: 2 * RING_R,
});

// The round pushbuttons: a black button in a white ring.
export const ROUND_R = 26; // the ring
export const ROUND_BUTTON_R = 17;
// The square pushbuttons: AP1, AP2 and A/THR larger, the foot's lower.
export const PB = { w: 58, h: 54 };
export const PB_FOOT = { w: 58, h: 40 };
// The ends' pushbuttons and lights.
export const END_PB = { w: 84, h: 56 };

// The white lines either side of the middle.
export const SEPARATORS = [411, 592];
export const SEPARATOR_Y = { y0: 100, y1: 280 };

// The pushbuttons' centres.
export const BUTTONS: Record<GsButton, { cx: number; cy: number; round?: boolean; foot?: boolean }> = {
  SPD_MACH: { cx: 50, cy: ROW.round.cy, round: true },
  TRK_FPA: { cx: 498, cy: ROW.round.cy, round: true },
  METRIC: { cx: 773, cy: ROW.round.cy, round: true },
  AP1: { cx: 458, cy: 180 },
  AP2: { cx: 542, cy: 180 },
  ATHR: { cx: 500, cy: 250 },
  LOC: { cx: KNOBS.HDG.cx, cy: 255, foot: true },
  EXPED: { cx: KNOBS.ALT.cx, cy: ROW.foot.cy, foot: true },
  APPR: { cx: KNOBS.VS.cx - 7, cy: ROW.foot.cy, foot: true },
  // The ends: the lights level with the windows, FD and LS under them.
  MASTER_WARN: { cx: -END / 2, cy: ROW.win.y + ROW.win.h / 2 },
  FD1: { cx: -END / 2, cy: 150 },
  LS1: { cx: -END / 2, cy: 240 },
  MASTER_CAUT: { cx: GS_W + END / 2, cy: ROW.win.y + ROW.win.h / 2 },
  FD2: { cx: GS_W + END / 2, cy: 150 },
  LS2: { cx: GS_W + END / 2, cy: 240 },
};

// The legends: under SPD MACH and METRIC ALT, either side of the
// HDG-V/S/TRK-FPA pushbutton, UP and DN over and under the V/S knob, PUSH
// TO LEVEL OFF right of it (cx, cy, text; lines split by "\n").
export const LEGENDS: { cx: number; cy: number; text: string; size?: number }[] = [
  { cx: BUTTONS.SPD_MACH.cx, cy: 165, text: "SPD\nMACH" },
  { cx: 445, cy: ROW.round.cy, text: "HDG\nTRK" },
  { cx: 553, cy: ROW.round.cy, text: "V/S\nFPA" },
  { cx: BUTTONS.METRIC.cx, cy: 165, text: "METRIC\nALT" },
  { cx: KNOBS.VS.cx - 8, cy: 106, text: "UP" },
  { cx: KNOBS.VS.cx - 8, cy: 225, text: "DN" },
  { cx: 958, cy: KNOBS.VS.cy, text: "PUSH\nTO\nLEVEL\nOFF", size: 13 },
];
// The altitude's steps over its knob: a tap on one picks it.
export const ALT_STEPS: Record<GsStep, Rect> = {
  ALT_100: { x: KNOBS.ALT.cx - 62, y: 92, w: 46, h: 24 },
  ALT_1000: { x: KNOBS.ALT.cx + 8, y: 92, w: 58, h: 24 },
};
// The screws.
export const SCREWS = [
  { cx: 24, cy: 16 },
  { cx: 976, cy: 16 },
  { cx: 227, cy: 276 },
  { cx: 808, cy: 276 },
];
export const SCREW_R = 9;

export const pbRect = (b: GsButton): Rect => {
  const p = BUTTONS[b];
  if (p.round) return { x: p.cx - ROUND_R, y: p.cy - ROUND_R, w: 2 * ROUND_R, h: 2 * ROUND_R };
  const size = isEnd(b) ? END_PB : p.foot ? PB_FOOT : PB;
  return { x: p.cx - size.w / 2, y: p.cy - size.h / 2, w: size.w, h: size.h };
};

// The panel's span in units.
export const PART: Record<GsPart, { x0: number; x1: number }> = {
  all: { x0: -END, x1: GS_W + END },
};
export const partWidth = (part: GsPart) => PART[part].x1 - PART[part].x0;

// Whether a rectangle (in the whole panel's units) lies on the panel.
export const inPart = (part: GsPart, r: Rect) =>
  r.x >= PART[part].x0 && r.x + r.w <= PART[part].x1 && r.y >= 0 && r.y + r.h <= GS_H;

export const PART_KNOBS: Record<GsPart, GsKnob[]> = { all: ["SPD", "HDG", "ALT", "VS"] };
export const PART_BUTTONS: Record<GsPart, GsButton[]> = {
  all: ["MASTER_WARN", "FD1", "LS1", "SPD_MACH", "TRK_FPA", "LOC", "AP1", "AP2", "ATHR", "METRIC", "EXPED", "APPR", "MASTER_CAUT", "FD2", "LS2"],
};
const PART_STEPS: Record<GsPart, GsStep[]> = { all: ["ALT_100", "ALT_1000"] };

// Every control's rectangle: the knobs' windows (by the knob's name) and
// the knobs themselves (`<knob>_KNOB`), the pushbuttons and the altitude's
// steps.
export const controlRects = (part: GsPart): [string, Rect][] => [
  ...PART_KNOBS[part].map((k): [string, Rect] => [k, WINDOWS[k]]),
  ...PART_KNOBS[part].map((k): [string, Rect] => [`${k}_KNOB`, knobRect(k)]),
  ...PART_BUTTONS[part].map((b): [string, Rect] => [b, pbRect(b)]),
  ...PART_STEPS[part].map((st): [string, Rect] => [st, ALT_STEPS[st]]),
];

const tapRect = (name: GsButton | GsStep): Rect => (name === "ALT_100" || name === "ALT_1000" ? ALT_STEPS[name] : pbRect(name));

// The touches round a pushbutton or a step, in units each way: to the
// panel's edge where nothing lies between, else halfway to the nearest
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
// and `maxH` high, and no larger than `cap`.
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
export const GS_MAX_SHARE = { portrait: 0.13, landscape: 0.19 };

// A phone's landscape (14 Dec 2026, the user: the PFD and the ND "much
// bigger"): the glareshield holds only the panel's top band, the windows
// with MASTER WARN and CAUT at their ends, BAND.units of its height, each
// knob still turned, pushed and pulled from its window; a grip under it
// (BAND.grip points) brings the whole panel closer, as a tap on its empty
// space does. Its scale at most BAND.cap.
export const BAND = { units: 90, grip: 13, cap: 0.4 };

// The band's strip: the windows' band and its grip, whole points.
export const bandHeight = (s: number) => (s > 0 ? Math.ceil(BAND.units * s + STRIP_PAD.top + BAND.grip) : 0);

// The FCU's close-up (14 Dec 2026, the user: a tap on its empty space
// brings it closer): twice its size on the glareshield, at most
// ZOOM_HEIGHT_SHARE of the room's height, at least ZOOM_MIN_GAIN times; where
// it is wider than the room it pans, starting with the tapped point where it
// was, and keeping ZOOM_MARGIN clear of the room's edges.
export const ZOOM_GAIN = 2;
export const ZOOM_MIN_GAIN = 1.25;
export const ZOOM_HEIGHT_SHARE = 0.5;
export const ZOOM_MARGIN = 8;

export type ZoomRoom = { width: number; height: number; top: number; bottom: number; left: number; right: number };

export function zoomScale(s0: number, room: ZoomRoom): number {
  const byHeight = ((room.height - room.top - room.bottom) * ZOOM_HEIGHT_SHARE) / GS_H;
  return Math.max(s0 * ZOOM_MIN_GAIN, Math.min(s0 * ZOOM_GAIN, byHeight));
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// Where the close-up lies in the room: `from` is the panel's top-left on
// the glareshield at s0, `focusX` the tapped point across it (points at s0).
export function zoomFrame(from: { left: number; top: number }, s0: number, s1: number, room: ZoomRoom, focusX: number) {
  const w0 = partWidth("all") * s0;
  const h0 = GS_H * s0;
  const w1 = partWidth("all") * s1;
  const h1 = GS_H * s1;
  const lo = room.left + ZOOM_MARGIN;
  const hi = room.width - room.right - ZOOM_MARGIN;
  const pans = w1 > hi - lo;
  const minLeft = pans ? hi - w1 : (lo + hi - w1) / 2;
  const maxLeft = pans ? lo : minLeft;
  const left = clamp(from.left + focusX - (focusX * s1) / s0, minLeft, maxLeft);
  const top = clamp(
    from.top + h0 / 2 - h1 / 2,
    room.top + ZOOM_MARGIN,
    Math.max(room.top + ZOOM_MARGIN, room.height - room.bottom - h1 - ZOOM_MARGIN)
  );
  return { left, top, minLeft, maxLeft, w0, h0, w1, h1 };
}
