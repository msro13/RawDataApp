// The landing's replay (11 Dec 2026, the user: 10 seconds of the landing,
// seen from outside, from the debrief): the aircraft recorded 30 times a
// second, the last BEFORE_S kept in flight, then AFTER_S more from the first
// touchdown (or a crash), and no further. Its figures are what a 3D model
// needs to stand in the aircraft's place (components/flightgame/replay).
//
// Pure TypeScript: the game screen steps it with the flight model; the
// tests fly it headless.
import { radioHeightOr } from "../aircraft/gear";
import { noseHeading, verticalSpeed } from "../aircraft/kinematics";
import type { AircraftProfile } from "../aircraft/profile";
import type { AircraftState } from "../aircraft/state";
import { MS_TO_FPM, MS_TO_KT, R2D } from "../units";
import { tasToCas } from "../world/atmosphere";
import { groundElevAt, type RunwayILS } from "../world/ils";

export const REPLAY_BEFORE_S = 6; // the flare, from about 60 ft
export const REPLAY_AFTER_S = 4; // the nose down, the spoilers and reversers out
const EVERY_S = 1 / 30;

export type ReplayFrame = {
  t: number; // s from the touchdown (until it: from the start)
  n: number; // m north and east, as the state's x and y
  e: number;
  h: number; // m, the centre of gravity over the ground
  hdg: number; // °, where the nose points
  pitch: number;
  bank: number;
  strut: number; // m, the main gear's compression
  gear: number; // 0 up … 1 down
  conf: number; // the slats and flaps' ladder, 0 … 5 = FULL
  spoilers: number; // 0..1, the larger of the ground spoilers and the speedbrakes
  rev: number; // 0..1, the reversers
  wheels: boolean; // on the ground
  raFt: number;
  kt: number;
  fpm: number;
};

// What the screen plays: the frames, from the touchdown's time.
export type ReplayTrack = { frames: ReplayFrame[]; sinkFpm: number; crashed: boolean };

export type ReplayRecord = {
  t: number;
  sampledT: number;
  frames: readonly ReplayFrame[];
  td: { t: number; sinkFpm: number; crashed: boolean } | null;
};
export const REPLAY_INIT: ReplayRecord = { t: 0, sampledT: -Infinity, frames: [], td: null };

const round = (v: number, k: number) => Math.round(v * k) / k;

function frameOf(p: AircraftProfile, s: AircraftState, ils: RunwayILS, t: number): ReplayFrame {
  const ground = groundElevAt(ils, s.x, s.y);
  return {
    t: round(t, 1000),
    n: round(s.x, 1000),
    e: round(s.y, 1000),
    h: round(-s.z - ground, 1000),
    hdg: round(noseHeading(s) * R2D, 1000),
    pitch: round(s.theta * R2D, 1000),
    bank: round(s.phi * R2D, 1000),
    strut: round(s.gear?.strut ?? 0, 1000),
    gear: round(s.gearPos, 100),
    conf: round(s.confPos, 100),
    spoilers: round(Math.max(s.groundSpoilerPos, s.speedbrakePos), 100),
    rev: round(s.reverser, 100),
    wheels: s.onGround,
    raFt: Math.max(0, Math.round(radioHeightOr(p, s, ground))),
    kt: Math.round(tasToCas(s.vTAS, -s.z) * MS_TO_KT),
    fpm: Math.round(verticalSpeed(s) * MS_TO_FPM),
  };
}

export function replayStep(
  r: ReplayRecord,
  prev: AircraftState,
  s: AircraftState,
  dt: number,
  c: { p: AircraftProfile; ils: RunwayILS }
): ReplayRecord {
  if (r.td && r.t - r.td.t >= REPLAY_AFTER_S) return r;
  const t = r.t + dt;
  const touched = r.td === null && !prev.onGround && !prev.crashed && (s.onGround || s.crashed);
  const td = touched ? { t, sinkFpm: Math.round(s.gear?.sinkFpm ?? 0), crashed: s.crashed } : r.td && s.crashed ? { ...r.td, crashed: true } : r.td;
  // The touchdown's own step is always one of the frames.
  if (!touched && t - r.sampledT < EVERY_S - dt / 2) return { ...r, t, td };
  const from = t - REPLAY_BEFORE_S;
  const kept = r.td ? r.frames : r.frames.filter((f) => f.t >= from - EVERY_S);
  return { t, sampledT: t, frames: [...kept, frameOf(c.p, s, c.ils, t)], td };
}

// The replay, once the wheels have touched; null before.
export function replayTrack(r: ReplayRecord): ReplayTrack | null {
  if (!r.td || r.frames.length < 2) return null;
  const { t, sinkFpm, crashed } = r.td;
  return { frames: r.frames.map((f) => ({ ...f, t: round(f.t - t, 1000) })), sinkFpm, crashed };
}
