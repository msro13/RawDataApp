// Tests for the wind: the mean wind with height, the components and the
// text, and the statistics of the gusts and the turbulence.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { KT_TO_MS, MS_TO_KT } from "../../units";
import {
  CALM,
  meanWind,
  parseWindText,
  windComponents,
  windFrom,
  windInit,
  windStep,
  windText,
  windVector,
  type AirAt,
  type WindSetting,
} from "../wind";

const near = (actual: number, expected: number, tol: number, what = "") =>
  assert.ok(Math.abs(actual - expected) <= tol, `${what} ${actual} vs ${expected} (±${tol})`);

const DT = 1 / 60;
const APPROACH: AirAt = { heightFt: 1_000, tasMs: 136 * KT_TO_MS, headingRad: Math.PI / 2 };

// Flies the wind for a while at a fixed height and speed; the air at each step.
function sample(w: WindSetting, seconds: number, at: AirAt = APPROACH, seed = 1) {
  let ws = windInit(seed);
  const out = [];
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const r = windStep(w, ws, at, DT);
    ws = r.state;
    out.push(r.air);
  }
  return out;
}
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => {
  const m = mean(a);
  return Math.sqrt(mean(a.map((x) => (x - m) ** 2)));
};

describe("mean wind", () => {
  it("is the tower's wind at 10 m, stronger and veered above, the same over 2,000 ft", () => {
    const w = { fromDeg: 220, speedKt: 15 };
    const at = (ft: number) => meanWind(w, ft);
    near(at(33).speedKt, 15, 1e-9, "at 33 ft");
    near(at(33).fromDeg, 220, 1e-9);
    near(at(1_000).speedKt, 15 * 1.63, 0.2, "at 1,000 ft");
    near(at(2_000).speedKt, 15 * 1.8, 0.2, "at 2,000 ft");
    near(at(2_000).fromDeg, 240, 1e-9, "veered 20°");
    assert.deepEqual(at(5_000), at(2_000));
    // The flare and the roll-out: lighter than the tower's, no veer.
    near(at(10).speedKt, 15 * 0.84, 0.1, "at 10 ft");
    assert.deepEqual(at(0), at(10));
    assert.equal(at(10).fromDeg, 220);
    for (let ft = 50; ft <= 2_000; ft += 50) assert.ok(at(ft).speedKt > at(ft - 50).speedKt);
  });

  it("turns from where it blows to its velocity and back", () => {
    const v = windVector(270, 20); // from the west: towards the east
    near(v.n, 0, 1e-9);
    near(v.e, 20 * KT_TO_MS, 1e-9);
    const back = windFrom(v.n, v.e);
    near(back.fromDeg, 270, 1e-9);
    near(back.speedKt, 20, 1e-9);
    assert.deepEqual(windFrom(0, 0), { fromDeg: 0, speedKt: 0 });
  });

  it("splits into headwind and crosswind on a course", () => {
    const c = (from: number) => windComponents(from, 20, 90);
    near(c(90).headKt, 20, 1e-9, "on the nose");
    near(c(270).headKt, -20, 1e-9, "tailwind");
    near(c(180).crossKt, 20, 1e-9, "from the right");
    near(c(360).crossKt, -20, 1e-9, "from the left");
    near(c(130).headKt, 20 * Math.cos((40 * Math.PI) / 180), 1e-9);
  });
});

describe("wind text", () => {
  it("reads and writes the ATIS form", () => {
    assert.equal(windText({ fromDeg: 130, speedKt: 15, gustKt: 25 }), "130/15G25");
    assert.equal(windText({ fromDeg: 0, speedKt: 8 }), "360/8");
    assert.equal(windText({ fromDeg: 90, speedKt: 10, gustKt: 10 }), "090/10");
    assert.equal(windText(CALM), "CALM");
    assert.deepEqual(parseWindText("130/15G25", "LIGHT"), { fromDeg: 130, speedKt: 15, gustKt: 25, turbulence: "LIGHT" });
    assert.deepEqual(parseWindText("360/8"), { fromDeg: 0, speedKt: 8, turbulence: undefined });
    assert.equal(parseWindText("CALM")?.speedKt, 0);
    assert.equal(parseWindText("windy"), undefined);
    assert.equal(parseWindText(undefined), undefined);
  });
});

describe("gusts and turbulence", () => {
  it("calm air does not move, and a steady wind is just its mean", () => {
    for (const a of sample(CALM, 10)) assert.deepEqual(a, { n: 0, e: 0, u: 0, p: 0 });
    const m = meanWind({ fromDeg: 90, speedKt: 10 }, APPROACH.heightFt);
    const v = windVector(m.fromDeg, m.speedKt);
    for (const a of sample({ fromDeg: 90, speedKt: 10 }, 10)) assert.deepEqual(a, { ...v, u: 0, p: 0 });
  });

  it("is repeatable for a seed and different for another", () => {
    const w: WindSetting = { fromDeg: 130, speedKt: 15, gustKt: 25, turbulence: "MODERATE" };
    assert.deepEqual(sample(w, 20, APPROACH, 5), sample(w, 20, APPROACH, 5));
    assert.notDeepEqual(sample(w, 20, APPROACH, 5), sample(w, 20, APPROACH, 6));
  });

  it("gusts up to about the reported gust, with lulls as deep", () => {
    // A 10-minute METAR period, many times over.
    const w: WindSetting = { fromDeg: 90, speedKt: 15, gustKt: 25 };
    const speeds = sample(w, 3_600, { ...APPROACH, heightFt: 33 }).map((a) => Math.hypot(a.n, a.e) * MS_TO_KT);
    near(mean(speeds), 15, 0.6, "mean");
    near(sd(speeds), 10 / 2.4, 0.6, "spread");
    // Ten-minute peaks near the gust.
    const tenMin = 600 / DT;
    for (let k = 0; k + tenMin <= speeds.length; k += tenMin) {
      const peak = Math.max(...speeds.slice(k, k + tenMin));
      assert.ok(peak > 21 && peak < 31, `peak ${peak.toFixed(1)} kt`);
    }
  });

  it("turbulence has the Dryden intensities, the vertical gusts lighter than the wing averages them", () => {
    const light = sample({ ...CALM, turbulence: "LIGHT" }, 3_600);
    const moderate = sample({ ...CALM, turbulence: "MODERATE" }, 3_600);
    // At 1,000 ft σu = σv = σw = 0.1 × W20 (15 kt light, 30 kt moderate);
    // the scales are long, so the wing takes little away.
    near(sd(light.map((a) => a.e)) * MS_TO_KT, 1.5, 0.25, "light, along");
    near(sd(light.map((a) => a.n)) * MS_TO_KT, 1.5, 0.25, "light, across");
    near(sd(light.map((a) => a.u)) * MS_TO_KT, 1.5, 0.25, "light, vertical");
    near(sd(moderate.map((a) => a.u)) * MS_TO_KT, 3, 0.5, "moderate, vertical");
    // Near the ground the vertical scale is the height: much of it is finer
    // than the wing; the along-track gusts grow.
    const low = sample({ ...CALM, turbulence: "LIGHT" }, 3_600, { ...APPROACH, heightFt: 50 });
    assert.ok(sd(low.map((a) => a.u)) * MS_TO_KT < 1.2, "vertical at 50 ft");
    assert.ok(sd(low.map((a) => a.e)) * MS_TO_KT > 2, "along at 50 ft");
    // Rolling gusts: a fraction of a degree a second, stronger near the ground.
    const pDeg = (air: typeof light) => (sd(air.map((a) => a.p)) * 180) / Math.PI;
    assert.ok(pDeg(light) > 0.2 && pDeg(light) < 0.6, `p ${pDeg(light).toFixed(2)}°/s`);
    assert.ok(pDeg(low) > pDeg(light));
  });

  it("changes smoothly enough for the airspeed to follow it", () => {
    // Step to step, a light turbulence gust changes by millimetres a second.
    const air = sample({ fromDeg: 90, speedKt: 15, gustKt: 25, turbulence: "LIGHT" }, 600, { ...APPROACH, heightFt: 50 });
    let maxStep = 0;
    for (let k = 1; k < air.length; k++) {
      maxStep = Math.max(maxStep, Math.hypot(air[k].n - air[k - 1].n, air[k].e - air[k - 1].e, air[k].u - air[k - 1].u));
    }
    assert.ok(maxStep < 0.15, `largest step ${maxStep.toFixed(3)} m/s`);
  });
});
