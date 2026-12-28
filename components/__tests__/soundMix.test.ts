// Cockpit audio follows thrust and airspeed on both aircraft. The A320
// also mixes four N1 bands, airflow and separate gear and flap motors.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { A350_GAME } from "@/sim/aircraft/profiles/a350-game";
import { CFM, CFM_RIGHT, LOOP_NAMES, mixFor, soundEvents } from "@/components/flightgame/sound/mix";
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

describe("A320 cockpit sound", () => {
  it("crossfades adjacent fan speeds without dips, following spool speed rather than the lever", () => {
    let last = 0;
    for (let n = 20; n <= 100; n++) {
      const mix = mixFor(P, at({ n1: n / 100, thrustCmd: 0 }));
      const levels = CFM.map(name => mix[name].gain);
      const power = Math.hypot(...levels);
      assert.ok(power > last, "no dip at " + n);
      assert.ok(levels.filter(x => x > 0).length <= 2);
      last = power;
    }
    const low = mixFor(P, at({ n1: 0.25, thrustCmd: 1 }));
    assert.ok(low.idle.gain > 0 && low.takeoff.gain === 0);
    const high = mixFor(P, at({ n1: 0.98 }));
    assert.deepEqual(high.takeoff, high.takeoffRight);
  });

  it("winds down just the failed side", () => {
    const normal = mixFor(P, at({ n1: 0.98 }));
    for (const side of ["L", "R"] as const) {
      const failed = mixFor(P, at({ n1: 0.98 }), { side, n1: 0.02 });
      const [live, dead] = side === "L" ? [CFM_RIGHT, CFM] : [CFM, CFM_RIGHT];
      for (const layer of live) assert.deepEqual(failed[layer], normal[layer]);
      assert.equal(failed[dead[3]].gain, 0);
      assert.ok(failed[dead[0]].gain > 0);
      const stopped = mixFor(P, at({ n1: 0.98 }), { side, n1: 0 });
      for (const layer of dead) assert.equal(stopped[layer].gain, 0);
    }
  });

  it("matches the two fan tones at each crossover", () => {
    const hz = [94.8, 191.7, 256.9, 273.2];
    for (const [i, n1] of [0.39, 0.655, 0.88].entries()) {
      const mix = mixFor(P, at({ n1 }));
      const a = mix[CFM[i]], b = mix[CFM[i + 1]];
      assert.ok(Math.abs(a.gain - b.gain) < 1e-6);
      assert.ok(Math.abs(a.rate * hz[i] - b.rate * hz[i + 1]) < 1);
    }
  });

  it("uses airspeed for wind, ground contact for rolling and independent motors for flaps and gear", () => {
    const clean = at({ gearPos: 1, confTarget: 3, confPos: 3, onGround: false });
    const slow = mixFor(P, { ...clean, vTAS: 60 });
    const fast = mixFor(P, { ...clean, vTAS: 95 });
    assert.ok(fast.wind.gain > slow.wind.gain && fast.wind.rate > slow.wind.rate);
    assert.equal(fast.runway.gain + fast.gear.gain + fast.flaps.gain, 0);
    assert.ok(mixFor(P, { ...clean, onGround: true }).runway.gain > 0);
    const gear = mixFor(P, { ...clean, gearPos: 0.2 });
    assert.ok(gear.gear.gain > 0 && gear.flaps.gain === 0);
    const flaps = mixFor(P, { ...clean, confTarget: 4 });
    assert.ok(flaps.flaps.gain > 0 && flaps.gear.gain === 0);
    const both = mixFor(P, { ...clean, confTarget: 4, gearPos: 0.4 });
    assert.ok(both.gear.gain > 0 && both.flaps.gain > 0 && both.hydraulic.gain === 0);
  });

  it("plays the lever, lock and wheels once each", () => {
    const up = at({ gearDown: false, gearPos: 0, onGround: false });
    const start = { ...up, gearDown: true, gearPos: 0.01 };
    const locked = { ...start, gearPos: 1 };
    const landed = { ...locked, onGround: true, landed: true };
    assert.deepEqual(soundEvents(up, start), { click: true });
    assert.deepEqual(soundEvents(start, { ...start, gearPos: 0.5 }), {});
    assert.deepEqual(soundEvents(start, locked), { gearLock: true });
    assert.deepEqual(soundEvents(locked, locked), {});
    assert.ok(soundEvents(locked, landed).touchdown);
    assert.deepEqual(soundEvents(landed, landed), {});
  });

  it("leaves the widebody on the original engine, runway and hydraulic loops", () => {
    const mix = mixFor(A350_GAME, at({ gearPos: 0.3, n1: 0.85 }));
    assert.equal(mix.hydraulic.gain, 0.25);
    for (const name of [...CFM, ...CFM_RIGHT, "gear", "flaps", "wind"] as const) assert.equal(mix[name].gain, 0);
  });
});
