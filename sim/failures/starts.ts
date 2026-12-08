// Where each memory-item drill starts: the aircraft, its autoflight and the
// runway (with the EGPWS drill's ridge on its ground), as the game's screen
// and the headless tests start it. The windshear drills start as an
// approach flown by hand; the TCAS drill coupled on the ILS; the terrain
// drills (decided 8 Dec 2026, the user) each in the situation its alert
// comes from.
import { trimState } from "../aircraft/integrator";
import { A320CEO_CFM56 as P } from "../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../aircraft/state";
import type { AutoflightContext } from "../autoflight/autoflight";
import type { AutoflightState } from "../autoflight/types";
import {
  gameAutoflight,
  gameCoupledAutoflight,
  gameCoupledStart,
  gameStartPlan,
} from "../headless/scenarios";
import { FT_TO_M, R2D } from "../units";
import { GAME_ILS } from "../world/runways";
import { DRILLS, TERRAIN_FCU_ALT_FT, TERRAIN_RIDGE, TERRAIN_SPEEDBRAKE, TERRAIN_VS_FPM } from "./catalog";
import { drillIls } from "./terrain";
import type { FailureId } from "./types";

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

export function drillStart(id: FailureId): DrillStart {
  const d = DRILLS[id];
  const start = d.start;
  if (!d.coupled) {
    const { af, ctx } = gameAutoflight(start);
    return { state: gameStartPlan(start).state, af, ctx };
  }
  const coupled = gameCoupledAutoflight(start);
  const state = gameCoupledStart(start);
  switch (id) {
    case "EGPWS_TERRAIN": {
      // Level at 3,000 ft 15 NM out, clean at 220 kt, starting down in V/S
      // to 1,000 ft on the heading of the final, the speedbrakes half out;
      // the ridge on the runway's ground.
      const course = Math.round(GAME_ILS.runwayCourseRad * R2D);
      const af = vsMode(coupled.af, TERRAIN_VS_FPM, TERRAIN_FCU_ALT_FT, 220);
      return {
        state: { ...state, speedbrakeLever: TERRAIN_SPEEDBRAKE, speedbrakePos: TERRAIN_SPEEDBRAKE },
        af: { ...af, lateral: "HDG", locArmed: false, fcu: { ...af.fcu, headingDeg: course } },
        ctx: { ...coupled.ctx, ils: drillIls(GAME_ILS, TERRAIN_RIDGE) },
      };
    }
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
    default:
      return { state, af: coupled.af, ctx: coupled.ctx };
  }
}
