import type { AircraftProfile } from "../profile";
import { A320CEO_CFM56 } from "./a320ceo-cfm56";

// The A350 the flight game flies (27 Dec 2026, the user: "it should feel
// slightly slower to manoeuvre and as it is heavier and has more inertia,
// the flare should be initiated about 15 feet earlier"). It is the A320's
// model with a heavier aircraft's responses: the same speeds, weight per lift,
// levers, gear and protections, so every start, drill and score holds for
// both, and only how fast it answers differs. Not A350_900, the first
// game's aircraft (no flaps or landing gear), whose output stays as it is.
//
// Every response is HEAVIER times as slow as the A320's, one number for all of
// them, so the A350 is made heavier or lighter here (the same day, the user,
// having flown it on an iPhone with each response tuned by itself, the flare's
// nose four times as slow: "it feels very slow and heavy … only 20% heavier").
// The figures are estimates, for the game.
const HEAVIER = 1.2;
const { pitchRateLaw, flare, rudder, ...A320 } = A320CEO_CFM56;

export const A350_GAME: AircraftProfile = {
  ...A320CEO_CFM56,
  name: "A350-900, flight game",

  // Roll: 12.5°/s at full stick (15 on the A320), and longer to build and
  // stop.
  rollRateMax: A320.rollRateMax / HEAVIER,
  rollRateProt: A320.rollRateProt / HEAVIER,
  rollTau: A320.rollTau * HEAVIER,

  // The engines' spool from idle; above it the Trent XWB's own rate, as
  // A350_900's, a little nearer the A320's (0.14).
  n1UpRateLow: A320.n1UpRateLow / HEAVIER,
  n1UpRateMid: 0.12,

  // Pitch: the same pitch rate for the same stick, slower to come and to go.
  pitchRateLaw: {
    ...pitchRateLaw!,
    tauQ: pitchRateLaw!.tauQ * HEAVIER,
    holdGain: pitchRateLaw!.holdGain / HEAVIER,
    alphaGain: pitchRateLaw!.alphaGain / HEAVIER,
  },
  rudder: { ...rudder!, tauS: rudder!.tauS * HEAVIER },

  // The flare from about 45 ft (the user's 15 ft earlier): the law's own
  // heights 15 ft higher, the nose and the sink rate giving way a fifth more
  // slowly. A pull that grows, gentle at 45 ft and firmer near the ground,
  // lands it as softly as the A320 from 30 ft; the A320's whole pull at once
  // from 45 ft floats (__tests__/a350-game.test.ts).
  flare: {
    ...flare!,
    beginFt: 45,
    memAltFt: 65,
    rampAltFt: 45,
    cmdLagS: flare!.cmdLagS * HEAVIER,
    cmdRateDegS: flare!.cmdRateDegS / HEAVIER,
    rateDampS: flare!.rateDampS! * HEAVIER,
    gainGPerDeg: flare!.gainGPerDeg.map(([kt, g]) => [kt, g / HEAVIER] as const),
    autoland: { raFt: [55, 65], tauS: 5, sinkFps: 2.5 },
  },
};
