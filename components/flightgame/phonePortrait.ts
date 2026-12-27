// A phone in portrait: how the height is shared (FlightGameScreen.tsx lays
// it out). From the top: the windshield, from the screen's top edge under
// the status bar's place and the game's bar; the glareshield with the whole
// FCU; the displays' row, the PFD or the ND between the ECAM strip's two
// columns; the pedestal's three modules.
//
// The rudder (27 Dec 2026, the user, from a sketch on a screenshot: "By
// moving the rudder somewhere else, for example on top of the control
// levers and the thrust levers ... all the other components would be able
// to be placed more towards the bottom, leaving more vertical area for the
// user to see the windshield"): it had a row of its own at the foot of the
// screen, over the home indicator's inset. Now it is a strip at the foot of
// the display, between the two columns, over the thrust levers, the flaps
// and the speedbrake, the PFD and the ND shorter by most of it; the
// pedestal comes down to PORTRAIT.reserve from the screen's edge, and the
// windshield has the height all that leaves: a third more of it in view on
// an iPhone 15 Pro.
// Pure: tested in components/__tests__/phonePortrait.test.ts.
import { GS_CAP, GS_MAX_SHARE, gsScale, STRIP_PAD, stripHeight } from "./fcu/glareshield";

export const PORTRAIT = {
  // The Figma redesign's shares of the cockpit's height: the PFD's top part
  // and, with the ECAM strip's former band under it, the displays' foot; the
  // windshield takes `window` of the PFD's part (7 Nov 2026).
  pfd: 0.515,
  displays: 0.59,
  window: 0.2,
  // The windshield's extra height, of the whole (18 Nov 2026, the user,
  // from a screenshot): the cockpit is shorter by it.
  viewGain: 0.05,
  // Under the coaming, over the displays, so the PFD's bezel shows whole.
  panelGap: 10,
  // The rudder's own row until 27 Dec 2026, now the windshield's but for
  // `displayRoom`, which the displays keep; the strip it is in now.
  rudderRow: 50,
  displayRoom: 6,
  rudderH: 40,
  // What stays clear under the pedestal, of the home indicator's inset: the
  // modules' corners then clear the screen's rounded ones.
  reserve: 22,
  // The ECAM strip's columns either side of the display: their width at
  // least, and the room they take from the PFD's side margin besides it.
  sideW: 62,
  sideInset: 2,
  // The FCU keeps this clear of the screen's sides.
  gsSide: 12,
} as const;

export type PhonePortrait = {
  reserve: number; // clear under the pedestal
  viewH: number; // the windshield's room over the glareshield, from the screen's top
  gsS: number; // the FCU's scale (points a design unit)
  gsH: number; // and its strip's height
  sideW: number; // each of the ECAM strip's columns
  displayW: number; // the PFD or the ND
  displayH: number;
  rudderH: number; // the rudder's strip under it
  rowH: number; // the displays' row, the columns' height: the two
  pedH: number; // the pedestal
};

export function phonePortrait(o: {
  width: number; // between the safe area's sides
  height: number; // the screen's
  top: number; // the safe area's insets
  bottom: number;
  barH: number; // the game's bar, over the windshield's sky
  // The system's buttons lie in the bottom inset (Android): all of it is
  // kept clear.
  keepBottom?: boolean;
}): PhonePortrait {
  const P = PORTRAIT;
  const reserve = o.keepBottom ? o.bottom : Math.min(o.bottom, P.reserve);
  // The safe area's height less the bar, then the cockpit's.
  const H = Math.max(0, o.height - o.top - o.bottom - o.barH);
  const gain = Math.round(H * P.viewGain);
  const cockpitH = H - gain;
  const pfdPart = Math.round(cockpitH * P.pfd);
  const window = Math.round(pfdPart * P.window);
  const displaysFoot = Math.round(cockpitH * P.displays);
  const gsS = gsScale("all", o.width - 2 * P.gsSide, H * GS_MAX_SHARE.portrait - STRIP_PAD.top - STRIP_PAD.bottom, GS_CAP.phone);
  const gsH = stripHeight(gsS);
  const pedH = cockpitH - displaysFoot - gsH - P.panelGap - P.rudderRow;
  const rowH = displaysFoot - window + P.displayRoom;
  const displayH = rowH - P.rudderH;
  // The columns are wider where the display is narrower than the room.
  const sideW = Math.max(P.sideW, Math.floor((o.width - displayH) / 2) + P.sideInset);
  return {
    reserve,
    viewH: o.height - reserve - pedH - rowH - P.panelGap - gsH,
    gsS,
    gsH,
    sideW,
    displayW: o.width - 2 * sideW,
    displayH,
    rudderH: P.rudderH,
    rowH,
    pedH,
  };
}
