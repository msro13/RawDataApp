// The PFD's moving parts: the attitude, the scales, the flight path vector,
// the flight director bars and the vertical speed needle. The game sets
// them every frame in a shared value, and they move on the UI thread; the
// rest of the PFD redraws only when what it shows changes. Each scale draws
// its graduations at fixed places on a long strip (around the value it was
// last drawn for) and slides the strip to the live value, so a redraw that
// lands a frame late never shows the strip out of place.
import { Platform, type ViewStyle } from "react-native";
import type { SharedValue } from "react-native-reanimated";

import { NO_RA, NO_EYE, type PfdLive } from "./liveData";
import type { PFDData } from "./PFD";

export { NO_EYE, NO_RA, type PfdLive } from "./liveData";

export type PfdLiveValue = SharedValue<PfdLive>;

export function liveOf(d: PFDData): PfdLive {
  return {
    simSeconds: 0,
    taxiSeconds: 0,
    pitchDeg: d.pitchDeg,
    bankDeg: d.bankDeg,
    headingDeg: d.headingDeg,
    iasKt: d.iasKt,
    stbyKt: d.iasKt,
    altFt: d.altFt,
    vsFpm: d.vsFpm,
    fpaDeg: d.fpaDeg ?? 0,
    driftDeg: d.driftDeg ?? 0,
    fdPitchDeg: d.fdPitchDeg ?? 0,
    fdBankDeg: d.fdBankDeg ?? 0,
    fpdFpaDeg: d.fpdFpaDeg ?? 0,
    fpdBankDeg: d.fpdBankDeg ?? 0,
    fdYaw: d.fdYaw ?? 0,
    slipDeg: 0,
    northM: 0,
    eastM: 0,
    raFt: d.raFt ?? NO_RA,
    eyeFt: NO_EYE,
  };
}

// deg, plus or minus whole turns, to within half a turn of `near`. A
// worklet: the heading scales call it from their animated styles, on the
// UI thread on a phone (npm run test:app checks that worklets call only
// worklets; without it TestFlight build 1.5.0 (5) crashed as the PFD opened).
export function unwrapDeg(deg: number, near: number): number {
  "worklet";
  return near + ((((deg - near) % 360) + 540) % 360) - 180;
}

// Between a and b, t from 0 to 1 (the heading unwrapped, so through north
// too).
export function lerpLive(a: PfdLive, b: PfdLive, t: number): PfdLive {
  const out = {} as PfdLive;
  for (const key of Object.keys(b) as (keyof PfdLive)[]) out[key] = a[key] + (b[key] - a[key]) * t;
  return out;
}

// v rounded to a multiple of step: where a strip is drawn around, so it is
// redrawn only when the value moves on by a step.
export const snap = (v: number, step: number) => Math.round(v / step) * step;

// On the web, each part that moves every frame gets its own compositing
// layer, so moving it repaints nothing: Safari otherwise repaints the
// strip under it (graduations and their text) on every frame.
export const MOVING = (Platform.OS === "web" ? { willChange: "transform" } : {}) as ViewStyle;
