// The flight game's A320, flown from the game's start to a full stop as a
// pilot would (scenario a320-game-approach). Checks that the approach
// behaves like the aircraft: configuration slows it down, the stabilised
// final needs thrust, and the landing roll stops it.
//
// Run with: npm run test:sim
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { confIndex } from "../../aircraft/aero";
import { FLAPS_LEVER_CONF } from "../../aircraft/profile";
import { A320CEO_CFM56 as P } from "../../aircraft/profiles/a320ceo-cfm56";
import { runScenario } from "../runner";
import { SCENARIOS } from "../scenarios";

const { events } = runScenario(SCENARIOS["a320-game-approach"]);
const first = (type: string) => {
  const e = events.find((x) => x.type === type);
  assert.ok(e, `no ${type} event`);
  return e.data ?? {};
};
const num = (v: unknown) => v as number;

describe("flight game: A320 approach from the game start", () => {
  it("selects the flaps one position at a time, each below its VFE", () => {
    const flaps = events.filter((e) => e.type === "flaps");
    assert.deepEqual(
      flaps.map((e) => e.data?.lever),
      [1, 2, 3, 4]
    );
    for (const e of flaps) {
      const id = FLAPS_LEVER_CONF[num(e.data?.lever)];
      const vfe = P.highLift!.configs[confIndex(P, id) - 1].vfeKt;
      assert.ok(num(e.data?.casKt) < vfe, `CONF ${id} at ${e.data?.casKt} kt (VFE ${vfe})`);
    }
  });

  it("is stabilised at 1,000 ft: CONF FULL, gear down, VAPP, thrust about half-way to CL", () => {
    const gate = first("1000ft");
    assert.equal(gate.confPos, confIndex(P, "FULL"));
    assert.equal(gate.gearPos, 1);
    assert.ok(Math.abs(num(gate.casKt) - 136) <= 5, `${gate.casKt} kt`);
    const share = num(gate.lever) / P.leverCl;
    assert.ok(share > 0.4 && share < 0.65, `levers ${(share * 100).toFixed(0)} % of IDLE–CL`);
    assert.ok(num(gate.n1Pct) > 50 && num(gate.n1Pct) < 60, `N1 ${gate.n1Pct} %`);
  });

  it("lands in the touchdown zone and stops with MAX REV and autobrake LO", () => {
    assert.equal(events.some((e) => e.type === "crash"), false);
    const td = first("touchdown");
    assert.ok(num(td.sinkFpm) < 600, `sink ${td.sinkFpm} fpm`);
    assert.ok(num(td.fromThresholdM) > 150 && num(td.fromThresholdM) < 900, `${td.fromThresholdM} m past the threshold`);
    first("reverse-deployed");
    first("autobrake-decel");
    const roll = num(first("stopped").rollM);
    assert.ok(roll > 900 && roll < 1_800, `stopped in ${roll} m`);
  });
});
