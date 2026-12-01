// The FCU on the glareshield (decided 21 Nov 2026, the user, from three
// sketches: "A, Airbus glareshield"): always in view, so AP1, AP2, A/THR,
// LOC and APPR are a tap away, and never over the windshield. A compact
// A320 FCU arranged as the aircraft's (28 Nov 2026, the user: "all buttons
// and their text should be the same as in the real airplane"), left to
// right: SPD/MACH over the SPD MACH pushbutton; HDG/TRK over LOC; the
// HDG-V/S/TRK-FPA pushbutton over AP1 and AP2, A/THR under them; ALT over
// its 100/1000 selector and METRIC ALT, EXPED under them; V/S-FPA over
// APPR. Three rows: the windows on top, which are the knobs too (swiped
// across to turn, tapped to push, swiped down to pull); the round
// pushbuttons, the selector and AP1 and AP2 under them; and along the foot
// LOC, A/THR, EXPED and APPR, as on the aircraft. In portrait it lies
// whole on a glareshield strip under the windshield's edge; in landscape it
// splits either side of the PFD, the speed and heading half on the left,
// the altitude and V/S half on the right, as the halves of the real one lie
// either side of the middle.
//
// Either side of it (decided 1 Dec 2026, the user: the FD pushbutton on the
// glareshield, as the EFIS control panels sit either side of the FCU): a
// column each, MASTER WARN over FD1 and LS on the left, MASTER CAUT over
// FD2 and LS on the right, so the FDs and the attention getters are a tap
// away on every page (the TCAS drill's BOTH FDs OFF); on the aircraft each
// pilot has both lights, the game one each to fit a phone.
//
// Pure geometry, in design units: the FCU is GS_W across and GS_H high,
// with END more each side for the columns. Tested in
// components/__tests__/glareshield.test.ts.

export const GS_W = 1000;
export const GS_H = 208;
export const END = 110;

export type GsPart = "all" | "left" | "right";
export type GsKnob = "SPD" | "HDG" | "ALT" | "VS";
// The ends' pushbuttons and lights.
export type GsEnd = "MASTER_WARN" | "MASTER_CAUT" | "FD1" | "FD2" | "LS1" | "LS2";
export type GsButton = "SPD_MACH" | "TRK_FPA" | "LOC" | "AP1" | "AP2" | "ATHR" | "EXPED" | "APPR" | "METRIC" | GsEnd;
export const END_BUTTONS: readonly GsEnd[] = ["MASTER_WARN", "MASTER_CAUT", "FD1", "FD2", "LS1", "LS2"];
export const isEnd = (b: GsButton): b is GsEnd => (END_BUTTONS as readonly string[]).includes(b);
export type Rect = { x: number; y: number; w: number; h: number };
export type Slop = { top: number; bottom: number; left: number; right: number };

// The rows: the windows (labels over the digits), then the pushbuttons'
// two rows.
export const ROW = {
  win: { y: 8, h: 76 },
  upper: { cy: 117 }, // SPD MACH, AP1, AP2, the 100/1000 selector, METRIC ALT
  lower: { cy: 175 }, // LOC, A/THR, EXPED, APPR
};
// The square pushbuttons: a face with the three green bars over its name.
export const PB = { w: 90, h: 50 };
// Inside a window: its labels' line and font, the digits' top and cells.
export const WIN = {
  labelY: 11,
  labelSize: 19,
  digitY: 43,
  pad: 12, // the digits in from the window's left
};
export const DIGITS = {
  SPD: { w: 24, h: 34, gap: 8 },
  HDG: { w: 24, h: 34, gap: 8 },
  ALT: { w: 22, h: 34, gap: 7 },
  VS: { w: 22, h: 34, gap: 6 },
};
// The managed dots' radius, and the round pushbuttons'.
export const DOT_R = 6;
export const ROUND_R = 19;

// The sections across the whole panel; the middle two pushbuttons wide.
export const SECTION = {
  SPD: { x0: 10, x1: 170 },
  HDG: { x0: 180, x1: 340 },
  MID: { x0: 350, x1: 560 },
  ALT: { x0: 570, x1: 790 },
  VS: { x0: 800, x1: 990 },
};

// Each part's span of the whole panel's units.
export const PART: Record<GsPart, { x0: number; x1: number }> = {
  all: { x0: -END, x1: GS_W + END },
  left: { x0: -END, x1: SECTION.MID.x1 + 10 },
  right: { x0: SECTION.ALT.x0 - 10, x1: GS_W + END },
};

export const partWidth = (part: GsPart) => PART[part].x1 - PART[part].x0;

const mid = (s: { x0: number; x1: number }) => (s.x0 + s.x1) / 2;

// The knobs' windows.
export const WINDOWS: Record<GsKnob, Rect> = {
  SPD: { x: SECTION.SPD.x0, y: ROW.win.y, w: SECTION.SPD.x1 - SECTION.SPD.x0, h: ROW.win.h },
  HDG: { x: SECTION.HDG.x0, y: ROW.win.y, w: SECTION.HDG.x1 - SECTION.HDG.x0, h: ROW.win.h },
  ALT: { x: SECTION.ALT.x0, y: ROW.win.y, w: SECTION.ALT.x1 - SECTION.ALT.x0, h: ROW.win.h },
  VS: { x: SECTION.VS.x0, y: ROW.win.y, w: SECTION.VS.x1 - SECTION.VS.x0, h: ROW.win.h },
};

// The middle's top row: the HDG-V/S/TRK-FPA round pushbutton between its
// legends.
export const MID_TOP = { cx: mid(SECTION.MID), cy: ROW.win.y + ROW.win.h / 2, legendDx: 66 };
// AP1 and AP2 either side of the middle, A/THR under them.
const AP_DX = 52;

// The pushbuttons' centres.
export const BUTTONS: Record<GsButton, { cx: number; cy: number; round?: boolean }> = {
  SPD_MACH: { cx: SECTION.SPD.x0 + 34, cy: ROW.upper.cy, round: true },
  TRK_FPA: { cx: MID_TOP.cx, cy: MID_TOP.cy, round: true },
  LOC: { cx: mid(SECTION.HDG), cy: ROW.lower.cy },
  AP1: { cx: mid(SECTION.MID) - AP_DX, cy: ROW.upper.cy },
  AP2: { cx: mid(SECTION.MID) + AP_DX, cy: ROW.upper.cy },
  ATHR: { cx: mid(SECTION.MID), cy: ROW.lower.cy },
  METRIC: { cx: SECTION.ALT.x0 + 120, cy: ROW.upper.cy, round: true },
  EXPED: { cx: mid(SECTION.ALT), cy: ROW.lower.cy },
  APPR: { cx: mid(SECTION.VS), cy: ROW.lower.cy },
  // The ends: the lights level with the windows, FD and LS under them.
  MASTER_WARN: { cx: -END / 2, cy: ROW.win.y + ROW.win.h / 2 },
  FD1: { cx: -END / 2, cy: ROW.upper.cy },
  LS1: { cx: -END / 2, cy: ROW.lower.cy },
  MASTER_CAUT: { cx: GS_W + END / 2, cy: ROW.win.y + ROW.win.h / 2 },
  FD2: { cx: GS_W + END / 2, cy: ROW.upper.cy },
  LS2: { cx: GS_W + END / 2, cy: ROW.lower.cy },
};

// The legends beside the round pushbuttons (SPD MACH, METRIC ALT), and the
// altitude's 100/1000 selector left of METRIC ALT.
export const SPD_MACH_LEGEND = { cx: SECTION.SPD.x0 + 94, cy: ROW.upper.cy };
export const METRIC_LEGEND = { cx: SECTION.ALT.x0 + 182, cy: ROW.upper.cy };
export const ALT_STEP: Rect = { x: SECTION.ALT.x0 + 2, y: ROW.upper.cy - PB.h / 2, w: 70, h: PB.h };

// The orange lines either side of the middle, down the pushbuttons' rows.
export const SEPARATORS = [SECTION.HDG.x1 + 5, SECTION.MID.x1 + 5];
export const SEPARATOR_Y = { y0: ROW.upper.cy - PB.h / 2 - 2, y1: ROW.lower.cy + PB.h / 2 + 2 };

export const pbRect = (b: GsButton): Rect => {
  const p = BUTTONS[b];
  if (p.round) return { x: p.cx - ROUND_R, y: p.cy - ROUND_R, w: 2 * ROUND_R, h: 2 * ROUND_R };
  return { x: p.cx - PB.w / 2, y: p.cy - PB.h / 2, w: PB.w, h: PB.h };
};

// Whether a rectangle (in the whole panel's units) belongs to a part.
export const inPart = (part: GsPart, r: Rect) => r.x >= PART[part].x0 && r.x + r.w <= PART[part].x1;

// What each part holds.
export const PART_KNOBS: Record<GsPart, GsKnob[]> = {
  all: ["SPD", "HDG", "ALT", "VS"],
  left: ["SPD", "HDG"],
  right: ["ALT", "VS"],
};
export const PART_BUTTONS: Record<GsPart, GsButton[]> = {
  all: ["MASTER_WARN", "FD1", "LS1", "SPD_MACH", "TRK_FPA", "LOC", "AP1", "AP2", "ATHR", "METRIC", "EXPED", "APPR", "MASTER_CAUT", "FD2", "LS2"],
  left: ["MASTER_WARN", "FD1", "LS1", "SPD_MACH", "TRK_FPA", "LOC", "AP1", "AP2", "ATHR"],
  right: ["METRIC", "EXPED", "APPR", "MASTER_CAUT", "FD2", "LS2"],
};

// Every control's rectangle in a part: the windows (the knobs), the
// pushbuttons and the 100/1000 selector.
export const controlRects = (part: GsPart): [string, Rect][] => [
  ...PART_KNOBS[part].map((k): [string, Rect] => [k, WINDOWS[k]]),
  ...PART_BUTTONS[part].map((b): [string, Rect] => [b, pbRect(b)]),
  ...(part === "left" ? [] : [["ALT_STEP", ALT_STEP] as [string, Rect]]),
];

// The touches round a pushbutton or the selector, in units each way: to the
// part's edge where nothing lies between, else halfway to the nearest
// control facing it (or facing the touches, a little off to the side), and
// never more than MAX_SLOP into the panel.
export const MAX_SLOP = 30;
export function touchSlop(part: GsPart, name: GsButton | "ALT_STEP"): Slop {
  const r = name === "ALT_STEP" ? ALT_STEP : pbRect(name);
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

// The largest scales, a phone's and an iPad's (on a 430 pt phone in
// portrait the glareshield's level part allows about 0.31 for the FCU
// alone, about 0.26 with its ends since 1 Dec 2026; in landscape a little
// larger). The
// strip's height at most this share of the screen's.
export const GS_CAP = { phone: 0.35, tablet: 0.56 };
export const GS_MAX_SHARE = { portrait: 0.115, landscape: 0.19 };
