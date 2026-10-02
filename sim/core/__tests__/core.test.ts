// Tests for the simulation core. Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { MAX_SPEED, SIM_DT, SimClock } from "../clock";
import { EventLog } from "../events";
import { SnapshotHistory } from "../history";
import { SimStore } from "../store";

const frames = (clock: SimClock, hz: number, seconds: number) => {
  let steps = 0;
  for (let k = 0; k < Math.round(hz * seconds); k++) {
    steps += clock.advance(1 / hz, () => {});
  }
  return steps;
};

describe("SimClock", () => {
  it("runs 60 steps per simulated second at any display rate", () => {
    for (const hz of [30, 60, 120, 144]) {
      const clock = new SimClock();
      const steps = frames(clock, hz, 10);
      assert.ok(Math.abs(steps - 600) <= 1, `${hz} Hz: ${steps} steps`);
    }
  });

  it("compresses time by the speed factor and caps it", () => {
    const clock = new SimClock();
    clock.speed = 4;
    assert.ok(Math.abs(frames(clock, 60, 1) - 240) <= 1);
    clock.speed = 100;
    assert.equal(clock.speed, MAX_SPEED);
  });

  it("does nothing while paused, and run() still single-steps", () => {
    const clock = new SimClock();
    clock.pause();
    assert.equal(frames(clock, 60, 1), 0);
    clock.run(3, () => {});
    assert.equal(clock.steps, 3);
    clock.resume();
    assert.ok(frames(clock, 60, 1) >= 59);
  });

  it("caps a long frame so a stall slows the sim instead of jumping", () => {
    const clock = new SimClock();
    assert.equal(clock.advance(5, () => {}), 15); // 0.25 s worth of steps
  });

  it("passes the step length and the time at the start of each step", () => {
    const clock = new SimClock();
    const times: number[] = [];
    clock.run(3, (dt, t) => {
      assert.equal(dt, SIM_DT);
      times.push(t);
    });
    assert.deepEqual(times, [0, SIM_DT, 2 * SIM_DT]);
    clock.seek(120);
    assert.equal(clock.simTime, 120);
  });
});

describe("SimStore", () => {
  it("notifies each subscriber at most at its own rate", () => {
    let now = 0;
    const store = new SimStore(0, () => now);
    const fast: number[] = [];
    const slow: number[] = [];
    store.subscribe((v) => fast.push(v));
    store.subscribe((v) => slow.push(v), 10);
    for (let k = 1; k <= 60; k++) {
      now = (k * 1000) / 60;
      store.publish(k);
    }
    assert.equal(fast.length, 60);
    assert.ok(slow.length >= 9 && slow.length <= 10, `${slow.length} at 10 Hz`);
    assert.equal(store.get(), 60);
  });

  it("stops notifying after unsubscribe, and flush() reaches everyone", () => {
    let now = 0;
    const store = new SimStore("a", () => now);
    const seen: string[] = [];
    const off = store.subscribe((v) => seen.push(v), 1);
    store.publish("b");
    now += 10;
    store.publish("c"); // too soon for 1 Hz
    store.flush();
    off();
    store.publish("d");
    assert.deepEqual(seen, ["b", "c"]);
  });
});

describe("SnapshotHistory", () => {
  it("keeps one state per interval, bounded, and finds the one at or before t", () => {
    const h = new SnapshotHistory<number>(5, 3);
    for (let t = 0; t <= 30; t += 1) h.record(t, t * 10);
    assert.equal(h.size, 3); // 20, 25, 30 survive
    assert.equal(h.atOrBefore(27)?.state, 250);
    assert.equal(h.atOrBefore(10), undefined);
    h.truncateAfter(22);
    assert.equal(h.atOrBefore(100)?.t, 20);
  });
});

describe("EventLog", () => {
  it("keeps events in time order and slices them by time", () => {
    const log = new EventLog();
    const heard: string[] = [];
    log.subscribe((e) => heard.push(e.type));
    log.emit({ t: 1, type: "a" });
    log.emit({ t: 2, type: "b" });
    log.emit({ t: 2, type: "c" });
    log.emit({ t: 5, type: "d" });
    assert.deepEqual(heard, ["a", "b", "c", "d"]);
    assert.deepEqual(log.since(2).map((e) => e.type), ["b", "c", "d"]);
    assert.throws(() => log.emit({ t: 4, type: "late" }));
    log.truncateAfter(2);
    assert.deepEqual(log.events.map((e) => e.type), ["a", "b", "c"]);
  });
});
