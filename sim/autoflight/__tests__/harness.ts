// Flies the aircraft with the autoflight and a scripted crew, at the
// simulation's 60 Hz: each step the crew acts (controls and commands), the
// autoflight computes its orders, then the flight model steps.
import { step, type Env, type Inputs } from "../../aircraft/integrator";
import type { AircraftProfile } from "../../aircraft/profile";
import type { AircraftState } from "../../aircraft/state";
import type { Command } from "../../content/schema";
import {
  applyCommand,
  autoflightStep,
  type AutoflightContext,
  type AutoflightOutput,
} from "../autoflight";
import type { AutoflightState } from "../types";

export const DT = 1 / 60;

export type CrewAction = {
  controls: Partial<Inputs> & { thrust: number };
  commands?: Command[];
};
export type Crew = (t: number, s: AircraftState, af: AutoflightState, fd?: AutoflightOutput["fd"]) => CrewAction;

export type AfSample = {
  t: number;
  s: AircraftState;
  af: AutoflightState;
  out: AutoflightOutput;
  inputs: Inputs;
};

export function flyWithAutoflight(
  p: AircraftProfile,
  s0: AircraftState,
  af0: AutoflightState,
  ctx: AutoflightContext,
  crew: Crew,
  seconds: number
): AfSample[] {
  const env: Env = ctx.env;
  const out: AfSample[] = [];
  let s = s0;
  let af = af0;
  let fd: AutoflightOutput["fd"];
  const n = Math.round(seconds / DT);
  for (let k = 0; k <= n; k++) {
    const t = k * DT;
    const action = crew(t, s, af, fd);
    for (const c of action.commands ?? []) af = applyCommand(p, af, s, c, ctx);
    const inputs: Inputs = { stickX: 0, stickY: 0, ...action.controls };
    const o = autoflightStep(
      p,
      af,
      s,
      { lever: inputs.thrust, stickX: inputs.stickX, stickY: inputs.stickY },
      ctx,
      DT
    );
    af = o.af;
    fd = o.fd;
    out.push({ t, s, af, out: o, inputs });
    if (k < n) s = step(p, s, { ...inputs, ap: o.ap, athr: o.athr }, DT, env);
  }
  return out;
}

// Runs an action once, the first time its condition holds.
export function once() {
  const done = new Set<string>();
  return (key: string, cond: boolean): boolean => {
    if (!cond || done.has(key)) return false;
    done.add(key);
    return true;
  };
}
