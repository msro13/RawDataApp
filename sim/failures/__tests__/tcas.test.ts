// The TCAS drill (TCAS WARNINGS, PRO-ABN-34 p.302; QRH p.80), flown
// through the game's own step with scripted crews: coupled on the ILS, an
// intruder crossing the final at the aircraft's height gives a TA, then a
// CLIMB RA; the memory items keep the two apart, carrying on with the AP
// does not; the debrief scores what was done.
//
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { verticalSpeed } from "../../aircraft/kinematics";
import { AF_CONTROLS } from "../../autoflight/autoflight";
import type { Command } from "../../content/schema";
import { efisFdCommands } from "../../headless/scenarios";
import { MS_TO_FPM, NM_TO_M, R2D } from "../../units";
import { GAME_ILS } from "../../world/runways";
import {
  modifiedTauS,
  raSectors,
  sensitivityLevel,
  TCAS_INIT,
  tcasStep,
  trafficGeometry,
  type Intruder,
} from "../../world/traffic";
import { failureReport } from "../assess";
import { DRILLS, drillPlan, surprisePlan } from "../catalog";
import { failureAlerted } from "../engine";
import { ALIM_FT, placeIntruder, TCAS_LEAD_S } from "../tcas";
import type { CalloutId } from "../types";
import { approachCrew, fly, type Crew, type CrewView } from "./fly";

const drill = DRILLS.TCAS_RA;
const start = drill.start;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Coupled: hands off, the levers in CL; the AP and the A/THR fly the ILS.
const coupledControls = (v: CrewView) => ({
  stickX: 0,
  stickY: 0,
  thrust: P.leverCl,
  flapsLever: v.s.flapsLever,
  gearDown: v.s.gearDown,
  speedbrakeLever: 0,
  spoilersArmed: v.s.spoilersArmed,
});

// The memory items: the callout at the TA; `reactS` after the RA the AP
// off (the takeover pushbutton), both FDs off, the V/S flown to `vsFpm`
// (in the green), TOGA `gaS` after the RA (the go-around), wings level.
function memoryItemsCrew(o: { reactS?: number; vsFpm?: number; gaS?: number; call?: CalloutId | null; fds?: boolean } = {}): Crew {
  const { reactS = 1, vsFpm = 1750, gaS = 6, call = "TCAS_I_HAVE_CONTROL", fds = true } = o;
  let called = false;
  let raT: number | null = null;
  let pressed = false;
  return (v) => {
    const tc = v.world.failure?.tcas;
    const taps: CalloutId[] = [];
    if (!called && call && v.out?.chips) {
      taps.push(call);
      called = true;
    }
    if (raT === null && tc?.raT != null) raT = v.t;
    if (raT === null || v.t - raT < reactS) return { taps, controls: coupledControls(v) };
    const commands: Command[] = [];
    const af = v.world.af.af;
    if (!pressed) {
      pressed = true;
      commands.push({ press: AF_CONTROLS.AP_DISC });
      if (fds) commands.push(...efisFdCommands(af));
    }
    const vs = verticalSpeed(v.s) * MS_TO_FPM;
    const q = (v.s.pitchRate ?? 0) * R2D;
    return {
      taps,
      commands,
      controls: {
        ...coupledControls(v),
        stickX: clamp(-0.06 * v.s.phi * R2D, -1, 1),
        stickY: clamp(0.0008 * (vsFpm - vs) - 0.1 * q, -1, 1),
        thrust: v.t - raT >= gaS ? 1 : P.leverCl,
      },
    };
  };
}

// Carries on, coupled, through the TA and the RA.
const carryOnCrew: Crew = (v) => ({ controls: coupledControls(v) });

const SECONDS = 160;

describe("TCAS logic", () => {
  it("TA only below 900 ft descending, SL3 to 2,350 ft, SL4 above", () => {
    assert.equal(sensitivityLevel(850, false).raTauS, null);
    assert.equal(sensitivityLevel(950, false).sl, 3);
    assert.equal(sensitivityLevel(1000, true).sl, 2);
    assert.equal(sensitivityLevel(2000, false).alimFt, 300);
    assert.equal(sensitivityLevel(2500, false).sl, 4);
  });
  it("tau: the range over the closure, shortened by DMOD; none when opening", () => {
    const own = { x: 0, y: 0, altM: 500, vn: 0, ve: 70, vu: 0 };
    const i: Intruder = { x: 0, y: 3000, altM: 500, vn: 0, ve: -50, vu: 0 };
    const g = trafficGeometry(own, i);
    assert.ok(Math.abs(g.rangeRateMs + 120) < 1e-9);
    assert.ok(Math.abs(modifiedTauS(g, 0) - 25) < 1e-9);
    assert.ok(modifiedTauS(g, 0.2) < 25);
    assert.equal(modifiedTauS(trafficGeometry(own, { ...i, ve: 100 }), 0.2), Infinity);
  });
  it("a TA, then a CLIMB RA when the intruder is below, CLEAR OF CONFLICT as the range opens", () => {
    let tc = TCAS_INIT;
    const own = { x: 0, y: 0, altM: 500, vn: 0, ve: 70, vu: -4 };
    const events: string[] = [];
    let i: Intruder = { x: 0, y: 70 * 40 + 50 * 40, altM: 500 - 4 * 40, vn: 0, ve: -50, vu: 0 };
    let o = own;
    for (let t = 0; t < 60; t += 0.1) {
      const g = trafficGeometry(o, i);
      const r = tcasStep(tc, g, { t, raFt: (o.altM / 0.3048), climbing: false, airborne: true });
      tc = r.state;
      if (r.taOnset) events.push(`TA ${t.toFixed(1)}`);
      if (r.raOnset) events.push(`RA ${r.raOnset} ${t.toFixed(1)}`);
      if (r.clearOnset) events.push(`CLEAR ${t.toFixed(1)}`);
      o = { ...o, y: o.y + o.ve * 0.1, altM: o.altM + o.vu * 0.1 };
      i = { ...i, y: i.y + i.ve * 0.1 };
    }
    assert.equal(events.length, 3, events.join(", "));
    assert.match(events[0], /^TA /);
    assert.match(events[1], /^RA CLIMB /);
    assert.match(events[2], /^CLEAR /);
    const taT = Number(events[0].split(" ")[1]);
    const raT = Number(events[1].split(" ")[2]);
    assert.ok(raT - taT > 5 && raT - taT < 15, `TA ${taT}, RA ${raT}`);
  });
  it("the sectors: CLIMB's green 1,500 to 2,000 fpm, red below", () => {
    const s = raSectors("CLIMB");
    assert.deepEqual(s.green, [1500, 2000]);
    assert.equal(s.red[1], 1500);
  });
});

describe("the TCAS drill's intruder", () => {
  it("is put on its line only once established, the meeting about a minute ahead", () => {
    const plan = drillPlan("TCAS_RA", { seed: 7 }).traffic!;
    const c = GAME_ILS.runwayCourseRad;
    const at = (distNm: number, crossM = 0) => ({
      t: 0,
      dt: 1 / 60,
      x: GAME_ILS.thresholdX_m - Math.cos(c) * distNm * NM_TO_M - Math.sin(c) * crossM,
      y: GAME_ILS.thresholdY_m - Math.sin(c) * distNm * NM_TO_M + Math.cos(c) * crossM,
      altM: 700,
      vn: Math.cos(c) * 75,
      ve: Math.sin(c) * 75,
      vu: -4,
      trackRad: c,
      raFt: 2300,
      airborne: true,
      ap: true,
      fds: true,
      toga: false,
      alphaProt: false,
      ils: GAME_ILS,
    });
    const lead = (TCAS_LEAD_S * 75) / NM_TO_M;
    assert.equal(placeIntruder(plan, at(plan.cpaNm + lead + 0.5)), null);
    assert.ok(placeIntruder(plan, at(plan.cpaNm + lead - 0.2)));
    assert.equal(placeIntruder(plan, at(plan.cpaNm + lead - 0.2, 900)), null);
  });
});

describe("the TCAS drill", () => {
  const seeds = [1, 2, 3, 4, 5];
  it("starts coupled: AP1, both FDs, A/THR active, LOC and G/S", () => {
    const f = fly(start, drillPlan("TCAS_RA", { seed: 1 }), carryOnCrew, 2);
    const af = f.world.af.af;
    assert.ok(af.ap1 && af.fd1 && af.fd2);
    assert.equal(af.athr, "ACTIVE");
    assert.equal(af.lateral, "LOC");
    assert.equal(af.vertical, "G/S");
  });
  for (const seed of seeds) {
    it(`seed ${seed}: a TA, then a CLIMB RA above 900 ft; the memory items keep the separation`, () => {
      const f = fly(start, drillPlan("TCAS_RA", { seed }), memoryItemsCrew(), SECONDS);
      const tc = f.run!.tcas!;
      assert.ok(tc.taT !== null, "no TA");
      assert.ok(tc.raT !== null, "no RA");
      assert.equal(tc.sense, "CLIMB");
      assert.ok(tc.raT - tc.taT >= 5, `TA ${tc.taT.toFixed(1)} s, RA ${tc.raT.toFixed(1)} s`);
      const raSample = f.samples.find((s) => s.t >= tc.raT!);
      const raFt = raSample ? -raSample.s.z * 3.28084 : 0;
      assert.ok(raFt > 900, `RA at ${raFt.toFixed(0)} ft`);
      assert.ok(!tc.collided && !f.run!.crashed);
      assert.ok(tc.sepAtCpaFt >= ALIM_FT, `separation ${tc.sepAtCpaFt.toFixed(0)} ft`);
      assert.ok(tc.clearT !== null, "no CLEAR OF CONFLICT");
      assert.ok(f.run!.done);
      const rep = failureReport(f.run!)!;
      assert.equal(rep.failure, "TCAS_RA");
      assert.ok(rep.score >= 90, `score ${rep.score}: ${JSON.stringify(rep.items.filter((i) => i.lost > 0))}`);
      assert.ok(failureAlerted(f.run));
    });
  }
  it("carrying on with the AP coupled meets the traffic", () => {
    let collided = 0;
    for (const seed of seeds) {
      const f = fly(start, drillPlan("TCAS_RA", { seed }), carryOnCrew, SECONDS);
      const tc = f.run!.tcas!;
      assert.ok(tc.raT !== null);
      assert.ok(tc.sepAtCpaFt < ALIM_FT / 2, `seed ${seed}: separation ${tc.sepAtCpaFt.toFixed(0)} ft`);
      const rep = failureReport(f.run!)!;
      if (tc.collided) {
        collided += 1;
        assert.equal(rep.score, 0);
        assert.equal(rep.grade, "Collision");
      }
      const ap = rep.items.find((i) => i.label.startsWith("AP"))!;
      assert.equal(ap.verdict, "poor");
    }
    assert.ok(collided >= 3, `${collided} of ${seeds.length} collided`);
  });
  it("slow and timid: late AP off, a shallow climb, no go-around, lose points", () => {
    const f = fly(start, drillPlan("TCAS_RA", { seed: 2 }), memoryItemsCrew({ reactS: 7, vsFpm: 900, gaS: 999, fds: false }), SECONDS);
    const rep = failureReport(f.run!)!;
    const v = (prefix: string) => rep.items.find((i) => i.label.startsWith(prefix))!.verdict;
    assert.equal(v("AP"), "poor");
    assert.equal(v("BOTH FDs"), "poor");
    assert.equal(v("PITCH"), "poor");
    assert.equal(v("GO AROUND"), "poor");
    assert.ok(rep.score < 50, `score ${rep.score}`);
  });
  it("a wrong call costs the callout's points", () => {
    const f = fly(start, drillPlan("TCAS_RA", { seed: 3 }), memoryItemsCrew({ call: "PULL_UP_TOGA" }), SECONDS);
    const rep = failureReport(f.run!)!;
    const c = rep.items[0];
    assert.equal(c.verdict, "poor");
    assert.match(c.value, /PULL UP TOGA/);
  });
});

describe("a surprise TCAS", () => {
  it("is drawn where the start joins the localizer far enough out, not by the start's distance (an intercept joins closer in)", () => {
    // 7.4 NM with a 60° intercept joins at about 5.5 NM: never a TCAS.
    for (let seed = 1; seed <= 100; seed++) assert.notEqual(surprisePlan({ distNm: 7.4, angleDeg: 60, side: "R" }, seed)?.id, "TCAS_RA");
    assert.ok(Array.from({ length: 100 }, (_, i) => surprisePlan({ distNm: 12, angleDeg: 30, side: "R" }, i + 1)?.id).includes("TCAS_RA"));
  });

  it("comes on a hand-flown approach from an intercept, as on the screen (uncoupled), and the AP is 'not engaged'", () => {
    const st = { distNm: 12, angleDeg: 30, side: "R" as const };
    const seed = Array.from({ length: 100 }, (_, i) => i + 1).find((k) => surprisePlan(st, k)?.id === "TCAS_RA")!;
    const plan = surprisePlan(st, seed)!;
    const f = fly(st, plan, approachCrew(st, { track: true }), 420, seed, true);
    assert.equal(f.samples[0].s.flapsLever < 4 && !f.world.af.af.ap1, true, "hand flown");
    const tc = f.run!.tcas!;
    assert.ok(tc.taT !== null, "the TA came");
    assert.ok(tc.raT !== null, "then the RA");
    const ap = failureReport(f.run!)!.items.find((i) => /AP/.test(i.label))!;
    assert.equal(ap.value, "not engaged");
  });

  it("is drawn on a start far enough out, never on a short final", () => {
    let tcas = 0;
    for (let seed = 1; seed <= 200; seed++) {
      if (surprisePlan({ distNm: 12, angleDeg: 0, side: "R" }, seed)?.id === "TCAS_RA") tcas += 1;
      assert.notEqual(surprisePlan({ distNm: 5, angleDeg: 0, side: "R" }, seed)?.id, "TCAS_RA");
    }
    assert.ok(tcas > 30, `${tcas} of 200`);
  });
});
