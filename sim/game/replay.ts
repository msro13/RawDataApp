// The landing's replay (11 Dec 2026, the user: the landing seen from
// outside, from the debrief): the aircraft recorded 30 times a second, from
// the moment it passed over the runway's threshold to the report, 8 s after
// the touchdown (13 Dec 2026, the user: "starts when the plane is over the
// runway threshold and finishes a few seconds after landing when the banner
// appears"). In flight it keeps the last REPLAY_LOOKBACK_S and notes the
// threshold's crossing; at the first touchdown (or a crash) it keeps what
// followed the crossing, or the last REPLAY_SHORT_S of a landing short of
// the threshold; then REPLAY_AFTER_S more, and no further. Its figures are
// what a 3D model needs to stand in the aircraft's place
// (components/flightgame/replay).
//
// Pure TypeScript: the game screen steps it with the flight model; the
// tests fly it headless.
import { radioHeightOr } from "../aircraft/gear";
import { noseHeading, verticalSpeed } from "../aircraft/kinematics";
import type { AircraftProfile } from "../aircraft/profile";
import type { AircraftState } from "../aircraft/state";
import { MS_TO_FPM, MS_TO_KT, R2D } from "../units";
import { tasToCas } from "../world/atmosphere";
import { groundElevAt, runwayFrame, type RunwayILS } from "../world/ils";
import { SCENERY_ILS, sceneryHeading, toScenery } from "../world/runways";
import { REPORT_AFTER_S } from "./landing";

export const REPLAY_LOOKBACK_S = 15; // the longest float kept, the threshold to the touchdown
export const REPLAY_SHORT_S = 3; // a touchdown short of the threshold: the seconds before it
export const REPLAY_AFTER_S = REPORT_AFTER_S; // to the report: the roll, the spoilers and the reversers
const EVERY_S = 1 / 30;

export type ReplayFrame = {
  t: number; // s from the touchdown (until it: from the start)
  // m north and east of the threshold and the nose's heading, in the
  // scenery's frame (runways.ts, SCENERY_ILS), not the state's: the films
  // kept and shared before runway 35 play as they did, and the ones made
  // since play in an older version.
  n: number;
  e: number;
  h: number; // m, the centre of gravity over the ground
  hdg: number; // °
  pitch: number;
  bank: number;
  strut: number; // m, the main gear's compression
  gear: number; // 0 up … 1 down
  conf: number; // the slats and flaps' ladder, 0 … 5 = FULL
  spoilers: number; // 0..1, the larger of the ground spoilers and the speedbrakes
  rev: number; // 0..1, the reversers
  n1: number; // 0..1, the engines' spool (the replay's fans turn with it)
  wheels: boolean; // on the ground
  raFt: number;
  kt: number;
  fpm: number;
};

// What the screen plays: the frames, from the touchdown's time.
export type ReplayTrack = { taxiSecondsAtTouchdown?: number; frames: ReplayFrame[]; sinkFpm: number; crashed: boolean };

export type ReplayRecord = {
  t: number;
  sampledT: number;
  frames: readonly ReplayFrame[];
  thrT: number | null; // when it last passed over the threshold, in the air
  td: { t: number; sinkFpm: number; crashed: boolean } | null;
};
export const REPLAY_INIT: ReplayRecord = { t: 0, sampledT: -Infinity, frames: [], thrT: null, td: null };

// Where the film starts: over the threshold, at most REPLAY_LOOKBACK_S
// before the touchdown; REPLAY_SHORT_S before a touchdown short of it.
export function replayStartT(tdT: number, thrT: number | null): number {
  return thrT === null ? tdT - REPLAY_SHORT_S : Math.max(thrT, tdT - REPLAY_LOOKBACK_S);
}

const round = (v: number, k: number) => Math.round(v * k) / k;

function frameOf(p: AircraftProfile, s: AircraftState, ils: RunwayILS, t: number): ReplayFrame {
  const ground = groundElevAt(ils, s.x, s.y);
  const at = toScenery(s.x, s.y);
  return {
    t: round(t, 1000),
    n: round(at.n, 1000),
    e: round(at.e, 1000),
    h: round(-s.z - ground, 1000),
    hdg: round(sceneryHeading(noseHeading(s) * R2D), 1000),
    pitch: round(s.theta * R2D, 1000),
    bank: round(s.phi * R2D, 1000),
    strut: round(s.gear?.strut ?? 0, 1000),
    gear: round(s.gearPos, 100),
    conf: round(s.confPos, 100),
    spoilers: round(Math.max(s.groundSpoilerPos, s.speedbrakePos), 100),
    rev: round(s.reverser, 100),
    n1: round(s.n1, 100),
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
  // Over the threshold: still short of it at the step before, past it now.
  const crossed = r.td === null && !prev.onGround && runwayFrame(prev, c.ils).along_m > 0 && runwayFrame(s, c.ils).along_m <= 0;
  const thrT = crossed ? t : r.thrT;
  // The crossing's and the touchdown's own steps are always frames.
  if (!touched && !crossed && t - r.sampledT < EVERY_S - dt / 2) return { ...r, t, thrT, td };
  const frames = [...r.frames, frameOf(c.p, s, c.ils, t)];
  if (r.td) return { t, sampledT: t, frames, thrT, td };
  // In flight the last seconds only; at the touchdown, from the film's start.
  const from = touched ? replayStartT(t, thrT) : t - REPLAY_LOOKBACK_S;
  return { t, sampledT: t, frames: frames.filter((f) => f.t >= from - 1e-9), thrT, td };
}

// The radio height over the threshold, ft: the film starts there, on the
// crossing's own step. Null when it does not (a touchdown short of it, or a
// float longer than the film keeps).
export function thresholdFt({ frames: [first] }: ReplayTrack): number | null {
  return !first.wheels && Math.abs(runwayFrame({ x: first.n, y: first.e }, SCENERY_ILS).along_m) < 5 ? first.raFt : null;
}

// The replay, once the wheels have touched; null before.
export function replayTrack(r: ReplayRecord, taxiStartT: number | null = null): ReplayTrack | null {
  if (!r.td || r.frames.length < 2) return null;
  const { t, sinkFpm, crashed } = r.td;
  const taxiSecondsAtTouchdown = taxiStartT === null ? undefined : t - taxiStartT;
  return { taxiSecondsAtTouchdown, frames: r.frames.map((f) => ({ ...f, t: round(f.t - t, 1000) })), sinkFpm, crashed };
}
