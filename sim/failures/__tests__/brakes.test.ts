// LOSS OF BRAKING (PRO-ABN-32 p.255; QRH p.65; FCTM AO-032 p.270-271),
// flown through the game's own step with scripted crews: from 400 ft as the
// Challenge, the brakes do nothing after the touchdown; the memory items in
// the QRH's order stop the aircraft, the alternate braking at 1,000 PSI or,
// without it, the parking brake's short applications; the mistakes the QRH
// warns of (the pedals pressed as the switch goes off, too much pressure,
// the parking brake held at speed) lock the wheels and burst the tyres.
//
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { groundSpeed } from "../../aircraft/kinematics";
import { step } from "../../aircraft/integrator";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { MS_TO_KT } from "../../units";
import { RUNWAY_LEFT_GOOD_M } from "../assess";
import { brakesInit, brakeStep, LOCK_AFTER_S, BURST_AFTER_S, MAX_BRK_PSI, pedalPsi } from "../brakes";
import { ALTERNATE_WORKS, DRILLS, drillPlan, surprisePlan } from "../catalog";
import { failureAlerted } from "../engine";
import type { CalloutId } from "../types";
import { approachCrew, fly, type Crew } from "./fly";

const drill = DRILLS.LOSS_OF_BRAKING;
const start = drill.start;
const plan = (alternate: boolean) => drillPlan("LOSS_OF_BRAKING", { seed: 3, alternate });
// The pedals for 1,000 PSI.
const PEDALS_1000 = Math.sqrt(MAX_BRK_PSI / 3000) - 0.01;

type CrewOptions = {
  call?: CalloutId | null;
  rev?: boolean;
  switchS?: number | null; // A/SKID & N/W STRG OFF this long after the touchdown
  pedalsAtSwitch?: number; // the pedals held through the switch
  pedals?: number; // then pressed to this
  park?: "short" | "held" | null; // the parking brake: 0.7 s on, 1.5 s off; or held
  parkS?: number; // from this long after the touchdown
  revAfterS?: number; // REV MAX this long after the touchdown
};

// The landing as the twins fly it, then on the runway the items as asked.
function brakingCrew(o: CrewOptions = {}): Crew {
  const {
    call = "LOSS_OF_BRAKING",
    rev = true,
    switchS = 2,
    pedalsAtSwitch = 0,
    pedals = PEDALS_1000,
    park = null,
    parkS = 4,
    revAfterS = 0,
  } = o;
  const approach = approachCrew(start);
  let tdT: number | null = null;
  let called = false;
  return (v) => {
    const a = approach(v);
    if (tdT === null && v.world.failure?.onsetT != null) tdT = v.t;
    if (tdT === null) return a;
    const t = v.t - tdT;
    const taps: CalloutId[] = [];
    if (!called && call && v.out?.chips) {
      taps.push(call);
      called = true;
    }
    const askidOff = switchS !== null && t >= switchS;
    const before = switchS !== null && t >= switchS - 1 && t < switchS + 0.5;
    const brakes = before ? pedalsAtSwitch : askidOff && t >= switchS! + 1 ? pedals : 0;
    const parkingBrake = park === "held" ? t >= parkS : park === "short" ? t >= parkS && (t - parkS) % 2.2 < 0.7 : false;
    return {
      taps,
      controls: { ...a.controls, thrust: rev && t >= revAfterS ? -1 : 0, brakes, askidOff, parkingBrake },
    };
  };
}

const item = (f: ReturnType<typeof fly>, re: RegExp) => {
  const it = f.report!.items.find((i) => re.test(i.label));
  assert.ok(it, `no item ${re}`);
  return it;
};

describe("LOSS OF BRAKING: the brakes", () => {
  it("give no pressure from the pedals with A/SKID & N/W STRG on, the yellow system's once it is off", () => {
    const st = brakesInit(1);
    const m = { gsMs: 60, onGround: true };
    assert.equal(brakeStep(st, { alternate: true }, { pedals: 1, askidOff: false, parkBrk: false }, m, 0.1).psi, 0);
    assert.equal(brakeStep(st, { alternate: true }, { pedals: 0.5, askidOff: true, parkBrk: false }, m, 0.1).psi, pedalPsi(0.5));
    assert.equal(brakeStep(st, { alternate: false }, { pedals: 1, askidOff: true, parkBrk: false }, m, 0.1).psi, 0);
  });

  it("lock at speed above the limit, and burst the tyres if kept locked; slow, any pressure", () => {
    let st = brakesInit(1);
    const c = { pedals: 1, askidOff: true, parkBrk: false };
    let burst = false;
    for (let t = 0; t < LOCK_AFTER_S + BURST_AFTER_S + 0.1; t += 0.05) {
      const o = brakeStep(st, { alternate: true }, c, { gsMs: 50, onGround: true }, 0.05);
      st = o.state;
      burst ||= o.burstNow;
    }
    assert.ok(burst);
    st = brakesInit(1);
    for (let t = 0; t < 3; t += 0.05) st = brakeStep(st, { alternate: true }, c, { gsMs: 8, onGround: true }, 0.05).state;
    assert.equal(st.burst, false);
    assert.equal(st.locked, false);
  });

  it("the parking brake uses the accumulator, each application some of it", () => {
    let st = brakesInit(1);
    const m = { gsMs: 5, onGround: true };
    for (let k = 0; k < 4; k++) {
      st = brakeStep(st, { alternate: false }, { pedals: 0, askidOff: true, parkBrk: true }, m, 0.5).state;
      st = brakeStep(st, { alternate: false }, { pedals: 0, askidOff: true, parkBrk: false }, m, 0.5).state;
    }
    assert.equal(st.apps, 4);
    assert.ok(st.accuPsi < 3000 - 4 * 250 + 1, String(st.accuPsi));
  });

  it("leave the flight model as it was without the failure (no wheelBrakes)", () => {
    const s = { ...fly(start, null, approachCrew(start), 60).world.s };
    const a = step(P, s, { stickX: 0, stickY: 0, thrust: 0, brakes: 0.5 }, 1 / 60);
    const b = step(P, s, { stickX: 0, stickY: 0, thrust: 0, brakes: 0.5, wheelBrakes: undefined }, 1 / 60);
    assert.deepEqual(a, b);
  });
});

describe("LOSS OF BRAKING: the drill", () => {
  it("starts at 400 ft, comes at the touchdown, and the normal brakes and the autobrake do nothing", () => {
    // No crew on the brakes: the pedals pressed, A/SKID on, the autobrake
    // armed, idle reverse: it rolls off the runway's end.
    const f = fly(start, plan(true), brakingCrew({ switchS: null, rev: false, pedals: 1, call: null }), 200);
    assert.ok(f.run!.onsetT !== null && failureAlerted(f.run));
    assert.equal(f.run!.brk!.excursion, "end");
    assert.equal(f.report!.crashed, true);
  });

  it("with the alternate braking: the items in order at 1,000 PSI stop well inside the runway, textbook", () => {
    const f = fly(start, plan(true), brakingCrew(), 200);
    const r = f.report!;
    assert.equal(r.crashed, false);
    assert.ok(r.score >= 90, `${r.score}: ${JSON.stringify(r.items)}`);
    assert.equal(item(f, /^Tyres/).value, "intact");
    assert.equal(item(f, /MAX BRK PR/).verdict, "good");
    assert.match(item(f, /PARKING BRAKE/).value, /not needed/);
    const b = f.run!.brk!;
    assert.ok(3106 - b.stopDistM! > RUNWAY_LEFT_GOOD_M);
    assert.ok(groundSpeed(f.world.s) * MS_TO_KT < 1);
  });

  it("the pedals pressed as the switch goes off: full pressure at once, the wheels lock and the tyres burst", () => {
    const f = fly(start, plan(true), brakingCrew({ pedalsAtSwitch: 1, pedals: 1 }), 200);
    assert.equal(item(f, /BRAKE PEDALS \.\.\.\. RELEASE/).verdict, "poor");
    assert.match(item(f, /^Tyres/).value, /burst/);
    assert.equal(item(f, /MAX BRK PR/).verdict, "poor");
  });

  it("over 1,000 PSI briefly is fair, a little over the limit is not judged a mistake", () => {
    const over = fly(start, plan(true), brakingCrew({ pedals: Math.sqrt(1250 / 3000) }), 200);
    assert.equal(item(over, /MAX BRK PR/).verdict, "poor");
    assert.equal(item(over, /^Tyres/).value, "intact"); // under the lock
    const within = fly(start, plan(true), brakingCrew({ pedals: Math.sqrt(1080 / 3000) }), 200);
    assert.equal(item(within, /MAX BRK PR/).verdict, "good");
  });

  it("without the alternate braking: the parking brake's short applications stop it, the tyres intact", () => {
    const f = fly(start, plan(false), brakingCrew({ park: "short" }), 200);
    const r = f.report!;
    assert.match(r.title, /no alternate/);
    assert.equal(r.crashed, false);
    assert.equal(item(f, /PARKING BRAKE/).verdict, "good");
    assert.equal(item(f, /^Tyres/).value, "intact");
    assert.equal(item(f, /MAX BRK PR/).verdict, "info");
    assert.ok(f.run!.brk!.sys.apps > 3);
  });

  it("the parking brake held at speed bursts the tyres", () => {
    const f = fly(start, plan(false), brakingCrew({ park: "held" }), 200);
    assert.match(item(f, /^Tyres/).value, /burst/);
  });

  it("the parking brake used with the alternate braking working, or before trying it, costs its points", () => {
    const needless = fly(start, plan(true), brakingCrew({ park: "short" }), 200);
    assert.equal(item(needless, /PARKING BRAKE/).verdict, "poor");
    const early = fly(start, plan(false), brakingCrew({ park: "short", parkS: 1, switchS: 6 }), 200);
    assert.match(item(early, /PARKING BRAKE/).value, /before A\/SKID/);
  });

  it("order counts: A/SKID & N/W STRG off before REV MAX is out of order", () => {
    const f = fly(start, plan(true), brakingCrew({ revAfterS: 4 }), 200);
    const it = item(f, /A\/SKID/);
    assert.match(it.value, /before REV MAX/);
    assert.equal(it.verdict, "fair");
  });

  it("a wrong callout is named and costs its points", () => {
    const f = fly(start, plan(true), brakingCrew({ call: "NO_DECEL" }), 200);
    const it = item(f, /LOSS OF BRAKING/);
    assert.match(it.value, /NO DECEL/);
    assert.equal(it.verdict, "poor");
  });

  it("the alternate braking works in most runs, not all", () => {
    const n = Array.from({ length: 400 }, (_, k) => drillPlan("LOSS_OF_BRAKING", { seed: k + 1 }).brakes!.alternate).filter(Boolean).length;
    assert.ok(Math.abs(n / 400 - ALTERNATE_WORKS) < 0.08, String(n));
  });

  it("may come as a surprise on any approach", () => {
    const ids = Array.from({ length: 200 }, (_, k) => surprisePlan({ distNm: 3, angleDeg: 0, side: "R" }, k + 1)?.id);
    assert.ok(ids.includes("LOSS_OF_BRAKING"));
  });

  it("is in the drill list with its callout among the chips", () => {
    assert.equal(drill.callout, "LOSS_OF_BRAKING");
    assert.ok(drill.challengeStart);
  });
});
