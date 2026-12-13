// The Challenge's feel and coach (components/flightgame/feel.ts,
// landing/coach.ts): the windshield's jolt, the touchdown's word, the
// stars, the applause, and the one tip the report gives.
// Run with: npm run test:app
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FEEL } from "@/data/feel";
import { HEADLINES, PRAISE } from "@/data/coachTips";
import { applauds, joltFt, starsOf, touchdownWord } from "@/components/flightgame/feel";
import { coach } from "@/components/flightgame/landing/coach";
import { landingReport, RECORD_INIT, type LandingRecord, type Touchdown } from "@/sim/game/landing";

const TD: Touchdown = {
  sinkFpm: 110,
  distM: 400,
  centreM: 0.2,
  casKt: 130,
  vappKt: 134,
  pitchDeg: 5,
  bankDeg: 0.3,
  floatS: 6,
  leversIdle: true,
  crashed: false,
  spoilersArmed: true,
  crabDeg: 0.2,
};
const record = (td: Partial<Touchdown> = {}, r: Partial<LandingRecord> = {}): LandingRecord => ({
  ...RECORD_INIT,
  t: 40,
  at50: 30,
  touchdown: { ...TD, ...td },
  tdT: 31,
  peakG: 1.06,
  spoilersOut: true,
  ...r,
});
const reportOf = (rec: LandingRecord) => landingReport(rec)!;

describe("the windshield's jolt", () => {
  it("drops the eye first, then dies away", () => {
    assert.equal(joltFt(-0.1, 300), 0);
    assert.equal(joltFt(0, 300), 0);
    assert.ok(joltFt(0.02, 300) < 0, "down as the gear compresses");
    assert.equal(joltFt(FEEL.jolt.lastS + 0.01, 300), 0);
  });

  it("is larger the harder the touchdown, within its limits", () => {
    const peak = (fpm: number) => Math.max(...Array.from({ length: 70 }, (_, k) => Math.abs(joltFt(k / 100, fpm))));
    assert.ok(peak(600) > peak(200));
    assert.ok(peak(200) > peak(60));
    assert.ok(peak(5000) <= FEEL.jolt.maxFt);
    assert.ok(peak(0) > 0, "a greaser is still felt, a little");
  });
});

describe("the touchdown's word and the stars", () => {
  it("names the touchdown by its load factor", () => {
    const s = (g: number) => touchdownWord({ g, bounced: false, crashed: false });
    assert.equal(s(1.04), "Greaser");
    assert.equal(s(1.1), "Greaser");
    assert.equal(s(1.2), "Soft");
    assert.equal(s(1.5), "Positive");
    assert.equal(s(1.9), "Firm");
    assert.equal(s(2.8), "Hard landing");
    assert.equal(touchdownWord({ g: 1.04, bounced: true, crashed: false }), "Bounced");
    assert.equal(touchdownWord({ g: 1.04, bounced: false, crashed: true }), "Crash");
  });

  it("gives up to three stars, none for a crash", () => {
    assert.equal(starsOf(39, false), 0);
    assert.equal(starsOf(40, false), 1);
    assert.equal(starsOf(75, false), 2);
    assert.equal(starsOf(90, false), 3);
    assert.equal(starsOf(100, true), 0);
  });

  it("applauds a butter landing only", () => {
    assert.equal(applauds(95, false), true);
    assert.equal(applauds(89, false), false);
    assert.equal(applauds(100, true), false);
  });
});

describe("the coach", () => {
  it("praises a landing that lost nothing", () => {
    const rep = reportOf(record());
    assert.equal(rep.score, 100);
    const c = coach(rep, record().touchdown!);
    assert.equal(c.tip, PRAISE);
    assert.equal(c.about, null);
    assert.equal(c.headline, HEADLINES.Butter);
  });

  it("speaks of the figure that cost the most, with its number", () => {
    const rec = record({ sinkFpm: 690, distM: 238 });
    const c = coach(reportOf(rec), rec.touchdown!);
    assert.equal(c.about, "Sink rate");
    assert.match(c.tip, /690 fpm/);
  });

  it("knows which way a figure went", () => {
    const long = record({ distM: 1100 });
    assert.match(coach(reportOf(long), long.touchdown!).tip, /floated 1,100 m/);
    const short = record({ distM: -40 });
    assert.match(coach(reportOf(short), short.touchdown!).tip, /40 m short/);
    const left = record({ centreM: -9 });
    assert.match(coach(reportOf(left), left.touchdown!).tip, /9\.0 m left/);
    const fast = record({ casKt: 150 });
    assert.match(coach(reportOf(fast), fast.touchdown!).tip, /16 kt fast/);
  });

  it("speaks of a bounce, the levers or the spoilers when they cost the most", () => {
    const bounced = record({}, { bounced: true });
    assert.equal(coach(reportOf(bounced), bounced.touchdown!).about, "Bounce");
    const levers = record({ leversIdle: false }, { spoilersOut: false });
    const c = coach(reportOf(levers), levers.touchdown!);
    assert.ok(c.about === "Thrust levers" || c.about === "Ground spoilers");
  });
});
