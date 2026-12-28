// The Challenge's feel and coach (components/flightgame/feel.ts,
// landing/coach.ts): the windshield's jolt, the touchdown's word, the
// stars, the cabin's reaction, and the one tip the report gives.
// Run with: npm run test:app
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FEEL, MAX_STARS } from "@/data/feel";
import { HEADLINES, PRAISE, TAIL_STRIKE_HEADLINE, TIPS } from "@/data/coachTips";
import { crowdOf, joltFt, starsOf, touchdownWord } from "@/components/flightgame/feel";
import { coach } from "@/components/flightgame/landing/coach";
import { costsOf } from "@/components/flightgame/landing/runwayTrace";
import { celebrationOf, type Landed } from "@/components/flightgame/landing/celebration";
import { burstAt, burstPieces, GRAVITY, glintPieces } from "@/components/ui/confetti";
import { landingReport, RECORD_INIT, type LandingRecord, type Touchdown } from "@/sim/game/landing";

const TD: Touchdown = {
  sinkFpm: 80,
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

  it("gives up to five stars, none for a crash", () => {
    assert.equal(starsOf(39, false), 0);
    assert.equal(starsOf(40, false), 1);
    assert.equal(starsOf(60, false), 2);
    assert.equal(starsOf(75, false), 3);
    assert.equal(starsOf(94, false), 4);
    assert.equal(starsOf(95, false), 5);
    assert.equal(FEEL.stars.length, MAX_STARS);
    assert.equal(starsOf(100, true), 0);
  });

  it("has the cabin react to the landing's load (15 Dec 2026, the user)", () => {
    const at = (g: number, bounced = false, crashed = false) => crowdOf({ g, bounced, crashed });
    assert.equal(at(1.05), "cheering_for_the_best");
    assert.equal(at(1.1), "cheering_for_the_best");
    assert.equal(at(1.2), "cheers");
    assert.equal(at(1.45), null); // Positive: nothing
    assert.equal(at(1.8), "boo");
    assert.equal(at(1.2, true), "boo"); // a bounce
    assert.equal(at(2.4), "hard");
    assert.equal(at(2.4, true), "hard"); // hard, bounced or not, as the celebration has it
    assert.equal(at(4, false, true), "scream");
  });

  it("calls a tail strike one, however soft (28 Dec 2026, the user)", () => {
    const s = { g: 1.21, bounced: false, crashed: false, tailStrike: true };
    assert.equal(touchdownWord(s), "Tail strike");
    assert.equal(touchdownWord({ ...s, bounced: true }), "Tail strike");
    assert.equal(touchdownWord({ ...s, crashed: true }), "Crash");
    assert.equal(crowdOf(s), "boo"); // no cheers for a soft one
    assert.equal(crowdOf({ ...s, g: 2.4 }), "hard");
    const c = celebrationOf({ ...s, grade: "Butter", score: 95, celebrate: true });
    assert.deepEqual([c.kind, c.confetti, c.glints, c.flash], ["tail", null, 0, "warning"]);
  });

  it("has a word for every touchdown's sound", () => {
    for (const w of [...FEEL.words.map((x) => x.word), "Bounced", "Tail strike", "Crash"]) assert.ok(w in FEEL.crowd, w);
  });
});

describe("the coach", () => {
  it("has a tip for every figure that can cost points", () => {
    const worst = record(
      { sinkFpm: 700, distM: 900, centreM: 9, casKt: 150, pitchDeg: 1, bankDeg: 6, floatS: 14, leversIdle: false, crabDeg: 8 },
      { bounced: true, tailStrike: true, spoilersOut: false, peakG: 2.5 },
    );
    const costly = reportOf(worst).items.filter((i) => i.lost > 0);
    assert.ok(costly.length >= 11);
    for (const i of costly) assert.ok(TIPS[i.label]?.(worst.touchdown!, 30), i.label);
  });

  it("gives the flare's height of the aircraft flown", () => {
    const hard = record({ sinkFpm: 500 }, { peakG: 2.1 });
    assert.match(coach(reportOf(hard), hard.touchdown!).tip, /flare at 30 ft/);
    assert.match(coach(reportOf(hard), hard.touchdown!, 45).tip, /flare at 45 ft/);
  });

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
    assert.equal(c.about, "Load factor");
    assert.match(c.tip, /690 fpm/);
  });

  it("speaks of a tail strike first, and of what led to it", () => {
    // The user's landing of 28 Dec 2026: the long touchdown cost a point more.
    const rec = record({ sinkFpm: 174, distM: 872, casKt: 110, vappKt: 136, pitchDeg: 13.7 }, { peakG: 1.21, tailStrike: true });
    const c = coach(reportOf(rec), rec.touchdown!);
    assert.equal(c.about, "Tail strike");
    assert.equal(c.headline, TAIL_STRIKE_HEADLINE);
    assert.match(c.tip, /^You floated to 872 m, the speed fell 26 kt below VAPP and the nose rose to 13\.7°\./);
    assert.equal(costsOf(reportOf(rec), rec.touchdown!)[0].label, "Tail strike");
    const after = record({ pitchDeg: 5 }, { tailStrike: true, bounced: true });
    assert.match(coach(reportOf(after), after.touchdown!).tip, /rose after it/);
    const crash = record({}, { tailStrike: true, crashed: true });
    assert.equal(coach(reportOf(crash), crash.touchdown!).headline, HEADLINES.Crash);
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

describe("the report's celebration, by the landing", () => {
  const landed = (l: Partial<Landed>): Landed => ({ grade: "Butter", score: 95, g: 1.05, bounced: false, crashed: false, celebrate: false, ...l });

  it("bursts confetti and cheers a Butter", () => {
    const c = celebrationOf(landed({}));
    assert.equal(c.kind, "butter");
    assert.equal(c.crowd, "cheering_for_the_best");
    assert.equal(c.confetti, "burst");
    assert.ok(c.glints > 0);
    assert.equal(c.flash, null);
  });

  it("rains confetti on a Smooth landing only for a new best or an award", () => {
    const plain = celebrationOf(landed({ grade: "Smooth", score: 80, g: 1.25 }));
    assert.equal(plain.kind, "smooth");
    assert.equal(plain.confetti, null);
    assert.equal(plain.crowd, "cheers");
    assert.equal(celebrationOf(landed({ grade: "Smooth", score: 80, g: 1.25, celebrate: true })).confetti, "rain");
  });

  it("never brings confetti or glints to a poor landing, a new best or not", () => {
    const poor: Partial<Landed>[] = [
      { grade: "Hard", score: 50, g: 2.3 }, // a hard landing
      { grade: "Firm", score: 65, g: 2.1 }, // a good score, a hard touchdown
      { grade: "Rough", score: 30, g: 1.2 }, // long and fast, softly
      { grade: "Smooth", score: 80, g: 1.3, bounced: true },
      { grade: "Crash", score: 0, g: 4, crashed: true },
    ];
    for (const l of poor) {
      const c = celebrationOf(landed({ ...l, celebrate: true }));
      assert.equal(c.confetti, null, c.kind);
      assert.equal(c.glints, 0, c.kind);
      assert.notEqual(c.haptic, "success", c.kind);
    }
  });

  it("has the cabin hear the load alone: a soft touchdown is cheered whatever its score, a firm one never", () => {
    assert.equal(celebrationOf(landed({ grade: "Rough", score: 30, g: 1.2 })).crowd, "cheers");
    assert.equal(celebrationOf(landed({ grade: "Firm", score: 65, g: 2.1 })).crowd, "hard");
    assert.equal(celebrationOf(landed({ grade: "Smooth", score: 80, g: 1.3, bounced: true })).crowd, "boo");
    assert.equal(celebrationOf(landed({ grade: "Crash", score: 0, g: 4, crashed: true })).crowd, "scream");
  });

  it("gives each landing its own way in", () => {
    const kinds = [
      landed({}),
      landed({ grade: "Smooth", score: 80, g: 1.25 }),
      landed({ grade: "Firm", score: 65, g: 1.5 }),
      landed({ grade: "Rough", score: 30, g: 1.2 }),
      landed({ grade: "Smooth", score: 80, g: 1.4, bounced: true }),
      landed({ grade: "Hard", score: 50, g: 2.3 }),
      landed({ grade: "Crash", score: 0, g: 4, crashed: true }),
    ].map(celebrationOf);
    assert.deepEqual(
      kinds.map((c) => c.kind),
      ["butter", "smooth", "firm", "rough", "bounced", "hard", "crash"],
    );
    assert.deepEqual(
      kinds.map((c) => c.motion),
      ["pop", "settle", "thud", null, "hop", "jolt", "shake"],
    );
    assert.deepEqual(
      kinds.map((c) => c.flash),
      [null, null, null, null, null, "caution", "warning"],
    );
  });

  it("calls a touchdown past Firm's load factor hard, bounced or not", () => {
    const firmMax = FEEL.words.find((w) => w.word === "Firm")!.maxG;
    assert.equal(celebrationOf(landed({ grade: "Firm", score: 62, g: firmMax })).kind, "firm");
    assert.equal(celebrationOf(landed({ grade: "Firm", score: 62, g: firmMax + 0.01 })).kind, "hard");
    assert.equal(celebrationOf(landed({ grade: "Hard", score: 45, g: firmMax + 0.3, bounced: true })).kind, "hard");
  });

  it("sends the burst up out of the figure and brings it back down", () => {
    for (const p of burstPieces(FEEL.celebration.burst)) {
      assert.ok(burstAt(p, 0.2).y < 0, "up first");
      // Back below where it left by the end of its flight.
      const back = (2 * p.speed * Math.cos(p.angle)) / GRAVITY;
      assert.ok(back < 2.2, `back after ${back.toFixed(2)} s`);
      assert.ok(Math.abs(p.angle) < Math.PI / 2);
    }
    assert.deepEqual(burstPieces(5), burstPieces(5), "the same pieces each time");
    assert.equal(glintPieces(FEEL.celebration.glints.butter).length, FEEL.celebration.glints.butter);
  });
});
