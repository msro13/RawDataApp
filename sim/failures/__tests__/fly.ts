// Flies the game's approach with a failure through the game's own step
// (sim/game/tick.ts), with a scripted crew: one that does the memory items
// and one that carries on with the approach.
import { DETENT } from "../../aircraft/engines";
import type { FwcOut } from "../../aircraft/fwc";
import { ilsAntennaUpM, radioHeightOr } from "../../aircraft/gear";
import { flightPathAngle, groundTrack, verticalSpeed } from "../../aircraft/kinematics";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { AF_CONTROLS } from "../../autoflight/autoflight";
import type { Command } from "../../content/schema";
import { landingGameAutoflight, landingGameStart, RECORD_INIT } from "../../game/landing";
import { gameTick, type GameControls, type GameWorld } from "../../game/tick";
import {
  gameAutoflight,
  gameCoupledAutoflight,
  gameCoupledStart,
  efisFdCommands,
  gameStartPlan,
  gameVappKt,
  type GameStart,
} from "../../headless/scenarios";
import { D2R, M_TO_FT, MS_TO_FPM, MS_TO_KT, PHYS, R2D } from "../../units";
import { tasToCas } from "../../world/atmosphere";
import { groundElevAt, runwayFrame } from "../../world/ils";
import { GAME_ILS } from "../../world/runways";
import { CALM, windInit } from "../../world/wind";
import { failureReport, type FailureReport } from "../assess";
import { DRILLS } from "../catalog";
import { failureInit, type FailureOut, type FailureRun } from "../engine";
import { stallAutoflight, stallStartState } from "../stall";
import { speedAutoflight, speedStartState } from "../airdata";
import { gpwsDrillStart } from "../gpwsStarts";
import { egpwsAutoflight, egpwsStartState } from "../terrain";
import { isGpwsCautionId, type CalloutId, type FailurePlan } from "../types";

export const DT = 1 / 60;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type Sample = { t: number; s: AircraftState; out: FailureOut | null; controls: GameControls; fwc: FwcOut };
export type Flight = { samples: Sample[]; run: FailureRun | null; report: FailureReport | null; world: GameWorld };

// What the crew sees at a step.
export type CrewView = {
  t: number;
  s: AircraftState;
  out: FailureOut | null;
  fdPitchDeg: number | null;
  world: GameWorld;
};
export type CrewAction = { controls: GameControls; taps?: CalloutId[]; commands?: Command[] };
export type Crew = (v: CrewView) => CrewAction;

// The approach flown as the twins do (scenarios.ts gameApproach): the glide
// path through the autopilot's inputs, the speed on the thrust levers up to
// CL, wings level, the configuration it started with.
// track: turns onto the localizer from an intercept and tracks it over the
// ground (else wings level: a straight-in start stays lined up).
export function approachCrew(start: GameStart, o: { track?: boolean } = {}): Crew {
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
    const along = Math.max(runwayFrame(s, GAME_ILS).along_m, 0);
    const pathFt = (Math.tan(GAME_ILS.glidePathDeg * D2R) * along + GAME_ILS.tch_m) * M_TO_FT;
    // Over the threshold, the ILS antenna's (the path is its).
    const h = (-s.z - GAME_ILS.thresholdElevation_m + ilsAntennaUpM(P, s)) * M_TO_FT;
    const ra = radioHeightOr(P, s, groundElevAt(GAME_ILS, s.x, s.y));
    let gammaCmd = -GAME_ILS.glidePathDeg * D2R + clamp((pathFt - h) * 0.0004, -0.035, 0.035);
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
        ap: s.onGround ? undefined : { nz, rollRate: o.track ? trackLoc(s) : -0.5 * s.phi },
      },
    };
  };
}

// A roll rate onto the localizer: the course, turned toward the centreline
// by a degree each 10 m off (at most 45°: an intercept), banking up to 25°
// for that track over the ground.
function trackLoc(s: AircraftState): number {
  const offM = runwayFrame(s, GAME_ILS).cross_m;
  const trackCmd = GAME_ILS.runwayCourseRad + clamp(offM * 0.0017, -0.8, 0.8);
  const err = Math.atan2(Math.sin(trackCmd - groundTrack(s)), Math.cos(trackCmd - groundTrack(s)));
  const bankCmd = clamp(3 * err, -25 * D2R, 25 * D2R);
  return clamp(1.5 * (bankCmd - s.phi), -0.15, 0.15);
}

// The memory items: after `reactS` the callout and TOGA, then the pitch on
// the FD's bar (full back stick if it asks for more than the protections
// give), wings level; with the AP on, hands off: it flies the SRS. The
// configuration left alone in the shear (WINDSHEAR); ahead of it (W/S
// AHEAD), the go-around's: flaps one step at once, the gear up at positive
// climb. Before the alert, the crew `before`. `at` "caution": the same
// go-around at W/S AHEAD's amber caution, the landing delayed.
export function memoryItemsCrew(
  start: GameStart,
  reactS = 1.5,
  before: Crew = approachCrew(start),
  at: "warning" | "caution" = "warning"
): Crew {
  let alertT: number | null = null;
  let tapped = false;
  let gaFlaps: number | null = null;
  let gearUp = false;
  return (v) => {
    const run = v.world.failure;
    if (alertT === null && (at === "caution" ? run?.amberT != null : run?.onsetT != null)) alertT = v.t;
    if (alertT === null || v.t - alertT < reactS) return before(v);
    const { s } = v;
    const taps: CalloutId[] = [];
    if (!tapped && v.out?.chips && run?.onsetBy) {
      taps.push(DRILLS[run.onsetBy].callout);
      tapped = true;
    }
    const clear = (at === "caution" || run?.onsetBy === "WS_AHEAD") && !run?.shearEntered;
    if (clear && gaFlaps === null) gaFlaps = Math.max(0, s.flapsLever - 1);
    if (clear && !gearUp && verticalSpeed(s) * MS_TO_FPM > POSITIVE_CLIMB_FPM) gearUp = true;
    const af = v.world.af.af;
    const apOn = af.ap1 || af.ap2;
    const target = v.fdPitchDeg ?? 17.5;
    const err = target - s.theta * R2D;
    const q = (s.pitchRate ?? 0) * R2D;
    return {
      taps,
      controls: {
        stickX: apOn ? 0 : clamp(-0.06 * s.phi * R2D, -1, 1),
        stickY: apOn ? 0 : clamp(0.25 * err - 0.12 * q, -1, 1),
        thrust: 1,
        flapsLever: gaFlaps ?? s.flapsLever,
        gearDown: gearUp ? false : s.gearDown,
        speedbrakeLever: 0,
        spoilersArmed: s.spoilersArmed,
      },
    };
  };
}

// A positive climb, for the gear (the PM's "positive climb").
const POSITIVE_CLIMB_FPM = 200;

// The W/S AHEAD amber's precautions (QRH p.114), `reactS` after it: CONF 3,
// both FDs on, the A/THR in the levers' CL detent (the managed speed), and
// the AP, which flies the ILS down to 200 ft; then the approach by hand, as
// approachCrew lands it. `only` limits them to some (the tests' misses).
export function precautionsCrew(
  start: GameStart,
  reactS = 3,
  only: readonly ("flaps3" | "athr" | "fds" | "ap")[] = ["flaps3", "athr", "fds", "ap"]
): Crew {
  const approach = approachCrew(start);
  let amberT: number | null = null;
  let pressed = false;
  let handFlown = false;
  const does = (id: (typeof only)[number]) => only.includes(id);
  return (v) => {
    const a = approach(v);
    const run = v.world.failure;
    if (amberT === null && run?.amberT != null) amberT = v.t;
    if (amberT === null || v.t - amberT < reactS) return a;
    const af = v.world.af.af;
    const commands: Command[] = [];
    if (!pressed) {
      pressed = true;
      // As a pilot does in the game: both FD pushbuttons at the
      // glareshield's ends, and APPR on the FCU to stay on the ILS.
      if (does("fds") && !(af.fd1 && af.fd2)) commands.push(...efisFdCommands(af), { press: AF_CONTROLS.APPR });
      if (does("athr") && af.athr === "OFF") commands.push({ press: AF_CONTROLS.ATHR });
      if (does("ap") && !(af.ap1 || af.ap2)) commands.push({ press: AF_CONTROLS.AP1 });
    }
    const apOn = af.ap1 || af.ap2;
    const ra = radioHeightOr(P, v.s, groundElevAt(GAME_ILS, v.s.x, v.s.y));
    if (apOn && !handFlown && ra < 200) {
      handFlown = true;
      commands.push({ press: AF_CONTROLS.AP_DISC });
    }
    const c = a.controls;
    return {
      commands,
      controls: {
        ...c,
        // The levers in CL: the A/THR flies the speed (approachCrew's
        // retard at 20 ft and reverse on the ground stay).
        thrust: does("athr") && !v.s.onGround && ra >= 20 ? P.leverCl : c.thrust,
        flapsLever: does("flaps3") ? Math.min(c.flapsLever, 3) : c.flapsLever,
        ap: apOn && !handFlown ? undefined : c.ap,
      },
    };
  };
}

// A drill that starts coupled on the ILS (the TCAS drill) starts so here
// too, as on the game's screen; a surprise (surprise: true) never does: it
// comes on the approach as the pilot flies it, as on the screen.
export function startWorld(
  start: GameStart,
  plan: FailurePlan | null,
  seed = 1,
  surprise = false
): { world: GameWorld; setup: Parameters<typeof gameTick>[4] } {
  const coupled = !surprise && plan !== null && DRILLS[plan.id].coupled === true;
  // A drill that starts as the Challenge does (LOSS OF BRAKING): 400 ft,
  // the A/THR active.
  const challenge = !surprise && plan !== null && DRILLS[plan.id].challengeStart === true;
  // One that starts on radar vectors (EGPWS): its own start, the AP on.
  const vectors = !surprise && plan !== null && DRILLS[plan.id].vectorsStart === true;
  // A GPWS caution drill: its own situation on final (gpwsStarts.ts).
  if (!surprise && plan !== null && isGpwsCautionId(plan.id)) {
    const g = gpwsDrillStart(plan.id);
    return {
      world: { s: g.state, af: { af: g.af }, weather: windInit(seed), record: RECORD_INIT, failure: failureInit(plan) },
      setup: { p: P, wind: start.wind ?? CALM, ctx: g.ctx, vappKt: g.ctx.perf.vappKt },
    };
  }
  // One that starts slow at idle in alternate law (STALL RECOVERY).
  const stall = !surprise && plan !== null && DRILLS[plan.id].stallStart === true;
  // One that starts descending on vectors, the AP on (UNRELIABLE SPEED).
  const speed = !surprise && plan !== null && DRILLS[plan.id].speedStart === true;
  const s = challenge
    ? landingGameStart(P)
    : speed
      ? speedStartState()
      : stall
        ? stallStartState()
        : vectors
          ? egpwsStartState()
          : coupled
            ? gameCoupledStart(start)
            : gameStartPlan(start).state;
  const { af, ctx } = challenge
    ? landingGameAutoflight()
    : speed
      ? speedAutoflight(plan.airData?.pfSide)
      : stall
        ? stallAutoflight()
        : vectors
          ? egpwsAutoflight()
          : coupled
            ? gameCoupledAutoflight(start)
            : gameAutoflight(start);
  return {
    world: { s, af: { af }, weather: windInit(seed), record: RECORD_INIT, failure: plan ? failureInit(plan) : null },
    setup: { p: P, wind: start.wind ?? CALM, ctx, vappKt: ctx.perf.vappKt },
  };
}

export function fly(start: GameStart, plan: FailurePlan | null, crew: Crew, seconds: number, seed = 1, surprise = false): Flight {
  let { world } = startWorld(start, plan, seed, surprise);
  const { setup } = startWorld(start, plan, seed, surprise);
  const samples: Sample[] = [];
  let out: FailureOut | null = null;
  let fdPitchDeg: number | null = null;
  const n = Math.round(seconds / DT);
  for (let k = 0; k < n; k++) {
    const t = k * DT;
    const a = crew({ t, s: world.s, out, fdPitchDeg, world });
    const r = gameTick(world, a.controls, a.commands ?? [], a.taps ?? [], setup, DT);
    world = r.world;
    out = r.failure;
    fdPitchDeg = world.af.fd ? world.af.fd.pitchDeg : null;
    samples.push({ t, s: world.s, out, controls: a.controls, fwc: r.fwc });
    if (world.s.crashed || world.failure?.done) break;
  }
  const run = world.failure;
  return { samples, run, report: run ? failureReport(run) : null, world };
}

export const leverToga = (lever: number) => lever >= 1 - DETENT;
