// The game's FD pushbutton (EFIS control panel): on, the flight directors
// in HDG-V/S with the basic modes and APPR armed; off, raw data with the
// bird again. Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { applyCommand, autoflightStep } from "../../autoflight/autoflight";
import { fma } from "../../autoflight/fma";
import type { AutoflightState } from "../../autoflight/types";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { flightGameStart, gameAutoflight, gameFdCommands } from "../scenarios";

const s = flightGameStart({ distNm: 10, angleDeg: 30, side: "R" });
const { af: af0, ctx } = gameAutoflight();
const press = (af: AutoflightState) => gameFdCommands(af).reduce((a, c) => applyCommand(P, a, s, c, ctx), af);
const settle = (af: AutoflightState) => autoflightStep(P, af, s, { lever: s.thrustCmd, stickX: 0, stickY: 0 }, ctx, 1 / 60);

describe("game FD pushbutton", () => {
  it("starts raw data: FDs off, TRK-FPA with the bird, no modes", () => {
    assert.equal(af0.fd1 || af0.fd2, false);
    assert.equal(af0.fcu.trkFpa, true);
    const out = settle(af0);
    assert.equal(out.fd, undefined);
    assert.equal(out.af.vertical, null);
  });

  it("on: both FDs in HDG-V/S at the current heading and vertical speed, LOC and G/S armed, the bars showing", () => {
    const out = settle(press(af0));
    const af = out.af;
    assert.ok(af.fd1 && af.fd2);
    assert.equal(af.fcu.trkFpa, false);
    assert.equal(af.lateral, "HDG");
    assert.equal(af.vertical, "V/S");
    assert.ok(af.locArmed && af.gsArmed);
    assert.ok(out.fd, "FD orders");
    const f = fma(af, s, ctx.perf);
    assert.match(f.vertical, /^V\/S/);
    assert.equal(f.lateral, "HDG");
  });

  it("off again: raw data with the bird, no modes", () => {
    const out = settle(press(settle(press(af0)).af));
    assert.equal(out.af.fd1 || out.af.fd2, false);
    assert.equal(out.af.fcu.trkFpa, true);
    assert.equal(out.af.vertical, null);
    assert.equal(out.af.lateral, null);
    assert.equal(out.fd, undefined);
  });
});
