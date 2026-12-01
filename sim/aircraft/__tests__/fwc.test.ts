// The flight warning computer's attention getters and aurals (sim/aircraft/
// fwc.ts; FCOM DSC-31-10 and 31-30, docs/extracts/systems/fwc-alerts.md):
// MASTER WARN and CAUT, the repetitive chime, the cavalry charge's two
// forms, the triple click, AUTOLAND and the altitude alert.
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AF_CONTROLS } from "../../autoflight/autoflight";
import type { AutoflightState } from "../../autoflight/types";
import type { Command } from "../../content/schema";
import { gameCoupledAutoflight, gameStartPlan } from "../../headless/scenarios";
import { FT_TO_M, KT_TO_MS } from "../../units";
import { ATTN_CONTROLS, CAVALRY_SHORT_S, FWC_INIT, fwcStep, MESSAGE_S, type FwcOut, type FwcState } from "../fwc";
import { A320CEO_CFM56 as P } from "../profiles/a320ceo-cfm56";
import type { AircraftState } from "../state";

const DT = 1 / 60;
const start = { distNm: 5, angleDeg: 0, side: "R" as const };
const S = gameStartPlan(start).state; // on the glideslope, gear down
const AF = gameCoupledAutoflight(start).af; // AP1, A/THR in SPEED, G/S and LOC

// Steps the computer `seconds` long with the autoflight going from af0 to
// af at the first step, the commands at the first step only.
function run(w: FwcState, o: { s?: AircraftState; af0?: AutoflightState; af?: AutoflightState; commands?: Command[]; raFt?: number; seconds?: number; loc?: number; gs?: number }) {
  const af = o.af ?? AF;
  let out!: FwcOut;
  const heard = { crc: false, cavalry: [] as string[], singleChime: false, tripleClick: false, cChord: 0 };
  for (let k = 0; k < Math.max(1, Math.round((o.seconds ?? DT) / DT)); k++) {
    out = fwcStep(w, {
      p: P,
      s: o.s ?? S,
      af0: k === 0 ? (o.af0 ?? af) : af,
      af,
      commands: k === 0 ? (o.commands ?? []) : [],
      raFt: o.raFt ?? 1000,
      locDots: o.loc ?? 0,
      gsDots: o.gs ?? 0,
      dt: DT,
    });
    w = out.state;
    heard.crc ||= out.sounds.crc;
    if (out.sounds.cavalry) heard.cavalry.push(out.sounds.cavalry);
    heard.singleChime ||= out.sounds.singleChime;
    heard.tripleClick ||= out.sounds.tripleClick;
    if (out.sounds.cChord) heard.cChord++;
  }
  return { out, w, heard };
}
const press = (id: string): Command[] => [{ press: id }];
const apOff = { ...AF, ap1: false };

describe("the warning computer", () => {
  it("the takeover pushbutton: the cavalry charge for 1.5 s, AP OFF for 9 s, no MASTER WARN", () => {
    const a = run(FWC_INIT, { af0: AF, af: apOff, commands: press(AF_CONTROLS.AP_DISC) });
    assert.deepEqual(a.heard.cavalry, ["SHORT"]);
    assert.equal(a.out.warn, false);
    assert.equal(a.out.messages.apOff, true);
    const later = run(a.w, { af: apOff, seconds: CAVALRY_SHORT_S + 0.1 });
    assert.equal(later.w.cavalry, null, "ended by itself");
    assert.equal(run(later.w, { af: apOff, seconds: MESSAGE_S }).out.messages.apOff, false);
    // A second push cancels it at once.
    assert.deepEqual(run(a.w, { af: apOff, commands: press(AF_CONTROLS.AP_DISC) }).heard.cavalry, ["STOP"]);
  });

  it("any other disconnection: the cavalry charge goes on with MASTER WARN until MASTER WARN or the takeover pushbutton", () => {
    const a = run(FWC_INIT, { af0: AF, af: apOff, commands: press(AF_CONTROLS.AP1) });
    assert.deepEqual(a.heard.cavalry, ["CONT"]);
    assert.equal(a.out.warn, true);
    const still = run(a.w, { af: apOff, seconds: 5 });
    assert.equal(still.w.cavalry, "CONT");
    assert.equal(still.out.warn, true);
    const cancelled = run(still.w, { af: apOff, commands: press(ATTN_CONTROLS.MASTER_WARN) });
    assert.deepEqual(cancelled.heard.cavalry, ["STOP"]);
    assert.equal(cancelled.out.warn, false);
    assert.deepEqual(run(still.w, { af: apOff, commands: press(AF_CONTROLS.AP_DISC) }).heard.cavalry, ["STOP"]);
  });

  it("A/THR OFF by its pushbutton: a single chime and MASTER CAUT, out when pressed; by the levers, nothing", () => {
    const athrOff = { ...AF, athr: "OFF" as const };
    const a = run(FWC_INIT, { af0: AF, af: athrOff, commands: press(AF_CONTROLS.ATHR_DISC) });
    assert.equal(a.heard.singleChime, true);
    assert.equal(a.out.caut, true);
    assert.equal(a.out.messages.athrOff, true);
    assert.equal(run(a.w, { af: athrOff, commands: press(ATTN_CONTROLS.MASTER_CAUT) }).out.caut, false);
    const levers = run(FWC_INIT, { af0: AF, af: athrOff });
    assert.equal(levers.heard.singleChime, false);
    assert.equal(levers.out.caut, false);
  });

  it("L/G GEAR NOT DOWN: the repetitive chime and MASTER WARN, silenced by MASTER WARN until it clears", () => {
    const gearUp = { ...S, gearDown: false, gearPos: 0, thrustCmd: 0 };
    const a = run(FWC_INIT, { s: gearUp, raFt: 600 });
    assert.equal(a.heard.crc, true);
    assert.equal(a.out.warn, true);
    const silenced = run(a.w, { s: gearUp, raFt: 600, commands: press(ATTN_CONTROLS.MASTER_WARN), seconds: 1 });
    assert.equal(silenced.out.sounds.crc, false);
    assert.equal(silenced.out.warn, false);
    // Cleared (gear down), then again: it sounds again.
    const cleared = run(silenced.w, { raFt: 600 });
    assert.equal(run(cleared.w, { s: gearUp, raFt: 600 }).out.sounds.crc, true);
  });

  it("OVER SPEED: MASTER WARN does not silence it", () => {
    const fast = { ...S, vTAS: 220 * KT_TO_MS }; // CONF 3 VFE 185 kt
    const a = run(FWC_INIT, { s: fast, commands: press(ATTN_CONTROLS.MASTER_WARN), seconds: 1 });
    assert.equal(a.out.sounds.crc, true);
    assert.equal(a.out.warn, true);
  });

  it("the triple click for each capability downgrade or mode reversion", () => {
    const a = run({ ...FWC_INIT, clickN: 0 }, { af: { ...AF, clickN: 1 } });
    assert.equal(a.heard.tripleClick, true);
    assert.equal(run(a.w, { af: { ...AF, clickN: 1 } }).heard.tripleClick, false);
  });

  it("AUTOLAND: LAND or FLARE with an AP below 200 ft, then the AP lost or the beam lost", () => {
    const land = { ...AF, vertical: "LAND" as const, lateral: "LAND" as const };
    assert.equal(run(FWC_INIT, { af0: land, af: land, raFt: 150 }).out.state.autoland, false);
    assert.equal(run(FWC_INIT, { af0: land, af: { ...land, ap1: false }, raFt: 150 }).out.state.autoland, true);
    assert.equal(run(FWC_INIT, { af0: land, af: land, raFt: 150, loc: 0.3 }).out.state.autoland, true);
    assert.equal(run(FWC_INIT, { af0: land, af: land, raFt: 150, gs: 1.2 }).out.state.autoland, true);
    assert.equal(run(FWC_INIT, { af0: land, af: land, raFt: 80, gs: 1.2 }).out.state.autoland, false, "G/S not watched under 100 ft");
    assert.equal(run(FWC_INIT, { af0: land, af: { ...land, ap1: false }, raFt: 300 }).out.state.autoland, false, "above 200 ft");
  });

  it("the altitude alert: a C-chord coming within 750 ft, pulsing until 250 ft; leaving 250 ft, amber; not with the gear down", () => {
    const clean = { ...S, gearDown: false, gearPos: 0 };
    const at = (ft: number) => ({ ...clean, z: -ft * FT_TO_M });
    const climb = { ...AF, vertical: "OP CLB" as const, fcu: { ...AF.fcu, altitudeFt: 3000 } };
    let w = run(FWC_INIT, { s: at(2000), af: climb }).w;
    const near = run(w, { s: at(2400), af: climb });
    assert.equal(near.out.state.altAlert, "PULSE");
    assert.equal(near.heard.cChord, 1);
    w = run(near.w, { s: at(2900), af: climb }).w;
    assert.equal(w.altAlert, null, "captured");
    const leaving = run(w, { s: at(3300), af: climb });
    assert.equal(leaving.out.state.altAlert, "AMBER");
    assert.equal(leaving.heard.cChord, 1);
    assert.equal(run(FWC_INIT, { s: { ...S, z: -2400 * FT_TO_M }, af: climb }).out.state.altAlert, null, "gear down");
  });
});
