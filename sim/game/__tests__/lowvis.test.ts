// Low visibility training (sim/game/lowvis.ts): its scenarios and start,
// the recorder flown headless to a landing and to a go-around, and the
// debrief's call on each.
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { radioHeightOr } from "../../aircraft/gear";
import { step } from "../../aircraft/integrator";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { autoflightStep } from "../../autoflight/autoflight";
import { computeILSAndBird, defaultILS } from "../../world/ils";
import { ASSIST_INIT, assistStep, type AssistState } from "../assist";
import {
  LOWVIS_DH_FT,
  LOWVIS_RECORD_INIT,
  LOWVIS_SCENARIOS,
  lightsInSight,
  lowVisAutoflight,
  lowVisDue,
  lowVisReport,
  lowVisScenario,
  lowVisStart,
  lowVisStep,
  lowVisWeather,
  lowVisWeatherText,
  type LowVisRecord,
} from "../lowvis";

const DT = 1 / 60;
const weatherOf = (id: string) => lowVisScenario(id).weather!;

// Flies the approach from its start, the easy difficulty's help keeping the
// ILS with the stick neutral. `goAroundAtFt`: TOGA and a pull at that radio
// height; without it, a flare from 30 ft and the levers to idle at 20 ft.
function fly(o: { goAroundAtFt?: number }) {
  let s: AircraftState = lowVisStart();
  let { af } = lowVisAutoflight();
  const { ctx } = lowVisAutoflight();
  let a: AssistState = ASSIST_INIT;
  let r: LowVisRecord = LOWVIS_RECORD_INIT;
  let going = false;
  let flareT: number | null = null;
  let t = 0;
  const modes: string[] = [];
  for (let k = 0; k < 200 / DT; k++, t += DT) {
    const ra = radioHeightOr(P, s, 0);
    if (o.goAroundAtFt !== undefined && !s.onGround && ra <= o.goAroundAtFt) going = true;
    let stickY = 0;
    let lever = P.leverCl;
    if (going) {
      lever = 1;
      stickY = s.theta < 0.26 ? 0.5 : 0; // towards 15° of pitch
    } else if (!s.onGround && ra <= 30) {
      flareT ??= t;
      stickY = Math.min(0.4, ((t - flareT) / 1.5) * 0.4);
    }
    if (s.onGround || (!going && ra <= 20)) lever = 0;
    const out = autoflightStep(P, af, s, { lever, stickX: 0, stickY }, ctx, DT);
    af = out.af;
    if (k === 60) modes.push(String(af.lateral), String(af.vertical), String(af.thrustMode), out.fd ? "FD" : "no FD");
    const goAround = af.phase === "GO AROUND";
    const help = assistStep(P, a, s, { stickX: 0, stickY }, { ils: defaultILS, groundElevM: 0, goAround });
    a = help.state;
    const prev = s;
    s = step(P, s, { stickX: 0, stickY, thrust: lever, athr: out.athr, assist: help.order }, DT, { groundElevM: 0 });
    r = lowVisStep(r, prev, s, DT, { p: P, vappKt: ctx.perf.vappKt, goAround });
    if (lowVisDue(r)) break;
  }
  return { r, s, modes, t };
}

describe("low visibility training", () => {
  it("has three weathers round the CAT I minimum and one not told", () => {
    assert.deepEqual(LOWVIS_SCENARIOS.map((s) => s.id), ["above", "minima", "below", "unknown"]);
    assert.equal(LOWVIS_DH_FT, 200);
    assert.equal(lightsInSight(LOWVIS_DH_FT, weatherOf("above")), true);
    assert.equal(lightsInSight(LOWVIS_DH_FT, weatherOf("minima")), true); // out of the cloud at its base
    assert.equal(lightsInSight(LOWVIS_DH_FT, weatherOf("below")), false);
    assert.equal(lightsInSight(100, weatherOf("below")), true); // too late: seen at 100 ft
    assert.equal(lowVisWeatherText(weatherOf("minima")), "Cloud 200 ft, RVR 550 m");
    // The unknown one is one of the three, each in turn.
    const unknown = lowVisScenario("unknown");
    assert.equal(unknown.weather, null);
    assert.deepEqual(lowVisWeather(unknown, 0), weatherOf("above"));
    assert.deepEqual(lowVisWeather(unknown, 0.5), weatherOf("minima"));
    assert.deepEqual(lowVisWeather(unknown, 0.999), weatherOf("below"));
    assert.equal(lowVisScenario("nonsense").id, "minima");
  });

  it("starts 3.5 NM out on the ILS in the landing configuration, FDs in LOC and G/S, the A/THR in SPEED", () => {
    const s = lowVisStart();
    const g = computeILSAndBird(s, defaultILS, 90);
    assert.ok(Math.abs(g.ilsDmeNm - 3.5) < 0.1, `${g.ilsDmeNm} NM`);
    assert.ok(Math.abs(g.gsNorm) < 0.15 && Math.abs(g.locNorm) < 0.01);
    assert.equal(s.flapsLever, 4);
    assert.ok(s.gearDown && s.spoilersArmed);
    assert.equal(s.thrustCmd, P.leverCl);
    const { modes } = fly({ goAroundAtFt: 900 });
    assert.deepEqual(modes, ["LOC", "G/S", "SPEED", "FD"]);
  });

  it("continued to a landing: the right call with the lights in sight, the wrong one without", () => {
    const { r } = fly({});
    assert.ok(r.landing.touchdown && !r.landing.crashed, "landed");
    assert.equal(r.goAround, null);
    assert.ok(r.atMinimum && Math.abs(r.atMinimum.locDot) < 0.3 && Math.abs(r.atMinimum.gsDot) < 0.5, JSON.stringify(r.atMinimum));
    assert.ok(Math.abs(r.atMinimum.casKt - r.atMinimum.vappKt) < 5, "at VAPP");
    const seen = lowVisReport(r, weatherOf("minima"));
    assert.equal(seen.outcome, "landed");
    assert.equal(seen.verdict, "good");
    assert.equal(seen.headline, "Right call");
    assert.ok(seen.items.some((i) => i.label === "Sink rate") && seen.items.some((i) => i.label === "Localizer"));
    const blind = lowVisReport(r, weatherOf("below"));
    assert.equal(blind.visual, false);
    assert.equal(blind.verdict, "poor");
    assert.match(blind.detail, /go around/);
    assert.equal(blind.weather, "Cloud 100 ft, RVR 300 m");
  });

  it("a go-around at the minimum: the right call with nothing in sight; with the lights, a landing was there", () => {
    const { r, s } = fly({ goAroundAtFt: LOWVIS_DH_FT });
    assert.ok(r.goAround && r.landing.touchdown === null, "went around");
    assert.ok(Math.abs(r.goAround.raFt - LOWVIS_DH_FT) < 5, `TOGA at ${r.goAround.raFt} ft`);
    assert.ok(r.goAround.lowestFt > 120 && r.goAround.lowestFt <= r.goAround.raFt, `lowest ${r.goAround.lowestFt} ft`);
    assert.ok(radioHeightOr(P, s, 0) > LOWVIS_DH_FT, "climbing away at the debrief");
    const fog = lowVisReport(r, weatherOf("below"));
    assert.equal(fog.outcome, "go-around");
    assert.equal(fog.verdict, "good");
    assert.ok(fog.items.some((i) => i.label === "Go-around from" && i.verdict === "good"));
    const clear = lowVisReport(r, weatherOf("above"));
    assert.equal(clear.verdict, "fair");
    assert.match(clear.headline, /could have landed/);
  });

  it("a go-around from well below the minimum with nothing in sight is late; from well above, early but right", () => {
    const late = lowVisReport(fly({ goAroundAtFt: 140 }).r, weatherOf("below"));
    assert.equal(late.verdict, "poor");
    assert.equal(late.headline, "Late go-around");
    assert.match(late.detail, /60 ft below/);
    const early = fly({ goAroundAtFt: 600 }).r;
    assert.equal(early.atMinimum, null);
    const rep = lowVisReport(early, weatherOf("below"));
    assert.equal(rep.verdict, "good");
    assert.match(rep.detail, /before the minimum/);
  });
});
