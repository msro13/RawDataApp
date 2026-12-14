// A phone in landscape (decided 14 Dec 2026, the user, on a screenshot of
// sketch 1's layout: "barely usable ... giving priority to the size of the
// primary flight display and the navigation display ... spreading the
// controls in a smart way, thinking of the reachability and comfort of
// use"). The PFD and the ND come first, side by side, as large as the
// screen lets them be; the rest fits round them:
// - the windshield across the top, PHONE_LAND.view of the height at least
//   in view under the game's bar over the displays, more over the sides;
// - on the glareshield the FCU's band (fcu/glareshield.ts, BAND): its
//   windows, which turn, push and pull the knobs, its grip bringing the
//   whole panel closer;
// - the ECAM strip under the displays, nothing under it;
// - the left thumb's corner: the thrust quadrant and the speedbrake, the
//   rudder under them (from the thrust levers at idle or in reverse to the
//   pedals, the flare's decrab and the roll out, is a short move);
// - the right thumb's: the stick's panel (or the tilt control) in the
//   corner, as wide as what the displays leave, the gear over the flaps in
//   one column beside it, toward the displays;
// - in the UNRELIABLE SPEED drill the standby instrument right of the ND.
// Pure: tested in components/__tests__/phoneLandscape.test.ts.
import { bandHeight, BAND, partWidth } from "./fcu/glareshield";

export const PHONE_LAND = {
  view: 0.12, // the windshield in view under the bar over the displays, of the height
  thrust: { share: 0.115, min: 80, max: 120 }, // the thrust quadrant, of the safe width
  lever: { share: 0.08, min: 54, max: 76 }, // the speedbrake's and the gear and flaps' column
  stick: { min: 124, max: 230 }, // the stick's panel
  strip: { share: 0.125, min: 44, max: 56 }, // the ECAM strip's height, of the height
  // Where the height runs short the PFD's foot goes under the ECAM strip,
  // down to this share of it shown (its heading scale moves up into view,
  // as in portrait: PFD's layoutHeight).
  shownMin: 0.873,
  rudderH: 38,
  pad: 4,
  bandOver: 30, // the band reaching past the displays' outer edges, over the levers' tops
  isis: { share: 0.5, max: 0.62, min: 44 },
} as const;

export type Insets = { top: number; bottom: number; left: number; right: number };

export type PhoneLandscape = {
  side: number; // the PFD's and the ND's width, and the PFD's laid-out height
  shownH: number; // their height on the screen
  x0: number; // the displays' left
  y0: number; // and top
  stripH: number; // the ECAM strip under them
  bandS: number; // the FCU band's scale
  bandH: number; // and its strip's height
  ct: number; // the controls' top: the band's foot
  ch: number; // from there to the foot of the safe area
  left: { x: number; thrW: number; leverW: number; h: number }; // the thrust quadrant and the speedbrake
  rudder: { x: number; y: number; w: number };
  right: { x: number; leverW: number; stickW: number; h: number }; // the gear and flaps, the stick
  isis: { x: number; y: number; w: number } | null;
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// The band's scale over a row of displays this wide.
export const bandScale = (rowW: number) =>
  Math.max(0, Math.min(BAND.cap, (rowW + 2 * PHONE_LAND.bandOver) / partWidth("all")));

export function phoneLandscape(o: {
  width: number;
  height: number;
  insets: Insets;
  barH: number;
  crown: number; // the PFD's top under the glareshield's edge, of its side
  isis: boolean; // the UNRELIABLE SPEED drill's standby instrument
}): PhoneLandscape {
  const L = PHONE_LAND;
  const { insets, crown } = o;
  const pad = L.pad;
  const W = Math.max(0, o.width - insets.left - insets.right);
  const bottom = o.height - insets.bottom;
  const thrW = Math.round(clamp(W * L.thrust.share, L.thrust.min, L.thrust.max));
  const leverW = Math.round(clamp(W * L.lever.share, L.lever.min, L.lever.max));
  const leftW = thrW + leverW + 3 * pad;
  const rightFixed = leverW + 3 * pad;
  const stripH = Math.round(clamp(o.height * L.strip.share, L.strip.min, L.strip.max));
  const viewTop = insets.top + o.barH + Math.round(o.height * L.view);
  // As wide as the columns leave room for, the stick's panel at its least
  // (the standby instrument taking its share of a side and a gap)...
  const isisShare = o.isis ? L.isis.share : 0;
  const midMax = W - leftW - rightFixed - L.stick.min;
  const byWidth = (midMax - (o.isis ? pad : 0)) / (2 + isisShare);
  // ...and as tall as the height allows: the band's strip (taken at the
  // widest row, so never taller than it will be) and the strip under the
  // displays, at least shownMin of the PFD shown.
  const bandH0 = bandHeight(bandScale(2 * byWidth));
  const byHeight = (bottom - stripH - bandH0 - viewTop) / (L.shownMin - crown / 1000);
  const side = Math.max(0, Math.floor(Math.min(byWidth, byHeight)));
  const bandS = bandScale(2 * side);
  const bandH = bandHeight(bandS);
  // All of the PFD where the height allows, the displays at the foot.
  const crownPt = (crown * side) / 1000;
  const shownH = Math.max(0, Math.floor(Math.min(side, bottom - stripH - viewTop - bandH + crownPt)));
  const y0 = bottom - stripH - shownH;
  const ct = Math.round(y0 + crownPt);
  const ch = Math.max(0, bottom - ct);
  // The stick's panel takes the width the displays leave, up to its most;
  // what is left over centres the displays between the columns.
  const rowW = 2 * side;
  const isisFit = o.isis ? Math.floor(Math.min(side * L.isis.max, ch - 2 * pad)) : 0;
  const isisRoom = (w: number) => (w >= L.isis.min ? w + pad : 0);
  const stickW = Math.round(clamp(W - leftW - rightFixed - rowW - isisRoom(isisFit), L.stick.min, L.stick.max));
  const rightW = rightFixed + stickW;
  const midW = Math.max(0, W - leftW - rightW);
  const isisW = o.isis ? Math.floor(Math.min(isisFit, midW - rowW - pad)) : 0;
  const isisShown = isisW >= L.isis.min;
  const x0 = Math.round(insets.left + leftW + (midW - rowW - (isisShown ? isisW + pad : 0)) / 2);
  const colH = Math.max(0, ch - 2 * pad);
  return {
    side,
    shownH,
    x0,
    y0,
    stripH,
    bandS,
    bandH,
    ct,
    ch,
    left: { x: insets.left + pad, thrW, leverW, h: Math.max(0, colH - L.rudderH - pad) },
    rudder: { x: insets.left + pad, y: bottom - pad - L.rudderH, w: thrW + pad + leverW },
    right: { x: insets.left + W - rightW + pad, leverW, stickW, h: colH },
    isis: isisShown ? { x: x0 + rowW + pad, y: ct + pad, w: isisW } : null,
  };
}
