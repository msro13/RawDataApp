// The FCU on the glareshield (decided 21 Nov 2026, the user, from three
// sketches: "A, Airbus glareshield"): always in view, so AP1, AP2, A/THR,
// LOC and APPR are a tap away, and never over the windshield. A compact
// A320 FCU in its real order, left to right: SPD/MACH, HDG/TRK over LOC,
// the HDG-V/S/TRK-FPA pushbutton over AP1, AP2 and A/THR, ALT over its
// 100/1000 selector and EXPED, V/S-FPA over APPR. Two rows: the windows on
// top, which are the knobs too (swiped across to turn, tapped to push,
// swiped down to pull), and the pushbuttons under them. In portrait it lies
// whole on a glareshield strip under the windshield's edge; in landscape it
// splits either side of the PFD, the speed and heading half on the left,
// the altitude and V/S half on the right, as the halves of the real one lie
// either side of the middle.
//
// Pure geometry, in design units: the whole panel is GS_W across and GS_H
// high. Tested in components/__tests__/glareshield.test.ts.

export const GS_W = 1000;
export const GS_H = 170;

export type GsPart = "all" | "left" | "right";
export type GsKnob = "SPD" | "HDG" | "ALT" | "VS";
export type GsButton = "SPD_MACH" | "TRK_FPA" | "LOC" | "AP1" | "AP2" | "ATHR" | "EXPED" | "APPR";
export type Rect = { x: number; y: number; w: number; h: number };

// The windows' row and the pushbuttons' row.
export const ROW = {
  win: { y: 8, h: 76 }, // labels over the digits
  pb: { cy: 128, w: 78, h: 62 },
};
// Inside a window: its labels' line and font, the digits' top and cells.
export const WIN = {
  labelY: 11,
  labelSize: 21,
  digitY: 43,
  pad: 12, // the digits in from the window's left
};
export const DIGITS = {
  SPD: { w: 22, h: 34, gap: 7 },
  HDG: { w: 22, h: 34, gap: 7 },
  ALT: { w: 19, h: 34, gap: 6 },
  VS: { w: 19, h: 34, gap: 5 },
};
// The managed dots' radius, and the round pushbuttons'.
export const DOT_R = 6;
export const ROUND_R = 19;

// The sections across the whole panel.
export const SECTION = {
  SPD: { x0: 10, x1: 146 },
  HDG: { x0: 156, x1: 292 },
  MID: { x0: 302, x1: 656 },
  ALT: { x0: 666, x1: 826 },
  VS: { x0: 836, x1: 990 },
};

// Each part's span of the whole panel's units.
export const PART: Record<GsPart, { x0: number; x1: number }> = {
  all: { x0: 0, x1: GS_W },
  left: { x0: 0, x1: SECTION.MID.x1 + 10 },
  right: { x0: SECTION.ALT.x0 - 10, x1: GS_W },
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

// The pushbuttons' centres.
export const BUTTONS: Record<GsButton, { cx: number; cy: number; round?: boolean }> = {
  SPD_MACH: { cx: SECTION.SPD.x0 + 34, cy: ROW.pb.cy, round: true },
  TRK_FPA: { cx: MID_TOP.cx, cy: MID_TOP.cy, round: true },
  LOC: { cx: mid(SECTION.HDG), cy: ROW.pb.cy },
  AP1: { cx: mid(SECTION.MID) - 92, cy: ROW.pb.cy },
  AP2: { cx: mid(SECTION.MID), cy: ROW.pb.cy },
  ATHR: { cx: mid(SECTION.MID) + 92, cy: ROW.pb.cy },
  EXPED: { cx: SECTION.ALT.x1 - 4 - ROW.pb.w / 2, cy: ROW.pb.cy },
  APPR: { cx: mid(SECTION.VS), cy: ROW.pb.cy },
};

// The SPD/MACH legend beside its round pushbutton, and the altitude's
// 100/1000 selector beside EXPED.
export const SPD_MACH_LEGEND = { cx: SECTION.SPD.x0 + 94, cy: ROW.pb.cy };
export const ALT_STEP: Rect = { x: SECTION.ALT.x0 + 2, y: ROW.pb.cy - ROW.pb.h / 2, w: 70, h: ROW.pb.h };

// The orange lines between the sections, under the windows.
export const SEPARATORS = [SECTION.HDG.x1 + 5, SECTION.MID.x1 + 5];
export const SEPARATOR_Y = { y0: ROW.pb.cy - ROW.pb.h / 2 - 2, y1: ROW.pb.cy + ROW.pb.h / 2 + 2 };

export const pbRect = (b: GsButton): Rect => {
  const p = BUTTONS[b];
  if (p.round) return { x: p.cx - ROUND_R, y: p.cy - ROUND_R, w: 2 * ROUND_R, h: 2 * ROUND_R };
  return { x: p.cx - ROW.pb.w / 2, y: p.cy - ROW.pb.h / 2, w: ROW.pb.w, h: ROW.pb.h };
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
  all: ["SPD_MACH", "TRK_FPA", "LOC", "AP1", "AP2", "ATHR", "EXPED", "APPR"],
  left: ["SPD_MACH", "TRK_FPA", "LOC", "AP1", "AP2", "ATHR"],
  right: ["EXPED", "APPR"],
};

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
// portrait the glareshield's level part allows about 0.31: the FCU 314 pt
// across, its strip 67 pt high; in landscape it is a little larger). The
// strip's height at most this share of the screen's.
export const GS_CAP = { phone: 0.35, tablet: 0.56 };
export const GS_MAX_SHARE = { portrait: 0.1, landscape: 0.17 };
