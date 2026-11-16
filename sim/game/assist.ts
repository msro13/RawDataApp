// The flight game's difficulty (decided 16 Nov 2026, the user). Realistic
// is the game as it was: the normal law holds the path and the bank the
// pilot left, and nothing brings the aircraft back to the ILS. Easy: "the
// aircraft will tend to correct attitude in order to return to the right
// profile, but letting the user control the plane normally".
//
// The right profile is the approach's: wings level until the localizer is
// alive, then its centreline; level until the glideslope comes down, then
// the beam, never a climb back to it. Each step this gives the flight model
// a roll rate and a load factor towards it (Inputs.assist), gentler than
// the autopilot's. Both fade as the sidestick moves and are gone at
// STICK_FULL of its travel, so a firm input is flown exactly as in
// Realistic. The pitch help ends between 100 and 50 ft, where the flare
// law takes over: the flare and the landing are the pilot's. In a
// go-around it only levels the wings; in the protections it stays out.
//
// Pure TypeScript: the game screen steps it with the flight model; the
// tests fly it headless.
import { ilsAntennaUpM, radioHeightOr } from "../aircraft/gear";
import type { Inputs } from "../aircraft/integrator";
import { groundSpeed, groundTrack } from "../aircraft/kinematics";
import type { AircraftProfile } from "../aircraft/profile";
import type { AircraftState } from "../aircraft/state";
import { ilsGeometry, MAX_G, nzForPath } from "../autoflight/laws";
import { D2R, PHYS } from "../units";
import type { RunwayILS } from "../world/ils";

export type Difficulty = "easy" | "realistic";

// Whether the localizer has been joined: until then the wings are levelled
// and the height is held, whatever the intercept the pilot planned.
export type AssistState = { joined: boolean };
export const ASSIST_INIT: AssistState = { joined: false };

export type AssistOrder = NonNullable<Inputs["assist"]>;

// The sidestick: full help inside its dead band, none from this deflection.
export const STICK_FULL = 0.35;
// The pitch help fades out between these radio heights.
export const PITCH_FADE_TOP_FT = 100;
export const PITCH_FADE_END_FT = 50;

// Lateral (estimates, tuned in sim/game/__tests__/assist.test.ts): the
// autopilot's localizer law over the ground track, with less bank.
const LOC_ALIVE_DEG = 2.5; // the localizer joined within this deviation
const K_LOC = 0.05; // ° of intercept per metre off the centreline
const MAX_INTERCEPT_DEG = 30;
const TAU_TRACK = 5; // s
const MAX_BANK = 15 * D2R;
const MAX_BANK_LOW = 5 * D2R; // below LOW_FT
const LOW_FT = 100;
const K_ROLL = 1; // 1/s
const MAX_ROLL_RATE = 4 * D2R; // rad/s
// Vertical: the glideslope's sink rate at the ground speed, corrected by
// this much per metre off the beam. Below the beam the correction is at
// most the beam's own sink rate, so the aircraft flies level until the beam
// comes down to it and never climbs; above it, at most MAX_SINK_MORE.
const K_GS = 0.15; // 1/s
const MAX_SINK_MORE = 2; // m/s, about 400 ft/min

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const wrapPi = (x: number) => ((((x + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;

// The share of the help left at a sidestick deflection (−1..1).
export function stickFade(p: AircraftProfile, stick: number): number {
  return clamp(1 - (Math.abs(stick) - p.stickDeadband) / (STICK_FULL - p.stickDeadband), 0, 1);
}

export function assistStep(
  p: AircraftProfile,
  a: AssistState,
  s: AircraftState,
  crew: { stickX: number; stickY: number },
  c: { ils: RunwayILS; groundElevM: number; goAround: boolean }
): { state: AssistState; order?: AssistOrder } {
  // On the runway the wheels steer; the protections fly their own orders.
  if (s.onGround || s.crashed || s.alphaProt || s.hsp) return { state: a };
  const g = ilsGeometry(s, c.ils, ilsAntennaUpM(p, s));
  const raFt = radioHeightOr(p, s, c.groundElevM);
  const joined = !c.goAround && (a.joined || (g.alongM > 0 && Math.abs(g.locDeg) < LOC_ALIVE_DEG));
  const v = Math.max(s.vTAS, 30);

  // --- Roll: wings level, or the bank that turns the track to the localizer ---
  let bank = 0;
  if (joined) {
    const track = c.ils.runwayCourseRad + clamp(K_LOC * g.crossM, -MAX_INTERCEPT_DEG, MAX_INTERCEPT_DEG) * D2R;
    const maxBank = raFt < LOW_FT ? MAX_BANK_LOW : MAX_BANK;
    bank = clamp(Math.atan((v * wrapPi(track - groundTrack(s))) / (PHYS.g * TAU_TRACK)), -maxBank, maxBank);
  }
  const rollRate = clamp(K_ROLL * (bank - s.phi), -MAX_ROLL_RATE, MAX_ROLL_RATE) * stickFade(p, crew.stickX);

  // --- Pitch: level, or the glideslope; the go-around and the flare are the pilot's ---
  const beamSink = groundSpeed(s) * Math.tan(c.ils.glidePathDeg * D2R);
  const vs = joined ? -beamSink + clamp(K_GS * g.heightErrM, -MAX_SINK_MORE, beamSink) : 0;
  const height = clamp((raFt - PITCH_FADE_END_FT) / (PITCH_FADE_TOP_FT - PITCH_FADE_END_FT), 0, 1);
  const weight = c.goAround ? 0 : stickFade(p, crew.stickY) * height;
  const nz = nzForPath(s, Math.asin(clamp(vs / v, -0.5, 0.5)), MAX_G);

  return { state: { joined }, order: { nz, weight, rollRate } };
}
