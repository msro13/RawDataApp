// The terrain drills (EGPWS ALERTS, PRO-ABN-34 p.278-279; QRH p.78), flown
// through the game's own step with scripted crews: the EGPWS look-ahead's
// TERRAIN AHEAD caution and TERRAIN AHEAD PULL UP warning over the drill's
// ridge, its memory items keeping the aircraft clear of it and carrying on
// flying into it; and the GPWS cautions on final (SINK RATE, GLIDE SLOPE,
// TOO LOW GEAR), what is done about each and the debrief.
//
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { verticalSpeed } from "../../aircraft/kinematics";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { AF_CONTROLS } from "../../autoflight/autoflight";
import type { Command } from "../../content/schema";
import { D2R, FT_TO_M, M_TO_FT, MS_TO_FPM, NM_TO_M, PHYS, R2D } from "../../units";
import { groundElevAt } from "../../world/ils";
import { GAME_ILS } from "../../world/runways";
import { DRILLS, drillPlan, surprisePlan, TERRAIN_RIDGE } from "../catalog";
import { failureAlerted } from "../engine";
import { cautionOn, gpwsNow } from "../gpws";
import { drillStart } from "../starts";
import { conflictS, drillIls, ridgeElevM, tadAlert, TAD_CAUTION_S, TAD_WARNING_S } from "../terrain";
import type { CalloutId, FailureId } from "../types";
import { fly, type Crew, type CrewView } from "./fly";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Hands off: the AP and the A/THR fly what the start set, the levers in
// CL, the speedbrake lever left where it was.
const handsOff = (v: CrewView) => ({
  stickX: 0,
  stickY: 0,
  thrust: P.leverCl,
  flapsLever: v.s.flapsLever,
  gearDown: v.s.gearDown,
  speedbrakeLever: v.s.speedbrakeLever,
  spoilersArmed: v.s.spoilersArmed,
});
const carryOn: Crew = (v) => ({ controls: handsOff(v) });

const flyDrill = (id: FailureId, crew: Crew, seconds = 200) => fly(DRILLS[id].start, drillPlan(id, { seed: 5 }), crew, seconds);

// The EGPWS warning's memory items, `reactS` after the warning: the
// callout, the takeover pushbutton (AP OFF), full back stick held while
// the warning lasts, TOGA, the speedbrake lever in, wings level; then the
// pitch eased. `stickOnly`: the AP left to the stick's override.
function pullUpCrew(o: { reactS?: number; call?: CalloutId | null; speedbrake?: boolean } = {}): Crew {
  const { reactS = 1.5, call = "PULL_UP_TOGA", speedbrake = true } = o;
  let warnT: number | null = null;
  let pressed = false;
  let called = false;
  return (v) => {
    const tr = v.world.failure?.terrain;
    if (warnT === null && tr?.warningT != null) warnT = v.t;
    if (warnT === null || v.t - warnT < reactS) return { controls: handsOff(v) };
    const commands: Command[] = pressed ? [] : [{ press: AF_CONTROLS.AP_DISC }];
    pressed = true;
    const taps: CalloutId[] = [];
    if (!called && call && v.out?.chips) {
      taps.push(call);
      called = true;
    }
    const warning = tr?.tad === "WARNING";
    return {
      commands,
      taps,
      controls: {
        ...handsOff(v),
        stickX: clamp(-0.06 * v.s.phi * R2D, -1, 1),
        stickY: warning ? 1 : clamp(0.1 * (10 - v.s.theta * R2D), -0.5, 0.6),
        thrust: 1,
        speedbrakeLever: speedbrake ? 0 : v.s.speedbrakeLever,
      },
    };
  };
}

// TERRAIN AHEAD heeded: `reactS` after the caution the AP's V/S wheel to a
// climb (the FCU's V/S 1,500 fpm up) and the speedbrakes in.
function cautionCrew(reactS = 3): Crew {
  let cautionT: number | null = null;
  let done = false;
  return (v) => {
    const tr = v.world.failure?.terrain;
    if (cautionT === null && tr?.cautionT != null) cautionT = v.t;
    if (cautionT === null || v.t - cautionT < reactS) return { controls: handsOff(v) };
    const commands: Command[] = [];
    if (!done) {
      done = true;
      commands.push({ fcu: "ALT", action: "set", value: 5000 }, { fcu: "VS", action: "pull", value: 1500 });
    }
    return { commands, controls: { ...handsOff(v), speedbrakeLever: 0 } };
  };
}

describe("EGPWS look-ahead over the drill's ridge", () => {
  const ils = drillIls(GAME_ILS, TERRAIN_RIDGE);
  const out = (nm: number) => ({
    n: GAME_ILS.thresholdX_m - Math.cos(GAME_ILS.runwayCourseRad) * nm * NM_TO_M,
    e: GAME_ILS.thresholdY_m - Math.sin(GAME_ILS.runwayCourseRad) * nm * NM_TO_M,
  });
  it("raises the runway's ground to the crest across the final, and leaves the airport as it was", () => {
    const crest = out(TERRAIN_RIDGE.crestNm);
    assert.ok(Math.abs(groundElevAt(ils, crest.n, crest.e) * M_TO_FT - TERRAIN_RIDGE.crestFt) < 1);
    const near = out(1);
    assert.ok(Math.abs(groundElevAt(ils, near.n, near.e) - groundElevAt(GAME_ILS, near.n, near.e)) < 0.01);
    // Wide across the final: 2 NM to the side, still near the crest.
    const side = { n: crest.n, e: crest.e + 2 * NM_TO_M };
    assert.ok(ridgeElevM(TERRAIN_RIDGE, GAME_ILS, side.n, side.e) * M_TO_FT > TERRAIN_RIDGE.crestFt * 0.95);
  });
  it("cautions 60 s before the conflict and warns 30 s before it; a climb clears it", () => {
    const at = out(TERRAIN_RIDGE.crestNm + 3);
    const v = (vsFpm: number, altFt: number) => ({
      x: at.n,
      y: at.e,
      altM: altFt * FT_TO_M,
      gsMs: 113,
      trackRad: GAME_ILS.runwayCourseRad,
      vsMs: (vsFpm * FT_TO_M) / 60,
      airborne: true,
    });
    const level = conflictS(TERRAIN_RIDGE, GAME_ILS, v(0, 1500));
    assert.ok(level !== null && level > 0 && level <= TAD_CAUTION_S);
    assert.equal(tadAlert(TERRAIN_RIDGE, GAME_ILS, v(0, 1500)), level! <= TAD_WARNING_S ? "WARNING" : "CAUTION");
    assert.equal(tadAlert(TERRAIN_RIDGE, GAME_ILS, v(0, 4000)), null);
    assert.equal(tadAlert(TERRAIN_RIDGE, GAME_ILS, v(3000, 2000)), null);
  });
});

describe("EGPWS drill: TERRAIN AHEAD PULL UP", () => {
  it("starts descending in V/S toward 1,000 ft, the speedbrakes out, in cloud", () => {
    const d = drillStart("EGPWS_TERRAIN");
    assert.equal(d.af.vertical, "V/S");
    assert.equal(d.af.fcu.altitudeFt, 1000);
    assert.ok(d.af.ap1);
    assert.ok(d.state.speedbrakeLever > 0);
    assert.notEqual(DRILLS.EGPWS_TERRAIN.ceilingFt, null);
  });
  it("carrying on: TERRAIN AHEAD, then TERRAIN AHEAD PULL UP 30 s later, then flight into terrain", () => {
    const f = flyDrill("EGPWS_TERRAIN", carryOn);
    const tr = f.run!.terrain!;
    assert.ok(tr.cautionT !== null && tr.warningT !== null);
    assert.ok(tr.cautionT! < 25, `caution at ${tr.cautionT}`);
    assert.ok(Math.abs(tr.warningT! - tr.cautionT! - 30) < 3, `warning ${tr.warningT! - tr.cautionT!} s after the caution`);
    const said = f.samples.flatMap((s) => s.out?.say ?? []);
    assert.ok(said.includes("TERRAIN AHEAD"));
    assert.ok(said.includes("TERRAIN AHEAD PULL UP"));
    assert.ok(f.run!.crashed, "flown into the ridge");
    assert.equal(f.report!.grade, "CFIT");
    assert.equal(f.report!.score, 0);
  });
  it("the memory items at once: clear of the ridge, every item in time", () => {
    const f = flyDrill("EGPWS_TERRAIN", pullUpCrew());
    const r = f.report!;
    assert.ok(!f.run!.crashed);
    assert.equal(r.variant, undefined);
    for (const label of ['"PULL UP TOGA"', "AP .... OFF", "THRUST LEVERS .... TOGA", "SPEED BRAKES lever .... CHECK RETRACTED"]) {
      const it = r.items.find((i) => i.label === label);
      assert.ok(it, label);
      assert.equal(it!.verdict, "good", `${label}: ${it!.value}`);
    }
    assert.equal(r.items.find((i) => i.label.startsWith("PITCH .... PULL UP"))!.verdict, "good");
    assert.equal(r.items.find((i) => i.label.startsWith("BANK"))!.verdict, "good");
    assert.ok(r.score >= 90, `score ${r.score}`);
    assert.ok(f.run!.terrain!.minClearFt > 500);
    // The run ends clear of the ridge (past its crest or well above it).
    const last = f.samples[f.samples.length - 1].s;
    assert.ok(-last.z * M_TO_FT > TERRAIN_RIDGE.crestFt);
  });
  it("late, the wrong callout and the speedbrakes left out cost points", () => {
    const good = flyDrill("EGPWS_TERRAIN", pullUpCrew()).report!;
    const late = flyDrill("EGPWS_TERRAIN", pullUpCrew({ reactS: 6, call: "WINDSHEAR_TOGA", speedbrake: false })).report!;
    assert.ok(late.score < good.score - 30, `${late.score} vs ${good.score}`);
    assert.equal(late.items.find((i) => i.label === '"PULL UP TOGA"')!.verdict, "poor");
    assert.equal(late.items.find((i) => i.label.startsWith("THRUST LEVERS"))!.verdict, "poor");
    assert.equal(late.items.find((i) => i.label.startsWith("SPEED BRAKES"))!.value, "left out");
  });
  it("the caution heeded (stop the descent, climb): no warning, scored as the caution", () => {
    const f = flyDrill("EGPWS_TERRAIN", cautionCrew());
    const tr = f.run!.terrain!;
    assert.equal(tr.warningT, null);
    assert.ok(!f.run!.crashed);
    assert.ok(failureAlerted(f.run!));
    assert.equal(f.report!.variant, "caution");
    assert.ok(f.report!.score >= 90, `score ${f.report!.score}: ${JSON.stringify(f.report!.items)}`);
  });
  it("is never a surprise, and the other drills have no ridge", () => {
    for (let seed = 1; seed < 40; seed++) {
      const p = surprisePlan({ distNm: 15, angleDeg: 0, side: "R" }, seed);
      assert.ok(p === null || (!p.ridge && !p.gpws));
    }
    assert.equal(drillStart("TCAS_RA").ctx.ils, GAME_ILS);
  });
});

// A GPWS caution answered `reactS` after it: the AP off and the path
// flown by hand (`gammaDeg`, through the AP's inputs as the twins fly), or
// a go-around (TOGA, the callout, flaps one step; the AP, if on, flies it).
function cautionAnswer(o: { reactS?: number; how: "path" | "goAround"; gammaDeg?: (v: CrewView) => number }): Crew {
  const { reactS = 1.5, how } = o;
  let alertT: number | null = null;
  let pressed = false;
  let called = false;
  let gaFlaps: number | null = null;
  return (v) => {
    const run = v.world.failure;
    if (alertT === null && run?.onsetT != null) alertT = v.t;
    if (alertT === null || v.t - alertT < reactS) return { controls: handsOff(v) };
    const s = v.s;
    if (how === "goAround") {
      const taps: CalloutId[] = [];
      if (!called && v.out?.chips) {
        taps.push("GO_AROUND_FLAPS");
        called = true;
      }
      if (gaFlaps === null) gaFlaps = Math.max(0, s.flapsLever - 1);
      return { taps, controls: { ...handsOff(v), thrust: 1, flapsLever: gaFlaps } };
    }
    const commands: Command[] = pressed ? [] : [{ press: AF_CONTROLS.AP_DISC }];
    pressed = true;
    const gammaCmd = (o.gammaDeg ? o.gammaDeg(v) : -3) * D2R;
    const nz = Math.cos(s.gamma) + (s.vTAS / PHYS.g) * 0.6 * (gammaCmd - s.gamma);
    return { commands, controls: { ...handsOff(v), ap: { nz, rollRate: -0.5 * s.phi } } };
  };
}

describe("GPWS caution drills", () => {
  it("each gives its own caution when the crew carries on", () => {
    for (const id of ["GPWS_SINK_RATE", "GPWS_GLIDE_SLOPE", "GPWS_TOO_LOW_GEAR"] as const) {
      const f = flyDrill(id, carryOn, 120);
      assert.ok(f.run!.onsetT !== null, `${id}: no caution`);
      assert.ok(f.run!.onsetT! < 35, `${id}: caution at ${f.run!.onsetT}`);
      assert.equal(f.run!.onsetBy, id);
    }
  });
  it("mode 5: GLIDE SLOPE 1.3 dots low below 1,000 ft with the gear down, hard at 2 dots under 300 ft", () => {
    const base = { airborne: true, vsFpm: -800, casKt: 140, gearDownLocked: true, locDots: 0 };
    assert.equal(gpwsNow({ ...base, raFt: 800, gsDots: 1.4 }).glideSlope, "SOFT");
    assert.equal(gpwsNow({ ...base, raFt: 800, gsDots: 1.2 }).glideSlope, null);
    assert.equal(gpwsNow({ ...base, raFt: 1200, gsDots: 2.5 }).glideSlope, null);
    assert.equal(gpwsNow({ ...base, raFt: 250, gsDots: 2.1 }).glideSlope, "HARD");
    assert.equal(gpwsNow({ ...base, raFt: 800, gsDots: 1.4, gearDownLocked: false }).glideSlope, null);
    assert.ok(cautionOn("TOO LOW GEAR", gpwsNow({ ...base, raFt: 400, gsDots: 0, gearDownLocked: false })));
  });
  it("SINK RATE: the descent eased at once silences it, no PULL UP", () => {
    const f = flyDrill(
      "GPWS_SINK_RATE",
      cautionAnswer({ how: "path", gammaDeg: () => -3 }),
      150
    );
    const r = f.report!;
    const silence = r.items.find((i) => i.label.startsWith('"SINK RATE"'))!;
    assert.equal(silence.verdict, "good", silence.value);
    assert.equal(r.items.find((i) => i.label.startsWith('"PULL UP"'))!.verdict, "good");
  });
  it("SINK RATE ignored: not silenced in time, scored poor", () => {
    const f = flyDrill("GPWS_SINK_RATE", carryOn, 150);
    const silence = f.report!.items.find((i) => i.label.startsWith('"SINK RATE"'))!;
    assert.notEqual(silence.verdict, "good");
  });
  it("GLIDE SLOPE: levelled until back on the beam, then down it", () => {
    let back = false;
    const f = flyDrill(
      "GPWS_GLIDE_SLOPE",
      cautionAnswer({
        how: "path",
        gammaDeg: (v) => {
          const tr = v.world.failure?.terrain;
          if (tr?.onBeamT != null) back = true;
          return back ? -3 : 0.5;
        },
      }),
      150
    );
    const r = f.report!;
    assert.equal(r.items.find((i) => i.label.startsWith('"GLIDE SLOPE"'))!.verdict, "good");
    assert.notEqual(r.items.find((i) => i.label.startsWith("GLIDESLOPE"))!.verdict, "poor");
    assert.equal(r.items.find((i) => i.label.startsWith("G/S MODE"))!.verdict, "info");
  });
  it("TOO LOW GEAR: the go-around flown, climbing, the callout made", () => {
    const f = flyDrill("GPWS_TOO_LOW_GEAR", cautionAnswer({ how: "goAround" }), 120);
    const r = f.report!;
    assert.ok(!f.run!.crashed);
    assert.equal(r.items.find((i) => i.label === '"GO AROUND – FLAPS"')!.verdict, "good");
    assert.equal(r.items.find((i) => i.label.startsWith('"TOO LOW GEAR"'))!.verdict, "good");
    assert.equal(r.items.find((i) => i.label.startsWith("GO-AROUND"))!.verdict, "good");
    assert.ok(r.score >= 90, `score ${r.score}`);
    assert.ok(verticalSpeed(f.samples[f.samples.length - 1].s) * MS_TO_FPM > 0);
  });
  it("TOO LOW GEAR ignored: landed with the gear up, a crash", () => {
    const f = flyDrill("GPWS_TOO_LOW_GEAR", carryOn, 120);
    assert.ok(f.run!.crashed);
    assert.equal(f.report!.score, 0);
  });
});
