// What the PFD and the ND show of the ILS: the deviations as the aircraft's
// receivers measure them, from the localizer's and the glide path's
// antennas (sim/world/ils.ts, ilsReceiver; the sites from the AIP,
// sim/world/runways.ts). So they show as long as the signals are received,
// down to the ground (30 Nov 2026, the user: keep the glideslope and
// localizer indications even below 200 ft), with the aircraft's
// sensitivity: the localizer's full scale 106.9 m off the centreline at the
// threshold, the glideslope's dot 0.4° (1 Dec 2026, the user: the FCOM
// strictly; until then the simulation's angles from the threshold, held
// steady inside 0.5 NM). The glideslope until the wheels are on the ground;
// the localizer to its antenna past the runway's end, for the rollout.
// Display only: the simulation's ILS, the autoflight's and the A350's are
// unchanged.
import type { AircraftState } from "@/sim/aircraft/state";
import { ilsReceiver, type RunwayILS } from "@/sim/world/ils";

export type LsShown = { locNorm: number; gsNorm: number; locValid: boolean; gsValid: boolean };

// Norm ±1 is the scale's end, two dots; a little past it the index stops.
const norm = (dots: number) => Math.max(-1.1, Math.min(1.1, dots / 2));

// antennaUpM: the glideslope antenna's height over the CG (aircraft/gear.ts,
// ilsAntennaUpM).
export function lsDisplay(s: AircraftState, ils: RunwayILS, antennaUpM = 0): LsShown {
  const rx = ilsReceiver(s, ils, antennaUpM);
  return { locNorm: norm(rx.locDots), gsNorm: norm(rx.gsDots), locValid: rx.locValid, gsValid: rx.gsValid };
}
