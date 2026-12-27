// The Daily Challenge's day (sim/game/daily.ts): the same level for the
// same UTC day everywhere, inside the setup's ranges, and different from
// day to day.
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DAILY, dailyOf, dayBefore, isDay, msToNextDay, tailwindKt, utcDay } from "../daily";
import { gameStartPlan } from "../../headless/scenarios";
import { landingStartIn } from "../landing";
import { D2R } from "../../units";

const year = Array.from({ length: 365 }, (_, i) => utcDay(new Date(Date.UTC(2027, 0, 1 + i))));

describe("the Daily Challenge", () => {
  it("is the same for the same day", () => {
    assert.deepEqual(dailyOf("2026-12-13"), dailyOf("2026-12-13"));
    assert.equal(dailyOf("2026-12-13").day, "2026-12-13");
  });

  it("keeps inside the ranges, the tailwind within its limit", () => {
    for (const day of year) {
      const { wind, ceilingFt } = dailyOf(day);
      assert.ok(wind.speedKt >= 0 && wind.speedKt <= DAILY.maxKt, day);
      assert.ok(wind.fromDeg >= 10 && wind.fromDeg <= 360 && wind.fromDeg % 10 === 0, `${day}: ${wind.fromDeg}`);
      if (wind.gustKt !== undefined) {
        assert.ok(wind.speedKt >= DAILY.gustFromKt, day);
        assert.ok(wind.gustKt - wind.speedKt >= DAILY.gustExtraKt[0] && wind.gustKt - wind.speedKt <= DAILY.gustExtraKt[1], day);
      }
      const tail = -wind.speedKt * Math.cos((wind.fromDeg - DAILY.runwayCourseDeg) * D2R);
      assert.ok(tail <= DAILY.tailwindMaxKt + 1e-9, `${day}: tail ${tail}`);
      assert.ok((DAILY.ceilings as readonly (number | null)[]).includes(ceilingFt), day);
      if (wind.speedKt < 10) assert.equal(wind.turbulence, undefined, day);
    }
  });

  it("keeps a tail of exactly the limit, whatever the last bit of the cosine", () => {
    // 20 kt from 110° or 230° and 10 kt from 170° are 10 kt tails, which a
    // cosine can put an ulp either side of 10 on one engine or another.
    assert.equal(tailwindKt(20, 110), DAILY.tailwindMaxKt);
    assert.equal(tailwindKt(20, 230), DAILY.tailwindMaxKt);
    assert.equal(tailwindKt(10, 170), DAILY.tailwindMaxKt);
    assert.equal(tailwindKt(25, 170), 25);
    assert.equal(tailwindKt(20, 350), -20); // a headwind
    // An ulp's difference either side of the limit rounds alike.
    const ulp = 2 ** -49; // about 10's last bit
    for (const tail of [10 - ulp, 10, 10 + ulp]) assert.equal(Math.round(tail * 100) / 100, 10);
  });

  it("blows across runway 35 as it did across runway 36 (versions before 27 Dec 2026)", () => {
    // What build 96 gives on these days, on runway 36.
    const before = { "2026-12-26": [50, 24, 0], "2026-12-28": [240, 15, 21], "2026-12-29": [360, 11, 0], "2027-01-04": [260, 18, 23] };
    for (const [day, [fromDeg, speedKt, gustKt]] of Object.entries(before)) {
      const { wind } = dailyOf(day);
      assert.deepEqual([(wind.fromDeg + 10) % 360 || 360, wind.speedKt, wind.gustKt ?? 0], [fromDeg, speedKt, gustKt], day);
    }
  });

  it("varies over a year", () => {
    const winds = new Set(year.map((d) => `${dailyOf(d).wind.fromDeg}/${dailyOf(d).wind.speedKt}`));
    assert.ok(winds.size > 150, `${winds.size} winds`);
    const ceilings = new Set(year.map((d) => dailyOf(d).ceilingFt));
    assert.equal(ceilings.size, new Set(DAILY.ceilings).size);
    assert.ok(year.some((d) => dailyOf(d).wind.gustKt !== undefined));
    assert.ok(year.some((d) => dailyOf(d).wind.turbulence === "MODERATE"));
  });

  it("starts the game at the Challenge's 340 ft in its wind", () => {
    const plan = gameStartPlan(landingStartIn(dailyOf("2026-12-13").wind));
    assert.ok(plan.altFt > 330 && plan.altFt < 380, `${plan.altFt} ft`);
  });

  it("knows its days", () => {
    assert.equal(utcDay(new Date("2026-12-13T23:59:59Z")), "2026-12-13");
    assert.equal(dayBefore("2026-03-01"), "2026-02-28");
    assert.equal(dayBefore("2027-01-01"), "2026-12-31");
    assert.ok(isDay("2026-12-13"));
    assert.equal(isDay("2026-02-30"), false);
    assert.equal(isDay("13/12/2026"), false);
    assert.equal(isDay(20261213), false);
    assert.equal(msToNextDay(new Date("2026-12-13T23:00:00Z")), 3_600_000);
  });
});
