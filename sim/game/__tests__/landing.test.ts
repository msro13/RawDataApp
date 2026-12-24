// The landing game: its start, the touchdown recorder and the score.
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { radioHeightOr } from "../../aircraft/gear";
import { step } from "../../aircraft/integrator";
import { autobrakeDecelLit } from "../../aircraft/systems";
import { AURAL_INIT, auralStep } from "../../aircraft/aural";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { autoflightStep } from "../../autoflight/autoflight";
import { MS_TO_KT } from "../../units";
import { tasToCas } from "../../world/atmosphere";
import { computeILSAndBird, groundElevAt } from "../../world/ils";
import { GAME_ILS } from "../../world/runways";
import {
  LANDING_START_RA_FT,
  RECORD_INIT,
  gradeOf,
  landingGameAutoflight,
  landingGameStart,
  landingReport,
  RANKED_RUNWAY,
  rankingCheck,
  recordStep,
  REPORT_AFTER_S,
  reportDue,
  type LandingRecord,
} from "../landing";

const DT = 1 / 60;

// Flies the game from its start: hands off down the glideslope, a pull of
// `flare` from 30 ft RA, the levers to idle at 20 ft (or never).
// The ground under the aircraft (Malé's terrain, flat at the threshold
// under the approach and the runway).
const groundOf = (s: AircraftState) => groundElevAt(GAME_ILS, s.x, s.y);
const RWY_DEG = (GAME_ILS.runwayCourseRad * 180) / Math.PI;

function fly(o: { flare: number; retard?: boolean; seconds?: number }) {
  let s: AircraftState = landingGameStart();
  let { af } = landingGameAutoflight();
  const { ctx } = landingGameAutoflight();
  let r: LandingRecord = RECORD_INIT;
  let flareT: number | null = null;
  let t = 0;
  let maxCasErr = 0;
  for (let k = 0; k < (o.seconds ?? 70) / DT; k++, t += DT) {
    const ra = radioHeightOr(P, s, groundOf(s));
    let stickY = 0;
    if (!s.onGround && ra <= 30 && o.flare > 0) {
      flareT ??= t;
      stickY = Math.min(o.flare, ((t - flareT) / 1.5) * o.flare);
    }
    const lever = s.onGround || (o.retard !== false && ra <= 20) ? 0 : P.leverCl;
    const out = autoflightStep(P, af, s, { lever, stickX: 0, stickY }, ctx, DT);
    af = out.af;
    if (!s.onGround && ra > 100) maxCasErr = Math.max(maxCasErr, Math.abs(tasToCas(s.vTAS, -s.z) * MS_TO_KT - ctx.perf.vappKt));
    const prev = s;
    // As the game starts it: the ground spoilers armed, so the autobrake
    // brakes once they are out.
    s = step(P, s, { stickX: 0, stickY, thrust: lever, ap: out.ap, athr: out.athr, spoilersArmed: true }, DT, { groundElevM: groundOf(s) });
    r = recordStep(r, prev, s, DT, { p: P, vappKt: ctx.perf.vappKt });
    if (reportDue(r)) break;
  }
  return { r, report: landingReport(r), maxCasErr, s };
}

describe("landing game", () => {
  it("starts at 340 ft RA on the glideslope in CONF FULL, gear down, calm, the A/THR holding VAPP", () => {
    const s = landingGameStart();
    assert.equal(LANDING_START_RA_FT, 340);
    // 340 ft over the threshold, on the glideslope; the radio altimeter
    // reads the sea under it, 5 ft lower.
    const ra = radioHeightOr(P, s, groundOf(s));
    const under = (GAME_ILS.thresholdElevation_m - groundOf(s)) / 0.3048;
    assert.ok(Math.abs(ra - under - LANDING_START_RA_FT) < 1.5, `${ra.toFixed(1)} ft RA`);
    const g = computeILSAndBird(s, GAME_ILS, RWY_DEG);
    assert.ok(Math.abs(g.gsNorm) < 0.15, `glideslope ${g.gsNorm}`);
    assert.equal(s.flapsLever, 4);
    assert.ok(s.gearDown && s.spoilersArmed);
    assert.equal(s.windN + s.windE, 0);
    const { af } = landingGameAutoflight();
    assert.equal(af.athr, "ACTIVE");
    assert.equal(s.thrustCmd, P.leverCl);
  });

  it("starts just before HUNDRED ABOVE: the first callout, 2 to 5 s in, then MINIMUM", () => {
    let s = landingGameStart();
    let { af } = landingGameAutoflight();
    const { ctx } = landingGameAutoflight();
    let aural = AURAL_INIT;
    const said: { phrase: string; t: number }[] = [];
    for (let t = 0; t < 20; t += DT) {
      const out = autoflightStep(P, af, s, { lever: P.leverCl, stickX: 0, stickY: 0 }, ctx, DT);
      af = out.af;
      s = step(P, s, { stickX: 0, stickY: 0, thrust: P.leverCl, ap: out.ap, athr: out.athr }, DT, { groundElevM: groundOf(s) });
      const a = auralStep(P, s, aural, DT);
      aural = a.state;
      for (const c of a.say) said.push({ phrase: c.phrase, t });
    }
    assert.equal(said[0]?.phrase, "HUNDRED ABOVE", JSON.stringify(said));
    assert.ok(said[0].t >= 2 && said[0].t <= 5, `${said[0].t.toFixed(1)} s after the start`);
    assert.ok(said.some((c) => c.phrase === "MINIMUM"));
  });

  it("a flared landing: the A/THR holds VAPP down the final, the report comes 8 s after the touchdown, a good score", () => {
    const { r, report, maxCasErr, s } = fly({ flare: 0.4 });
    assert.ok(maxCasErr < 4, `speed within ${maxCasErr.toFixed(1)} kt of VAPP`);
    assert.ok(r.touchdown && reportDue(r));
    assert.ok(Math.abs(r.t - r.tdT! - REPORT_AFTER_S) < 0.02 && REPORT_AFTER_S === 8);
    // By then the autobrake (LO, armed at the start) is braking.
    assert.equal(s.autobrake, "LO");
    assert.ok(s.autobrakeActive, "autobrake braking before the report");
    assert.ok(autobrakeDecelLit(P, s), `DECEL lit: ${(-s.vDot).toFixed(2)} m/s²`);
    assert.ok(report);
    const td = r.touchdown!;
    assert.ok(td.sinkFpm > 50 && td.sinkFpm < 400, `${td.sinkFpm} fpm`);
    assert.ok(td.distM > 150 && td.distM < 900, `${td.distM} m`);
    assert.ok(Math.abs(td.centreM) < 2);
    assert.ok(td.leversIdle);
    assert.ok(td.floatS !== null && td.floatS > 3);
    assert.ok(r.peakG > 1);
    assert.ok(report!.score >= 60 && !report!.crashed, `score ${report!.score}`);
    assert.equal(report!.grade, gradeOf(report!.score));
  });

  it("no flare and the levers left in CL: a hard landing scores lower than a flared one", () => {
    const flared = fly({ flare: 0.4 }).report!;
    const flat = fly({ flare: 0, retard: false }).report!;
    assert.ok(flat.score < flared.score, `${flat.score} < ${flared.score}`);
    const levers = flat.items.find((i) => i.label === "Thrust levers")!;
    assert.equal(levers.verdict, "poor");
  });
});

describe("landing game score", () => {
  const record = (td: Partial<NonNullable<LandingRecord["touchdown"]>>, extra: Partial<LandingRecord> = {}): LandingRecord => ({
    ...RECORD_INIT,
    t: 10,
    tdT: 4,
    peakG: 1.2,
    touchdown: {
      sinkFpm: 150,
      distM: 400,
      centreM: 0,
      casKt: 132,
      vappKt: 136,
      pitchDeg: 5,
      bankDeg: 0,
      floatS: 7,
      leversIdle: true,
      crashed: false,
      ...td,
    },
    ...extra,
  });

  it("an ideal touchdown is 100, Butter", () => {
    const rep = landingReport(record({}))!;
    assert.equal(rep.score, 100);
    assert.equal(rep.grade, "Butter");
    assert.ok(rep.items.every((i) => i.verdict === "good"));
  });

  it("each fault costs points, the hard landing most", () => {
    const score = (td: Parameters<typeof record>[0], extra?: Partial<LandingRecord>) => landingReport(record(td, extra))!.score;
    assert.equal(score({ sinkFpm: 600 }), 60);
    assert.ok(score({ distM: 1200 }) < 100 && score({ distM: 1200 }) >= 70);
    assert.equal(score({ distM: -20 }), 65);
    assert.ok(score({ centreM: 6 }) < 100);
    assert.ok(score({ bankDeg: 6 }) < 100);
    assert.ok(score({ pitchDeg: 0.5 }) < 100);
    assert.equal(score({}, { bounced: true }), 85);
    assert.equal(score({}, { tailStrike: true }), 75);
    assert.equal(score({ leversIdle: false }), 95);
  });

  it("judges the crab left at the touchdown: up to about 5° acceptable (FCTM NO-170 p.202)", () => {
    const crab = (deg?: number) => landingReport(record(deg === undefined ? {} : { crabDeg: deg }))!.items.find((i) => i.label === "Crab");
    assert.equal(crab(), undefined, "not recorded before the rudder: no line");
    assert.equal(crab(0.2)!.value, "aligned");
    assert.equal(crab(0.2)!.verdict, "good");
    assert.equal(crab(-4)!.verdict, "fair");
    assert.equal(crab(-4)!.value, "4.0°, nose right of the track");
    assert.equal(crab(9)!.verdict, "poor");
    assert.equal(landingReport(record({ crabDeg: 9 }))!.score, 86);
  });

  it("a crash scores 0", () => {
    const rep = landingReport(record({ crashed: true, sinkFpm: 1200 }))!;
    assert.equal(rep.score, 0);
    assert.equal(rep.grade, "Crash");
  });
});

describe("the ranking's figure", () => {
  const record = (td: Partial<NonNullable<LandingRecord["touchdown"]>> = {}, extra: Partial<LandingRecord> = {}): LandingRecord => ({
    ...RECORD_INIT,
    t: 4 + REPORT_AFTER_S,
    tdT: 4,
    peakG: 1.0649,
    touchdown: {
      sinkFpm: 90,
      distM: 400,
      centreM: 1,
      casKt: 132,
      vappKt: 136,
      pitchDeg: 5,
      bankDeg: 0,
      floatS: 7,
      leversIdle: true,
      crashed: false,
      ...td,
    },
    ...extra,
  });

  it("is the touchdown's load factor, to the hundredth the report shows", () => {
    assert.deepEqual(rankingCheck(record()), { g: 1.06, why: null });
    assert.equal(landingReport(record())!.items.find((i) => i.label === "Load factor")!.value, "1.06 g");
  });

  it("counts only a landing: no crash, bounce or tail strike, on the runway, flown until its report", () => {
    const why = (td: Parameters<typeof record>[0], extra?: Partial<LandingRecord>) => rankingCheck(record(td, extra)).why;
    assert.equal(why({ crashed: true }), "a crash");
    assert.equal(why({}, { crashed: true }), "a crash");
    assert.equal(why({}, { bounced: true }), "it bounced");
    assert.equal(why({}, { tailStrike: true }), "a tail strike");
    assert.equal(why({ distM: -5 }), "short of the runway");
    assert.equal(why({ distM: RANKED_RUNWAY.lengthM + 1 }), "off the runway");
    assert.equal(why({ centreM: -(RANKED_RUNWAY.halfWidthM + 1) }), "off the runway");
    assert.equal(why({}, { t: 5 }), "left before its report");
    assert.equal(rankingCheck({ ...RECORD_INIT }).why, "no touchdown");
    assert.equal(why({ distM: 2900, centreM: 40 }), null);
  });

  it("a flown, flared landing counts, with its peak", () => {
    const { r } = fly({ flare: 0.4 });
    const c = rankingCheck(r);
    assert.ok(c.g !== null && c.g >= 1 && c.g < 1.5, JSON.stringify(c));
    assert.equal(c.g, Math.round(r.peakG * 100) / 100);
  });
});
