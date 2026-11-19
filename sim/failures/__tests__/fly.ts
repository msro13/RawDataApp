// Flies the game's approach with a failure through the game's own step
// (sim/game/tick.ts), with a scripted crew: one that does the memory items
// and one that carries on with the approach.
import { DETENT } from "../../aircraft/engines";
import { ilsAntennaUpM, radioHeightOr } from "../../aircraft/gear";
import { flightPathAngle } from "../../aircraft/kinematics";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { RECORD_INIT } from "../../game/landing";
import { gameTick, type GameControls, type GameWorld } from "../../game/tick";
import { gameAutoflight, gameStartPlan, gameVappKt, type GameStart } from "../../headless/scenarios";
import { D2R, M_TO_FT, MS_TO_KT, PHYS, R2D } from "../../units";
import { tasToCas } from "../../world/atmosphere";
import { defaultILS, runwayFrame } from "../../world/ils";
import { CALM, windInit } from "../../world/wind";
import { failureReport, type FailureReport } from "../assess";
import { DRILLS } from "../catalog";
import { failureInit, type FailureOut, type FailureRun } from "../engine";
import type { CalloutId, FailurePlan } from "../types";

export const DT = 1 / 60;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type Sample = { t: number; s: AircraftState; out: FailureOut | null; controls: GameControls };
export type Flight = { samples: Sample[]; run: FailureRun | null; report: FailureReport | null; world: GameWorld };

// What the crew sees at a step.
export type CrewView = {
  t: number;
  s: AircraftState;
  out: FailureOut | null;
  fdPitchDeg: number | null;
  world: GameWorld;
};
export type CrewAction = { controls: GameControls; taps?: CalloutId[] };
export type Crew = (v: CrewView) => CrewAction;

// The approach flown as the twins do (scenarios.ts gameApproach): the glide
// path through the autopilot's inputs, the speed on the thrust levers up to
// CL, wings level, the configuration it started with.
export function approachCrew(start: GameStart): Crew {
  const vapp = gameVappKt(start.wind);
  // Lever position → target speed (flaps lever 0, 1, 2, 3, FULL), as the
  // twins fly it.
  const targetKt = [210, 190, 170, 155, vapp];
  let lever: number | null = null;
  let prevCas: number | null = null;
  let flaps: number | null = null;
  return ({ s }) => {
    const cas = tasToCas(s.vTAS, -s.z) * MS_TO_KT;
    const rate = prevCas === null ? 0 : (cas - prevCas) / DT;
    prevCas = cas;
    if (flaps === null) flaps = s.flapsLever;
    if (s.confPos === s.confTarget && flaps < 4 && cas < targetKt[flaps] + 5) flaps += 1;
    const target = targetKt[flaps];
    lever = clamp((lever ?? s.thrustCmd) + DT * (0.02 * (target - cas) - 0.08 * rate), 0, P.leverCl);
    const along = Math.max(runwayFrame(s, defaultILS).along_m, 0);
    const pathFt = (Math.tan(defaultILS.glidePathDeg * D2R) * along + defaultILS.tch_m) * M_TO_FT;
    const h = -s.z * M_TO_FT + ilsAntennaUpM(P, s) * M_TO_FT;
    const ra = radioHeightOr(P, s, 0);
    let gammaCmd = -defaultILS.glidePathDeg * D2R + clamp((pathFt - h) * 0.0004, -0.035, 0.035);
    if (ra < 30) gammaCmd = -0.8 * D2R;
    const nz = Math.cos(s.gamma) + (s.vTAS / PHYS.g) * 0.6 * (gammaCmd - flightPathAngle(s));
    return {
      controls: {
        stickX: 0,
        stickY: 0,
        thrust: s.onGround ? -1 : ra < 20 ? 0 : lever,
        flapsLever: flaps,
        gearDown: true,
        speedbrakeLever: 0,
        spoilersArmed: s.spoilersArmed,
        ap: s.onGround ? undefined : { nz, rollRate: -0.5 * s.phi },
      },
    };
  };
}

// The memory items: after `reactS` the callout and TOGA, then the pitch on
// the FD's bar (full back stick if it asks for more than the protections
// give), wings level, the configuration left alone.
export function memoryItemsCrew(start: GameStart, reactS = 1.5): Crew {
  const approach = approachCrew(start);
  let alertT: number | null = null;
  let tapped = false;
  return (v) => {
    const run = v.world.failure;
    if (alertT === null && run?.onsetT != null) alertT = v.t;
    if (alertT === null || v.t - alertT < reactS) return approach(v);
    const { s } = v;
    const taps: CalloutId[] = [];
    if (!tapped && v.out?.chips && run?.onsetBy) {
      taps.push(DRILLS[run.onsetBy].callout);
      tapped = true;
    }
    const target = v.fdPitchDeg ?? 17.5;
    const err = target - s.theta * R2D;
    const q = (s.pitchRate ?? 0) * R2D;
    return {
      taps,
      controls: {
        stickX: clamp(-0.06 * s.phi * R2D, -1, 1),
        stickY: clamp(0.25 * err - 0.12 * q, -1, 1),
        thrust: 1,
        flapsLever: s.flapsLever,
        gearDown: s.gearDown,
        speedbrakeLever: 0,
        spoilersArmed: s.spoilersArmed,
      },
    };
  };
}

export function startWorld(
  start: GameStart,
  plan: FailurePlan | null,
  seed = 1
): { world: GameWorld; setup: Parameters<typeof gameTick>[4] } {
  const s = gameStartPlan(start).state;
  const { af, ctx } = gameAutoflight(start);
  return {
    world: { s, af: { af }, weather: windInit(seed), record: RECORD_INIT, failure: plan ? failureInit(plan) : null },
    setup: { p: P, wind: start.wind ?? CALM, ctx, vappKt: ctx.perf.vappKt },
  };
}

export function fly(start: GameStart, plan: FailurePlan | null, crew: Crew, seconds: number, seed = 1): Flight {
  let { world } = startWorld(start, plan, seed);
  const { setup } = startWorld(start, plan, seed);
  const samples: Sample[] = [];
  let out: FailureOut | null = null;
  let fdPitchDeg: number | null = null;
  const n = Math.round(seconds / DT);
  for (let k = 0; k < n; k++) {
    const t = k * DT;
    const a = crew({ t, s: world.s, out, fdPitchDeg, world });
    const r = gameTick(world, a.controls, [], a.taps ?? [], setup, DT);
    world = r.world;
    out = r.failure;
    fdPitchDeg = world.af.fd ? world.af.fd.pitchDeg : null;
    samples.push({ t, s: world.s, out, controls: a.controls });
    if (world.s.crashed || world.failure?.done) break;
  }
  const run = world.failure;
  return { samples, run, report: run ? failureReport(run) : null, world };
}

export const leverToga = (lever: number) => lever >= 1 - DETENT;
