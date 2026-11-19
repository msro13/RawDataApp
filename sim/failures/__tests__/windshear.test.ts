// The windshear failures (reactive WINDSHEAR and W/S AHEAD), flown through
// the game's own step with a scripted crew: the memory items get the
// aircraft out, carrying on with the approach does not; the warnings come
// where the FCOM puts them; the debrief scores what was done.
//
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { NM_TO_M } from "../../units";
import { defaultILS } from "../../world/ils";
import { microburstAir, microburstOnFinal } from "../../world/microburst";
import { failureReport } from "../assess";
import { itemsAtOnset, itemsStep, type ItemSpec } from "../check";
import { DRILLS, drillPlan, rng, surprisePlan } from "../catalog";
import { pwsAlert, REACTIVE_BOTTOM_FT, REACTIVE_TOP_FT, WINDSHEAR_FLAG_MIN_S } from "../windshear";
import { approachCrew, fly, memoryItemsCrew } from "./fly";

describe("microburst", () => {
  const mb = microburstOnFinal(defaultILS, 2);
  it("blows down at the core and out from it, still at the ground", () => {
    const core = microburstAir(mb, mb.x, mb.y, 250);
    assert.ok(core.u < -10, `downdraft ${core.u.toFixed(1)} m/s`);
    assert.ok(Math.abs(core.n) < 1e-9 && Math.abs(core.e) < 1e-9);
    const ground = microburstAir(mb, mb.x, mb.y - 1000, 0);
    assert.ok(Math.abs(ground.e) < 1e-12 && Math.abs(ground.u) < 1e-12);
    // Approaching from the west (the runway is to the east): a headwind
    // (towards the west) before the core, a tailwind after it.
    assert.ok(microburstAir(mb, mb.x, mb.y - 1000, 100).e < -5);
    assert.ok(microburstAir(mb, mb.x, mb.y + 1000, 100).e > 5);
  });
  it("keeps the mass: the outflow's divergence matches the downdraft's change with height", () => {
    const h = 1;
    const r = 700;
    const z = 120;
    const at = (dx: number, dy: number, dz: number) => microburstAir(mb, mb.x + dx, mb.y + dy, z + dz);
    const div =
      (at(r + h, 0, 0).n - at(r - h, 0, 0).n) / (2 * h) +
      (at(r, h, 0).e - at(r, -h, 0).e) / (2 * h) +
      (at(r, 0, h).u - at(r, 0, -h).u) / (2 * h);
    assert.ok(Math.abs(div) < 1e-4, `divergence ${div}`);
  });
});

describe("windshear detection", () => {
  const mb = microburstOnFinal(defaultILS, 2);
  // An aircraft on the final course (east), 1,000 ft, ahead of the shear.
  const at = (distFromCoreNm: number, raFt: number) => ({
    airborne: true,
    raFt,
    x: mb.x,
    y: mb.y - distFromCoreNm * NM_TO_M,
    trackRad: Math.PI / 2,
  });
  it("gives W/S AHEAD red within 1.5 NM of the shear's edge, amber within 3 NM, nothing beyond", () => {
    const edge = mb.radiusM / NM_TO_M;
    assert.equal(pwsAlert(mb, at(edge + 1, 1000)), "RED");
    assert.equal(pwsAlert(mb, at(edge + 2.5, 1000)), "AMBER");
    assert.equal(pwsAlert(mb, at(edge + 4, 1000)), null);
  });
  it("downgrades the warning under 370 ft, inhibits it below 50 ft and above 1,500 ft", () => {
    const edge = mb.radiusM / NM_TO_M;
    assert.equal(pwsAlert(mb, at(edge + 1, 300)), "AMBER");
    assert.equal(pwsAlert(mb, at(edge + 1, 40)), null);
    assert.equal(pwsAlert(mb, at(edge + 1, 1600)), null);
  });
  it("is quiet once the shear is behind", () => {
    assert.equal(pwsAlert(mb, at(-2, 1000)), null);
  });
  it("uses the FCOM's reactive window and flag time", () => {
    assert.equal(REACTIVE_TOP_FT, 1300);
    assert.equal(REACTIVE_BOTTOM_FT, 50);
    assert.equal(WINDSHEAR_FLAG_MIN_S, 15);
  });
});

describe("WINDSHEAR drill", () => {
  const d = DRILLS.WINDSHEAR;
  const plan = drillPlan("WINDSHEAR");
  const good = fly(d.start, plan, memoryItemsCrew(d.start), 240);
  const slow = fly(d.start, plan, memoryItemsCrew(d.start, 3), 240);
  const ignored = fly(d.start, plan, approachCrew(d.start), 240);

  it("warns in the reactive window, with no W/S AHEAD (a dry microburst)", () => {
    const run = good.run!;
    assert.equal(run.onsetBy, "WINDSHEAR");
    assert.ok(run.onsetRaFt < 1300 && run.onsetRaFt > 400, `at ${run.onsetRaFt.toFixed(0)} ft`);
    assert.ok(good.samples.every((x) => x.out?.wsAhead == null));
    const first = good.samples.find((x) => x.out?.say.includes("WINDSHEAR"));
    assert.ok(first, "the voice");
  });
  it("keeps the red flag at least 15 s", () => {
    const on = good.samples.filter((x) => x.out?.windshear).length / 60;
    assert.ok(on >= WINDSHEAR_FLAG_MIN_S, `${on.toFixed(1)} s`);
  });
  it("flown with the memory items, climbs out above 150 ft and scores well", () => {
    for (const f of [good, slow]) {
      assert.ok(!f.world.s.crashed);
      assert.ok(f.run!.done);
      assert.ok(f.run!.minRaFt > 150, `lowest ${f.run!.minRaFt.toFixed(0)} ft`);
      assert.ok(f.report!.score >= 75, `score ${f.report!.score}`);
    }
    assert.ok(good.report!.score >= slow.report!.score);
  });
  it("carried on as an approach, meets the ground short of the runway and scores 0", () => {
    assert.ok(ignored.world.s.crashed || (ignored.world.record.touchdown?.distM ?? 0) < 0);
    assert.equal(ignored.report!.score, 0);
    assert.equal(ignored.report!.grade, "Crash");
  });
  it("debriefs each memory item with its ref", () => {
    const items = good.report!.items;
    const toga = items.find((i) => i.label.startsWith("THR LEVERS"));
    assert.ok(toga && toga.verdict === "good" && toga.ref?.includes("PRO-ABN-80"));
    assert.equal(items.find((i) => i.label === "AP .... KEEP ON")?.value, "not engaged");
    assert.equal(items.find((i) => i.label.startsWith("SLATS/FLAPS"))?.value, "unchanged");
  });
});

describe("WINDSHEAR AHEAD drill", () => {
  const d = DRILLS.WS_AHEAD;
  const plan = drillPlan("WS_AHEAD");
  const good = fly(d.start, plan, memoryItemsCrew(d.start), 300);
  const ignored = fly(d.start, plan, approachCrew(d.start), 300);
  it("gives amber, then red W/S AHEAD with GO AROUND, WINDSHEAR AHEAD, before the shear", () => {
    const says = good.samples.flatMap((x) => x.out?.say ?? []);
    assert.deepEqual(says.slice(0, 2), ["MONITOR RADAR DISPLAY", "GO AROUND WINDSHEAR AHEAD"]);
    assert.equal(good.run!.onsetBy, "WS_AHEAD");
    assert.ok(good.run!.onsetRaFt > 370);
  });
  it("a go-around at once avoids the shear and scores well", () => {
    assert.equal(good.run!.shearEntered, false);
    assert.ok(good.report!.score >= 85, `score ${good.report!.score}`);
    assert.equal(good.report!.items.find((i) => i.label.startsWith("WINDSHEAR"))?.value, "avoided");
  });
  it("ignored, flies into the shear and the reactive warning", () => {
    assert.equal(ignored.run!.shearEntered, true);
    assert.equal(ignored.report!.score, 0);
  });
});

describe("memory-item checks", () => {
  const specs: ItemSpec[] = [
    {
      id: "toga",
      item: "THR",
      value: "TOGA",
      actor: "PF",
      ref: "x",
      kind: "reach",
      expect: { var: "toga", op: "==", value: true },
    },
    {
      id: "cfg",
      item: "CFG",
      value: "KEEP",
      actor: "PF",
      ref: "x",
      kind: "keep",
      expect: { var: "configSame", op: "==", value: true },
    },
    {
      id: "ap",
      item: "AP",
      value: "KEEP ON",
      actor: "PF",
      ref: "x",
      kind: "keep",
      applies: { var: "ap", op: "==", value: true },
    },
  ];
  it("times a reach item once, and keeps it done when undone later", () => {
    let st = itemsAtOnset(specs, { ap: false });
    assert.equal(st.ap.applies, false);
    st = itemsStep(specs, st, { toga: false, configSame: true }, [], 0.5, true);
    assert.equal(st.toga.doneT, null);
    st = itemsStep(specs, st, { toga: true, configSame: true }, [], 1.2, true);
    st = itemsStep(specs, st, { toga: false, configSame: true }, [], 2, true);
    assert.equal(st.toga.doneT, 1.2);
  });
  it("breaks a keep item only while its window is open", () => {
    let st = itemsAtOnset(specs, { ap: true });
    st = itemsStep(specs, st, { configSame: false }, [], 20, false);
    assert.equal(st.cfg.broken, false);
    st = itemsStep(specs, st, { configSame: false }, [], 5, true);
    assert.equal(st.cfg.broken, true);
  });
});

describe("debrief", () => {
  it("takes one call: a wrong chip closes the chips and costs the callout, named", () => {
    const d = DRILLS.WINDSHEAR;
    const plan = drillPlan("WINDSHEAR");
    let wrongAt: number | null = null;
    let chipsAfter = false;
    const crew = memoryItemsCrew(d.start);
    const f = fly(
      d.start,
      plan,
      (v) => {
        const a = crew(v);
        if (wrongAt !== null && v.t > wrongAt && v.out?.chips) chipsAfter = true;
        if (wrongAt === null && v.out?.chips) {
          wrongAt = v.t;
          return { ...a, taps: ["PULL_UP_TOGA"] };
        }
        // The crew's right call, after the wrong one, comes too late.
        return a;
      },
      240
    );
    assert.ok(wrongAt !== null, "the chips came");
    assert.equal(chipsAfter, false, "the chips went with the first tap");
    assert.equal(f.run!.called, "PULL_UP_TOGA");
    const callout = f.report!.items.find((i) => i.label === '"WINDSHEAR TOGA"');
    assert.equal(callout?.value, '"PULL UP TOGA" called');
    assert.equal(callout?.verdict, "poor");
    assert.equal(callout?.lost, 10);
  });

  it("the right call closes the chips and is timed", () => {
    const d = DRILLS.WS_AHEAD;
    const f = fly(d.start, drillPlan("WS_AHEAD"), memoryItemsCrew(d.start), 240);
    assert.equal(f.run!.called, "GO_AROUND_FLAPS");
    const callout = f.report!.items.find((i) => i.label === '"GO AROUND – FLAPS"');
    assert.ok(callout && callout.verdict === "good", JSON.stringify(callout));
  });
  it("gives no debrief when the alert never came", () => {
    const plan = drillPlan("WINDSHEAR");
    const f = fly(
      { distNm: 1.5, angleDeg: 0, side: "R" },
      plan,
      approachCrew({ distNm: 1.5, angleDeg: 0, side: "R" }),
      5
    );
    assert.equal(failureReport(f.run!), null);
  });
});

describe("surprise failures", () => {
  it("are the same for a seed, and fit the start", () => {
    for (let seed = 1; seed < 200; seed++) {
      const start = { distNm: 2 + (seed % 14), angleDeg: 0, side: "R" as const };
      const a = surprisePlan(start, seed);
      assert.deepEqual(a, surprisePlan(start, seed));
      if (!a) continue;
      const coreNm =
        Math.hypot(a.microburst.x - defaultILS.thresholdX_m, a.microburst.y - defaultILS.thresholdY_m) / NM_TO_M;
      assert.ok(start.distNm >= coreNm + 1.2, `seed ${seed}: core ${coreNm.toFixed(2)} NM, start ${start.distNm} NM`);
      assert.equal(a.predictive, a.id === "WS_AHEAD");
    }
  });
  it("leave some approaches without a failure, and none on a short final", () => {
    const plans = Array.from({ length: 400 }, (_, k) => surprisePlan({ distNm: 10, angleDeg: 0, side: "R" }, k + 1));
    const none = plans.filter((p) => p === null).length / plans.length;
    assert.ok(none > 0.15 && none < 0.35, `${none}`);
    assert.ok(plans.some((p) => p?.id === "WINDSHEAR") && plans.some((p) => p?.id === "WS_AHEAD"));
    assert.equal(surprisePlan({ distNm: 2, angleDeg: 0, side: "R" }, 3), null);
  });
  it("draw from a seeded generator", () => {
    const a = rng(42);
    const b = rng(42);
    assert.equal(a(), b());
  });
  it("in a gusty wind, give no windshear warning before the microburst", () => {
    const start = {
      distNm: 10,
      angleDeg: 0,
      side: "R" as const,
      wind: { fromDeg: 130, speedKt: 15, gustKt: 25, turbulence: "LIGHT" as const },
    };
    // The microburst far beyond the runway: the approach through the
    // reactive window to the touchdown meets only the gusts.
    const plan = { ...drillPlan("WINDSHEAR"), microburst: microburstOnFinal(defaultILS, -30) };
    const f = fly(start, plan, approachCrew(start), 330, 7);
    assert.ok(f.world.record.touchdown, "landed");
    assert.equal(f.run!.onsetT, null);
  });
});
