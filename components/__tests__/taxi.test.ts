// The three background movements on the web and Unity taxiway plans.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { unityTraffic, webTraffic } from "../flightgame/outside/taxi";

for (const { name, routes, parallel, link, hold, stand, apron } of [
  { name: "web", routes: webTraffic, parallel: -200, link: 15, hold: -108, stand: [1330, -396], apron: [500, 1600, -430] },
  { name: "Unity", routes: unityTraffic, parallel: -190, link: -30, hold: -123, stand: [2020, -450.3], apron: [1000, 2300, -522] },
]) {
  describe(name + " airport traffic", () => {
    it("stays on the pavement, clear of the holding line and of other traffic", () => {
      for (let t = 0; t <= 240; t += 0.25) {
        const jets = routes.map(route => route.at(t));
        for (const [i, { a, r }] of jets.entries()) {
          const onApron = a >= apron[0] && a <= apron[1] && r >= apron[2] && r <= parallel;
          const onLink = Math.abs(a - link) <= 12 && r >= parallel;
          assert.ok(onApron || onLink || Math.abs(r - parallel) <= 12, `off pavement at ${a}, ${r}`);
          assert.ok(r + 20 < hold, "including the nose");
          for (const other of jets.slice(i + 1)) assert.ok(Math.hypot(a - other.a, r - other.r) > 65);
        }
      }
    });

    it("rolls forward, turns smoothly, stops and follows replay seeks", () => {
      for (const route of routes) {
        const earlier = route.at(20);
        let last = route.at(0);
        const dt = 0.25;
        for (let t = dt; t <= 240; t += dt) {
          const jet = route.at(t);
          const da = jet.a - last.a, dr = jet.r - last.r;
          const distance = Math.hypot(da, dr);
          assert.ok(distance <= 8.01 * dt);
          assert.ok(Math.cos(jet.heading - last.heading) >= Math.cos(0.14 * dt));
          if (distance > 1e-6) assert.ok(da * Math.cos(jet.heading) + dr * Math.sin(jet.heading) > distance * 0.999);
          last = jet;
        }
        assert.notDeepEqual(earlier, route.at(0));
        assert.deepEqual(last, route.at(600));
        assert.deepEqual(route.at(20), earlier);
      }
    });

    it("leaves two departures waiting and parks the arrival nose-in at the free stand", () => {
      const [first, second, arrival] = routes.map(route => route.at(240));
      assert.ok(Math.abs(first.a - link) < 0.01 && first.heading === Math.PI / 2);
      assert.ok(second.a > first.a && Math.abs(second.r - parallel) < 0.01);
      assert.ok(Math.hypot(arrival.a - stand[0], arrival.r - stand[1]) < 0.01);
      assert.equal(arrival.heading, -Math.PI / 2);
    });
  });
}
