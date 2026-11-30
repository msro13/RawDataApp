// The land round the made-up airport (components/flightgame/outside/three/
// surroundings.ts): its hills are only seen (the simulation's ground is
// flat), so they must keep off every path the game flies: the approach
// from every start the setup offers, and the go-around's climb ahead.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { builtUp, hillHeight, HILLS_AHEAD_MAX_M } from "../flightgame/outside/three/surroundings";
import { interceptGeometry } from "../../sim/headless/scenarios";

const NM = 1852;
const GA_ALT_M = 3000 * 0.3048; // GAME_GA_ALT_FT, over the runway

describe("the hills round the made-up airport", () => {
  it("leave the approach clear from every start the setup offers", () => {
    let worst = 0;
    for (let dist = 2; dist <= 15; dist += 0.5) {
      for (let angle = 0; angle <= 90; angle += 15) {
        const { offNm, alongNm, joinNm } = interceptGeometry({ distNm: dist, angleDeg: angle });
        for (const side of [-1, 1]) {
          // From the start to where it joins the localizer, then down it.
          for (let t = 0; t <= 1; t += 0.02) {
            const a = -(alongNm + (joinNm - alongNm) * t) * NM;
            const r = side * offNm * (1 - t) * NM;
            worst = Math.max(worst, hillHeight(a, r));
          }
          for (let along = joinNm; along >= 0; along -= 0.1) worst = Math.max(worst, hillHeight(-along * NM, 0));
        }
      }
    }
    assert.ok(worst < 30, `a hill ${worst.toFixed(0)} m high on an approach`);
  });

  it("are none within 18° of the approach's course, out to 40 km", () => {
    for (let d = 0; d <= 40_000; d += 250) {
      for (const deg of [-18, -10, 0, 10, 18]) {
        const t = (deg * Math.PI) / 180;
        assert.equal(hillHeight(1500 - d * Math.cos(t), d * Math.sin(t)), 0);
      }
    }
  });

  it("stay well under a go-around's 3,000 ft straight ahead", () => {
    let worst = 0;
    for (let a = 3000; a <= 40_000; a += 100) for (let r = -1500; r <= 1500; r += 100) worst = Math.max(worst, hillHeight(a, r));
    assert.ok(worst <= HILLS_AHEAD_MAX_M + 1e-6, `${worst} m`);
    assert.ok(worst < GA_ALT_M - 300, `${worst} m under ${GA_ALT_M} m`);
  });

  it("leave the airport, its approach and its towns on flat land", () => {
    for (let a = -3000; a <= 6000; a += 100) for (let r = -3500; r <= 3500; r += 100) assert.equal(hillHeight(a, r), 0, `at ${a}, ${r}`);
  });

  it("grow no woods on the roads", () => {
    // The motorway beside the airport, and the road under the approach.
    assert.equal(builtUp(500, -1300), true);
    assert.equal(builtUp(-3700, 0), true);
    // Open fields.
    assert.equal(builtUp(-6000, 3800), false);
  });
});
