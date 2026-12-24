// Where everything goes on the engine failure practice's screen, from the
// window alone. In portrait the windshield, the PFD with the E/WD beside
// it, the crew's strip, the orders, the thrust levers with the rudder trim
// and the stick, and the rudder across the foot. In landscape the
// windshield is behind it all: the levers, the trim and the rudder under
// the left thumb, the orders and the stick under the right one, the
// displays between them. Pure, tested in components/__tests__/efato.test.ts.
export type Rect = { x: number; y: number; w: number; h: number };
export type Insets = { top: number; bottom: number; left: number; right: number };
export type EfatoLayout = {
  landscape: boolean;
  bar: Rect; // the top bar, over the windshield
  view: Rect; // the windshield
  viewFoot: number; // as far down as it is clear of the panel
  pfd: Rect;
  ewd: Rect;
  strip: Rect;
  deck: Rect; // the orders
  levers: Rect;
  trim: Rect;
  stick: Rect;
  rudder: Rect;
};

export const GAP = 6;
export const BAR_H = 40;
// The home indicator's reserve: the last of it is left to the controls, as
// in the flight game (HOME_RESERVE).
const HOME_SHARE = 14;
const TABLET = 600; // the narrower side of an iPad's window, at least
const EWD_MIN = 138;
// The crew's strip, line by line: what was said, the cue, and the two lines
// its reason takes at most on a phone, with the gap, the padding and the
// edge. CrewStrip draws them at these heights, so that they always fit.
export const STRIP = { said: 17, gap: 1, cue: 19, why: 14.5, pad: 2, edge: 1 };
export const STRIP_H = STRIP.said + STRIP.gap + STRIP.cue + 2 * STRIP.why + 2 * (STRIP.pad + STRIP.edge);

// `inset=top,bottom,left,right` on the web's address previews a phone's
// safe area, as in the flight game.
export function insetsOf(text: string | undefined, or: Insets): Insets {
  const v = (text ?? "").split(",").map(Number);
  if (!text || v.some((n) => !Number.isFinite(n))) return or;
  return { top: v[0], bottom: v[1] ?? 0, left: v[2] ?? 0, right: v[3] ?? 0 };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const px = (r: Rect): Rect => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) });

export function efatoLayout(win: { w: number; h: number }, insets: Insets): EfatoLayout {
  const big = Math.min(win.w, win.h) >= TABLET;
  return win.w > win.h ? landscape(win, insets, big) : portrait(win, insets, big);
}

function portrait(win: { w: number; h: number }, insets: Insets, big: boolean): EfatoLayout {
  const foot = win.h - Math.max(GAP, insets.bottom - HOME_SHARE);
  const x0 = insets.left + GAP;
  const w = win.w - insets.left - insets.right - 2 * GAP;
  const tall = clamp((win.h - 660) / 180, 0, 1); // 0 on the shortest phones, 1 on the tall ones
  const rudderH = big ? 58 : 40 + 4 * tall;
  const controlsH = big ? 210 : 112 + 24 * tall;
  const deckH = big ? 104 : 78 + 8 * tall;
  const stripH = big ? 92 : STRIP_H + 4 * tall;
  const rest = foot - rudderH - controlsH - deckH - stripH - 5 * GAP;
  const displaysH = Math.min(clamp(rest * (big ? 0.55 : 0.5), 176, rest - 120), w - GAP - EWD_MIN);
  const rudder = { x: x0, y: foot - rudderH, w, h: rudderH };
  const controlsY = rudder.y - GAP - controlsH;
  const deck = { x: x0, y: controlsY - GAP - deckH, w, h: deckH };
  const strip = { x: x0, y: deck.y - GAP - stripH, w, h: stripH };
  const pfd = { x: x0, y: strip.y - GAP - displaysH, w: displaysH, h: displaysH };
  const leversW = clamp(w * 0.26, 88, 150);
  const trimW = clamp(w * 0.25, 90, 150);
  const view = { x: 0, y: 0, w: win.w, h: pfd.y - GAP };
  return {
    landscape: false,
    bar: px({ x: insets.left, y: insets.top, w: win.w - insets.left - insets.right, h: BAR_H }),
    view: px(view),
    viewFoot: Math.round(view.h),
    pfd: px(pfd),
    ewd: px({ x: pfd.x + pfd.w + GAP, y: pfd.y, w: w - pfd.w - GAP, h: displaysH }),
    strip: px(strip),
    deck: px(deck),
    levers: px({ x: x0, y: controlsY, w: leversW, h: controlsH }),
    trim: px({ x: x0 + leversW + GAP, y: controlsY, w: trimW, h: controlsH }),
    stick: px({ x: x0 + leversW + trimW + 2 * GAP, y: controlsY, w: w - leversW - trimW - 2 * GAP, h: controlsH }),
    rudder: px(rudder),
  };
}

function landscape(win: { w: number; h: number }, insets: Insets, big: boolean): EfatoLayout {
  const foot = win.h - Math.max(GAP, insets.bottom - HOME_SHARE);
  const left = insets.left + GAP;
  const right = win.w - insets.right - GAP;
  const top = insets.top + BAR_H + 2 * GAP;
  const leftW = big ? 210 : clamp((right - left) * 0.21, 128, 160);
  const rightW = big ? 250 : clamp((right - left) * 0.25, 160, 200);
  const midX = left + leftW + GAP;
  const midW = right - rightW - GAP - midX;
  const pfdW = Math.min(clamp(win.h * (big ? 0.5 : 0.52), 160, 460), midW - GAP - EWD_MIN);
  const stripH = big ? 92 : STRIP_H;
  const rudderH = big ? 58 : 42;
  const trimH = big ? 150 : 88;
  const leversH = Math.min(foot - rudderH - trimH - 2 * GAP - top, big ? 330 : 240);
  const deckH = big ? 162 : 120;
  const pfd = { x: midX, y: foot - pfdW, w: pfdW, h: pfdW };
  const strip = { x: midX, y: pfd.y - GAP - stripH, w: midW, h: stripH };
  const rudder = { x: left, y: foot - rudderH, w: leftW, h: rudderH };
  const trim = { x: left, y: rudder.y - GAP - trimH, w: leftW, h: trimH };
  const stickH = Math.min(foot - deckH - GAP - top, big ? 270 : 220);
  const stick = { x: right - rightW, y: foot - stickH, w: rightW, h: stickH };
  return {
    landscape: true,
    bar: px({ x: insets.left, y: insets.top, w: win.w - insets.left - insets.right, h: BAR_H }),
    view: px({ x: 0, y: 0, w: win.w, h: win.h }),
    viewFoot: Math.round(strip.y),
    pfd: px(pfd),
    ewd: px({ x: pfd.x + pfd.w + GAP, y: pfd.y, w: midW - pfd.w - GAP, h: pfd.h }),
    strip: px(strip),
    deck: px({ x: stick.x, y: stick.y - GAP - deckH, w: rightW, h: deckH }),
    levers: px({ x: left, y: trim.y - GAP - leversH, w: leftW, h: leversH }),
    trim: px(trim),
    stick: px(stick),
    rudder: px(rudder),
  };
}
