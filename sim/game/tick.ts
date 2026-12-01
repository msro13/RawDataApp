// One step of the flight game, as the screen runs it 60 times a second and
// the headless tests fly it: the wind (and a failure's microburst), the
// crew's pushbutton presses, the autoflight, the flight model, the landing
// recorder and the failure's memory items (a TCAS drill's intruder too). Pure: the screen keeps the
// world in refs and draws it; the tests script the crew.
import { step } from "../aircraft/integrator";
import type { AutobrakeMode, AircraftProfile } from "../aircraft/profile";
import type { AircraftState } from "../aircraft/state";
import { applyCommand, autoflightStep, type AutoflightContext, type AutoflightOutput } from "../autoflight/autoflight";
import type { Command } from "../content/schema";
import { failureAir, failureStep, type FailureOut, type FailureRun } from "../failures/engine";
import type { CalloutId } from "../failures/types";
import { addAir } from "../world/microburst";
import { windAt, type WindSetting, type WindState } from "../world/wind";
import { recordStep, type LandingRecord } from "./landing";

export type GameWorld = {
  s: AircraftState;
  af: AutoflightOutput;
  weather: WindState;
  record: LandingRecord;
  failure: FailureRun | null;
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
  brakes?: number;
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
  let af0 = w.af.af;
  for (const cmd of commands) af0 = applyCommand(p, af0, w.s, cmd, ctx);
  const af = autoflightStep(p, af0, w.s, { lever: c.thrust, stickX: c.stickX, stickY: c.stickY }, ctx, dt);
  const before = w.s;
  const apOn = af.af.ap1 || af.af.ap2;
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
      ap: c.ap ?? af.ap,
      athr: af.athr,
      athrOff: af.athrOff,
    },
    dt,
    { groundElevM, wind }
  );
  const record = recordStep(w.record, before, s, dt, { p, vappKt: setup.vappKt, ils: ctx.ils, ap: apOn });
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
        dt,
      })
    : null;
  return {
    world: { s, af, weather: air.state, record, failure: failure ? failure.run : null },
    before,
    failure,
  };
}
