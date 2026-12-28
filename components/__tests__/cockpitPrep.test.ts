import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PerspectiveCamera } from "three";

import { EXTRAS, FITTINGS } from "../flightgame/cockpit/a320Panels";
import { available, begin, current, holding, indications, select, selected, steps, tick, type Flow, type StepId } from "../flightgame/cockpit/preparation/flow";
import { aim, cue, focusOf, hit, mount, viewOf } from "../flightgame/cockpit/preparation/targets";

function until(f: Flow, id: StepId | undefined) {
  for (let i = 0; i < 2500; i++) {
    if (current(f)?.id === id) return f;
    f = tick(f, 50);
  }
  assert.fail(`Did not reach ${id} from ${current(f)?.id}`);
}

describe("A320 power-up with external power", () => {
  it("plays the normal ground-power path, through the last bleed selection", () => {
    let f = begin("watch");
    const seen: StepId[] = [];
    for (let i = 0; current(f) && i < 2500; i++) {
      const step = current(f);
      assert.ok(step);
      if (step.id !== seen.at(-1)) seen.push(step.id);
      if (step.id === "bleed") assert.ok(available(f));
      f = tick(f, 50);
    }
    assert.deepEqual(seen, [
      "bat1", "bat2", "ext", "ac", "oxygen", "ground", "cvr", "ir1", "ir2", "ir3",
      "strobe", "nav", "belts", "smoking", "exit", "fwc", "apuTest", "master", "start",
      "eng1", "eng2", "avail", "bleed",
    ]);
    assert.equal(current(f), undefined);
    assert.equal(tick(f, 1000), f);
    for (const id of seen) assert.ok(selected(indications(f), id));
    assert.equal(indications(f).test, null);
    assert.equal(indications(begin("watch")).count, 0);
  });

  it("accepts only the indicated control once, never a tap through a wait", () => {
    let f = begin("practice");
    for (const step of steps) {
      assert.equal(current(f), step);
      assert.equal(select(f, step.id === "bleed" ? "start" : "bleed"), f);
      if (step.wait) {
        assert.equal(select(f, step.id), f);
      } else {
        f = tick(f, 2200);
        assert.equal(current(f), step);
        assert.equal(f.applied, null);
        f = select(f, step.id);
        assert.equal(select(f, step.id), f);
        assert.equal(f.applied, 0);
      }
      const i = f.index;
      for (let j = 0; j < 500 && f.index === i; j++) f = tick(f, 100);
    }
    assert.equal(f.index, steps.length);
  });

  it("holds the CVR test for 5 s and each fire test for 2 s, then releases before advancing", () => {
    for (const id of ["cvr", "apuTest", "eng1", "eng2"] as const) {
      const f = until(begin("watch"), id);
      const pressed = select(f, id);
      const almost = tick(pressed, id === "cvr" ? 4999 : 1999);
      assert.ok(holding(almost));
      assert.equal(indications(almost).test, id);
      const released = tick(almost, 1);
      assert.equal(indications(released).test, null);
      assert.equal(tick(released, 1999).index, f.index);
      assert.equal(tick(released, 2000).index, f.index + 1);
    }
  });

  it("does not bypass the FWC and APU conditions, even with instant selections", () => {
    for (const [id, counter, duration, delay] of [["fwc", "powered", 30000, 6000], ["avail", "starting", 16000, 2000]] as const) {
      const f = { ...until(begin("watch"), id), [counter]: 0 };
      const waiting = tick(f, duration - 1);
      assert.equal(waiting.applied, null);
      const ready = tick(waiting, 1);
      assert.equal(ready.applied, 0);
      assert.equal(tick(ready, delay - 1).index, f.index);
      assert.equal(tick(ready, delay).index, f.index + 1);
    }
  });

  it("resets the strobe before selecting AUTO", () => {
    const f = select(until(begin("watch"), "strobe"), "strobe");
    assert.equal(indications(tick(f, 49)).strobe, false);
    assert.equal(indications(tick(f, 50)).strobe, true);
  });
});

describe("the overhead cues", () => {
  it("maps each step to its labelled control including the small TEST buttons, never the guards", () => {
    const titles = {
      bat1: "1", bat2: "2", ext: "EXT PWR", oxygen: "CREW SUPPLY", ground: "GND CTL", cvr: "CVR TEST",
      ir1: "IR 1", ir2: "IR 2", ir3: "IR 3", strobe: "STROBE", nav: "NAV & LOGO", belts: "SEAT BELTS",
      smoking: "NO SMOKING", exit: "EMER EXIT LT", apuTest: "TEST", master: "MASTER SW", start: "START",
      eng1: "TEST", eng2: "TEST", bleed: "APU BLEED",
    };
    for (const step of steps) {
      if (step.wait) continue;
      const id = focusOf(step.id);
      const { panel, index } = mount(id);
      const f = panel === "fire" ? EXTRAS.fire![index][0] : FITTINGS[panel][index];
      if (panel === "fire") assert.equal(f.kind, "push");
      if (id === "exit") assert.equal(f.kind, "toggle");
      const label = panel === "adirs" ? FITTINGS.adirs[index - 3] : id === "exit" ? FITTINGS.lights[index - 1] : f;
      assert.ok("title" in label);
      assert.equal(label.title, titles[id]);
    }
    assert.ok(mount("eng1").x < mount("apuTest").x && mount("apuTest").x < mount("eng2").x);
    assert.ok(mount("ir1").x < mount("ir3").x && mount("ir3").x < mount("ir2").x);
  });

  it("labels the centre detents used by the three-position switches", () => {
    for (const id of ["strobe", "nav", "smoking", "exit"] as const) {
      const { panel, index } = mount(id);
      const fitting = FITTINGS[panel][index];
      assert.ok(fitting.kind === "toggle");
      assert.equal(fitting.marks?.[1], steps.find(s => s.id === id)!.setting);
      assert.equal(fitting.marks?.[2], "OFF");
    }
  });

  it("keeps all targets on screen and tappable on phones and larger windows", () => {
    for (const [w, h] of [[320, 284], [393, 560], [510, 320], [820, 900], [1480, 800]]) {
      const camera = new PerspectiveCamera(60, 1, 0.02, 10);
      for (const step of steps) {
        aim(camera, viewOf(step.id, w, h), w, h);
        const spot = cue(camera, focusOf(step.id), w, h);
        const { x, y, radius } = spot;
        assert.ok(radius >= 22 && Math.min(x, w - x, y, h - y) >= radius, step.id);
        assert.ok(hit(spot, x, y));
        assert.ok(!hit(spot, 0, 0));
      }
    }
  });
});
