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
import { REPLAY_AFTER_S, REPLAY_BEFORE_S, REPLAY_INIT, replayStep, replayTrack, type ReplayRecord, type ReplayTrack } from "../replay";
import { gameTick, type GameWorld } from "../tick";

const DT = 1 / 60;
const C = { p: P, ils: GAME_ILS };

describe("the landing's replay", () => {
  let record: ReplayRecord = REPLAY_INIT;
  let track: ReplayTrack;
  let inFlight = 0;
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
  });

  it("is ten seconds, the touchdown at 0, at 30 frames a second", () => {
    const { frames } = track;
    assert.ok(Math.abs(frames[0].t + REPLAY_BEFORE_S) < 0.1, `from ${frames[0].t}`);
    assert.ok(Math.abs(frames[frames.length - 1].t - REPLAY_AFTER_S) < 0.1, `to ${frames[frames.length - 1].t}`);
    for (let i = 1; i < frames.length; i++) {
      const gap = frames[i].t - frames[i - 1].t;
      assert.ok(gap > 0 && gap < 0.05, `${gap} s between frames`);
    }
    assert.ok(inFlight <= 30 * REPLAY_BEFORE_S + 3, "only the last seconds are kept in flight");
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
    assert.ok(JSON.stringify(track).length < 80_000, `${JSON.stringify(track).length}`);
  });

  it("ends a crash where it was", () => {
    const air = landingGameStart(P);
    const down: AircraftState = { ...air, crashed: true };
    const r = replayStep(replayStep(REPLAY_INIT, air, air, DT, C), air, down, DT * 3, C);
    assert.equal(replayTrack(r)?.crashed, true);
  });
});
