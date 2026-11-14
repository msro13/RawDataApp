// The PFD's radio altimeter indications, after the A32NX: the readout's
// rounding, colour and size, and the DH flag's 9 s of flashing.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dhFlag, raReadout } from "../flightgame/pfd/raReadout";

describe("PFD radio altitude", () => {
  it("shows below 2,500 ft only, in 10 ft steps above 50 ft, 5 ft steps to 5 ft, then feet", () => {
    assert.equal(raReadout(2600), null);
    assert.equal(raReadout(2496)!.text, "2500");
    assert.equal(raReadout(1234)!.text, "1230");
    assert.equal(raReadout(47)!.text, "45");
    assert.equal(raReadout(6.4)!.text, "5");
    assert.equal(raReadout(3.4)!.text, "3");
    assert.equal(raReadout(-1.1)!.text, "-1");
  });

  it("green, amber at 400 ft and below (DH + 100 with a DH), larger below 400 ft; RA in red without a reading", () => {
    assert.deepEqual(raReadout(450), { text: "450", color: "green", large: false });
    assert.deepEqual(raReadout(390), { text: "390", color: "amber", large: true });
    assert.equal(raReadout(350, 200)!.color, "green");
    assert.equal(raReadout(290, 200)!.color, "amber");
    assert.deepEqual(raReadout(null), { text: "RA", color: "red", large: false });
  });

  it("the DH flag at the decision height: flashing at 1 Hz for 9 s, then steady", () => {
    assert.deepEqual(dhFlag(210, 200, null, 5), { show: false, since: null });
    let since: number | null = null;
    const at = (t: number) => {
      const r = dhFlag(190, 200, since, t);
      since = r.since;
      return r.show;
    };
    assert.equal(at(10), true);
    assert.equal(at(10.7), false);
    assert.equal(at(11.2), true);
    assert.equal(at(19.7), true, "steady after 9 s");
    assert.equal(since, 10);
  });
});
