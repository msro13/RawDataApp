// The game's A350 against its A320 (27 Dec 2026, the user: "slightly slower
// to manoeuvre and as it is heavier and has more inertia, the flare should
// be initiated about 15 feet earlier"; then, from an iPhone, "very slow and
// heavy … only 20% heavier"): a fifth slower to roll and to pitch, no more,
// and landed softly from 15 ft higher.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { landingGameAutoflight, landingGameStart, RECORD_INIT } from "../../game/landing";
import { gameTick, type GameWorld } from "../../game/tick";
import { groundElevAt } from "../../world/ils";
import { GAME_ILS } from "../../world/runways";
import { CALM, windInit } from "../../world/wind";
import { radioHeightOr } from "../gear";
import { trimState } from "../integrator";
import type { AircraftProfile } from "../profile";
import { A320CEO_CFM56 as A320 } from "../profiles/a320ceo-cfm56";
import { A350_GAME as A350 } from "../profiles/a350-game";
import { flareFtOf, gameProfile } from "../profiles/game";
import { characteristicSpeeds } from "../speeds";
import { at, deg, DT, fly, pitchDeg } from "./sim";

const approach = (p: AircraftProfile) => trimState(p, { altFt: 1500, casKt: 136, gammaDeg: -3, conf: "FULL", gearDown: true }).state;

// The Challenge flown with a pull that grows as a pilot's does, from one
// stick at the flare's height to another at 10 ft, the levers to idle at
// RETARD. Its touchdown, 2 s of load factor, and how far the nose had risen
// 1 s into the flare.
function landed(p: AircraftProfile, flareFt: number, from = 0.15, to = 0.35) {
  const { af, ctx } = landingGameAutoflight();
  const setup = { p, wind: CALM, ctx, vappKt: ctx.perf.vappKt };
  let w: GameWorld = { s: landingGameStart(p), af: { af }, weather: windInit(1), record: RECORD_INIT, failure: null };
  let stickY = 0;
  let low = Infinity; // the lowest it has been, ft: the pull never eases
  let began: { t: number; pitch: number } | null = null;
  let noseUp = 0;
  for (let t = 0; t < 60 && !(w.record.tdT !== null && w.record.t - w.record.tdT > 2); t += DT) {
    const ra = radioHeightOr(p, w.s, groundElevAt(GAME_ILS, w.s.x, w.s.y));
    low = Math.min(low, ra);
    if (low < flareFt) began ??= { t, pitch: pitchDeg(w.s) };
    if (began && t - began.t <= 1) noseUp = pitchDeg(w.s) - began.pitch;
    const grown = Math.min(1, (flareFt - low) / (flareFt - 10));
    const want = began && !w.s.onGround ? from + (to - from) * grown : 0;
    stickY += Math.max(-DT / 0.6, Math.min(DT / 0.6, want - stickY));
    const thrust = ra < 20 || w.s.onGround ? 0 : p.leverCl;
    w = gameTick(w, { stickX: 0, stickY, thrust, flapsLever: 4, gearDown: true, speedbrakeLever: 0, spoilersArmed: true }, [], [], setup, DT).world;
  }
  assert.ok(w.record.touchdown, `from ${flareFt} ft it never landed`);
  return { g: w.record.peakG, sinkFpm: w.record.touchdown.sinkFpm, distM: w.record.touchdown.distM, noseUp };
}

describe("the game's A350 against its A320", () => {
  it("is the aircraft chosen on Home; the A320 until one is", () => {
    assert.equal(gameProfile("A350"), A350);
    assert.equal(gameProfile("A320"), A320);
    assert.equal(gameProfile(undefined), A320);
  });

  it("flies the same speeds, so every start and score holds for both", () => {
    assert.deepEqual(characteristicSpeeds(A350, approach(A350)), characteristicSpeeds(A320, approach(A320)));
  });

  it("rolls more slowly: a second of full stick banks it about a fifth short of the A320, and it rolls on longer", () => {
    const bank = (p: AircraftProfile) => {
      const trace = fly(p, approach(p), (t) => ({ stickX: t < 1 ? 1 : 0, stickY: 0, thrust: 0.4 }), 4);
      return { at1: deg(at(trace, 1).s.phi), after: deg(at(trace, 4).s.phi) - deg(at(trace, 1).s.phi), rate: deg(at(trace, 1).s.rollRate) };
    };
    const a = bank(A320);
    const b = bank(A350);
    assert.ok(b.at1 < 0.9 * a.at1 && b.at1 > 0.7 * a.at1, `${b.at1.toFixed(1)}° against ${a.at1.toFixed(1)}°`);
    assert.ok(b.after / b.rate > 1.1 * (a.after / a.rate), "longer to stop, for its rate");
  });

  it("pitches more slowly, to the same attitude in the end", () => {
    const pull = (p: AircraftProfile) => {
      const trace = fly(p, approach(p), (t) => ({ stickX: 0, stickY: t < 2 ? 0.4 : 0, thrust: 0.4 }), 6);
      return { early: pitchDeg(at(trace, 0.5).s) - pitchDeg(trace[0].s), end: pitchDeg(at(trace, 5).s) - pitchDeg(trace[0].s) };
    };
    const a = pull(A320);
    const b = pull(A350);
    assert.ok(b.early < 0.95 * a.early && b.early > 0.75 * a.early, `${b.early.toFixed(2)}° against ${a.early.toFixed(2)}° after half a second`);
    assert.ok(Math.abs(b.end - a.end) < 0.35 * a.end, `${b.end.toFixed(1)}° against ${a.end.toFixed(1)}°`);
  });

  it("the stick released, it holds its path without hunting", () => {
    const trace = fly(A350, approach(A350), (t) => ({ stickX: 0, stickY: t < 1 ? 0.3 : 0, thrust: 0.45 }), 12);
    // As on the A320 the nose then follows the speed; the path stays.
    const from = deg(at(trace, 4).s.gamma);
    for (const p of trace) if (p.t > 4 && p.t < 9) assert.ok(Math.abs(deg(p.s.gamma) - from) < 0.3, `${p.t.toFixed(1)} s`);
  });

  it("begins the flare 15 ft higher", () => {
    assert.equal(flareFtOf("A320"), 30);
    assert.equal(flareFtOf("A350"), 45);
  });

  it("the pull that lands the A320 from 30 ft lands it as softly from 45 ft, in the touchdown zone", () => {
    for (const [from, to] of [[0.15, 0.35], [0.2, 0.35]]) {
      const a = landed(A320, 30, from, to);
      const b = landed(A350, 45, from, to);
      assert.ok(b.g < 1.25 && b.g < a.g + 0.1, `${from} to ${to}: ${b.g.toFixed(2)} g, the A320 ${a.g.toFixed(2)} g`);
      assert.ok(b.distM > 300 && b.distM < 500, `${b.distM.toFixed(0)} m`);
    }
  });

  it("flared as late as the A320 it lands hard", () => {
    const late = landed(A350, 30);
    assert.ok(late.g > 1.6, `${late.g.toFixed(2)} g from 30 ft`);
  });

  it("the nose answers the flare's pull at most a third more slowly", () => {
    const a = landed(A320, 45, 0.3, 0.3).noseUp;
    const b = landed(A350, 45, 0.3, 0.3).noseUp;
    assert.ok(b > 0.67 * a && b < 0.9 * a, `${b.toFixed(2)}° against ${a.toFixed(2)}° after a second`);
  });
});
