// The approach's debrief (sim/game/approach.ts): the gate, the PM's
// callouts, the minimum, and how the approach ended, flown headless.
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { radioHeightOr } from "../../aircraft/gear";
import { GAME_ILS } from "../../world/runways";
import { groundElevAt } from "../../world/ils";
import { step } from "../../aircraft/integrator";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { AF_CONTROLS, applyCommand, autoflightStep, type AutoflightOutput } from "../../autoflight/autoflight";
import { gameAutoflight, gameStartPlan, type GameStart } from "../../headless/scenarios";
import { D2R } from "../../units";
import { CALM } from "../../world/wind";
import {
  approachFacts,
  approachFactsSoFar,
  approachInit,
  approachStep,
  debriefOf,
  excess,
  gateFor,
  isStable,
  outcomeSoFar,
  type ApproachFacts,
  type ApproachRecord,
  type GateFacts,
} from "../approach";
import { landingReport } from "../landing";

const DT = 1 / 60;

type Fly = {
  distNm: number;
  ceilingFt: number | null;
  athr?: boolean; // the A/THR holding the speed target (default)
  lever?: number; // the levers without it
  flaps?: number; // the flaps lever, kept
  goAroundAtFt?: number; // TOGA there, then the AP flies the go-around
  spoilers?: boolean; // the ground spoilers armed (default: as the start has them)
  seconds?: number;
};

// Flies the game's approach hands-off down the glideslope from a start
// straight in, calm: a flare from 30 ft RA, the levers to idle at 20 ft
// and on the runway, autobrake LO. Or a go-around: TOGA and the flaps a
// step up, then the AP in SRS, the gear up with a positive climb and the
// levers to CL at LVR CLB.
// The ground under the aircraft (Malé's terrain, flat at the threshold
// under the approach and the runway).
const groundOf = (s: AircraftState) => groundElevAt(GAME_ILS, s.x, s.y);

function fly(o: Fly) {
  const start: GameStart = { distNm: o.distNm, angleDeg: 0, side: "R", wind: CALM };
  const plan = gameStartPlan(start);
  let s: AircraftState = { ...plan.state, thrustCmd: o.athr === false ? (o.lever ?? P.leverCl) : P.leverCl };
  const g = gameAutoflight(start);
  let af = o.athr === false ? g.af : { ...g.af, athr: "ACTIVE" as const, thrustMode: "SPEED" as const };
  const { ctx } = g;
  const c = { p: P, vappKt: ctx.perf.vappKt };
  let r: ApproachRecord = approachInit(c, s, { ceilingFt: o.ceilingFt });
  let flaps = o.flaps ?? s.flapsLever;
  let gear = s.gearDown;
  let ga = false;
  let flareT: number | null = null;
  let out: AutoflightOutput = { af };
  for (let t = 0; t < (o.seconds ?? 240); t += DT) {
    const ra = radioHeightOr(P, s, groundOf(s));
    let lever = o.athr === false ? (o.lever ?? P.leverCl) : P.leverCl;
    let stickY = 0;
    if (o.goAroundAtFt !== undefined && !ga && !s.onGround && ra <= o.goAroundAtFt) {
      ga = true;
      flaps = Math.min(flaps, 3);
    }
    if (ga) {
      lever = af.lvrClb || af.thrustMode === "THR CLB" ? P.leverCl : 1;
      if (af.phase === "GO AROUND" && !af.ap1 && ra > 120) af = applyCommand(P, af, s, { press: AF_CONTROLS.AP1 }, ctx);
      if (gear && s.vTAS * Math.sin(s.gamma) > 2) gear = false;
    } else {
      if (!s.onGround && ra <= 30) {
        flareT ??= t;
        stickY = Math.min(0.4, ((t - flareT) / 1.5) * 0.4);
      }
      if (s.onGround || ra <= 20) lever = 0;
    }
    out = autoflightStep(P, af, s, { lever, stickX: 0, stickY }, ctx, DT);
    af = out.af;
    const prev = s;
    s = step(
      P,
      s,
      { stickX: 0, stickY, thrust: lever, flapsLever: flaps, gearDown: gear, ap: out.ap, athr: out.athr, spoilersArmed: o.spoilers ?? s.spoilersArmed },
      DT,
      { groundElevM: groundOf(s) }
    );
    r = approachStep(r, prev, s, out, DT, c);
    if (r.due) break;
  }
  return { r, facts: approachFacts(r), s, plan };
}

describe("approach debrief: the rules", () => {
  it("the gate is 1,000 ft in cloud, 500 ft when visual by 1,000 ft (no cloud under 2,000 ft)", () => {
    assert.equal(gateFor(null), 500);
    assert.equal(gateFor(3000), 500);
    assert.equal(gateFor(2000), 500);
    assert.equal(gateFor(1500), 1000);
    assert.equal(gateFor(200), 1000);
  });

  it("the PM's limits: speed −5/+10 kt, sink 1,000 fpm, bank 7°, pitch −2.5°/+10°, LOC and G/S ½ dot", () => {
    assert.equal(excess("SPEED", -5), 0);
    assert.equal(excess("SPEED", 10), 0);
    assert.equal(excess("SPEED", -6), 1);
    assert.equal(excess("SPEED", 12), 2);
    assert.equal(excess("SINK RATE", 1000), 0);
    assert.ok(excess("SINK RATE", 1100) > 0);
    assert.equal(excess("BANK", -7), 0);
    assert.ok(excess("BANK", -8) > 0);
    assert.ok(excess("PITCH", -3) > 0 && excess("PITCH", 10.5) > 0 && excess("PITCH", 4) === 0);
    assert.ok(excess("LOC", 0.6) > 0 && excess("LOC", -0.6) > 0 && excess("LOC", 0.4) === 0);
    assert.ok(excess("GLIDE", -0.51) > 0);
  });

  it("stable needs CONF FULL with the gear down and every figure within its limit", () => {
    const g: GateFacts = { heightFt: 1000, conf: "FULL", gearDown: true, speedErrKt: 3, locDots: 0.1, gsDots: -0.2, vsFpm: -750, bankDeg: 2, pitchDeg: 3 };
    assert.ok(isStable(g));
    assert.ok(!isStable({ ...g, conf: "3" }));
    assert.ok(!isStable({ ...g, gearDown: false }));
    assert.ok(!isStable({ ...g, speedErrKt: 12 }));
    assert.ok(!isStable({ ...g, gsDots: 0.7 }));
    assert.ok(!isStable({ ...g, gsDots: null }));
    assert.ok(!isStable({ ...g, vsFpm: -1200 }));
  });
});

describe("approach debrief: flown", () => {
  it("a stable approach in cloud: checked at 1,000 ft, no callouts, landed, the debrief after the rollout", () => {
    const { r, facts, s } = fly({ distNm: 3.5, ceilingFt: 500 });
    assert.ok(facts, "the debrief is due");
    assert.equal(facts!.outcome, "landed");
    assert.equal(facts!.gateFt, 1000);
    assert.ok(facts!.gate, "checked at the gate");
    assert.ok(isStable(facts!.gate!), JSON.stringify(facts!.gate));
    assert.deepEqual(facts!.callouts, {});
    assert.ok(facts!.landing && !s.crashed);
    assert.ok(s.onGround && r.landing.tdT !== null && r.t - r.landing.tdT > 5, "after the rollout");
    const d = debriefOf(facts!);
    assert.equal(d.headline, "Stable approach");
    assert.equal(d.tone, "good");
    assert.ok(d.landing && d.line.includes(d.landing.grade), d.line);
    assert.deepEqual(
      d.sections.map((x) => x.title),
      ["The gate · 1,000 ft in cloud", "The PM's callouts below 1,000 ft", `Touchdown · ${d.landing!.grade} ${d.landing!.score}`]
    );
    assert.ok(d.sections[0].rows.every((row) => row.tone === "good"));
  });

  it("the debrief scores the touchdown as the landing report does, to the point; the spoilers out, the thrust above idle", () => {
    const { r, facts } = fly({ distNm: 3.5, ceilingFt: 500 });
    const d = debriefOf(facts!);
    const report = landingReport(r.landing)!;
    assert.equal(d.landing!.score, report.score);
    assert.equal(d.landing!.grade, report.grade);
    assert.equal(facts!.landing!.spoilersOut, true);
    assert.deepEqual(
      d.landing!.items.find((i) => i.label === "Ground spoilers"),
      { label: "Ground spoilers", value: "extended", verdict: "good", lost: 0 }
    );
    assert.equal(facts!.gate!.thrustAboveIdle, true);
    assert.deepEqual(d.sections[0].rows.find((row) => row.label === "Thrust"), { label: "Thrust", value: "above idle", tone: "good" });
  });

  it("NO SPOILER: not armed and no reverse, no ground spoilers and so no autobrake (FCOM PRO-NOR-SOP-19 p.566)", () => {
    const { r, facts } = fly({ distNm: 3.5, ceilingFt: 500, spoilers: false });
    assert.equal(facts!.outcome, "landed");
    assert.equal(r.landing.spoilersOut, false);
    const item = debriefOf(facts!).landing!.items.find((i) => i.label === "Ground spoilers")!;
    assert.equal(item.value, "NO SPOILER (not armed)");
    assert.equal(item.verdict, "poor");
  });

  it("visual: the gate at 500 ft", () => {
    const { facts } = fly({ distNm: 3.5, ceilingFt: null });
    assert.equal(facts!.gateFt, 500);
    assert.equal(facts!.gate!.heightFt, 500);
    assert.equal(debriefOf(facts!).sections[0].title, "The gate · 500 ft when visual");
  });

  it("CONF 3 kept to the gate: an unstable approach, a go-around was due", () => {
    const { facts, plan } = fly({ distNm: 5, ceilingFt: 500, flaps: 3 });
    assert.equal(plan.conf, "3");
    assert.equal(facts!.outcome, "landed");
    assert.equal(facts!.gate!.conf, "3");
    assert.ok(!isStable(facts!.gate!));
    const d = debriefOf(facts!);
    assert.equal(d.headline, "Unstable approach");
    assert.equal(d.tone, "poor");
    assert.equal(d.stable, false);
    const config = d.sections[0].rows.find((row) => row.label === "Configuration")!;
    assert.equal(config.value, "CONF 3, gear down");
    assert.equal(config.tone, "poor");
  });

  it("too much thrust without the A/THR: fast at the gate, SPEED called, landed fast", () => {
    const { facts } = fly({ distNm: 3.5, ceilingFt: 500, athr: false, lever: 0.45 });
    assert.equal(facts?.outcome, "landed");
    assert.ok(facts!.gate!.speedErrKt > 10 && !isStable(facts!.gate!), JSON.stringify(facts!.gate));
    const speed = facts!.callouts.SPEED;
    assert.ok(speed && speed.count >= 1 && speed.worst > 20, JSON.stringify(facts!.callouts));
    const d = debriefOf(facts!);
    assert.equal(d.headline, "Unstable approach");
    const row = d.sections[1].rows.find((x) => x.label.startsWith("SPEED"))!;
    assert.match(row.value, /^\d+ kt fast at [\d,]+ ft$/);
    assert.equal(row.tone, "poor");
  });

  it("bounced back into the air with no go-around: landed all the same, the bounce scored", () => {
    // Too much thrust, the nose down and fast; the flare's pull bounces it.
    // (Lever 0.62 dived at 1,400 fpm and −11°: since the flare law's
    // retuning of 20 Nov 2026, with its pitch-rate damping, the pull comes
    // too late from there, and that crashes.)
    const { facts, s } = fly({ distNm: 3.5, ceilingFt: 500, athr: false, lever: 0.5 });
    assert.ok(!s.onGround, "flying away");
    assert.equal(facts?.outcome, "landed");
    assert.ok(facts!.landing!.bounced);
    assert.ok(debriefOf(facts!).landing!.items.some((i) => i.label === "Bounce"));
  });

  it("in cloud at the 200 ft minimum: TOGA there is a go-around at the minimum, the debrief once 3,000 ft is captured", () => {
    const { facts, s } = fly({ distNm: 3.5, ceilingFt: 100, goAroundAtFt: 200, seconds: 400 });
    assert.ok(facts, "the debrief is due");
    assert.equal(facts!.outcome, "go-around");
    const ga = facts!.goAround!;
    assert.ok(ga.fromFt <= 200 && ga.fromFt > 190, `from ${ga.fromFt} ft`);
    assert.ok(ga.lowestFt < ga.fromFt && ga.lowestFt > 100, `lowest ${ga.lowestFt} ft`);
    assert.ok(ga.captured);
    assert.ok(-s.z * 3.28084 > 2500, "near the go-around altitude (3,000 ft)");
    assert.equal(facts!.landing, null);
    const d = debriefOf(facts!);
    assert.equal(d.headline, "Go-around at the minimum");
    assert.equal(d.tone, "good");
    assert.equal(d.sections[d.sections.length - 1].title, "The go-around");
  });

  it("in cloud at the minimum and landed anyway: landed under the minimum", () => {
    const { facts } = fly({ distNm: 3.5, ceilingFt: 100 });
    assert.equal(facts!.outcome, "landed");
    const d = debriefOf(facts!);
    assert.equal(d.headline, "Landed under the minimum");
    assert.equal(d.tone, "poor");
    assert.ok(d.sections.some((x) => x.title === "The minimum · DA 205 ft"));
  });
});

// The recorder on a state held still, at 800 ft on the glideslope 2.5 NM
// out, its bank set for each step.
describe("approach debrief: the callouts' timing", () => {
  const start: GameStart = { distNm: 2.5, angleDeg: 0, side: "R", wind: CALM };
  const base = gameStartPlan(start).state;
  const { af, ctx } = gameAutoflight(start);
  const c = { p: P, vappKt: ctx.perf.vappKt };
  const out: AutoflightOutput = { af, speed: { kt: ctx.perf.vappKt, managed: true } };
  const hold = (r: ApproachRecord, bankDeg: number, seconds: number) => {
    const s = { ...base, phi: bankDeg * D2R };
    for (let t = 0; t < seconds; t += DT) r = approachStep(r, s, s, out, DT, c);
    return r;
  };

  it("a bank past 7° is called once it lasts, once each time, its worst kept", () => {
    let r = hold(approachInit(c, base, { ceilingFt: null }), 0, 1);
    r = hold(r, 9, 1.2); // smoothed, not yet past 7° long enough
    assert.equal(r.callouts.BANK, undefined);
    r = hold(r, 9, 3);
    assert.equal(r.callouts.BANK?.count, 1);
    r = hold(r, 12, 3);
    assert.equal(r.callouts.BANK?.count, 1, "the same time beyond it");
    assert.ok(Math.abs(r.callouts.BANK!.worst - 12) < 0.5);
    r = hold(r, 0, 4);
    r = hold(r, -10, 5);
    assert.equal(r.callouts.BANK?.count, 2);
    assert.ok(Math.abs(r.callouts.BANK!.worst - 12) < 0.5, "the worst stays the worst");
  });

  it("left before its debrief was due: kept as it was ending, or not at all on final", () => {
    const r = hold(hold(approachInit(c, base, { ceilingFt: null }), 0, 1), 9, 4);
    assert.equal(r.due, null);
    assert.equal(approachFacts(r), null);
    assert.equal(outcomeSoFar(r), null, "still on final");
    assert.equal(approachFactsSoFar(r), null);
    const landed = { ...r, landing: { ...r.landing, tdT: r.t, touchdown: { sinkFpm: 150, distM: 400, centreM: 0, casKt: 132, vappKt: 136, pitchDeg: 5, bankDeg: 0, floatS: 7, leversIdle: true, crashed: false } } };
    assert.equal(approachFactsSoFar(landed)?.outcome, "landed");
    assert.equal(approachFactsSoFar(landed)?.callouts.BANK?.count, 1);
    const ga = { ...r, goAround: { t: r.t, fromFt: 600, lowestFt: 580, captured: false } };
    assert.equal(outcomeSoFar(ga), "go-around");
    assert.equal(outcomeSoFar({ ...landed, goAround: { t: r.t + 3, fromFt: 0, lowestFt: 0, captured: false } }), "go-around", "a touch and go");
    assert.equal(outcomeSoFar({ ...landed, goAround: { t: r.t - 3, fromFt: 30, lowestFt: 0, captured: false } }), "landed", "TOGA, then down all the same");
    assert.equal(outcomeSoFar({ ...r, crashT: r.t, crash: "HARD LANDING" }), "crash");
  });

  it("a climb-away without TOGA ends the approach as a go-around, said so", () => {
    const at = (dFt: number) => ({ ...base, z: base.z - dFt * 0.3048 });
    let r = approachInit(c, base, { ceilingFt: null });
    const fly = (dFt: number, seconds: number) => {
      const s = at(dFt);
      for (let t = 0; t < seconds; t += DT) r = approachStep(r, s, s, out, DT, c);
    };
    fly(-100, 1); // down to the lowest point
    fly(150, 6); // 250 ft above it: not a climb-away
    assert.equal(r.goAround, null);
    fly(400, 4.9); // 500 ft above it
    assert.equal(r.goAround, null, "not for 5 s yet");
    fly(400, 0.3);
    // (A fresh read: the asserts above narrowed r.goAround to null.)
    assert.equal((r as ApproachRecord).goAround?.toga, false);
    assert.equal(outcomeSoFar(r), "go-around");
    const d = debriefOf(approachFactsSoFar(r)!);
    assert.equal(d.headline, "Go-around without TOGA");
    assert.equal(d.tone, "fair");
    assert.ok(d.sections.at(-1)!.rows.some((row) => row.label === "Thrust levers" && row.value === "not to TOGA"));
  });

  it("started under the gate: nothing to check there, the callouts from the start", () => {
    const r = approachInit(c, base, { ceilingFt: 500 });
    assert.ok(r.startFt < 1000 && r.gateFt === 1000);
    const held = hold(r, 9, 4);
    assert.equal(held.gate, null);
    assert.equal(held.callouts.BANK?.count, 1);
  });
});

describe("approach debrief: in words", () => {
  const facts = (f: Partial<ApproachFacts>): ApproachFacts => ({
    v: 1,
    outcome: "landed",
    gateFt: 1000,
    dhFt: 200,
    ceilingFt: 500,
    startFt: 3000,
    gate: { heightFt: 1000, conf: "FULL", gearDown: true, speedErrKt: 2, locDots: 0.1, gsDots: 0.2, vsFpm: -760, bankDeg: 1, pitchDeg: 2.5 },
    callouts: {},
    goAround: null,
    landing: {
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
      },
      peakG: 1.2,
      bounced: false,
      tailStrike: false,
    },
    crash: null,
    ...f,
  });

  it("a stable approach and a good landing", () => {
    const d = debriefOf(facts({}));
    assert.deepEqual(
      d.sections[0].rows.map((r) => r.value),
      ["CONF FULL, gear down", "2 kt fast", "0.1 dot left", "0.2 dot low", "760 fpm"]
    );
    assert.equal(debriefOf(facts({ gate: { ...facts({}).gate!, speedErrKt: 0.3 } })).sections[0].rows[1].value, "on target");
    assert.equal(debriefOf(facts({ gate: { ...facts({}).gate!, speedErrKt: -6.4 } })).sections[0].rows[1].value, "6 kt slow");
    assert.equal(d.headline, "Stable approach");
    assert.equal(d.line, "Butter landing · 92");
    assert.equal(d.calloutCount, 0);
    assert.deepEqual(d.sections[1].rows, [{ label: "None", value: "all within limits", tone: "good" }]);
  });

  it("a tail strike before all else, however stable the approach", () => {
    const f = facts({});
    const d = debriefOf({ ...f, landing: { ...f.landing!, tailStrike: true } });
    assert.deepEqual([d.headline, d.tone], ["Tail strike", "poor"]);
    assert.match(d.line, /inspection/);
  });

  it("callouts on final, counted, each with its worst value and height", () => {
    const d = debriefOf(
      facts({
        callouts: {
          SPEED: { count: 2, worst: 14, worstFt: 640 },
          GLIDE: { count: 1, worst: 1.24, worstFt: 420 },
          LOC: { count: 1, worst: -0.62, worstFt: 300 },
        },
      })
    );
    assert.equal(d.headline, "4 callouts on final");
    assert.equal(d.tone, "fair");
    assert.deepEqual(d.sections[1].rows, [
      { label: "SPEED ×2", value: "14 kt fast at 640 ft", tone: "fair" },
      { label: "LOC", value: "0.6 dot right at 300 ft", tone: "fair" },
      { label: "GLIDE", value: "1.2 dots low at 420 ft", tone: "poor" },
    ]);
  });

  it("started under the gate", () => {
    const d = debriefOf(facts({ startFt: 690, gate: null }));
    assert.equal(d.stable, null);
    assert.deepEqual(d.sections[0].rows, [{ label: "Started at 690 ft", value: "under the gate", tone: "info" }]);
  });

  it("a late go-around in cloud at the minimum; one from higher up is only a go-around", () => {
    const late = debriefOf(facts({ outcome: "go-around", ceilingFt: 100, landing: null, goAround: { fromFt: 120, lowestFt: 80, captured: true } }));
    assert.equal(late.headline, "Late go-around");
    assert.equal(late.tone, "fair");
    const early = debriefOf(facts({ outcome: "go-around", ceilingFt: 100, landing: null, goAround: { fromFt: 600, lowestFt: 560, captured: false } }));
    assert.equal(early.headline, "Go-around");
    assert.equal(early.tone, "info");
    assert.equal(early.line, "From 600 ft");
  });

  it("a go-around from an unstable approach is the right call", () => {
    const d = debriefOf(
      facts({ outcome: "go-around", landing: null, goAround: { fromFt: 800, lowestFt: 760, captured: true }, gate: { ...facts({}).gate!, speedErrKt: 18 } })
    );
    assert.equal(d.headline, "Go-around");
    assert.equal(d.tone, "good");
    assert.equal(d.line, "Not stable at 1,000 ft: the right call");
  });

  it("a go-around above 1,000 ft: no gate, no callouts", () => {
    const d = debriefOf(facts({ outcome: "go-around", landing: null, gate: null, goAround: { fromFt: 1800, lowestFt: 1790, captured: true } }));
    assert.deepEqual(d.sections.map((x) => x.title), ["The go-around"]);
  });

  it("an autoland within its limits; one outside them; the AP under 160 ft on a CAT 1 (LIM-22-10, 22-20)", () => {
    const ap = { lowestFt: 0, capability: "CAT 3 DUAL" as const, landFt: 400, autoland: true, conf: "FULL" as const, windOk: true };
    const good = debriefOf(facts({ autopilot: ap }));
    assert.deepEqual(good.sections.find((x) => x.title === "The autopilot")!.rows, [{ label: "Autoland", value: "CAT 3 DUAL", tone: "good" }]);
    assert.equal(good.headline, "Stable approach");
    const wind = debriefOf(facts({ autopilot: { ...ap, windOk: false } }));
    assert.equal(wind.headline, "Autoland outside its limits");
    assert.equal(wind.tone, "poor");
    assert.ok(debriefOf(facts({ autopilot: { ...ap, conf: "2" } })).sections.some((x) => x.rows.some((r) => r.label === "Configuration")));
    assert.equal(debriefOf(facts({ autopilot: { ...ap, capability: "CAT 1" } })).headline, "Autoland outside its limits");
    const cat1 = debriefOf(facts({ autopilot: { ...ap, autoland: false, capability: "CAT 1", lowestFt: 100, conf: null } }));
    assert.equal(cat1.headline, "Autopilot under its minimum");
    assert.equal(cat1.sections.find((x) => x.title === "The autopilot")!.rows[0].value, "100 ft: under 160 ft without CAT 2 or 3");
    const ok = debriefOf(facts({ autopilot: { ...ap, autoland: false, capability: "CAT 1", lowestFt: 400, conf: null } }));
    assert.equal(ok.headline, "Stable approach");
  });

  it("a crash says why, with the touchdown's figures", () => {
    const td = facts({}).landing!;
    const d = debriefOf(
      facts({ outcome: "crash", crash: "HARD LANDING", landing: { ...td, touchdown: { ...td.touchdown, sinkFpm: 1480, crashed: true } } })
    );
    assert.equal(d.headline, "Crash");
    assert.equal(d.line, "Too hard a touchdown: 1,480 fpm");
    assert.equal(d.landing!.score, 0);
    assert.equal(d.sections[d.sections.length - 1].title, "The touchdown");
    const gear = debriefOf(facts({ outcome: "crash", crash: "GEAR NOT DOWN" }));
    assert.equal(gear.line, "The gear was not down");
  });
});
