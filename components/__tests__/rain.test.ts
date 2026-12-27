import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ARC, bladeGeometry, PARK, sinceWipe, sweepAt, WIPERS } from "../flightgame/outside/rain";
import { skyFor } from "../flightgame/outside/sky";
import { weatherCsv } from "../flightgame/outside/unity/conditions";
import { approachWeather } from "../flightgame/setup/weather";
import { RAIN, TIMES } from "../flightgame/setup/conditions";

describe("windshield in rain", () => {
  it("clears each point on both strokes, then lets water collect during the park interval", () => {
    const middle = PARK + ARC / 2;
    const { stroke, period } = WIPERS.light;
    for (const pass of [stroke / 2, 1.5 * stroke]) {
      assert.ok(Math.abs(sweepAt("light", pass).angle - middle) < 1e-8);
      assert.ok(sinceWipe(sweepAt("light", pass - 0.01), middle) > 0.7);
      assert.ok(Math.abs(sinceWipe(sweepAt("light", pass + 0.01), middle) - 0.01) < 1e-8);
    }
    const parked = sweepAt("light", period - 0.01);
    assert.equal(parked.angle, PARK);
    assert.ok(sinceWipe(parked, middle) > 2);
    assert.equal(sinceWipe(parked, PARK + ARC + 0.01), Infinity);
    assert.equal(sweepAt("heavy", 0.48).angle, PARK + ARC);
    assert.ok(WIPERS.heavy.period < WIPERS.steady.period);
  });

  it("sweeps across the runway on portrait and wide panes", () => {
    for (const [w, h] of [[320, 134], [390, 220], [900, 200], [1024, 520]]) {
      const { x, y, inner, outer } = bladeGeometry(w, h);
      const dx = x - 0.5 * w, dy = y - 0.58 * h;
      assert.ok(Math.hypot(dx, dy) > inner && Math.hypot(dx, dy) < outer);
      assert.ok(Number.isFinite(sinceWipe(sweepAt("steady", 1), Math.atan2(dy, dx))));
    }
  });

  it("turns the lake wind once, keeping the clear-day sky for flight and replay", () => {
    const weather = { visibilityM: 10000, wind: { fromDeg: 310, speedKt: 14 } };
    const film = { ...weather, wind: { fromDeg: 320, speedKt: 14 } };
    assert.equal(weatherCsv(weather), "10000,-1,320,14");
    assert.equal(weatherCsv(film, "replay"), weatherCsv(weather));
    assert.equal(weatherCsv({ ...film, rain: "light" }, "replay"), weatherCsv({ ...weather, rain: "light" }));
  });

  it("sends the same visibility, lighting, period and stroke to Unity", () => {
    for (const timeOfDay of TIMES) for (const rain of RAIN) {
      const weather = approachWeather(500, { rain, timeOfDay });
      const fields = weatherCsv(weather).split(",").map(Number);
      assert.ok(fields.every(Number.isFinite));
      assert.deepEqual(fields.slice(0, 2), [1500, 500]);
      if (rain === "off" && timeOfDay === "day") {
        assert.equal(fields.length, 2);
        continue;
      }
      assert.equal(fields.length, 16);
      const sky = skyFor(weather);
      assert.equal(fields[5], sky.ambient);
      assert.equal(fields[9], parseInt(sky.horizon.slice(1), 16));
      if (rain === "off") assert.equal(fields[2], 0);
      else {
        const w = WIPERS[rain];
        assert.deepEqual(fields.slice(2, 5), [w.density, w.stroke, w.period]);
      }
    }
  });
});
