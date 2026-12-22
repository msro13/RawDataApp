// The windshield's pose from the game's live values (pfd/live.ts): the
// position and the attitude, the height above the runway, as the view's
// frame has it. Shared by the web view's feed (OutsideView.tsx) and Unity's
// (unity/UnityWindshield.tsx).
import type { PfdLive } from "@/components/flightgame/pfd/live";
import { GAME_ILS } from "@/sim/world/runways";

import type { OutsidePose } from "./scene";

// The game's runway's height: the PFD's altitude is above the sea.
const RUNWAY_FT = GAME_ILS.thresholdElevation_m / 0.3048;

export const poseOf = (v: PfdLive): OutsidePose => ({
  simSeconds: v.simSeconds,
  taxiSeconds: v.taxiSeconds,
  iasKt: v.iasKt,
  northM: v.northM,
  eastM: v.eastM,
  heightFt: v.altFt - RUNWAY_FT, // above the runway, as the view's frame
  eyeFt: v.eyeFt >= 0 ? v.eyeFt : undefined,
  headingDeg: v.headingDeg,
  pitchDeg: v.pitchDeg,
  bankDeg: v.bankDeg,
});

export const samePose = (a: OutsidePose, b: OutsidePose) =>
  a.simSeconds === b.simSeconds &&
  a.taxiSeconds === b.taxiSeconds &&
  a.iasKt === b.iasKt &&
  a.northM === b.northM &&
  a.eastM === b.eastM &&
  a.heightFt === b.heightFt &&
  a.eyeFt === b.eyeFt &&
  a.headingDeg === b.headingDeg &&
  a.pitchDeg === b.pitchDeg &&
  a.bankDeg === b.bankDeg;
