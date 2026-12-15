// The flight game's continuous sound: how loud and how fast each loop plays
// for the flight state, and the moments that sound once (touchdown, gear
// locks). A loop's rate scales its pitch. The engine is the user's A320
// recording (since 7 Dec 2026 the CFM's low hum, before it the cabin's
// rumble; scripts/sound/engine.py), taken as approach thrust (N1 about 53 %): its pitch moves only a
// few per cent with N1 and its level a few dB, as heard in the cabin. It
// follows the simulated N1, which spools a few seconds behind the levers
// (sim/aircraft/engines.ts), so the engines wind up and down with that lag.
// Since 15 Dec 2026 (the user: on the phone's speaker it sounded like wind)
// the engine carries overtones a phone's speaker can play, and it is louder
// and the airflow quieter: on final, on a phone's speaker, the engine is
// heard over the wind, which still grows with the speed. The same evening
// (the user: "a lower pitch sound") engine.py plays it a quarter lower.
import { groundSpeed, verticalSpeed } from "@/sim/aircraft/kinematics";
import type { AircraftProfile } from "@/sim/aircraft/profile";
import type { AircraftState } from "@/sim/aircraft/state";
import { stallBuffet } from "@/sim/failures/stall";
import { MS_TO_FPM, MS_TO_KT } from "@/sim/units";
import { tasToCas } from "@/sim/world/atmosphere";

export const LOOP_NAMES = ["engine", "wind", "buffet", "runway", "reverse", "hydraulic"] as const;
export type LoopName = (typeof LOOP_NAMES)[number];
export type Mix = Record<LoopName, { gain: number; rate: number }>;

const ENGINE_REF_N1 = 0.53; // the recording's N1
const ENGINE_PITCH = 0.1; // rate change per unit of N1: ±5 % idle to TOGA
const RUNWAY_REF_MS = 60; // the runway loop's ground speed: 5 light thumps a second

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function mixFor(p: AircraftProfile, s: AircraftState): Mix {
  if (s.crashed) {
    return Object.fromEntries(LOOP_NAMES.map((n) => [n, { gain: 0, rate: 1 }])) as Mix;
  }
  const power = clamp((s.n1 - p.n1Idle) / (1 - p.n1Idle), 0, 1);
  const q = clamp((tasToCas(s.vTAS, -s.z) * MS_TO_KT) / 250, 0, 1.4); // airspeed over 250 kt
  const q2 = q * q; // ~ dynamic pressure
  const drag = 0.5 * s.gearPos + 0.8 * s.speedbrakePos + 0.6 * s.groundSpoilerPos;
  const moving = Math.abs(s.confPos - s.confTarget) > 1e-3 || (s.gearPos > 0 && s.gearPos < 1);
  const roll = s.onGround ? groundSpeed(s) : 0;
  // The airframe's buffet past the stall warning's α (alternate law).
  const stall = stallBuffet(p, s);
  return {
    engine: { gain: 0.3 + 0.4 * power, rate: 1 + ENGINE_PITCH * (s.n1 - ENGINE_REF_N1) },
    wind: { gain: 0.45 * Math.min(q2, 1.2), rate: 0.8 + 0.3 * q },
    buffet: { gain: Math.max(clamp(1.8 * drag * q2, 0, 1), stall), rate: stall > 0 ? 0.6 + 0.3 * stall : 0.8 + 0.4 * q },
    runway: { gain: 0.7 * clamp(roll / 30, 0, 1), rate: clamp(roll / RUNWAY_REF_MS, 0.2, 1.5) },
    reverse: { gain: 1.4 * s.reverser * (0.2 + 0.8 * power), rate: 0.8 + 0.4 * power },
    hydraulic: { gain: moving ? 0.25 : 0, rate: 1 },
  };
}

export type SoundEvents = {
  touchdown?: number; // loudness 0..1, from the sink rate
  noseGear?: number; // the nose wheel coming down after it, loudness 0..1
  gearLock?: boolean; // gear up and locked, or down and locked
};

export function soundEvents(prev: AircraftState, s: AircraftState): SoundEvents {
  const e: SoundEvents = {};
  if (!prev.onGround && !prev.crashed && (s.onGround || s.crashed)) {
    // The main wheels' sink rate where the gear is modelled.
    const sinkFpm = s.gear ? s.gear.sinkFpm : -verticalSpeed(prev) * MS_TO_FPM;
    e.touchdown = s.crashed ? 1 : clamp(0.3 + sinkFpm / 500, 0.3, 1);
  } else if (s.onGround && s.landed && prev.gear && s.gear && !prev.gear.noseDown && s.gear.noseDown) {
    e.noseGear = 0.25;
  }
  if ((prev.gearPos < 1 && s.gearPos >= 1) || (prev.gearPos > 0 && s.gearPos <= 0)) e.gearLock = true;
  return e;
}
