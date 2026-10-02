// Scenarios the headless runner knows. The A320 EGKK → EGSS session joins
// this list once its content exists; until then the A350 game's ILS start
// exercises the pipeline.
import { initialState } from "../aircraft/integrator";
import { A350_900 } from "../aircraft/profiles/a350-900";
import { R2D } from "../units";
import { computeILSAndBird, defaultILS } from "../world/ils";
import type { Scenario } from "./runner";

const a350IlsHandsOff: Scenario = (() => {
  let centred = false;
  let landed = false;
  return {
    id: "a350-ils-hands-off",
    title: "A350 game start: level on the localizer, hands off",
    profile: A350_900,
    initial: () => {
      centred = false;
      landed = false;
      return initialState(A350_900);
    },
    pilot: (_t, s) => ({ stickX: 0, stickY: 0, thrust: s.thrustCmd }),
    durationS: 180,
    observe: (_t, s, emit) => {
      if (!centred) {
        const ils = computeILSAndBird(s, defaultILS, defaultILS.runwayCourseRad * R2D);
        if (ils.gsValid && ils.gsNorm <= 0) {
          centred = true;
          emit("glideslope-centred", { dmeNm: Math.round(ils.ilsDmeNm * 100) / 100 });
        }
      }
      if (!landed && (s.onGround || s.crashed)) {
        landed = true;
        emit(s.crashed ? "crash" : "touchdown");
      }
    },
  };
})();

export const SCENARIOS: Record<string, Scenario> = {
  [a350IlsHandsOff.id]: a350IlsHandsOff,
};
