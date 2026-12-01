// The flight game's start positions, chosen on its setup screen: where the
// aircraft is, where it heads, and how it is configured for the distance.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { confIndex } from "../../aircraft/aero";
import { characteristicSpeeds } from "../../aircraft/speeds";
import { step } from "../../aircraft/integrator";
import { flightPathAngle, groundSpeed, groundTrack } from "../../aircraft/kinematics";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { MS_TO_KT, NM_TO_M, R2D } from "../../units";
import { computeILSAndBird, runwayFrame } from "../../world/ils";
import { GAME_ILS } from "../../world/runways";
import { windAt, windComponents, windInit, type WindSetting } from "../../world/wind";
import { autoflightStep } from "../../autoflight/autoflight";
import { fma } from "../../autoflight/fma";
import { INTERCEPT_LEAD_NM, apprCorKt, flightGameStart, gameAutoflight, gameStartPlan, type GameStart } from "../scenarios";
import { WIND_PRESETS } from "../../../components/flightgame/setup/weather";

const plan = (distNm: number, angleDeg = 0, side: GameStart["side"] = "R", wind?: WindSetting) =>
  gameStartPlan({ distNm, angleDeg, side, wind });
const near = (actual: number, expected: number, tol: number, what = "") =>
  assert.ok(Math.abs(actual - expected) <= tol, `${what} ${actual} vs ${expected} (±${tol})`);
// The game's runway, Malé's 36: its course (true), its threshold's
// height (ft), and a wind from `rel`° right of the course.
const RWY = GAME_ILS.runwayCourseRad * R2D;
const THR_FT = GAME_ILS.thresholdElevation_m / 0.3048;
const fromRel = (rel: number) => (RWY + rel + 360) % 360;
// A heading in whole degrees as the plan gives it, 0 to 359.
const deg = (d: number) => ((Math.round(d) % 360) + 360) % 360;
const ilsOf = (s: ReturnType<typeof plan>["state"]) =>
  computeILSAndBird(s, GAME_ILS, GAME_ILS.runwayCourseRad * R2D);

describe("flight game start", () => {
  it("established: on the localizer at the chosen distance, heading the course", () => {
    for (const d of [2, 7, 10, 20]) {
      const p = plan(d);
      const f = runwayFrame(p.state, GAME_ILS);
      assert.ok(Math.abs(f.along_m / NM_TO_M - d) < 1e-6, `${d} NM: ${f.along_m / NM_TO_M}`);
      assert.ok(Math.abs(f.cross_m) < 1e-6);
      assert.equal(p.headingDeg, deg(RWY));
    }
  });

  it("3,000 ft or the glideslope, whichever is lower; on the glideslope it descends on it", () => {
    const far = plan(12);
    assert.equal(far.altFt, 3000);
    assert.equal(far.onGlideslope, false);
    const near = plan(3);
    assert.ok(near.altFt - THR_FT < 1100 && near.altFt - THR_FT > 900, `${near.altFt} ft`);
    assert.equal(near.onGlideslope, true);
    assert.ok(Math.abs(ilsOf(near.state).gsNorm) < 0.05, `G/S ${ilsOf(near.state).gsNorm}`);
    assert.ok(Math.abs(near.state.gamma * R2D + 3) < 0.01, `path ${near.state.gamma * R2D}°`);
  });

  it("joining at an angle: starts at the chosen distance, on a track that joins the localizer the lead ahead", () => {
    for (const side of ["L", "R"] as const) {
      const p = plan(10, 30, side);
      assert.equal(p.headingDeg, deg(RWY + (side === "R" ? -30 : 30)));
      const f = runwayFrame(p.state, GAME_ILS);
      // 10 NM from the threshold, as chosen (the DME reads it).
      const out = Math.hypot(f.along_m, f.cross_m) / NM_TO_M;
      assert.ok(Math.abs(out - 10) < 1e-6, `starts ${out} NM out`);
      assert.equal(p.leadNm, INTERCEPT_LEAD_NM);
      // From the right (seen inbound) the runway is to the aircraft's left.
      const offNm = (side === "R" ? -1 : 1) * p.leadNm * Math.sin(30 / R2D);
      assert.ok(Math.abs(f.cross_m / NM_TO_M - offNm) < 1e-6, `cross ${f.cross_m / NM_TO_M}`);
      // Flying straight on, it crosses the centreline the lead ahead, 7.3 NM out.
      const along = f.along_m / NM_TO_M - p.leadNm * Math.cos(30 / R2D);
      assert.ok(Math.abs(along - p.joinNm) < 1e-6, `joins ${along} NM out`);
      assert.ok(p.joinNm > 7.2 && p.joinNm < 7.5, `joins ${p.joinNm} NM out`);
      // Level to the intercept, under the glideslope: at its height 10 s
      // inside the join (2,365 ft over the threshold at the join itself).
      assert.ok(Math.abs(p.altFt - THR_FT - 2200) < 30, `${p.altFt} ft`);
      assert.ok(Math.abs(p.state.gamma) < 1e-9, "level to the intercept");
    }
  });

  it("joining at an angle: the localizer first, the glideslope about 10 s later", () => {
    for (const [d, a] of [
      [15, 30],
      [10, 30],
      [8, 20],
      [5, 20],
      [3, 45],
      [2, 90],
    ] as const) {
      const p = plan(d, a);
      const what = `${d} NM, ${a}°`;
      assert.equal(p.onGlideslope, false, what);
      assert.ok(p.captureNm < p.joinNm, `${what}: meets the glideslope ${p.captureNm} NM out, inside the join at ${p.joinNm}`);
      // Far out the glideslope comes down to 3,000 ft later still.
      if (p.altFt === 3000) continue;
      const s = ((p.joinNm - p.captureNm) * 3600) / p.groundSpeedKt;
      near(s, 10, 0.5, `${what}: seconds from the localizer to the glideslope`);
      // At the join it is under the glideslope, which comes down to it.
      const atJoin = { ...p.state, x: GAME_ILS.thresholdX_m - Math.cos(GAME_ILS.runwayCourseRad) * p.joinNm * NM_TO_M, y: GAME_ILS.thresholdY_m - Math.sin(GAME_ILS.runwayCourseRad) * p.joinNm * NM_TO_M };
      const ils = ilsOf(atJoin);
      assert.ok(ils.gsNorm > 0.1, `${what}: G/S ${ils.gsNorm} at the join (fly up)`);
    }
    // Into a headwind the ground speed along the course is lower: the
    // glideslope is met nearer the join.
    const calm = plan(8, 20);
    const head = plan(8, 20, "R", { fromDeg: fromRel(0), speedKt: 20 });
    assert.ok(calm.joinNm - calm.captureNm > head.joinNm - head.captureNm);
    // Straight in, nothing changes: it starts on the glideslope or meets it
    // from 3,000 ft (2,995 ft over Malé's threshold).
    assert.equal(plan(5).captureNm, 5);
    assert.ok(plan(12).captureNm > 9.15 && plan(12).captureNm < 9.35, `${plan(12).captureNm} NM`);
  });

  it("a short final joins on the approach: the lead is 40 % of the distance under 7.5 NM", () => {
    // The user's setup: 5 NM, 20° from the right; it started at 7.7 NM.
    const five = plan(5, 20, "R");
    const f = runwayFrame(five.state, GAME_ILS);
    assert.ok(Math.abs(Math.hypot(f.along_m, f.cross_m) / NM_TO_M - 5) < 1e-6);
    assert.ok(Math.abs(five.leadNm - 2) < 1e-9);
    assert.ok(five.joinNm > 3 && five.joinNm < 3.2, `joins ${five.joinNm} NM out`);
    // At right angles from 2 NM it still joins before the threshold.
    const two = plan(2, 90, "L");
    assert.ok(two.joinNm > 1.7 && two.joinNm < 1.9, `joins ${two.joinNm} NM out`);
    // Straight in, it is on the localizer where it starts.
    assert.equal(plan(5).joinNm, 5);
    assert.equal(plan(5).leadNm, 0);
  });

  it("configured for the distance: clean far out, landing configuration inside 4 NM, each below VFE", () => {
    const expected: [number, string, boolean][] = [
      [15, "0", false],
      [9, "1", false],
      [7, "2", true],
      [5, "3", true],
      [3, "FULL", true],
    ];
    for (const [d, conf, gear] of expected) {
      const p = plan(d);
      assert.equal(p.conf, conf, `${d} NM`);
      assert.equal(p.gearDown, gear, `${d} NM gear`);
      assert.equal(p.state.gearPos, gear ? 1 : 0);
      const index = confIndex(P, p.conf);
      if (index > 0) {
        const vfe = P.highLift!.configs[index - 1].vfeKt;
        assert.ok(p.casKt < vfe, `CONF ${conf} at ${p.casKt} kt (VFE ${vfe})`);
      }
    }
    const vapp = plan(3).casKt;
    assert.ok(vapp > 125 && vapp < 150, `VAPP ${vapp} kt`);
  });

  it("ground spoilers armed with the gear down (SOP: when the flaps are at 2), autobrake LO", () => {
    for (const d of [15, 9, 7, 5, 3]) {
      const s = plan(d).state;
      assert.equal(s.spoilersArmed, s.gearDown, `${d} NM`);
      assert.equal(s.autobrake, "LO");
    }
  });

  it("autoflight: a raw-data approach with the runway track selected; TOGA with the flaps out goes around", () => {
    const { af, ctx } = gameAutoflight();
    assert.deepEqual([af.ap1, af.ap2, af.fd1, af.fd2, af.athr], [false, false, false, false, "OFF"]);
    assert.deepEqual([af.fcu.trkFpa, af.fcu.headingDeg, af.fcu.altitudeFt], [true, Math.round(RWY), 3000]);
    const crew = (lever: number) => ({ lever, stickX: 0, stickY: 0 });
    const s = plan(3).state;
    const flying = autoflightStep(P, af, s, crew(s.thrustCmd), ctx, 1 / 60);
    assert.equal(flying.fd, undefined, "no flight director bars");
    assert.deepEqual(fma(flying.af, s, ctx.perf).thrust, []);
    const ga = autoflightStep(P, flying.af, s, crew(1), ctx, 1 / 60);
    const f = fma(ga.af, s, ctx.perf);
    assert.deepEqual(
      [f.thrust.join(" "), f.vertical, f.lateral, f.fd, f.athr, f.athrActive],
      ["MAN TOGA", "SRS", "GA TRK", "1 FD 2", "A/THR", false]
    );
    assert.equal(ga.af.fcu.trkFpa, false, "HDG-V/S: FD bars, no FPV");
    assert.ok(ga.fd && ga.fd.pitchDeg > s.theta * R2D + 3, `FD pitch ${ga.fd?.pitchDeg}° (nose up)`);
    // Above the go-around acceleration altitude (1,500 ft: on the
    // glideslope at 2,330 ft, level at 3,000 ft in CONF 1) SRS gives way to
    // OP CLB at once, the target green dot (FCTM NO-180 p.213).
    for (const d of [7, 10]) {
      const high = plan(d).state;
      let o = autoflightStep(P, af, high, crew(1), ctx, 1 / 60);
      for (let k = 0; k < 60; k++) o = autoflightStep(P, o.af, high, crew(1), ctx, 1 / 60);
      assert.equal(o.af.vertical, "OP CLB", `${d} NM`);
      assert.equal(o.speed?.managed, true);
      assert.ok(Math.abs(o.speed!.kt - characteristicSpeeds(P, high, ctx.perf.v2Kt).greenDotKt) < 0.5, `${d} NM: green dot`);
    }
    // Below it, SRS holds (3 NM: 950 ft).
    {
      let o = autoflightStep(P, af, s, crew(1), ctx, 1 / 60);
      for (let k = 0; k < 60; k++) o = autoflightStep(P, o.af, s, crew(1), ctx, 1 / 60);
      assert.equal(o.af.vertical, "SRS");
    }
    // Clean, TOGA is no go-around.
    const clean = plan(15).state;
    assert.equal(autoflightStep(P, af, clean, crew(1), ctx, 1 / 60).fd, undefined);
  });

  it("VAPP's wind correction: a third of the headwind, from 5 to 15 kt", () => {
    assert.equal(apprCorKt(0), 5);
    assert.equal(apprCorKt(-10), 5, "tailwind");
    assert.equal(apprCorKt(21), 7);
    assert.equal(apprCorKt(60), 15);
    const calm = plan(3);
    assert.equal(calm.casKt, calm.vappKt, "still air: at VAPP");
    const nose = plan(3, 0, "R", { fromDeg: fromRel(0), speedKt: 30 });
    assert.equal(nose.vappKt, calm.vappKt + 5, "30 kt on the nose: +10 instead of +5");
    assert.equal(plan(3, 0, "R", { fromDeg: fromRel(90), speedKt: 30 }).vappKt, calm.vappKt, "a pure crosswind: +5");
    // Ground speed mini: at 1,000 ft the wind is stronger than the tower's,
    // and the start is at VAPP plus the difference.
    const aloft = windComponents(nose.windFromDeg, nose.windKt, RWY).headKt;
    assert.ok(aloft > 40, `${aloft.toFixed(1)} kt aloft`);
    near(nose.casKt, nose.vappKt + aloft - 30, 1, "VAPP TARGET");
  });

  it("in a wind: heading into it, the track and the glideslope over the ground as planned", () => {
    const wind: WindSetting = { fromDeg: fromRel(40), speedKt: 15, gustKt: 25 };
    for (const [d, angle] of [[3, 0], [10, 0], [10, 30]] as const) {
      const p = plan(d, angle, "R", wind);
      const s = p.state;
      near(((groundTrack(s) * R2D - (RWY - angle) + 540) % 360) - 180, 0, 1e-6, `${d} NM track`);
      assert.equal(p.trackDeg, deg(RWY - angle));
      // From the right of the course: the nose to the right of the track.
      assert.ok(p.driftDeg < -2 && p.driftDeg > -12, `${d} NM drift ${p.driftDeg}°`);
      near(groundSpeed(s) * MS_TO_KT, p.groundSpeedKt, 1e-9);
      if (angle === 0) assert.ok(p.groundSpeedKt < s.vTAS * MS_TO_KT - 5, "a headwind component on the course");
      near(flightPathAngle(s) * R2D, p.onGlideslope ? -3 : 0, 1e-6, `${d} NM path`);
      near(s.gammaRef * R2D, p.onGlideslope ? -3 : 0, 1e-9, "the law holds that path");
      assert.ok(p.windKt > 15, "stronger than the tower's at the start's height");
    }
    near(plan(3, 0, "R", wind).headwindKt, 15 * Math.cos((40 * Math.PI) / 180), 1e-9);
    near(plan(3, 0, "R", wind).crosswindKt, 15 * Math.sin((40 * Math.PI) / 180), 1e-9);
  });

  it("in a steady wind the start flies on as planned for its first seconds", () => {
    const wind: WindSetting = { fromDeg: fromRel(40), speedKt: 15 };
    const p = plan(8, 0, "R", wind);
    let s = p.state;
    let ws = windInit(1);
    for (let k = 0; k < 10 * 60; k++) {
      const w = windAt(wind, ws, s, 1 / 60, GAME_ILS.thresholdElevation_m);
      ws = w.state;
      s = step(P, s, { stickX: 0, stickY: 0, thrust: p.state.thrustCmd }, 1 / 60, {
        groundElevM: GAME_ILS.thresholdElevation_m,
        wind: w.air,
      });
    }
    assert.ok(Math.abs(ilsOf(s).locNorm) < 0.01, `LOC ${ilsOf(s).locNorm}`);
    assert.ok(Math.abs(ilsOf(s).gsNorm) < 0.05, `G/S ${ilsOf(s).gsNorm}`);
  });
  // Every choice the setup screen offers gives a start the game can fly:
  // no NaN or infinite value in the plan, the state or the autoflight, and
  // none after the first seconds hands off in that wind and turbulence.
  it("every setup choice gives a valid start", () => {
    const bad = (o: unknown, path = ""): string | undefined => {
      if (typeof o === "number") return Number.isFinite(o) ? undefined : `${path}=${o}`;
      if (o && typeof o === "object") {
        for (const [k, v] of Object.entries(o)) {
          const b = bad(v, `${path}.${k}`);
          if (b) return b;
        }
      }
      return undefined;
    };
    for (const preset of WIND_PRESETS) {
      for (const turbulence of ["NONE", "LIGHT", "MODERATE"] as const) {
        const wind = { ...preset, turbulence };
        for (let distNm = 2; distNm <= 20; distNm++) {
          for (let angleDeg = 0; angleDeg <= 90; angleDeg += 5) {
            for (const side of ["L", "R"] as const) {
              const start = { distNm, angleDeg, side, wind };
              const what = `${JSON.stringify(wind)} ${distNm} NM ${angleDeg}° ${side}`;
              assert.equal(bad(gameStartPlan(start)), undefined, what);
              assert.equal(bad(gameAutoflight(start).af), undefined, what);
            }
          }
        }
        for (const [distNm, angleDeg, side] of [[2, 0, "R"], [10, 30, "L"], [20, 90, "R"]] as const) {
          const start = { distNm, angleDeg, side, wind };
          const af = gameAutoflight(start);
          let s = flightGameStart(start);
          let out = { af: af.af } as ReturnType<typeof autoflightStep>;
          let ws = windInit(7);
          for (let k = 0; k < 20 * 60; k++) {
            const w = windAt(wind, ws, s, 1 / 60);
            ws = w.state;
            out = autoflightStep(P, out.af, s, { lever: s.thrustCmd, stickX: 0, stickY: 0 }, af.ctx, 1 / 60);
            s = step(
              P,
              s,
              { stickX: 0, stickY: 0, thrust: s.thrustCmd, flapsLever: s.flapsLever, gearDown: s.gearDown, ap: out.ap, athr: out.athr },
              1 / 60,
              { groundElevM: 0, wind: w.air }
            );
          }
          const what = `${JSON.stringify(wind)} ${distNm} NM ${angleDeg}° ${side}`;
          assert.equal(bad(s), undefined, what);
          assert.ok(!s.crashed && !s.onGround, what);
        }
      }
    }
  });
});
