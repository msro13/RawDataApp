// The EGPWS drill (EGPWS ALERTS, PRO-ABN-34 p.278; QRH p.78), flown through
// the game's own step with scripted crews: on radar vectors in cloud, AP1
// in V/S toward a wrong altitude, a hill ahead; TERRAIN AHEAD, then TERRAIN
// AHEAD, PULL UP. Carrying on flies into the hill; the memory items clear
// it; a slow crew loses points; levelling off on the caution alone avoids
// the warning. The debrief comes once the escape is safe.
//
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { verticalSpeed } from "../../aircraft/kinematics";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { AF_CONTROLS } from "../../autoflight/autoflight";
import type { Command } from "../../content/schema";
import { FT_TO_M, MS_TO_FPM, R2D } from "../../units";
import { groundElevAt } from "../../world/ils";
import { GAME_ILS } from "../../world/runways";
import { CLEAR_GOOD_FT } from "../assess";
import { DRILLS, drillPlan } from "../catalog";
import { conflictS, egpwsHill, hillElevM, terrainStep, TERRAIN_INIT, withHill } from "../terrain";
import type { CalloutId } from "../types";
import { fly, type Crew, type CrewView, type Flight } from "./fly";

const drill = DRILLS.EGPWS;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Hands off: the AP flies, the levers in CL, the speedbrakes as they were.
const handsOff = (v: CrewView, speedbrake = v.s.speedbrakeLever) => ({
  stickX: 0,
  stickY: 0,
  thrust: P.leverCl,
  flapsLever: v.s.flapsLever,
  gearDown: v.s.gearDown,
  speedbrakeLever: speedbrake,
  spoilersArmed: v.s.spoilersArmed,
});

const carryOn: Crew = (v) => ({ controls: handsOff(v) });

// The memory items `reactS` after the warning: the call, the AP off,
// full back stick, TOGA, the speedbrakes in (unless `keepSpeedbrakes`),
// wings level.
function memoryItemsCrew(o: { reactS?: number; call?: CalloutId; keepSpeedbrakes?: boolean } = {}): Crew {
  const { reactS = 1.5, call = "PULL_UP_TOGA", keepSpeedbrakes = false } = o;
  let warnT: number | null = null;
  let pressed = false;
  let called = false;
  return (v) => {
    if (warnT === null && v.out?.terrain === "WARNING") warnT = v.t;
    if (warnT === null || v.t - warnT < reactS) return { controls: handsOff(v) };
    const taps: CalloutId[] = [];
    if (!called && v.out?.chips) {
      taps.push(call);
      called = true;
    }
    const commands: Command[] = pressed ? [] : [{ press: AF_CONTROLS.AP_DISC }];
    pressed = true;
    return {
      taps,
      commands,
      controls: {
        ...handsOff(v, keepSpeedbrakes ? v.s.speedbrakeLever : 0),
        stickX: clamp(-0.06 * v.s.phi * R2D, -1, 1),
        stickY: 1,
        thrust: 1,
      },
    };
  };
}

// On the caution: the AP off, the speedbrakes in, a 1,000 fpm climb.
function cautionCrew(reactS = 2): Crew {
  let cautionT: number | null = null;
  let pressed = false;
  return (v) => {
    if (cautionT === null && v.out?.terrain === "CAUTION") cautionT = v.t;
    if (cautionT === null || v.t - cautionT < reactS) return { controls: handsOff(v) };
    const commands: Command[] = pressed ? [] : [{ press: AF_CONTROLS.AP_DISC }];
    pressed = true;
    const vs = verticalSpeed(v.s) * MS_TO_FPM;
    const q = (v.s.pitchRate ?? 0) * R2D;
    return {
      commands,
      controls: {
        ...handsOff(v, 0),
        stickX: clamp(-0.06 * v.s.phi * R2D, -1, 1),
        stickY: clamp(0.0008 * (1000 - vs) - 0.1 * q, -1, 1),
      },
    };
  };
}

const SECONDS = 150;
const flyDrill = (crew: Crew): Flight => fly(drill.start, drillPlan("EGPWS"), crew, SECONDS);
const firstT = (f: Flight, alert: "CAUTION" | "WARNING") => f.samples.find((x) => x.out?.terrain === alert)?.t ?? null;
const item = (f: Flight, prefix: string) => f.report!.items.find((i) => i.label.startsWith(prefix))!;

describe("EGPWS terrain look-ahead", () => {
  it("the hill is in the drill's ground, nowhere else", () => {
    const h = egpwsHill();
    const ils = withHill(GAME_ILS, h);
    assert.ok(Math.abs(ils.ground!(h.north, h.east) - groundElevAt(GAME_ILS, h.north, h.east) - h.topM) < 1e-6);
    assert.ok(hillElevM(h, h.north + 4 * h.radiusM, h.east) < 1);
    assert.equal(drillPlan("EGPWS").hill?.topM, h.topM);
  });
  it("a conflict within a minute is the caution, within 30 s the warning; level and clear, none", () => {
    const flat = () => 0;
    const at = (altFt: number, vsFpm: number) =>
      conflictS(flat, { x: 0, y: 0, altM: altFt * FT_TO_M, trackRad: 0, gsMs: 100, vsMs: vsFpm / MS_TO_FPM });
    assert.equal(at(1000, 0), null);
    assert.ok((at(1000, -1500) ?? 0) > 30);
    assert.ok((at(500, -1500) ?? Infinity) <= 30);
    assert.equal(terrainStep(TERRAIN_INIT, 45, true, 0.1).alert, "CAUTION");
    assert.equal(terrainStep(TERRAIN_INIT, 20, true, 0.1).alert, "WARNING");
    assert.equal(terrainStep(TERRAIN_INIT, 20, false, 0.1).alert, null);
    // Held a moment when it goes.
    const warned = terrainStep(TERRAIN_INIT, 20, true, 0.1);
    assert.equal(terrainStep(warned, null, true, 0.5).alert, "WARNING");
  });
});

describe("EGPWS drill", () => {
  it("starts on vectors: AP1 in HDG and V/S, the speedbrakes out, in cloud", () => {
    const f = fly(drill.start, drillPlan("EGPWS"), carryOn, 0.1);
    const af = f.world.af.af;
    assert.ok(af.ap1);
    assert.equal(af.vertical, "V/S");
    assert.equal(af.lateral, "HDG");
    assert.ok(f.samples[0].s.speedbrakeLever > 0.3);
    assert.ok(drill.ceilingFt !== null && drill.ceilingFt < 1000);
  });
  it("carrying on: the caution at once, the warning some 10 s later, the hill about 40 s in", () => {
    const f = flyDrill(carryOn);
    const c = firstT(f, "CAUTION")!;
    const w = firstT(f, "WARNING")!;
    assert.ok(c < 8, `caution at ${c}`);
    assert.ok(w - c > 8 && w - c < 18, `warning ${w - c} s after`);
    const last = f.samples[f.samples.length - 1];
    assert.ok(last.s.crashed && last.t > 35 && last.t < 60, `crashed at ${last.t}`);
    assert.equal(f.report!.score, 0);
    assert.equal(item(f, "Ground contact").value, "flown into the terrain");
  });
  it("the warning says TERRAIN AHEAD, PULL UP, again every 3 s", () => {
    const f = flyDrill(carryOn);
    const said = f.samples.flatMap((x) => (x.out?.say ?? []).map((p) => ({ t: x.t, p })));
    assert.equal(said[0].p, "TERRAIN AHEAD");
    const pulls = said.filter((x) => x.p === "TERRAIN AHEAD PULL UP");
    assert.ok(pulls.length >= 5);
    assert.ok(Math.abs(pulls[1].t - pulls[0].t - 3) < 0.1);
  });
  it("the memory items clear the hill: every item good, the debrief once the escape is safe", () => {
    const f = flyDrill(memoryItemsCrew());
    const r = f.report!;
    assert.equal(r.failure, "EGPWS");
    assert.equal(r.variant, undefined);
    assert.ok(!r.crashed);
    assert.ok(r.score >= 90, `score ${r.score}`);
    for (const i of r.items) assert.notEqual(i.verdict, "poor", `${i.label}: ${i.value}`);
    assert.ok(f.run!.done && f.samples[f.samples.length - 1].t < 40);
    assert.ok(f.run!.egpws!.minClearFt >= CLEAR_GOOD_FT);
  });
  it("a slow crew loses points: late items, less margin", () => {
    const quick = flyDrill(memoryItemsCrew());
    const slow = flyDrill(memoryItemsCrew({ reactS: 4 }));
    assert.ok(!slow.report!.crashed);
    assert.ok(slow.report!.score < 80 && slow.report!.score < quick.report!.score - 15, `${slow.report!.score}`);
    assert.ok(slow.run!.egpws!.minClearFt < quick.run!.egpws!.minClearFt);
    assert.notEqual(item(slow, "AP").verdict, "good");
  });
  it("the wrong call and the speedbrakes left out cost their points", () => {
    const f = flyDrill(memoryItemsCrew({ call: "WINDSHEAR_TOGA", keepSpeedbrakes: true }));
    assert.equal(item(f, '"PULL UP TOGA"').verdict, "poor");
    assert.equal(item(f, "SPEED BRAKES").verdict, "poor");
    assert.ok(f.report!.score <= 80);
  });
  it("levelling off on the caution avoids the warning: its own debrief", () => {
    const f = flyDrill(cautionCrew());
    assert.equal(firstT(f, "WARNING"), null);
    const r = f.report!;
    assert.equal(r.variant, "caution");
    assert.ok(!r.crashed && r.score >= 90);
    assert.equal(item(f, "TERRAIN AHEAD").verdict, "good");
  });
});
