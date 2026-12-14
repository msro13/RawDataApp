// An iPad in landscape (decided 14 Dec 2026, the user, on a screenshot of
// sketch 1's layout: the glareshield's dark sides "removed so that the
// pilot has more visibility on the sides"; the flaps, the gear and the EFIS
// knobs "on the left side of the displays to leave more horizontal space
// for the side stick area"; the PFD and the ND "as low as possible" and
// "the same size", the indicators under them "somewhere else"; on an iPad
// the view comes before the displays, whose figures are large enough). The
// windshield runs down to the cockpit's top wherever it is:
// - at the foot of the screen the PFD and the ND, squares of one size side
//   by side, as large as the consoles either side leave them, on the
//   instrument panel;
// - over them the coaming, from one console to the other, the whole FCU on it,
//   its strip over the PFD's top above the FMA (PFD_SILL.crown); the
//   view's PAD_LAND.view of the height at least under the bar over it;
// - the left console: the ECAM strip in the order of the levers under it
//   (N1 over the thrust quadrant, AUTO BRK, the flaps and the LDG GEAR
//   lights), then the thrust quadrant, the speedbrake, the flaps over the
//   gear, and the EFIS knobs one over the other beside the PFD; the rudder
//   at its foot;
// - the right console: the stick's panel (or the tilt control), the rest of
//   the width, about as tall as it is wide, the TILT/STICK button over it;
//   in the UNRELIABLE SPEED drill the standby instrument at its head (the
//   drill flies in cloud, where the view is white).
// Pure: tested in components/__tests__/padLandscape.test.ts.
import { GS_CAP, gsScale, STRIP_PAD, stripHeight } from "./fcu/glareshield";
import { efisLayout, efisSize, type EfisKnobs } from "./nd/efisLayout";

export const PAD_LAND = {
  view: 0.4, // the windshield in view under the bar over the FCU, of the height, at least
  fcu: 0.16, // the FCU's strip at most, of the height
  thrust: { share: 0.095, min: 96, max: 150 }, // the thrust quadrant, of the safe width
  speedbrake: { share: 0.045, min: 46, max: 64 },
  lever: { share: 0.052, min: 54, max: 76 }, // the flaps' and the gear's column
  efis: { share: 0.03, min: 30, max: 42 }, // the EFIS knobs' diameter
  stick: { share: 0.2, min: 200 }, // the stick's panel at least
  strip: { share: 0.08, min: 60, max: 84 }, // the ECAM strip's height, of the height
  leverGap: 4, // the flaps to the gear
  rudderH: 38,
  rudderMax: 420,
  pad: 4, // inside the consoles, between their parts and round the displays
  gap: 8, // a console to the displays
  rise: 6, // the coaming over the FCU's strip
  isis: { share: 0.62, min: 44 }, // the standby instrument, of the stick's panel's width
} as const;

export type Insets = { top: number; bottom: number; left: number; right: number };
export type Box = { x: number; y: number; w: number; h: number };

export type PadLandscape = {
  side: number; // the PFD's and the ND's side
  x0: number; // the displays' left
  y0: number; // and top
  fcu: { s: number; y: number; h: number }; // the FCU's scale, its strip's top and height
  coaming: Box;
  left: {
    plate: Box; // from the screen's left edge to its foot
    strip: Box;
    thrust: Box;
    speedbrake: Box;
    flaps: Box;
    gear: Box;
    efis: Box & { d: number };
    rudder: Box;
  };
  right: {
    plate: Box; // to the screen's right edge and foot
    tilt: Box; // the TILT/STICK button, or with tilt on the whole panel
    stick: Box; // under it
    isis: Box | null;
  };
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function padLandscape(o: {
  width: number;
  height: number;
  insets: Insets;
  barH: number;
  crown: number; // the PFD's top under the FCU's strip, of its side (PFD_SILL.crown)
  tiltH: number; // the TILT/STICK button's height
  knobs: EfisKnobs; // the ND's EFIS knobs
  // The levers' heights for a width, their captions included.
  levers: { speedbrake: (w: number) => number; flaps: (w: number) => number; gear: (w: number) => number };
  isis: boolean; // the UNRELIABLE SPEED drill's standby instrument
}): PadLandscape {
  const L = PAD_LAND;
  const { insets, height, pad } = { ...o, pad: L.pad };
  const W = Math.max(0, o.width - insets.left - insets.right);
  const crown = o.crown / 1000;
  // The consoles' parts keep out of the home indicator's strip; the
  // displays, which take no touches, run down to the screen's foot.
  const foot = height - insets.bottom;
  const dispFoot = height - pad;

  // The left console's columns, as wide as their shares of the width.
  const thrW = Math.round(clamp(W * L.thrust.share, L.thrust.min, L.thrust.max));
  const sbW = Math.round(clamp(W * L.speedbrake.share, L.speedbrake.min, L.speedbrake.max));
  const lvW = Math.round(clamp(W * L.lever.share, L.lever.min, L.lever.max));
  const d0 = Math.round(clamp(W * L.efis.share, L.efis.min, L.efis.max));
  const efisNat = efisSize(d0, o.knobs, true);
  const efW = Math.ceil(efisNat.width);
  const leftW = thrW + sbW + lvW + efW + 5 * pad;

  // The displays: as wide as the consoles leave them, the stick's panel at
  // its least; no taller than keeps the view's share in view over the FCU.
  const stickMin = Math.round(Math.max(L.stick.min, W * L.stick.share));
  const byWidth = (W - leftW - 2 * L.gap - stickMin - 2 * pad) / 2;
  const gsPadH = STRIP_PAD.top + STRIP_PAD.bottom;
  const s0 = gsScale("all", Infinity, height * L.fcu - gsPadH, GS_CAP.tablet);
  const viewTop = insets.top + o.barH;
  const byHeight = (dispFoot - viewTop - height * L.view - stripHeight(s0) - L.rise) / (1 - crown);
  const side = Math.max(0, Math.floor(Math.min(byWidth, byHeight)));
  const x0 = insets.left + leftW + L.gap;
  const y0 = dispFoot - side;

  // The FCU no wider than the coaming, which is as wide as the displays.
  const s = gsScale("all", 2 * side, height * L.fcu - gsPadH, GS_CAP.tablet);
  const fcuH = stripHeight(s);
  const fcuY = Math.round(y0 + crown * side) - fcuH;
  // The coaming and the instrument panel under it reach the consoles.
  const coaming = { x: x0 - L.gap, y: fcuY - L.rise, w: 2 * side + 2 * L.gap, h: fcuH + L.rise };

  // The left console, from its foot up: the rudder, the levers' row at the
  // flaps over the gear's height (or the speedbrake's, or the knobs'), the
  // ECAM strip; no higher than the coaming, the levers smaller to keep it so.
  const stripH = Math.round(clamp(height * L.strip.share, L.strip.min, L.strip.max));
  const flapsNat = o.levers.flaps(lvW);
  const gearNat = o.levers.gear(lvW);
  const sbNat = o.levers.speedbrake(sbW);
  const rowNat = Math.ceil(Math.max(flapsNat + L.leverGap + gearNat, sbNat, efisNat.height));
  const rowMax = Math.max(0, foot - coaming.y - stripH - L.rudderH - 5 * pad);
  const rowH = Math.min(rowNat, rowMax);
  const pairK = Math.min(1, (rowH - L.leverGap) / (flapsNat + gearNat));
  const leftTop = foot - (rowH + stripH + L.rudderH + 5 * pad);
  const lx = insets.left + pad;
  const rowY = leftTop + 2 * pad + stripH;
  const flapsH = Math.floor(flapsNat * pairK);
  const gearH = Math.floor(gearNat * pairK);
  const efX = lx + thrW + sbW + lvW + 3 * pad;
  const left = {
    plate: { x: 0, y: leftTop, w: x0 - L.gap, h: height - leftTop },
    strip: { x: lx, y: leftTop + pad, w: leftW - 2 * pad, h: stripH },
    thrust: { x: lx, y: rowY, w: thrW, h: rowH },
    speedbrake: { x: lx + thrW + pad, y: rowY, w: sbW, h: Math.floor(Math.min(rowH, sbNat)) },
    flaps: { x: lx + thrW + sbW + 2 * pad, y: rowY, w: lvW, h: flapsH },
    gear: { x: lx + thrW + sbW + 2 * pad, y: rowY + flapsH + L.leverGap, w: lvW, h: gearH },
    efis: { x: efX, y: rowY, w: efW, h: rowH, d: efisLayout(efW, rowH, o.knobs, true).d },
    rudder: (() => {
      const w = Math.min(L.rudderMax, leftW - 2 * pad);
      return { x: Math.round(insets.left + (leftW - w) / 2), y: foot - pad - L.rudderH, w, h: L.rudderH };
    })(),
  };

  // The right console: the rest of the width; its panel about as tall as
  // wide under the TILT/STICK button, the standby instrument over them in
  // the drill; no higher than the coaming, the stick's panel shorter.
  const rx = x0 + 2 * side + L.gap;
  const stickW = Math.max(0, o.width - insets.right - rx - 2 * pad);
  const isisW = o.isis ? Math.round(stickW * L.isis.share) : 0;
  const isisShown = isisW >= L.isis.min;
  const over = 3 * pad + o.tiltH + (isisShown ? isisW + pad : 0);
  const stickH = Math.max(0, Math.min(stickW, foot - coaming.y - over));
  const rightTop = foot - over - stickH;
  const tiltY = rightTop + pad + (isisShown ? isisW + pad : 0);
  const right = {
    plate: { x: rx, y: rightTop, w: o.width - rx, h: height - rightTop },
    tilt: { x: rx + pad, y: tiltY, w: stickW, h: o.tiltH },
    stick: { x: rx + pad, y: tiltY + o.tiltH + pad, w: stickW, h: stickH },
    isis: isisShown ? { x: Math.round(rx + pad + (stickW - isisW) / 2), y: rightTop + pad, w: isisW, h: isisW } : null,
  };

  return { side, x0, y0, fcu: { s, y: fcuY, h: fcuH }, coaming, left, right };
}
