// The owner's cockpit recording follows N1 and airspeed on both aircraft.
// On the A320 it sits under four layers per engine, a separate
// airflow loop and independent gear and flap motors.
import { groundSpeed, verticalSpeed } from "@/sim/aircraft/kinematics";
import type { AircraftProfile } from "@/sim/aircraft/profile";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "@/sim/aircraft/state";
import { stallBuffet } from "@/sim/failures/stall";
import { MS_TO_FPM, MS_TO_KT } from "@/sim/units";
import { tasToCas } from "@/sim/world/atmosphere";

const COMMON_LOOPS = ["engine", "buffet", "runway", "reverse"] as const;
export const CFM = ["idle", "approach", "climb", "takeoff"] as const;
export const CFM_RIGHT = ["idleRight", "approachRight", "climbRight", "takeoffRight"] as const;
export const A320_LOOPS = [...COMMON_LOOPS, ...CFM, ...CFM_RIGHT, "wind", "gear", "flaps"] as const;
export const A350_LOOPS = [...COMMON_LOOPS, "hydraulic"] as const;
export const LOOP_NAMES = [...A320_LOOPS, "hydraulic"] as const;
export type LoopName = (typeof LOOP_NAMES)[number];
export type Mix = Record<LoopName, { gain: number; rate: number }>;

const ENGINE_REF_N1 = 0.53; // the recording's N1
const ENGINE_PITCH = 0.1; // rate change per unit of N1: ±5 % idle to TOGA
const RUNWAY_REF_MS = 60; // the runway loop's ground speed: 5 light thumps a second

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Only adjacent bands overlap. Equal-power fades keep the level steady
// between recordings. Playback follows the actual spool, not lever steps.
const REF_N1 = [0.25, 0.53, 0.78, 0.98];
// Measured fan tones in the four FL2070 recordings. Match pitch where
// adjacent layers overlap so the fan keeps rising through each crossfade.
const FAN_HZ = [94.8, 191.7, 256.9, 273.2];
function fan(n1: number, i: number, idle: number) {
  const ref = REF_N1[i];
  const j = n1 < ref ? i - 1 : i + 1;
  const neighbour = REF_N1[j];
  const distance = neighbour === undefined ? 0 : (n1 - ref) / (neighbour - ref);
  const rate = neighbour === undefined
    ? 1 + (n1 - ref)
    : (FAN_HZ[j] / FAN_HZ[i]) ** distance;
  const power = clamp((n1 - idle) / (1 - idle), 0, 1);
  const level = (0.28 + 0.37 * power) * (0.65 + 0.42 * power) * clamp(n1 / idle, 0, 1);
  return {
    gain: distance >= 1 ? 0 : level * Math.cos(distance * Math.PI / 2),
    rate: clamp(rate, 0.65, 1.5),
  };
}

export function mixFor(p: AircraftProfile, s: AircraftState, failed?: { side: "L" | "R"; n1: number }): Mix {
  const a320 = p === A320CEO_CFM56;
  if (s.crashed) {
    return Object.fromEntries(LOOP_NAMES.map((n) => [n, { gain: 0, rate: 1 }])) as Mix;
  }
  const left = failed?.side === "L" ? failed.n1 : s.n1;
  const right = failed?.side === "R" ? failed.n1 : s.n1;
  const n1 = (left + right) / 2;
  const power = clamp((n1 - p.n1Idle) / (1 - p.n1Idle), 0, 1);
  const q = clamp((tasToCas(s.vTAS, -s.z) * MS_TO_KT) / 250, 0, 1.4); // airspeed over 250 kt
  const q2 = q * q; // ~ dynamic pressure
  const drag = 0.5 * s.gearPos + 0.8 * s.speedbrakePos + 0.6 * s.groundSpoilerPos;
  const flaps = Math.abs(s.confPos - s.confTarget) > 1e-3;
  const gear = s.gearPos > 0 && s.gearPos < 1;
  const roll = s.onGround ? groundSpeed(s) : 0;
  // The airframe's buffet past the stall warning's α (alternate law).
  const stall = stallBuffet(p, s);
  const engine = 0.28 + 0.37 * power;
  const air = 1.05 * Math.min(q2, 1.2);
  const band = (rpm: number, i: number) => a320 ? fan(rpm, i, p.n1Idle) : { gain: 0, rate: 1 };
  return {
    idle: band(left, 0),
    approach: band(left, 1),
    climb: band(left, 2),
    takeoff: band(left, 3),
    idleRight: band(right, 0),
    approachRight: band(right, 1),
    climbRight: band(right, 2),
    takeoffRight: band(right, 3),
    wind: { gain: a320 ? 0.6 * air : 0, rate: 0.78 + 0.32 * q },
    engine: {
      gain: (a320 ? 0.78 : 1) * Math.hypot(engine, air),
      rate: 1 + ENGINE_PITCH * (n1 - ENGINE_REF_N1),
    },
    buffet: { gain: Math.max(clamp(1.8 * drag * q2, 0, 1), stall), rate: stall > 0 ? 0.6 + 0.3 * stall : 0.8 + 0.4 * q },
    runway: { gain: 0.7 * clamp(roll / 30, 0, 1), rate: clamp(roll / RUNWAY_REF_MS, 0.2, 1.5) },
    reverse: { gain: 1.4 * s.reverser * (0.2 + 0.8 * power), rate: 0.8 + 0.4 * power },
    hydraulic: { gain: !a320 && (flaps || gear) ? 0.25 : 0, rate: 1 },
    gear: { gain: a320 && gear ? 0.46 : 0, rate: s.gearDown ? 1 : 0.93 },
    flaps: { gain: a320 && flaps ? 0.29 : 0, rate: s.confPos < s.confTarget ? 1 : 1.06 },
  };
}

export type SoundEvents = {
  touchdown?: number; // loudness 0..1, from the sink rate
  noseGear?: number; // the nose wheel coming down after it, loudness 0..1
  damage?: boolean; // engine damage uses the original heavy thump
  click?: boolean; // a lever or detent, once per selection
  gearLock?: boolean; // gear up and locked, or down and locked
};

export function soundEvents(prev: AircraftState, s: AircraftState): SoundEvents {
  const e: SoundEvents = {};
  const selected = prev.flapsLever !== s.flapsLever || prev.gearDown !== s.gearDown ||
    prev.spoilersArmed !== s.spoilersArmed || prev.autobrakeSel !== s.autobrakeSel;
  if (selected && !s.crashed) e.click = true;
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
