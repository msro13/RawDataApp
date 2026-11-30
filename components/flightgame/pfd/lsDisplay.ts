// What the PFD and the ND show of the ILS (30 Nov 2026, the user: keep the
// glideslope and localizer indications even below 200 ft).
//
// The simulation's own deviations (sim/world/ils.ts, computeILSAndBird) are
// measured as angles from the threshold, so close in they run away, and it
// gives the glideslope up 0.5 NM out (about 200 ft on a 3° path) and the
// localizer at the threshold; the autopilot and the debrief keep those, and
// the A350's output stays as it was. The displays carry on with the same
// deviations as far as 0.5 NM out (LS_STEADY_M); closer in they turn the
// distance from the path into dots as they did there, so the diamonds stay
// steady and meaningful down to the ground: the glideslope until the
// touchdown (or where the path meets the ground, past the threshold), the
// localizer along the runway (LOC_RUNWAY_M past the threshold).
import type { AircraftState } from "@/sim/aircraft/state";
import { normGs, normLoc, runwayFrame, type RunwayILS } from "@/sim/world/ils";

export const LS_STEADY_M = 926; // 0.5 NM
export const LOC_RUNWAY_M = 3500; // past the threshold: a long runway's length
const GS_RANGE_M = 15 * 1852;
const R2D = 180 / Math.PI;

export type LsShown = { locNorm: number; gsNorm: number; locValid: boolean; gsValid: boolean };

// antennaUpM: the glideslope antenna's height over the CG, as the
// simulation's (aircraft/gear.ts, ilsAntennaUpM).
export function lsDisplay(s: AircraftState, ils: RunwayILS, antennaUpM = 0, runwayM = LOC_RUNWAY_M): LsShown {
  const { along_m, cross_m } = runwayFrame(s, ils);
  const lever = Math.max(along_m, LS_STEADY_M);
  // The glide path's height over the threshold's, carried on past the
  // threshold down to where it meets the ground.
  const pathM = Math.tan((ils.glidePathDeg * Math.PI) / 180) * along_m + ils.tch_m;
  const heightM = -s.z - ils.thresholdElevation_m + antennaUpM;
  return {
    locNorm: normLoc(Math.atan2(cross_m, lever) * R2D),
    gsNorm: normGs(Math.atan2(pathM - heightM, lever) * R2D),
    locValid: along_m > -runwayM,
    gsValid: !s.onGround && along_m < GS_RANGE_M && pathM > 0,
  };
}
