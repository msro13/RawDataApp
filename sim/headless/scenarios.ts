// Scenarios the headless runner knows. The A320 EGKK → EGSS session joins
// this list once its content exists; until then the flight game's ILS start
// exercises the pipeline.
import { initialState } from "../aircraft/integrator";
import { A320CEO_CFM56 } from "../aircraft/profiles/a320ceo-cfm56";
import { A350_900 } from "../aircraft/profiles/a350-900";
import type { AircraftState } from "../aircraft/state";
import { D2R, M_TO_FT, MS_TO_FPM, MS_TO_KT, PHYS, R2D } from "../units";
import { tasToCas } from "../world/atmosphere";
import { computeILSAndBird, defaultILS, runwayFrame } from "../world/ils";
import type { Scenario } from "./runner";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// The flight game's start: the A320 level at 3,000 ft on the localizer,
// 12 NM out, clean with the gear up, ground spoilers armed and autobrake LO
// (as after the approach checklist).
export function flightGameStart(): AircraftState {
  return {
    ...initialState(A320CEO_CFM56),
    spoilersArmed: true,
    autobrake: "LO",
    autobrakeSel: "LO",
  };
}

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

// The game's start flown as a pilot would: decelerate and configure on the
// flaps schedule, gear down at the glideslope, CONF FULL at VAPP on the
// path, flare, retard at 20 ft, MAX REV to 70 kt and REV IDLE to 20 kt,
// with autobrake LO. The path and the flare are flown through the
// autopilot inputs; thrust, flaps, gear and speedbrakes as the crew.
const a320GameApproach: Scenario = (() => {
  const P = A320CEO_CFM56;
  const VAPP = 136; // VLS CONF FULL + 5 at 64 t
  // Lever position → target speed (flaps lever 0, 1, 2, 3, FULL).
  const TARGET_KT = [210, 190, 170, 155, VAPP];
  let lever = 0;
  let flaps = 0;
  let gear = false;
  let onPath = false;
  let prevCas = 0;
  // observe() state
  let lastFlaps = 0;
  let gearLocked = false;
  let pathEvent = false;
  let gate = false;
  let landed = false;
  let lastVsFpm = 0;
  let tdY = 0;
  let reversed = false;
  let decel = false;
  let stopped = false;
  const heightFt = (s: AircraftState) => -s.z * M_TO_FT; // runway at sea level
  const casOf = (s: AircraftState) => tasToCas(s.vTAS, -s.z) * MS_TO_KT;
  const pathFt = (s: AircraftState) =>
    (Math.tan(defaultILS.glidePathDeg * D2R) * Math.max(runwayFrame(s, defaultILS).along_m, 0) +
      defaultILS.tch_m) *
    M_TO_FT;
  return {
    id: "a320-game-approach",
    title: "A320 game start flown to a stop: flaps, gear, glideslope, reverse, autobrake LO",
    profile: P,
    initial: () => {
      const s = flightGameStart();
      lever = s.thrustCmd;
      flaps = 0;
      gear = false;
      onPath = false;
      prevCas = casOf(s);
      lastFlaps = 0;
      gearLocked = false;
      pathEvent = false;
      gate = false;
      landed = false;
      lastVsFpm = 0;
      reversed = false;
      decel = false;
      stopped = false;
      return s;
    },
    pilot: (_t, s) => {
      const dt = 1 / 60;
      const cas = casOf(s);
      const casRate = (cas - prevCas) / dt;
      prevCas = cas;
      if (s.onGround) {
        const thrust = cas > 70 ? -1 : cas > 20 ? -0.02 : 0;
        return { stickX: 0, stickY: 0, thrust, flapsLever: flaps, gearDown: true, speedbrakeLever: 0 };
      }
      const h = heightFt(s);
      const path = pathFt(s);
      if (!onPath && h >= path) onPath = true;
      // Flaps one position at a time on the schedule (each below its VFE),
      // gear down at the glideslope, FULL once it is down and locked.
      if (onPath) gear = true;
      if (s.confPos === s.confTarget) {
        if (flaps === 0 && cas < 225) flaps = 1;
        else if (flaps === 1 && cas < 195) flaps = 2;
        else if (flaps === 2 && gear && cas < 180) flaps = 3;
        else if (flaps === 3 && s.gearPos >= 1 && cas < 172) flaps = 4;
      }
      const target = TARGET_KT[flaps];
      // Speed on thrust, speedbrakes when well fast above 1,000 ft; retard
      // at 20 ft.
      lever = clamp(lever + dt * (0.02 * (target - cas) - 0.08 * casRate), 0, P.leverCl);
      const speedbrakeLever = cas > target + 12 && h > 1_000 ? 1 : 0;
      // Hold 3,000 ft, then the glide path; flare from 40 ft.
      let gammaCmd = onPath
        ? -defaultILS.glidePathDeg * D2R + clamp((path - h) * 0.0004, -0.035, 0.035)
        : clamp((3_000 - h) * 0.0003, -0.05, 0.05);
      if (h < 40) gammaCmd = -0.8 * D2R;
      const nz = Math.cos(s.gamma) + (s.vTAS / PHYS.g) * 0.6 * (gammaCmd - s.gamma);
      return {
        stickX: 0,
        stickY: 0,
        thrust: h < 20 ? 0 : lever,
        flapsLever: flaps,
        gearDown: gear,
        speedbrakeLever,
        ap: { nz, rollRate: -0.5 * s.phi },
      };
    },
    durationS: 400,
    observe: (_t, s, emit) => {
      const cas = Math.round(casOf(s));
      if (s.flapsLever !== lastFlaps) {
        lastFlaps = s.flapsLever;
        emit("flaps", { lever: s.flapsLever, casKt: cas });
      }
      if (!gearLocked && s.gearPos >= 1 && !s.onGround) {
        gearLocked = true;
        emit("gear-down", { casKt: cas });
      }
      if (!pathEvent && onPath) {
        pathEvent = true;
        const ils = computeILSAndBird(s, defaultILS, defaultILS.runwayCourseRad * R2D);
        emit("glideslope", { dmeNm: Math.round(ils.ilsDmeNm * 10) / 10 });
      }
      if (!gate && !s.onGround && heightFt(s) < 1_000) {
        gate = true;
        emit("1000ft", {
          casKt: cas,
          confPos: s.confPos,
          gearPos: s.gearPos,
          lever: Math.round(s.thrustCmd * 1000) / 1000,
          n1Pct: Math.round(s.n1 * 1000) / 10,
        });
      }
      if (!landed && (s.onGround || s.crashed)) {
        landed = true;
        tdY = s.y;
        emit(s.crashed ? "crash" : "touchdown", {
          casKt: cas,
          sinkFpm: Math.round(-lastVsFpm),
          fromThresholdM: Math.round(s.y - defaultILS.thresholdY_m),
        });
      }
      if (!s.onGround) lastVsFpm = s.vTAS * Math.sin(s.gamma) * MS_TO_FPM;
      if (!reversed && s.reverser >= 1) {
        reversed = true;
        emit("reverse-deployed", { casKt: cas });
      }
      if (!decel && s.autobrakeActive) {
        decel = true;
        emit("autobrake-decel", { casKt: cas });
      }
      if (landed && !stopped && s.onGround && s.vTAS < 0.1) {
        stopped = true;
        emit("stopped", { rollM: Math.round(s.y - tdY) });
      }
    },
  };
})();

export const SCENARIOS: Record<string, Scenario> = {
  [a350IlsHandsOff.id]: a350IlsHandsOff,
  [a320GameApproach.id]: a320GameApproach,
};
