import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { approachVoiceStep, QUIET } from "@/components/flightgame/sound/approachVoice";
import { A320CEO_CFM56 as p } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import { approachInit, approachStep, type ApproachRecord } from "@/sim/game/approach";
import { landingGameAutoflight, landingGameStart } from "@/sim/game/landing";
import { D2R } from "@/sim/units";

const s = landingGameStart();
const { af, ctx } = landingGameAutoflight();
const context = { p, vappKt: ctx.perf.vappKt };
const final = approachInit(context, s, { ceilingFt: null });
const bank = { ...final, called: { ...final.called, BANK: true } };

describe("the pilot monitoring in the flight game", () => {
  it("uses the landing's confirmed bank deviation, once until corrected", () => {
    let r = final;
    let v = QUIET;
    const heard = [];
    for (let frame = 1; frame <= 480; frame++) {
      const aircraft = { ...s, phi: frame <= 150 || frame > 300 ? 10 * D2R : 0 };
      r = approachStep(r, aircraft, aircraft, { af }, 1 / 60, context);
      if (frame % 3) continue;
      const { voice, play } = approachVoiceStep(v, r, aircraft, frame / 60, "free");
      v = voice;
      if (play) {
        assert.ok(r.called.BANK);
        heard.push(play);
      }
    }
    assert.equal(r.callouts.BANK?.count, 2);
    assert.deepEqual(heard, ["BANK", "BANK"]);
  });

  it("serializes the recorded calls and drops corrections and stale calls", () => {
    const all = { ...final, called: { ...bank.called, SPEED: true, PITCH: true, "SINK RATE": true, LOC: true, GLIDE: true } };
    const first = approachVoiceStep(QUIET, all, s, 0, "free");
    assert.equal(first.play, "SINK_RATE");
    assert.equal(approachVoiceStep(first.voice, all, s, 0.4, "free").play, null);
    const second = approachVoiceStep(first.voice, all, s, 1, "free");
    assert.equal(second.play, "SPEED");
    const corrected = { ...all, called: { ...all.called, BANK: false } };
    assert.equal(approachVoiceStep(second.voice, corrected, s, 1.9, "free").play, "PITCH");
    assert.equal(approachVoiceStep(second.voice, all, s, 2.1, "free").play, null);
    assert.equal(approachVoiceStep(first.voice, final, s, 1, "free").play, null);
  });

  it("waits for aircraft callouts and yields to warnings, mute, failures and touchdown", () => {
    const waiting = approachVoiceStep(QUIET, bank, s, 1, "busy");
    assert.equal(waiting.play, null);
    assert.equal(approachVoiceStep(waiting.voice, bank, s, 2, "free").play, "BANK");
    for (const blocked of [
      approachVoiceStep(waiting.voice, bank, s, 1.1, "warning"),
      approachVoiceStep(waiting.voice, bank, s, null, "free"),
    ]) {
      assert.ok(blocked.hush);
      assert.equal(approachVoiceStep(blocked.voice, bank, s, 2, "free").play, null);
    }
    assert.ok(approachVoiceStep(waiting.voice, null, s, 2, "free").hush);
    assert.ok(approachVoiceStep(waiting.voice, bank, { ...s, onGround: true }, 2, "free").hush);
  });

  it("on a go-around waits for a climb, then confirms gear selection once", () => {
    const ga: ApproachRecord = { ...bank, raFt: 210, goAround: { fromFt: 210, lowestFt: 180, captured: false, t: 0 } };
    const descending = approachVoiceStep(QUIET, ga, s, 0, "free");
    assert.equal(descending.play, null);
    const climbing = { ...s, gamma: 5 * D2R };
    const climb = approachVoiceStep(descending.voice, ga, climbing, 1, "free");
    assert.equal(climb.play, "POSITIVE_CLIMB");
    const up = { ...climbing, gearDown: false };
    const gear = approachVoiceStep(climb.voice, ga, up, 1.2, "free");
    assert.equal(gear.play, null);
    const heard = approachVoiceStep(gear.voice, ga, up, 2.3, "free");
    assert.equal(heard.play, "GEAR_UP");
    assert.equal(approachVoiceStep(heard.voice, ga, up, 4, "free").play, null);
  });
});
