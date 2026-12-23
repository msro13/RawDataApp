// The flight game's loops for the flight state (components/flightgame/sound/
// mix.ts): the engines and the airflow, one recording since 23 Dec 2026,
// follow both the thrust and the airspeed.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { LOOP_NAMES, mixFor } from "@/components/flightgame/sound/mix";
import { A320CEO_CFM56 as P } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "@/sim/aircraft/state";
import { flightGameStart } from "@/sim/headless/scenarios";

const at = (change: Partial<AircraftState>): AircraftState => ({ ...flightGameStart(), ...change });
const engine = (change: Partial<AircraftState>) => mixFor(P, at(change)).engine;

describe("the engines and the airflow", () => {
  it("grow with the thrust, the pitch rising a few per cent", () => {
    const [idle, toga] = [engine({ n1: P.n1Idle }), engine({ n1: 1 })];
    assert.ok(toga.gain > idle.gain * 1.2, `${idle.gain.toFixed(2)} to ${toga.gain.toFixed(2)}`);
    assert.ok(toga.rate > idle.rate && toga.rate < 1.06 && idle.rate > 0.94, `${idle.rate} to ${toga.rate}`);
  });

  it("grow with the airspeed at the same thrust", () => {
    const [slow, fast] = [engine({ n1: 0.5, vTAS: 65 }), engine({ n1: 0.5, vTAS: 125 })];
    assert.ok(fast.gain > slow.gain * 1.2, `${slow.gain.toFixed(2)} to ${fast.gain.toFixed(2)}`);
  });

  it("are still heard at a stop with the engines at idle", () => {
    assert.ok(engine({ n1: P.n1Idle, vTAS: 0 }).gain > 0.2);
  });

  it("stop with everything else after a crash", () => {
    const mix = mixFor(P, at({ crashed: true }));
    for (const name of LOOP_NAMES) assert.equal(mix[name].gain, 0, name);
  });
});
