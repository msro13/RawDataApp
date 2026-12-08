// What the PFD draws of the aircraft and the autoflight
// (components/flightgame/pfd/pfdData.ts): the FMA's new modes boxed for
// 10 s, the selected altitude, the flight director as bars (HDG-V/S) or as
// the flight path director (TRK-FPA), the CAT I DA (BARO) with no DH flag,
// and the ILS's ident and frequency.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { autoflightData, pfdData, pfdLive } from "../flightgame/pfd/pfdData";
import { A320CEO_CFM56 as P } from "../../sim/aircraft/profiles/a320ceo-cfm56";
import { AF_CONTROLS, applyCommand, autoflightStep, type AutoflightOutput } from "../../sim/autoflight/autoflight";
import { gameAutoflight, gameStartPlan } from "../../sim/headless/scenarios";
import { GAME_MINIMA } from "../../sim/world/runways";

const start = { distNm: 8, angleDeg: 0, side: "R" as const };
const s = { ...gameStartPlan(start).state, thrustCmd: P.leverCl };
const { af, ctx } = gameAutoflight(start);
const crew = { lever: P.leverCl, stickX: 0, stickY: 0 };

// The game's autoflight with the FDs on (TRK-FPA, as it starts) and APPR.
function withFds(trkFpa: boolean): AutoflightOutput {
  let a = { ...af, fcu: { ...af.fcu, trkFpa } };
  a = applyCommand(P, a, s, { press: AF_CONTROLS.FD1 }, ctx);
  a = applyCommand(P, a, s, { press: AF_CONTROLS.FD2 }, ctx);
  return autoflightStep(P, a, s, crew, ctx, 1 / 60);
}

describe("the PFD's data", () => {
  it("a new mode is boxed for 10 s; modes showing at the start are not", () => {
    const out = withFds(false);
    const first = autoflightData(out, s, ctx.perf, null, 0);
    assert.deepEqual(first.data.fmaBoxes, { thrust: false, vertical: false, lateral: false });
    const ga = autoflightStep(P, out.af, s, { ...crew, lever: 1 }, ctx, 1 / 60);
    const boxed = autoflightData(ga, s, ctx.perf, first.memory, 3);
    assert.equal(boxed.data.fmaBoxes!.vertical, true, "SRS new at 3 s");
    assert.equal(autoflightData(ga, s, ctx.perf, boxed.memory, 12.9).data.fmaBoxes!.vertical, true);
    assert.equal(autoflightData(ga, s, ctx.perf, boxed.memory, 13.1).data.fmaBoxes!.vertical, false);
  });

  it("the FCU's selected altitude goes to the altitude scale", () => {
    assert.equal(autoflightData(withFds(true), s, ctx.perf, null, 0).data.selAltFt, 3000);
  });

  it("HDG-V/S: the FD's bars; TRK-FPA: the flight path director on the FPV", () => {
    const bars = withFds(false);
    const hdg = autoflightData(bars, s, ctx.perf, null, 0).data;
    assert.ok(hdg.fdPitchDeg !== undefined && hdg.fpdFpaDeg === undefined);
    const fpd = withFds(true);
    const trk = autoflightData(fpd, s, ctx.perf, null, 0).data;
    assert.ok(trk.fdPitchDeg === undefined && trk.fpdFpaDeg !== undefined, JSON.stringify(trk));
    assert.ok(Math.abs(trk.fpdFpaDeg! - fpd.fd!.fpaDeg) < 1e-9);
    const live = pfdLive(s, 0, fpd, P);
    assert.equal(live.fdPitchDeg, 0);
    assert.equal(live.fpdFpaDeg, fpd.fd!.fpaDeg);
  });

  it("the CAT I DA: the digits' amber limit, no DH flag; a RADIO minimum gives the DH", () => {
    const baro = pfdData(P, s);
    assert.equal(baro.mdaFt, GAME_MINIMA.ft);
    assert.equal(baro.dhFt, undefined);
    const radio = pfdData(P, s, undefined, undefined, { ref: "RADIO", ft: 100 });
    assert.equal(radio.dhFt, 100);
    assert.equal(radio.mdaFt, undefined);
  });

  it("the standby airspeed (the ISIS) is the PFD's own until an air data failure sets it apart", () => {
    const live = pfdLive(s, 0, undefined, P);
    assert.ok(live.iasKt > 100, String(live.iasKt));
    assert.equal(live.stbyKt, live.iasKt);
  });

  it("the ILS's ident and frequency (the Maldives AIP: IMM, 109.9 MHz)", () => {
    const d = pfdData(P, s);
    assert.equal(d.ilsIdent, "IMM");
    assert.equal(d.ilsFreqMhz, 109.9);
  });
});
