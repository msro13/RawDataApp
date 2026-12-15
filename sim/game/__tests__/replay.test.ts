// The landing's replay recorder (sim/game/replay.ts), on the Challenge's
// start flown down by its own normal law: what it keeps, and from when.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../../aircraft/state";
import { GAME_ILS } from "../../world/runways";
import { CALM, windInit } from "../../world/wind";
import { landingGameAutoflight, landingGameStart, RECORD_INIT } from "../landing";
import { runwayFrame } from "../../world/ils";
import { REPORT_AFTER_S } from "../landing";
import {
  REPLAY_AFTER_S,
  REPLAY_INIT,
  REPLAY_LEAD_S,
  REPLAY_LOOKBACK_S,
  REPLAY_SHORT_S,
  replayStartT,
  replayStep,
  replayTrack,
  type ReplayRecord,
  type ReplayTrack,
} from "../replay";
import { gameTick, type GameWorld } from "../tick";

const DT = 1 / 60;
const C = { p: P, ils: GAME_ILS };

describe("the landing's replay", () => {
  let record: ReplayRecord = REPLAY_INIT;
  let track: ReplayTrack;
  let inFlight = 0;
  let thrT: number | null = null; // the crossing, as the record noted it, from the touchdown
  before(() => {
    const { af, ctx } = landingGameAutoflight();
    let w: GameWorld = { s: landingGameStart(P), af: { af }, weather: windInit(1), record: RECORD_INIT, failure: null };
    for (let t = 0; t < 90; t += DT) {
      const { s } = w;
      // A plain flare and the levers to idle, as a pilot would.
      const ft = (-s.z - (GAME_ILS.thresholdElevation_m ?? 0)) / 0.3048;
      const r = gameTick(
        w,
        { stickX: 0, stickY: ft < 45 && !s.onGround ? 0.25 : 0, thrust: ft < 35 ? 0 : P.leverCl, flapsLever: 4, gearDown: true, speedbrakeLever: 0, spoilersArmed: true },
        [],
        [],
        { p: P, wind: CALM, ctx, vappKt: ctx.perf.vappKt },
        DT
      );
      record = replayStep(record, r.before, r.world.s, DT, C);
      if (!record.td) {
        inFlight = Math.max(inFlight, record.frames.length);
        assert.equal(replayTrack(record), null, "nothing to show before the wheels touch");
      }
      w = r.world;
      if (record.td && record.t - record.td.t > REPLAY_AFTER_S + 3) break;
    }
    const got = replayTrack(record);
    assert.ok(got, "the landing was recorded");
    track = got;
    thrT = record.thrT === null || !record.td ? null : record.thrT - record.td.t;
  });

  it("runs from REPLAY_LEAD_S before the threshold to the report, the touchdown at 0, at 30 frames a second", () => {
    const { frames } = track;
    assert.ok(thrT !== null && thrT < -1, `crossed the threshold at ${thrT} s`);
    assert.ok(frames[0].t > thrT - REPLAY_LEAD_S - 0.002 && frames[0].t < thrT - REPLAY_LEAD_S + 1 / 30, `the first frame ${REPLAY_LEAD_S} s before the crossing at ${thrT}: ${frames[0].t}`);
    // Short of the threshold then, by about the distance flown in those seconds.
    const along = (t: number) => {
      const f = frames.find((g) => Math.abs(g.t - t) < 0.002)!;
      return runwayFrame({ ...landingGameStart(P), x: f.n, y: f.e }, GAME_ILS).along_m;
    };
    assert.ok(along(frames[0].t) > 5 * 60, `${along(frames[0].t)} m short of the threshold`);
    // The crossing's own frame is still kept: at most a step's travel past it.
    const at = along(thrT);
    assert.ok(at <= 0 && at > -2, `${at} m from the threshold`);
    assert.equal(REPLAY_AFTER_S, REPORT_AFTER_S, "it ends as the report comes");
    assert.ok(Math.abs(frames[frames.length - 1].t - REPLAY_AFTER_S) < 0.1, `to ${frames[frames.length - 1].t}`);
    for (let i = 1; i < frames.length; i++) {
      const gap = frames[i].t - frames[i - 1].t;
      assert.ok(gap > 0 && gap < 0.05, `${gap} s between frames`);
    }
    assert.ok(inFlight <= 30 * REPLAY_LOOKBACK_S + 3, "only the last seconds are kept in flight");
  });

  it("starts before the threshold, or before a touchdown short of it, and keeps a float within bounds", () => {
    assert.equal(replayStartT(100, 94), 94 - REPLAY_LEAD_S);
    assert.equal(REPLAY_LEAD_S, 5, "5 s before the threshold, the user's choice");
    assert.equal(replayStartT(100, null), 100 - REPLAY_SHORT_S);
    assert.equal(replayStartT(100, 60), 100 - REPLAY_LOOKBACK_S);
  });

  it("has the wheels off the ground before 0, on it from 0, with the touchdown's figures", () => {
    const td = track.frames.find((f) => f.t === 0);
    assert.ok(td && td.wheels);
    assert.ok(track.frames.every((f) => f.t >= 0 || !f.wheels));
    assert.ok(track.sinkFpm > 0);
    assert.equal(track.crashed, false);
    const end = track.frames[track.frames.length - 1];
    assert.ok(end.spoilers > 0.9, "the ground spoilers out by its end");
    assert.ok(end.strut > 0.05, "on its wheels");
  });

  it("is small enough to hand to the web view at once", () => {
    // This film, and the longest there can be: a float of REPLAY_LOOKBACK_S.
    const size = JSON.stringify(track).length;
    const longest = (size / track.frames.length) * 30 * (REPLAY_LOOKBACK_S + REPLAY_AFTER_S);
    // (The bounds grew with the 5 s before the threshold, 15 Dec 2026.)
    assert.ok(size < 110_000 && longest < 180_000, `${size}, the longest about ${Math.round(longest)}`);
  });

  it("ends a crash where it was", () => {
    const air = landingGameStart(P);
    const down: AircraftState = { ...air, crashed: true };
    const r = replayStep(replayStep(REPLAY_INIT, air, air, DT, C), air, down, DT * 3, C);
    assert.equal(replayTrack(r)?.crashed, true);
  });
});
