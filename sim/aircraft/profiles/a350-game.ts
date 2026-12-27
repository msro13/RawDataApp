import type { AircraftProfile } from "../profile";
import { A320CEO_CFM56 } from "./a320ceo-cfm56";

const deg = (d: number) => (d * Math.PI) / 180;

// The A350 the flight game flies (27 Dec 2026, the user: "it should feel
// slightly slower to manoeuvre and as it is heavier and has more inertia,
// the flare should be initiated about 15 feet earlier"). It is the A320's
// model with a heavier aircraft's responses: the same speeds, weight per lift,
// levers, gear and protections, so every start, drill and score holds for
// both, and only how fast it answers differs. Not A350_900, the first
// game's aircraft (no flaps or landing gear), whose output stays as it is.
//
// Every figure is an estimate, for the game, but the spool rates.
const { pitchRateLaw, flare, rudder } = A320CEO_CFM56;

export const A350_GAME: AircraftProfile = {
  ...A320CEO_CFM56,
  name: "A350-900, flight game",

  // Roll: 12°/s at full stick (15 on the A320), and longer to build and stop.
  rollRateMax: deg(12),
  rollRateProt: deg(12),
  rollTau: 0.5, // 0.3

  // The Trent XWB's spool, as A350_900's: idle to go-around thrust in about
  // 7 s.
  n1UpRateLow: 0.07, // 0.09
  n1UpRateMid: 0.12, // 0.14

  // Pitch: the same pitch rate for the same stick, slower to come and to go.
  pitchRateLaw: {
    ...pitchRateLaw!,
    tauQ: 0.4, // 0.25
    holdGain: 0.8, // 1
    alphaGain: 1.4, // 2
  },
  rudder: { ...rudder!, tauS: 1 }, // 0.7

  // The flare from about 45 ft. The nose follows the stick at no more than
  // 2.5°/s and the sink rate gives way more slowly, so the pull that lands
  // the A320 softly from 30 ft has to begin 15 ft higher; the law's own
  // heights are 15 ft higher with it. Tuned on simulated landings: from 20 to
  // 40 ft on the A320, each touchdown's load factor is matched within about
  // 0.1 g from 15 ft higher here (__tests__/a350-game.test.ts).
  flare: {
    ...flare!,
    beginFt: 45,
    memAltFt: 65,
    rampAltFt: 45,
    cmdLagS: 0.5, // 0.2
    cmdRateDegS: 2.5, // 12
    rateDampS: 1.4, // 1.2
    gainGPerDeg: [
      [150, 0.065], // 0.1
      [200, 0.1],
      [250, 0.13],
      [300, 0.2],
    ],
    autoland: { raFt: [55, 65], tauS: 5, sinkFps: 2.5 },
  },
};
