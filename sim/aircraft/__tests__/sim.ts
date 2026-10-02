// Scenario helpers for the physics regression tests. They drive the real
// `step()` at the game's fixed 60 Hz timestep with scripted pilot inputs.
import { M_TO_FT, MS_TO_FPM, MS_TO_KT, R2D } from "../../units";
import { tasToCas } from "../../world/atmosphere";
import { SEA_LEVEL, step, type Env, type Inputs } from "../integrator";
import type { AircraftProfile } from "../profile";
import type { AircraftState } from "../state";

export const DT = 1 / 60;

export type Sample = { t: number; s: AircraftState; i: Inputs };
export type Pilot = (t: number, s: AircraftState) => Inputs;

export function fly(
  p: AircraftProfile,
  s0: AircraftState,
  pilot: Pilot,
  seconds: number,
  env: Env = SEA_LEVEL
): Sample[] {
  const out: Sample[] = [];
  let s = s0;
  const n = Math.round(seconds / DT);
  for (let k = 0; k < n; k++) {
    const t = k * DT;
    const i = pilot(t, s);
    out.push({ t, s, i });
    s = step(p, s, i, DT, env);
  }
  out.push({ t: n * DT, s, i: pilot(n * DT, s) });
  return out;
}

export const hands =
  (thrust: number, stickX = 0, stickY = 0): Pilot =>
  () => ({ stickX, stickY, thrust });

// Holds a target CAS with the stick (speed-on-elevator), as a pilot would in
// a climb at a fixed thrust setting.
export function speedOnElevator(targetKt: number, thrust: number): Pilot {
  let prevV: number | null = null;
  return (_t, s) => {
    const v = casKt(s);
    const vDot = prevV == null ? 0 : (v - prevV) / DT;
    prevV = v;
    const errMs = (v - targetKt) / MS_TO_KT;
    const vDotMs = vDot / MS_TO_KT;
    const stickY = Math.max(-1, Math.min(1, 0.08 * errMs + 0.43 * vDotMs));
    return { stickX: 0, stickY, thrust };
  };
}

export const casKt = (s: AircraftState) =>
  tasToCas(s.vTAS, -s.z) * MS_TO_KT;
export const altFt = (s: AircraftState) => -s.z * M_TO_FT;
export const vsFpm = (s: AircraftState) =>
  s.vTAS * Math.sin(s.gamma) * MS_TO_FPM;
export const deg = (rad: number) => rad * R2D;
// Aircraft pitch attitude as flown (θ = γ + α), not the display value.
export const pitchDeg = (s: AircraftState) => deg(s.gamma + s.alpha);

export const at = (trace: Sample[], t: number) =>
  trace[Math.min(trace.length - 1, Math.max(0, Math.round(t / DT)))];

export const window = (trace: Sample[], from: number, to: number) =>
  trace.filter((p) => p.t >= from && p.t <= to);

export const maxOf = (trace: Sample[], f: (p: Sample) => number) =>
  trace.reduce((m, p) => Math.max(m, f(p)), -Infinity);

export const minOf = (trace: Sample[], f: (p: Sample) => number) =>
  trace.reduce((m, p) => Math.min(m, f(p)), Infinity);

export const meanOf = (trace: Sample[], f: (p: Sample) => number) =>
  trace.reduce((sum, p) => sum + f(p), 0) / trace.length;
