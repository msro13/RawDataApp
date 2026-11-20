// The game's EFIS FD pushbutton, as in the aircraft since the game has an
// FCU (20 Nov 2026): it switches both flight directors and nothing more.
// And the headless crews' FD with HDG-V/S and APPR (gameFdCommands): on,
// the flight directors in HDG-V/S with the basic modes and APPR armed; off,
// raw data with the bird again. Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { applyCommand, autoflightStep } from "../../autoflight/autoflight";
import { fma } from "../../autoflight/fma";
import type { AutoflightState } from "../../autoflight/types";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { D2R } from "../../units";
import { efisFdCommands, flightGameStart, gameAutoflight, gameFdCommands } from "../scenarios";

const s = flightGameStart({ distNm: 10, angleDeg: 30, side: "R" });
const { af: af0, ctx } = gameAutoflight();
const press = (af: AutoflightState) => gameFdCommands(af).reduce((a, c) => applyCommand(P, a, s, c, ctx), af);
const settle = (af: AutoflightState) => autoflightStep(P, af, s, { lever: s.thrustCmd, stickX: 0, stickY: 0 }, ctx, 1 / 60);

describe("the EFIS FD pushbutton", () => {
  const pb = (af: AutoflightState) => efisFdCommands(af).reduce((a, c) => applyCommand(P, a, s, c, ctx), af);
  it("switches both FDs on, in the basic modes the FCU has (TRK-FPA at the start: no bars, the bird), APPR not armed", () => {
    const out = settle(pb(af0));
    assert.ok(out.af.fd1 && out.af.fd2);
    assert.equal(out.af.fcu.trkFpa, true);
    assert.equal(out.af.lateral, "TRK");
    assert.equal(out.af.vertical, "FPA");
    assert.equal(out.af.locArmed || out.af.gsArmed, false);
  });
  it("switches both off again; with one on alone, off first", () => {
    const off = settle(pb(settle(pb(af0)).af)).af;
    assert.equal(off.fd1 || off.fd2, false);
    const both = pb({ ...off, fd1: true });
    assert.equal(both.fd1 || both.fd2, false, "one on: the press switches it off");
    assert.ok(pb(both).fd1 && pb(both).fd2);
  });
});

describe("the crews' FD with HDG-V/S and APPR", () => {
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

describe("the glideslope's capture", () => {
  it("on the beam, captures G/S whichever way the aircraft is going (V/S, a little above it and shallower, no longer stays V/S)", () => {
    const start = { distNm: 3, angleDeg: 0, side: "R" as const };
    const onBeam = flightGameStart(start);
    // 2 m above the beam (about 0.02°) and 0.3° shallower than it: going
    // away from it, which the converging test alone never captured.
    const above = { ...onBeam, z: onBeam.z - 2, gamma: onBeam.gamma + 0.3 * D2R };
    const g = gameAutoflight(start);
    let af = gameFdCommands(g.af).reduce((a, c) => applyCommand(P, a, above, c, g.ctx), g.af);
    af = applyCommand(P, af, above, { fcu: "VS", action: "set", value: -600 }, g.ctx);
    const out = autoflightStep(P, af, above, { lever: above.thrustCmd, stickX: 0, stickY: 0 }, g.ctx, 1 / 60);
    assert.match(out.af.lateral ?? "", /^LOC/);
    assert.match(out.af.vertical ?? "", /^G\/S/);
    assert.equal(out.af.gsArmed, false);
  });
});
