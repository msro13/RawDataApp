// The A320's characteristic speeds against the FCOM (PRO-SUP-10 p.798-801,
// LIM-13; docs/extracts/systems/speeds.md, limits/fcom-limitations.md):
// VLS as multiples of VS1g, F and S within their ranges, the VFE placards
// and VMAX. Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { characteristicSpeeds, trimState } from "../integrator";
import { A320CEO_CFM56 as P } from "../profiles/a320ceo-cfm56";
import type { AircraftState } from "../state";
import type { ConfId } from "../profile";

const LEVER: Record<ConfId, number> = { "0": 0, "1": 1, "1+F": 1, "2": 2, "3": 3, FULL: 4 };
const at = (conf: ConfId, o: Partial<AircraftState> = {}) => {
  const s = trimState(P, { altFt: 3_000, casKt: 200, mass: 64_000, conf, gearDown: conf !== "0" }).state;
  return { ...s, flapsLever: LEVER[conf], takeoffConf: false, ...o };
};
const near = (v: number, want: number, tol: number, what: string) =>
  assert.ok(Math.abs(v - want) <= tol, `${what}: ${v.toFixed(2)} vs ${want.toFixed(2)}`);

describe("characteristic speeds (FCOM PRO-SUP-10)", () => {
  it("VLS is 1.23 VS1g with the slats or flaps out after take-off, 1.28 VS1g clean", () => {
    for (const conf of ["1", "2", "3", "FULL"] as const) {
      const c = characteristicSpeeds(P, at(conf));
      near(c.vlsKt / c.vs1gKt, 1.23, 0.01, `CONF ${conf}`);
    }
    const clean = characteristicSpeeds(P, at("0"));
    near(clean.vlsKt / clean.vs1gKt, 1.28, 0.01, "clean");
  });

  it("VLS is 1.13 VS1g at take-off, until one flaps step is retracted", () => {
    const c = characteristicSpeeds(P, at("1+F", { takeoffConf: true }), 200);
    near(c.vlsKt / c.vs1gKt, 1.13, 0.01, "take-off CONF 1+F");
  });

  it("S is about 1.22–1.25 VS1g clean and F about 1.18–1.22 VS1g of CONF 1+F", () => {
    const clean = characteristicSpeeds(P, at("0"));
    const onePlusF = characteristicSpeeds(P, at("1+F"));
    const s = clean.sKt! / clean.vs1gKt;
    const f = onePlusF.fKt! / onePlusF.vs1gKt;
    assert.ok(s >= 1.21 && s <= 1.25, `S ${s.toFixed(3)}`);
    assert.ok(f >= 1.18 && f <= 1.22, `F ${f.toFixed(3)}`);
    // The order the approach flies them in.
    assert.ok(clean.greenDotKt > clean.sKt! && clean.sKt! > onePlusF.fKt!);
  });

  it("VFE: 230, 215, 200, 185 and 177 kt; the next position's placard; VLE 280 kt (LIM-13)", () => {
    const vfe = (conf: ConfId) => characteristicSpeeds(P, at(conf)).vfeKt;
    assert.deepEqual([vfe("1"), vfe("1+F"), vfe("2"), vfe("3"), vfe("FULL")], [230, 215, 200, 185, 177]);
    assert.equal(characteristicSpeeds(P, at("2")).vfeNextKt, 185);
    const full = characteristicSpeeds(P, at("FULL"));
    assert.equal(full.vleKt, 280);
    assert.equal(full.vmaxKt, 177, "VMAX the lowest of VMO, VFE and VLE");
  });

  it("the speedbrakes raise VLS", () => {
    const s = at("2");
    const out = characteristicSpeeds(P, { ...s, speedbrakePos: 1 }).vlsKt;
    assert.ok(out > characteristicSpeeds(P, s).vlsKt + 1, `${out}`);
  });
});
