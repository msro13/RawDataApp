// The STALL RECOVERY drill (PRO-ABN-10 p.54; QRH p.109; FCTM AO-020
// p.246), flown through the game's own step with scripted crews: on radar
// vectors in cloud, alternate law, the levers at idle in a turn with the
// speedbrakes out. Hands off, the aircraft stalls and flies into the
// ground; the memory items (push, wings level, then the thrust smoothly and
// the speedbrakes in, a gentle pull once the speed is back, FLAP 1) recover
// it with little height lost; TOGA in the stall, a slow push or an early
// pull lose points. The debrief comes once recovered and climbing.
//
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { step, trimState, type Inputs } from "../../aircraft/integrator";
import { verticalSpeed } from "../../aircraft/kinematics";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { characteristicSpeeds } from "../../aircraft/speeds";
import { MS_TO_FPM, MS_TO_KT, R2D } from "../../units";
import { tasToCas } from "../../world/atmosphere";
import { STALL_LOST_GOOD_FT } from "../assess";
import { DRILLS, drillPlan } from "../catalog";
import { stallAlpha, stallStartState, stallWarnAlpha } from "../stall";
import type { CalloutId } from "../types";
import { fly, type Crew, type CrewView, type Flight } from "./fly";

const drill = DRILLS.STALL;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const neutral = (v: CrewView, speedbrake = v.s.speedbrakeLever) => ({
  stickX: 0,
  stickY: 0,
  thrust: 0,
  flapsLever: v.s.flapsLever,
  gearDown: false,
  speedbrakeLever: speedbrake,
  spoilersArmed: false,
});

const handsOff: Crew = (v) => ({ controls: neutral(v) });
// Hands on, the wrong way: the stick held full back.
const fullBack: Crew = (v) => ({ controls: { ...neutral(v), stickY: 1 } });

// The memory items `reactS` after the warning: the call, the push, wings
// level, the speedbrakes in; out of the stall the thrust smoothly (or
// TOGA at once with `toga`) and FLAP 1; the pull once the speed is within
// 15 kt of VLS (or as the warning stops with `earlyPull`).
function memoryItemsCrew(
  o: {
    reactS?: number;
    toga?: boolean;
    earlyPull?: boolean;
    call?: CalloutId;
  } = {},
): Crew {
  const { reactS = 1, toga = false, earlyPull = false, call = "STALL_I_HAVE_CONTROL" } = o;
  let warnT: number | null = null;
  let fastT: number | null = null;
  let called = false;
  return (v) => {
    const st = v.world.failure?.stall;
    if (warnT === null && st?.warning) warnT = v.t;
    if (warnT === null || v.t - warnT < reactS) return { controls: neutral(v) };
    const taps: CalloutId[] = [];
    if (!called && v.out?.chips) {
      taps.push(call);
      called = true;
    }
    const out = st?.outT != null;
    const cas = tasToCas(v.s.vTAS, -v.s.z) * MS_TO_KT;
    if (fastT === null && out && (earlyPull || cas > characteristicSpeeds(P, v.s).vlsKt - 15)) fastT = v.t;
    const vs = verticalSpeed(v.s) * MS_TO_FPM;
    const q = (v.s.pitchRate ?? 0) * R2D;
    const outS = out ? v.t - warnT - st!.outT! : 0;
    return {
      taps,
      controls: {
        ...neutral(v, 0),
        stickX: clamp(-0.06 * v.s.phi * R2D, -1, 1),
        stickY: fastT === null ? -0.6 : earlyPull ? 0.8 : clamp(0.0005 * (800 - vs) - 0.1 * q, -0.5, 0.5),
        thrust: toga ? 1 : out ? Math.min(0.85, 0.3 + outS * 0.2) : 0,
        flapsLever: out ? 1 : 0,
      },
    };
  };
}

const flyIt = (crew: Crew, seconds = 150): Flight => fly(drill.start, drillPlan("STALL"), crew, seconds);
const item = (f: Flight, label: string) => f.report!.items.find((i) => i.label.startsWith(label));

describe("STALL RECOVERY: the model", () => {
  it("the warning comes before the stall, past CLmax the lift breaks", () => {
    const s = stallStartState();
    assert.ok(stallWarnAlpha(P, s) < stallAlpha(P, s));
    assert.ok(s.speedbrakeLever > 0 && s.thrustCmd === 0);
    const cas = tasToCas(s.vTAS, -s.z) * MS_TO_KT;
    assert.ok(cas > characteristicSpeeds(P, s).vs1gKt + 20, "the speed decays for a while first");
  });

  // Full back stick at idle for a minute: normal law holds α-max, alternate
  // law stalls.
  const pulled = (law?: "ALTERNATE") => {
    let s = {
      ...trimState(P, {
        altFt: 5000,
        casKt: 185,
        mass: P.initMass,
        headingDeg: 0,
      }).state,
      thrustCmd: 0,
    };
    const i: Inputs = {
      stickX: 0,
      stickY: 1,
      thrust: 0,
      flapsLever: 0,
      gearDown: false,
      ...(law ? { law } : {}),
    };
    let maxAlpha = -Infinity;
    for (let k = 0; k < 60 * 60; k++) {
      s = step(P, s, i, 1 / 60);
      maxAlpha = Math.max(maxAlpha, s.alpha - stallAlpha(P, s));
    }
    return maxAlpha;
  };
  it("full back stick: normal law keeps it out of the stall, alternate law stalls", () => {
    assert.ok(pulled() < 0, "normal law: α stays below the stall's");
    assert.ok(pulled("ALTERNATE") > 5 / R2D, "alternate law: well past it");
  });
});

describe("STALL RECOVERY: the drill", () => {
  it("hands off, the aircraft stalls and flies into the ground", () => {
    const f = flyIt(handsOff);
    assert.ok(f.run!.onsetT !== null, "the warning sounds");
    assert.ok(f.run!.stall!.stalledS > 5, "it stalls");
    assert.ok(f.run!.crashed);
    assert.equal(f.report!.score, 0);
    assert.equal(f.report!.grade, "Crash");
  });

  it("full back stick keeps it stalled", () => {
    const f = flyIt(fullBack, 60);
    assert.equal(f.run!.stall!.outT, null);
    assert.ok(f.run!.stall!.stalledS > 20);
  });

  it("the memory items recover it, Textbook", () => {
    const f = flyIt(memoryItemsCrew());
    const r = f.report!;
    assert.ok(!r.crashed);
    assert.ok(r.score >= 90, `${r.score}: ${r.items.map((i) => `${i.label}=${i.value}`).join(" | ")}`);
    assert.equal(r.grade, "Textbook");
    assert.equal(f.run!.stall!.secondT, null);
    assert.equal(item(f, "THRUST")!.verdict, "good");
    assert.equal(item(f, "FLAP 1")!.verdict, "good");
    assert.ok(f.run!.stall!.onsetAltFt - f.run!.stall!.minAltFt < STALL_LOST_GOOD_FT);
    assert.ok(f.run!.vsFpm > 0, "climbing at the debrief");
  });

  it("TOGA in the stall costs the thrust item", () => {
    const f = flyIt(memoryItemsCrew({ toga: true }));
    assert.equal(item(f, "THRUST")!.value, "TOGA in the stall");
    assert.equal(item(f, "THRUST")!.verdict, "poor");
    assert.ok(f.report!.score < 90);
  });

  it("a slow push lets it stall: points and height lost", () => {
    const quick = flyIt(memoryItemsCrew());
    const slow = flyIt(memoryItemsCrew({ reactS: 8 }));
    assert.ok(slow.run!.stall!.stalledS > 2, "it stalls before the push");
    assert.equal(item(slow, "NOSE DOWN")!.verdict, "poor");
    assert.ok(slow.report!.score < quick.report!.score);
    const lost = (f: Flight) => f.run!.stall!.onsetAltFt - f.run!.stall!.minAltFt;
    assert.ok(lost(slow) > lost(quick));
  });

  it("pulling hard as the warning stops stalls it again", () => {
    const f = flyIt(memoryItemsCrew({ earlyPull: true }));
    assert.ok(f.run!.stall!.secondT !== null, "a secondary stall");
    assert.equal(item(f, "FLIGHT PATH")!.value, "stalled again");
    assert.equal(item(f, "FLIGHT PATH")!.verdict, "poor");
  });

  it("the wrong call costs the callout", () => {
    const f = flyIt(memoryItemsCrew({ call: "STALL_TOGA_15" }));
    assert.equal(item(f, '"STALL')!.verdict, "poor");
  });
});
