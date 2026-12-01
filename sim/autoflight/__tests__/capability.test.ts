// The landing capability on the FMA's fourth column (FCOM
// PRO-NOR-SRP-01-70 p.678-688): computed with APPR armed or engaged, CAT 1
// above 5,000 ft, frozen below 100 ft, a downgrade's triple click; and the
// second AP only for an approach. Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import * as fm from "../../aircraft/integrator";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { gameAutoflight, gameStartPlan } from "../../headless/scenarios";
import { AF_CONTROLS, applyCommand, autoflightStep, initialAutoflight } from "../autoflight";
import { capabilityLines, capabilityOf, capabilityStep } from "../capability";
import { fma } from "../fma";
import type { AutoflightState } from "../types";

const appr = (o: Partial<AutoflightState>): AutoflightState => ({
  ...initialAutoflight(),
  phase: "APPROACH",
  lateral: "LOC",
  vertical: "G/S",
  fd1: true,
  fd2: true,
  ...o,
});

describe("the landing capability", () => {
  it("none without APPR; CAT 1 on the FDs, CAT 2 with an AP, CAT 3 SINGLE with the A/THR, DUAL with both APs", () => {
    assert.equal(capabilityOf(appr({ lateral: "HDG", vertical: "V/S" }), 1000), null);
    assert.equal(capabilityOf(appr({}), 1000), "CAT 1");
    assert.equal(capabilityOf(appr({ ap1: true }), 1000), "CAT 2");
    assert.equal(capabilityOf(appr({ ap1: true, athr: "ACTIVE" }), 1000), "CAT 3 SINGLE");
    assert.equal(capabilityOf(appr({ ap1: true, ap2: true, athr: "ACTIVE" }), 1000), "CAT 3 DUAL");
    // Armed only (LOC and G/S blue) counts too.
    assert.equal(capabilityOf(appr({ lateral: "HDG", vertical: "V/S", locArmed: true, gsArmed: true, ap2: true }), 1000), "CAT 2");
  });

  it("CAT 1 above 5,000 ft (no radio height)", () => {
    assert.equal(capabilityOf(appr({ ap1: true, ap2: true, athr: "ACTIVE" }), 6000), "CAT 1");
  });

  it("frozen below 100 ft while an AP flies the approach; a downgrade above it is a triple click", () => {
    const dual = appr({ ap1: true, ap2: true, athr: "ACTIVE", capability: "CAT 3 DUAL" });
    const lost = { ...dual, athr: "OFF" as const };
    assert.deepEqual(capabilityStep(dual, lost, 80), { capability: "CAT 3 DUAL", click: false });
    assert.deepEqual(capabilityStep(dual, lost, 300), { capability: "CAT 2", click: true });
    // Going out (APPR disarmed) is no downgrade.
    assert.deepEqual(capabilityStep(dual, { ...dual, lateral: "HDG", vertical: "V/S" }, 300), { capability: null, click: false });
  });

  it("the FMA: CAT 3 over DUAL in the fourth column, BARO 205 under it in the approach phase", () => {
    const { af, ctx } = gameAutoflight();
    const s = gameStartPlan({ distNm: 5, angleDeg: 0, side: "R" }).state;
    const f = fma({ ...af, capability: "CAT 3 DUAL" }, s, ctx.perf);
    assert.deepEqual(f.capability, ["CAT 3", "DUAL"]);
    assert.deepEqual(f.minimum, { label: "BARO", value: "205" });
    assert.deepEqual(capabilityLines("CAT 2"), ["CAT 2"]);
    assert.equal(fma({ ...af, phase: "GO AROUND" }, s, ctx.perf).minimum, null);
  });

  it("computed each step: an ILS with AP1, AP2 and the A/THR shows CAT 3 DUAL", () => {
    const start = { distNm: 8, angleDeg: 0, side: "R" as const };
    const s = { ...gameStartPlan(start).state, thrustCmd: P.leverCl };
    const { af, ctx } = gameAutoflight(start);
    let a: AutoflightState = { ...af, fd1: true, fd2: true, athr: "ACTIVE" };
    for (const press of [AF_CONTROLS.APPR, AF_CONTROLS.AP1, AF_CONTROLS.AP2]) a = applyCommand(P, a, s, { press }, ctx);
    assert.ok(a.ap1 && a.ap2, "both APs with APPR armed");
    const out = autoflightStep(P, a, s, { lever: P.leverCl, stickX: 0, stickY: 0 }, ctx, 1 / 60);
    assert.equal(out.af.capability, "CAT 3 DUAL");
  });
});

describe("two autopilots only for an approach", () => {
  it("without APPR the second AP takes over from the first", () => {
    const { state } = fm.trimState(P, { altFt: 5_000, casKt: 250, mass: 64_000 });
    const ctx = { perf: gameAutoflight().ctx.perf, env: fm.SEA_LEVEL };
    let a = applyCommand(P, initialAutoflight(), state, { press: AF_CONTROLS.AP1 }, ctx);
    a = applyCommand(P, a, state, { press: AF_CONTROLS.AP2 }, ctx);
    assert.deepEqual([a.ap1, a.ap2], [false, true]);
  });

  it("a new FCU altitude during ALT* reverts to V/S with a triple click", () => {
    const { state } = fm.trimState(P, { altFt: 5_000, casKt: 250, mass: 64_000 });
    const ctx = { perf: gameAutoflight().ctx.perf, env: fm.SEA_LEVEL };
    const a = applyCommand(P, { ...initialAutoflight(), ap1: true, vertical: "ALT*", lateral: "HDG" }, state, { fcu: "ALT", action: "set", value: 7000 }, ctx);
    assert.equal(a.vertical, "V/S");
    assert.equal(a.clickN, 1);
  });
});
