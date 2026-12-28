// Flying by tilting the phone (decided 16 Nov 2026, the user: in landscape
// the phone is the control wheel; rotating to landscape turns it on, a
// TILT/STICK button goes back to the on-screen sidestick; neutral is how
// the phone is held at GO, and a centre button takes it again). Turned like
// a steering wheel, it rolls; its top edge tipped away pushes the nose
// down, toward you pulls it up.
//
// From the accelerometer's reading with gravity, in the device's own axes:
// x to the right of the portrait screen, y to its top, z out of it. Its
// sign is the platform's: the web (W3C) and Android give the up vector,
// Expo on iOS the down one (CoreMotion's gravity × +g). Neutral fixes the
// screen's axes as held: "up" the reading's direction across the screen
// (snapped to the long or the short side, as the window is landscape or
// portrait), "right" a quarter turn from it. The roll is the reading's
// angle across the screen from up, the same either sign; the pitch its
// angle out of the screen, which the sign turns round (17 Nov 2026, the
// user on TestFlight 1.7.0 (16): the pitch was the wrong way. The sign had
// been guessed from the reading at neutral, right only with the phone held
// well tilted back). Pure: tested in components/__tests__/tilt.test.ts.
import type { SidestickValue } from "./Sidestick";

export type Vec3 = { x: number; y: number; z: number };

export type TiltNeutral = {
  ux: number; // the screen's up, in the device's x-y plane (unit)
  uy: number;
  zSign: GravitySign; // the reading's sign: the up vector's z is out of the screen
  rollDeg: number; // at neutral
  pitchDeg: number;
};

export type TiltTuning = {
  rollFullDeg: number; // the phone turned this far: full roll
  pitchFullDeg: number; // tipped this far: full pitch
  deadDeg: number; // no input within this much of neutral
};

// Estimates for a phone held in both hands; the setup's stick sensitivity
// scales them (Normal as they are, Low 1.5 times, as for the sidestick's
// thumb travel).
export const TILT: TiltTuning = { rollFullDeg: 32, pitchFullDeg: 22, deadDeg: 1.5 };
// The reading followed with this time constant: the hands' tremor out.
export const TILT_SMOOTH_S = 0.08;

const R2D = 180 / Math.PI;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

function angles(a: Vec3, n: Pick<TiltNeutral, "ux" | "uy" | "zSign">) {
  const up = a.x * n.ux + a.y * n.uy;
  // Right: the up direction a quarter turn clockwise on the screen.
  const right = a.x * n.uy - a.y * n.ux;
  // Turned clockwise, the reading leans to the screen's left of up.
  const rollDeg = Math.atan2(-right, up) * R2D;
  const pitchDeg = Math.atan2(n.zSign * a.z, Math.hypot(up, right)) * R2D;
  return { rollDeg, pitchDeg };
}

// The reading's sign: +1 the up vector, −1 the down vector.
export type GravitySign = 1 | -1;

// Neutral, from the reading as the phone is held now. The window's shape
// says which side of the phone is the screen's top: across a landscape
// window it is a long side (the device's x axis), across a portrait one
// the short (its y axis).
export function tiltNeutral(a: Vec3, landscape: boolean, sign: GravitySign = 1): TiltNeutral {
  const ux = landscape ? (a.x >= 0 ? 1 : -1) : 0;
  const uy = landscape ? 0 : a.y >= 0 ? 1 : -1;
  // Out of the screen, the up vector's way.
  const n = { ux, uy, zSign: sign };
  return { ...n, ...angles(a, n) };
}

// The stick from a reading, as the sidestick's: x right roll, y pull.
export function tiltStick(a: Vec3, n: TiltNeutral, t: TiltTuning = TILT, scale = 1): SidestickValue {
  const now = angles(a, n);
  const axis = (deg: number, full: number) => {
    const d = Math.abs(deg) <= t.deadDeg ? 0 : deg - Math.sign(deg) * t.deadDeg;
    return clamp(d / ((full - t.deadDeg) * scale), -1, 1) + 0; // no −0
  };
  return {
    x: axis(wrap180(now.rollDeg - n.rollDeg), t.rollFullDeg),
    // Tipped away (the screen faces up more): push.
    y: 0 - axis(now.pitchDeg - n.pitchDeg, t.pitchFullDeg),
  };
}

// A reading followed smoothly: each new one weighs by the time since the
// last against TILT_SMOOTH_S.
export function smoothReading(prev: Vec3 | null, next: Vec3, dt: number): Vec3 {
  if (!prev || !(dt > 0) || dt > 0.5) return next;
  const k = 1 - Math.exp(-dt / TILT_SMOOTH_S);
  return { x: prev.x + (next.x - prev.x) * k, y: prev.y + (next.y - prev.y) * k, z: prev.z + (next.z - prev.z) * k };
}
