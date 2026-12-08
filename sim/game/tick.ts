// One step of the flight game, as the screen runs it 60 times a second and
// the headless tests fly it: the wind (and a failure's microburst), the
// crew's pushbutton presses, the autoflight, the flight model, the landing
// recorder and the failure's memory items (a TCAS drill's intruder, an
// UNRELIABLE SPEED's air data too). Pure: the screen keeps the
// world in refs and draws it; the tests script the crew.
import { FWC_INIT, fwcStep, type FwcOut, type FwcState } from "../aircraft/fwc";
import { ilsAntennaUpM, radioHeightOr } from "../aircraft/gear";
import { step } from "../aircraft/integrator";
import type { AutobrakeMode, AircraftProfile } from "../aircraft/profile";
import type { AircraftState } from "../aircraft/state";
import { applyCommand, autoflightStep, type AutoflightContext, type AutoflightOutput } from "../autoflight/autoflight";
import type { Command } from "../content/schema";
import { brakeStep, type BrakeControls } from "../failures/brakes";
import { groundSpeed } from "../aircraft/kinematics";
import { airDataCautions, pfKtOf } from "../failures/airdata";
import { failureAir, failureStep, type FailureOut, type FailureRun } from "../failures/engine";
import type { CalloutId } from "../failures/types";
import { addAir } from "../world/microburst";
import { groundElevAt, ilsReceiver } from "../world/ils";
import { GAME_ILS } from "../world/runways";
import { windAt, type WindSetting, type WindState } from "../world/wind";
import { recordStep, type LandingRecord } from "./landing";

export type GameWorld = {
  s: AircraftState;
  af: AutoflightOutput;
  weather: WindState;
  record: LandingRecord;
  failure: FailureRun | null;
  // The warning computer's attention getters (sim/aircraft/fwc.ts);
  // absent: as FWC_INIT.
  fwc?: FwcState;
};

// The crew's hands this step.
export type GameControls = {
  stickX: number;
  stickY: number;
  thrust: number;
  flapsLever: number;
  gearDown: boolean;
  speedbrakeLever: number;
  spoilersArmed: boolean;
  autobrakePb?: Exclude<AutobrakeMode, "OFF">;
  brakes?: number; // the toe brakes, 0..1
  // The A/SKID & N/W STRG switch OFF, and the parking brake handle on (a
  // LOSS OF BRAKING's brake panel; without that failure they do nothing).
  askidOff?: boolean;
  parkingBrake?: boolean;
  // The rudder pedals, −1..1, right + (the profile's rudder).
  rudder?: number;
  // The headless crews fly the path through the autopilot's inputs, as the
  // other twins do (sim/headless/scenarios.ts); the game never sets it.
  ap?: { nz: number; rollRate: number };
};

export type GameSetup = {
  p: AircraftProfile;
  wind: WindSetting;
  ctx: AutoflightContext;
  vappKt: number;
};

export type GameTickOut = {
  world: GameWorld;
  before: AircraftState;
  failure: FailureOut | null;
  fwc: FwcOut;
};

export function gameTick(
  w: GameWorld,
  c: GameControls,
  commands: readonly Command[],
  taps: readonly CalloutId[],
  setup: GameSetup,
  dt: number
): GameTickOut {
  const { p } = setup;
  // The ground under the aircraft: the runway's terrain where it has some
  // (Malé), flat at its threshold otherwise; the autoflight's heights
  // and the flight model's ground on it.
  const ground = setup.ctx.ils?.ground;
  const groundElevM = ground ? ground(w.s.x, w.s.y) : setup.ctx.env.groundElevM;
  const ctx =
    groundElevM === setup.ctx.env.groundElevM ? setup.ctx : { ...setup.ctx, env: { ...setup.ctx.env, groundElevM } };
  const air = windAt(setup.wind, w.weather, w.s, dt, groundElevM);
  const wind = w.failure ? addAir(air.air, failureAir(w.failure.plan, w.s, groundElevM)) : air.air;
  // UNRELIABLE SPEED (sim/failures/airdata.ts): the PF's side's FMGC flies
  // on its ADR's speed once its probe ices; once the ADRs cannot be voted
  // the AP and the A/THR are off (no pushbutton engages them), the thrust
  // locked (THR LK) until the levers move, the flight controls in
  // alternate law.
  const speed = w.failure?.speed ?? null;
  const afCtx = speed && speed.iced ? { ...ctx, adrCasKt: speed.pfKt } : ctx;
  let af0 = w.af.af;
  for (const cmd of commands) af0 = applyCommand(p, af0, w.s, cmd, afCtx);
  if (speed && speed.lost) af0 = { ...af0, ap1: false, ap2: false, athr: "OFF" };
  const af = autoflightStep(p, af0, w.s, { lever: c.thrust, stickX: c.stickX, stickY: c.stickY }, afCtx, dt);
  const before = w.s;
  const apOn = af.af.ap1 || af.af.ap2;
  // A LOSS OF BRAKING: the brakes as the failure leaves them and the crew
  // works them (sim/failures/brakes.ts), for the flight model.
  const brakePlan = w.failure?.brk ? w.failure.plan.brakes : null;
  const brakeControls: BrakeControls | null = brakePlan
    ? { pedals: c.brakes ?? 0, askidOff: c.askidOff === true, parkBrk: c.parkingBrake === true }
    : null;
  const brakeOut =
    brakePlan && brakeControls && w.failure?.brk
      ? brakeStep(w.failure.brk.sys, brakePlan, brakeControls, { gsMs: groundSpeed(w.s), onGround: w.s.onGround }, dt)
      : null;
  const s = step(
    p,
    w.s,
    {
      // In an autoland's ROLL OUT the AP steers the nose wheel (the
      // stick's left and right on the runway), until the pilot takes over.
      stickX: af.rollout && apOn ? af.rollout.steer : c.stickX,
      stickY: c.stickY,
      thrust: c.thrust,
      flapsLever: c.flapsLever,
      gearDown: c.gearDown,
      speedbrakeLever: c.speedbrakeLever,
      spoilersArmed: c.spoilersArmed,
      autobrakePb: c.autobrakePb,
      brakes: c.brakes,
      ...(brakeOut ? { wheelBrakes: brakeOut.wheels } : {}),
      // In an autoland's FLARE the AP decrabs with the rudder.
      rudder: af.rudder !== undefined && apOn ? af.rudder : c.rudder,
      ap: c.ap ?? af.ap,
      athr: speed && speed.thrLk !== null ? speed.thrLk : af.athr,
      athrOff: af.athrOff,
      // STALL RECOVERY, and UNRELIABLE SPEED once the ADRs disagree: the
      // flight controls in alternate law.
      ...(w.failure?.plan.altLaw || speed?.lost ? { law: "ALTERNATE" as const } : {}),
    },
    dt,
    { groundElevM, wind }
  );
  const record = recordStep(w.record, before, s, dt, { p, vappKt: setup.vappKt, ils: ctx.ils, ap: apOn });
  const rx = ctx.ils ? ilsReceiver(s, ctx.ils, ilsAntennaUpM(p, s)) : null;
  const failure = w.failure
    ? failureStep(w.failure, {
        p,
        s,
        af: af.af,
        fdPitchDeg: af.fd ? af.fd.pitchDeg : null,
        lever: c.thrust,
        stickY: c.stickY,
        taps,
        groundElevM,
        shortOfRunway: record.touchdown !== null && record.touchdown.distM < 0,
        ils: ctx.ils,
        ...(brakeOut && brakeControls ? { brakes: { out: brakeOut, controls: brakeControls } } : {}),
        speedbrakeLever: c.speedbrakeLever,
        gsDots: rx && rx.gsValid ? rx.gsDots : null,
        locDots: rx && rx.locValid ? rx.locDots : null,
        dt,
      })
    : null;
  // The warning computer, on the step's autoflight before and after it.
  const raFt = radioHeightOr(p, s, groundElevAt(ctx.ils ?? GAME_ILS, s.x, s.y));
  const fwc = fwcStep(w.fwc ?? FWC_INIT, {
    p,
    s,
    af0: w.af.af,
    af: af.af,
    commands,
    raFt,
    locDots: rx && rx.locValid ? rx.locDots : null,
    gsDots: rx && rx.gsValid ? rx.gsDots : null,
    dt,
    // UNRELIABLE SPEED: its OVERSPEED on the PF's side's ADR, its
    // cautions, THR LK.
    ...(failure?.airData
      ? {
          adrCasKt: pfKtOf(failure.airData),
          cautions: airDataCautions(failure.airData),
          thrLocked: failure.airData.thrLk,
        }
      : {}),
  });
  return {
    world: { s, af, weather: air.state, record, failure: failure ? failure.run : null, fwc: fwc.state },
    before,
    failure,
    fwc,
  };
}
