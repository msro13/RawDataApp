// The controls at the 3D cockpit's foot (FlightGameScreen's `looking`):
// the thrust levers for the left thumb, the rudder knob, and the stick for
// the right. Pure, tested in components/__tests__/cockpitFoot.test.ts.
//
// 23 Dec 2026, the user, on a screenshot of the portrait view: the levers
// as wide as the rectangle they drew (THRUST_SHARE of the width; 84 pt
// before), the knob between them and the stick. The stick's panel gives up
// what that takes on a narrow phone, down to STICK_MIN, its full travel.
export const FOOT_GAP = 12; // from the screen's sides and foot
const MIN_H = 150;
const MAX_H = 260;
const THRUST_SHARE = 0.386;
const THRUST_MIN = 84;
const THRUST_MAX = 190; // the rectangle's own width
export const STICK_MIN = 152; // the stick's 64 pt of travel at 0.85 of the half width
const STICK_MAX = 210;
export const KNOB_COL = 64; // the knob's panel and the space beside it
// Landscape: the displays float between the thumbs, so the levers widen
// less and the knob sits over them, clear of the displays.
const LAND_THRUST_SHARE = 0.14;
const LAND_THRUST_MAX = 120;

export type CockpitFoot = {
  h: number; // the levers' and the stick's
  thrustW: number;
  stickW: number;
  knobOver: boolean; // over the levers, not beside them
};

// `w` and `h`: the window inside its insets.
export function cockpitFoot(w: number, h: number, landscape: boolean): CockpitFoot {
  const height = Math.round(Math.max(MIN_H, Math.min(MAX_H, h * (landscape ? 0.5 : 0.28))));
  const stickMost = Math.min(STICK_MAX, w * 0.45);
  if (landscape) {
    return {
      h: height,
      thrustW: Math.round(Math.max(THRUST_MIN, Math.min(LAND_THRUST_MAX, w * LAND_THRUST_SHARE))),
      stickW: Math.round(Math.min(stickMost, Math.max(STICK_MIN, w * 0.24))),
      knobOver: true,
    };
  }
  const room = w - 2 * FOOT_GAP - KNOB_COL;
  const wanted = Math.min(THRUST_MAX, w * THRUST_SHARE);
  const stickW = Math.floor(Math.min(stickMost, Math.max(STICK_MIN, room - wanted)));
  return { h: height, thrustW: Math.floor(Math.max(THRUST_MIN, Math.min(wanted, room - stickW))), stickW, knobOver: false };
}
