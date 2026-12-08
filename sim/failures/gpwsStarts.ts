// Where the GPWS caution drills start (decided 8 Dec 2026, the user): the
// aircraft, its autoflight and the runway, each in the situation its alert
// comes from, as the game's screen and the headless tests start them.
import { trimState } from "../aircraft/integrator";
import { A320CEO_CFM56 as P } from "../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../aircraft/state";
import type { AutoflightContext } from "../autoflight/autoflight";
import type { AutoflightState } from "../autoflight/types";
import { gameCoupledAutoflight, gameCoupledStart, gameStartPlan } from "../headless/scenarios";
import { FT_TO_M } from "../units";
import { GAME_ILS } from "../world/runways";
import { DRILLS } from "./catalog";
import type { GpwsCautionId } from "./types";

export type DrillStart = { state: AircraftState; af: AutoflightState; ctx: AutoflightContext };

// The GPWS SINK RATE drill: this high above the glideslope, diving at this
// V/S (estimates: SINK RATE comes about 25 s on, still above the beam).
export const SINK_RATE_START_FT = 1700;
export const SINK_RATE_VS_FPM = -2200;
// The GLIDE SLOPE drill: V/S 1,400 fpm, twice the glideslope's.
export const GLIDE_SLOPE_VS_FPM = -1400;

// Selected V/S, on the given heading (HDG: no LOC, no APPR), the A/THR
// on the selected speed.
function vsMode(af: AutoflightState, vsFpm: number, altFt: number, speedKt?: number): AutoflightState {
  return {
    ...af,
    vertical: "V/S",
    gsArmed: false,
    fcu: {
      ...af.fcu,
      vsFpm,
      altitudeFt: altFt,
      ...(speedKt !== undefined ? { speedManaged: false, speedKt } : {}),
    },
  };
}

export function gpwsDrillStart(id: GpwsCautionId): DrillStart {
  const start = DRILLS[id].start;
  const coupled = gameCoupledAutoflight(start);
  const state = gameCoupledStart(start);
  switch (id) {
    case "GPWS_SINK_RATE": {
      // On the localizer in CONF FULL, high above the glideslope, diving in
      // V/S with APPR not armed.
      const up = (SINK_RATE_START_FT * FT_TO_M) - -state.z;
      return {
        state: { ...state, z: state.z - up },
        af: vsMode(coupled.af, SINK_RATE_VS_FPM, 0),
        ctx: coupled.ctx,
      };
    }
    case "GPWS_GLIDE_SLOPE":
      return { state, af: vsMode(coupled.af, GLIDE_SLOPE_VS_FPM, 0), ctx: coupled.ctx };
    case "GPWS_TOO_LOW_GEAR": {
      // Coupled on the ILS in CONF FULL, the gear up: trimmed so.
      const plan = gameStartPlan(start);
      const t = trimState(P, {
        altFt: plan.altFt,
        casKt: plan.casKt,
        mass: P.initMass,
        gammaDeg: -GAME_ILS.glidePathDeg,
        headingDeg: plan.headingDeg,
        conf: "FULL",
        gearDown: false,
      }).state;
      return {
        state: { ...t, x: state.x, y: state.y, z: state.z, thrustCmd: P.leverCl, spoilersArmed: false, autobrake: "LO", autobrakeSel: "LO" },
        af: coupled.af,
        ctx: coupled.ctx,
      };
    }
  }
}
