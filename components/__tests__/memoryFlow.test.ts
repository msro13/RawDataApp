// The memory items worked step by step in the 3D cockpit (data/memoryFlows.ts,
// components/memoryflow): that the flows are the cards' own lines, in their
// order and all of them; that each step moves the control it looks at, and
// nothing jumps; the playing; and where each control is on the two flight
// decks, against the decks' own geometry.
//
// Run with: npm run test:app
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { Group, type Mesh, PerspectiveCamera, Vector3 } from "three";

import { type Craft, type Flow, flowById, type FlowControl, flowsOf, type FlowStep, MEMORY_FLOWS } from "@/data/memoryFlows";
import { cardDrills, MEMORY_CARDS } from "@/data/memoryitems";
import { FAILURE_IDS } from "@/sim/failures/types";

import { PLACES, touchAt } from "../efato/look/places";
import { carve } from "../efato/look/rig";
import { type DeckModel, DECKS } from "../flightgame/cockpit/decks";
import { craftAt, difference, EASE_OFF_S, eased, NUMBERS, type Shown } from "../memoryflow/craft";
import { sceneOf } from "../memoryflow/displays";
import { flowLayout } from "../memoryflow/layout";
import { pieceOf, pieceSpots, shotOf, sideOf, spotOf } from "../memoryflow/places";
import { CUE_S, DEED_S, goTo, isOver, lastOf, lineOf, type Playing, START, stepS, tick, toggle } from "../memoryflow/player";

const AIRCRAFT = ["A320", "A350"] as const;
const DISPLAYS: readonly FlowControl[] = ["AHEAD", "PFD", "ND"];
const each = (f: (flow: Flow, step: FlowStep, at: number, name: string) => void) => {
  for (const flow of MEMORY_FLOWS) flow.steps.forEach((s, i) => f(flow, s, i, `${flow.id}, step ${i + 1}`));
};
const end = (flow: Flow, at: number) => craftAt(flow, at, stepS(flow, at));

// ---- The cards' lines ----

describe("the memory items' flows", () => {
  it("cover every card, each with its own situations", () => {
    for (const card of MEMORY_CARDS) assert.ok(flowsOf(card.id).length > 0, card.id);
    assert.equal(new Set(MEMORY_FLOWS.map((f) => f.id)).size, MEMORY_FLOWS.length);
    for (const f of MEMORY_FLOWS) {
      assert.ok(MEMORY_CARDS.some((c) => c.id === f.card), f.id);
      assert.equal(flowById(f.id), f);
      assert.ok(f.steps.length > 0);
    }
  });

  it("show every line of every card", () => {
    for (const card of MEMORY_CARDS) {
      const shown = new Set(flowsOf(card.id).flatMap((f) => f.steps.map((s) => s.at.join())));
      card.blocks.forEach((b, i) => b.steps.forEach((s, j) => {
        assert.ok(shown.has(`${i},${j}`), `${card.id}: ${s.item}, ${s.action}`);
      }));
    }
  });

  it("keep the QRH's order", () => {
    each((flow, step, i, name) => {
      assert.ok(lineOf(flow, step).item, name);
      // The cautions' lines are alternatives: any one of them.
      if (i === 0 || flow.card === "egpws-cautions") return;
      const [a, b] = flow.steps[i - 1].at, [c, d] = step.at;
      assert.ok(c > a || (c === a && d >= b), `${name}: ${step.at} after ${flow.steps[i - 1].at}`);
      // One line in two or three goes: said apart.
      if (a === c && b === d) assert.ok(step.part && step.part !== flow.steps[i - 1].part, name);
    });
  });

  it("lead to a drill that exists, wherever the card has one", () => {
    for (const f of MEMORY_FLOWS) {
      const drills = cardDrills(MEMORY_CARDS.find((c) => c.id === f.card)!);
      // A card with several says which of them flies the situation.
      assert.ok(drills.length <= 1 || f.drill, f.id);
      if (f.drill) assert.ok(FAILURE_IDS.includes(f.drill), f.id);
    }
  });
});

// ---- The window ----

describe("the flow's screen", () => {
  // The card's head, its action, the buttons and the gaps between them.
  const CARD = 290, BUTTONS = 200;
  const phones = [[667, 375, 0, 0], [740, 360, 0, 0], [844, 390, 47, 21], [932, 430, 59, 21]] as const;
  it("puts the card beside the view on every phone on its side, with its buttons on the screen", () => {
    for (const [w, h, right, bottom] of phones) {
      const l = flowLayout(w, h, { right, bottom });
      assert.ok(l.wide, `${w} × ${h}`);
      assert.ok(l.view.w >= 240 && l.side >= 320 && l.view.w + l.side + right === w, `${w} × ${h}: ${l.view.w} and ${l.side}`);
      assert.ok(l.view.h - l.foot >= CARD, `${w} × ${h}`);
    }
  });
  it("puts it under the view upright, and leaves the buttons their room in any window", () => {
    for (const [w, h, bottom] of [[375, 667, 0], [390, 844, 34], [440, 956, 34], [744, 1133, 20], [1024, 1366, 20]]) {
      const l = flowLayout(w, h, { right: 0, bottom });
      assert.ok(!l.wide && l.view.w === w && l.view.h >= 240, `${w} × ${h}`);
      assert.ok(h - l.view.h - l.foot >= CARD, `${w} × ${h}: ${h - l.view.h - l.foot}`);
    }
    for (const [w, h] of [[320, 480], [500, 400], [540, 360], [560, 300]]) {
      const l = flowLayout(w, h, { right: 0, bottom: 0 });
      assert.ok((l.wide ? h : h - l.view.h) - l.foot >= (l.wide ? 0 : BUTTONS - 28) && l.view.h > 0, `${w} × ${h}: ${l.view.h}`);
    }
  });
});

// ---- What each step does ----

// What each control sets: its own of the aircraft's values.
const SETS: Partial<Record<FlowControl, readonly (keyof Craft)[]>> = {
  STICK: ["pitchDeg", "bankDeg"], AP_OFF: ["ap"], AP: ["ap"], FD: ["fd"], ATHR: ["athr"], LEVERS: ["thrust"], SPEEDBRAKE: ["speedbrake"], FLAPS: ["flaps"],
  GEAR: ["gear"], SPD: ["spd"], HDG: ["hdg"], ALT: ["alt"], SIGNS: ["signs"], MASK: ["mask"], ASKID: ["askid"], PEDALS: ["pedals"],
};

describe("a step of a flow", () => {
  it("moves the control it looks at, and a check leaves it alone", () => {
    each((flow, step, i, name) => {
      const own = SETS[step.look];
      if (!own) return assert.ok(DISPLAYS.includes(step.look) ? step.touch === false : ["PA", "VHF", "PARK", "PRESS", "SEAT"].includes(step.look), name);
      const was = craftAt(flow, i, 0), now = end(flow, i);
      const moved = own.some((k) => was[k] !== now[k]);
      assert.equal(moved, step.touch !== false, `${name}: ${step.look}`);
      // Not before the hand is on it.
      const still = craftAt(flow, i, DEED_S - 0.01);
      if (step.look !== "STICK") for (const k of own) assert.equal(still[k], was[k], `${name}: ${k} moves by itself`);
    });
  });

  it("leaves the aircraft as its line has it", () => {
    each((flow, step, i, name) => {
      const { item, action } = lineOf(flow, step);
      const c = end(flow, i);
      const last = flow.steps[i + 1]?.at.join() !== step.at.join(); // the line is done
      if (!last) return;
      if (/^AP/.test(item) && action === "OFF") assert.equal(c.ap, false, name);
      if (/FD/.test(item) && action === "OFF") assert.equal(c.fd, false, name);
      if (/^A\/THR/.test(item) && action === "OFF") assert.equal(c.athr, false, name);
      if (/KEEP ON/.test(action)) assert.equal(c.ap, true, name);
      if (/TOGA/.test(`${item} ${action}`)) assert.equal(c.thrust, 1, name);
      if (/RETRACTED/.test(action)) assert.equal(c.speedbrake, 0, name);
      if (item === "L/G") assert.equal(c.gear, 0, name);
      if (item === "SPD BRK") assert.equal(c.speedbrake, 1, name);
      if (item === "REV") assert.equal(c.thrust, -1, name);
      if (/WINGS LEVEL/.test(action)) assert.equal(c.bankDeg, 0, name);
      const pitch = /^(\d+)°/.exec(action);
      if (pitch) assert.equal(c.pitchDeg, Number(pitch[1]), name);
      if (action === "REJECT") assert.equal(c.thrust, -1, name);
      if (/^GO.AROUND$/.test(item) || action === "GO AROUND") assert.equal(c.thrust, 1, name);
    });
  });

  it("begins where the one before it ended, and nothing jumps within it", () => {
    for (const flow of MEMORY_FLOWS) {
      for (let i = -1; i <= lastOf(flow); i++) {
        const s = stepS(flow, i);
        if (i >= 0) {
          const was = end(flow, i - 1), now = craftAt(flow, i, 0);
          for (const k of [...NUMBERS, "altFt", "along"] as const) assert.ok(Math.abs(was[k] - now[k]) < 1e-6, `${flow.id} ${i}: ${k}`);
        }
        let before = craftAt(flow, i, 0);
        for (let t = 0.05; t <= s; t += 0.05) {
          const c = craftAt(flow, i, t);
          const by = (k: keyof Shown) => Math.abs((c[k] as number) - (before[k] as number));
          assert.ok(by("pitchDeg") < 1 && by("bankDeg") < 1.5 && by("thrust") < 0.2 && by("altFt") < 12 && by("iasKt") < 3, `${flow.id} ${i} at ${t.toFixed(2)}`);
          before = c;
        }
        // What it does is done, and seen, before the next.
        const c = end(flow, i), after = craftAt(flow, i, s + 30);
        for (const k of NUMBERS) {
          assert.ok(Math.abs(c[k] - after[k]) < 1e-6, `${flow.id} ${i}: ${k} is still moving`);
        }
      }
    }
  });

  it("changes over from wherever another was left, without a jump", () => {
    const flow = flowById("pull-up")!;
    const was = craftAt(flow, 1, 2.2), now = craftAt(flow, 4, 0);
    const off = difference(was, now);
    const first = eased(now, off, 0);
    for (const k of NUMBERS) assert.ok(Math.abs(first[k] - was[k]) < 1e-9, k);
    assert.deepEqual(eased(now, off, EASE_OFF_S), now);
  });

  it("is drawn by both flight decks' displays, with nothing missing", () => {
    const numbers = (o: unknown, path: string): void => {
      if (typeof o === "number") assert.ok(Number.isFinite(o), path);
      else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) numbers(v, `${path}.${k}`);
    };
    for (const aircraft of AIRCRAFT) {
      for (const flow of MEMORY_FLOWS) {
        for (let i = -1; i <= lastOf(flow); i++) {
          const { glass, gauges, live, craft } = sceneOf(aircraft, flow, i, 2.4, 20);
          numbers({ gauges, live }, `${aircraft} ${flow.id} ${i}`);
          assert.equal(glass.pfd.fma?.ap, craft.ap ? "AP1" : "", flow.id);
          assert.notEqual(glass.pfd.raFt, null, "the radio altimeters are not shown failed");
        }
      }
    }
  });
});

// ---- The playing ----

describe("the playing of a flow", () => {
  const flow = flowById("tcas-ra")!;

  it("goes from how it begins through every step, and stops at the end", () => {
    let p: Playing = START;
    const seen: number[] = [];
    for (let i = 0; i < 4000 && p.playing; i++) {
      if (seen.at(-1) !== p.at) seen.push(p.at);
      p = tick(flow, p, 0.05);
    }
    assert.deepEqual(seen, [-1, ...flow.steps.map((_, i) => i)]);
    assert.ok(isOver(flow, p) && !p.playing);
    assert.deepEqual(toggle(flow, p), START);
  });

  it("is held, gone on with, and taken to any step from its beginning", () => {
    const held = toggle(flow, tick(flow, START, 1));
    assert.deepEqual(tick(flow, held, 5), held);
    assert.deepEqual(toggle(flow, held), { at: -1, t: 1, playing: true });
    assert.deepEqual(goTo(flow, held, 3), { at: 3, t: 0, playing: true });
    assert.equal(goTo(flow, held, 99).at, lastOf(flow));
    assert.equal(goTo(flow, held, -9).at, -1);
  });

  it("gives each step time to be found, worked and read, and none too long", () => {
    for (const f of MEMORY_FLOWS) {
      f.steps.forEach((_, i) => assert.ok(stepS(f, i) > DEED_S + 2 && stepS(f, i) < 11, `${f.id} ${i}: ${stepS(f, i)}`));
      const total = f.steps.reduce((s, _, i) => s + stepS(f, i), CUE_S);
      assert.ok(total < 75, `${f.id}: ${total.toFixed(0)} s`);
    }
  });
});

// ---- Where each control is ----

for (const aircraft of AIRCRAFT) {
  describe(`the ${aircraft}'s controls`, () => {
    let deck: DeckModel;
    before(async () => {
      page();
      deck = await DECKS[aircraft].load({ visibilityM: 10000 });
    });

    it("cuts each piece out of the deck, and only that", () => {
      const list = pieceSpots(aircraft).map(([id, spot]) => ({ id, spot, group: new Group() }));
      carve(deck.cabin, list, PLACES[aircraft].still);
      const from = new Vector3(), to = new Vector3();
      for (const { id, spot, group } of list) {
        const triangles = group.children.reduce((n, m) => n + ((m as Mesh).geometry.index?.count ?? 0) / 3, 0);
        assert.ok(triangles >= 12, `${id}: ${triangles} triangles`);
        assert.ok(triangles < 6000, `${id}: ${triangles} triangles`);
        const { index, attributes } = (group.children[0] as Mesh).geometry;
        from.setScalar(Infinity);
        to.setScalar(-Infinity);
        const m = spot.frame.clone().invert().multiply((group.children[0] as Mesh).matrix);
        const p = new Vector3();
        for (let i = 0; i < index!.count; i++) {
          p.fromBufferAttribute(attributes.position as never, index!.getX(i)).applyMatrix4(m);
          from.min(p);
          to.max(p);
        }
        spot.box!.forEach(([a, b], k) => assert.ok(from.getComponent(k) >= a - 1 && to.getComponent(k) <= b + 1, `${id} is wider than its box`));
      }
    });

    it("has every control a step looks at in its view, with room for the hand", () => {
      each((flow, step, i, name) => {
        const { actor } = lineOf(flow, step);
        for (const look of [step.look, step.then]) {
          if (!look || look === "AHEAD") continue;
          for (const c of [craftAt(flow, i, 0), end(flow, i)]) {
            const shot = shotOf(aircraft, look, actor, c);
            assert.ok(shot, `${name}: ${look} is never looked at`);
            if (DISPLAYS.includes(look)) continue;
            const spot = spotOf(aircraft, look, actor, c);
            assert.ok(spot, `${name}: ${look} is nowhere`);
            const piece = pieceOf(look, actor);
            if (piece && !(piece === "FD1" && aircraft === "A350")) assert.ok(pieceSpots(aircraft).some(([id]) => id === piece) || !spot.box, `${name}: ${piece}`);
            const { eye, at, span } = shot;
            const e = new Vector3(...eye), d = new Vector3(...at).sub(e);
            const cam = new PerspectiveCamera(50, 1, 0.02, 10);
            cam.position.copy(e);
            cam.rotation.set(Math.asin(d.y / d.length()), -Math.atan2(d.x, -d.z), 0, "YXZ");
            cam.updateMatrixWorld();
            const mm = d.length() * 1000 * Math.tan((25 * Math.PI) / 180);
            const [l, r, mid] = (["L", "R", "MID"] as const).map((w) => touchAt(spot, w, 0, 0).project(cam).multiplyScalar(mm));
            const named: string = `${aircraft} ${name}, ${look}`;
            assert.ok(Math.abs(mid.y) < span[1] / 2, `${named}: ${mid.y.toFixed(0)} mm up of ${span[1]}`);
            assert.ok(l.x > -span[0] / 2 && r.x < span[0] / 2, `${named}: ${l.x.toFixed(0)} to ${r.x.toFixed(0)} mm across of ${span[0]}`);
            const side = sideOf(actor);
            if (step.touch === false || !side || look === "PEDALS") continue;
            const room = (side === "R" ? span[0] / 2 - r.x : l.x + span[0] / 2) / span[0];
            assert.ok(room > 0.15, `${named}: ${room.toFixed(2)} of the width for the hand`);
          }
        }
      });
    });
  });
}

// A page's canvas and pictures, for the decks' textures: nothing is drawn.
function page() {
  const g = globalThis as Record<string, unknown>;
  const context: unknown = new Proxy(
    {},
    {
      get: (_, name) => {
        if (name === "measureText") return () => ({ width: 10 });
        if (name === "getImageData") return (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
        if (name === "createImageData") return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
        return () => context;
      },
      set: () => true,
    }
  );
  g.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => context }) };
  g.Image ??= class {
    src = "";
    width = 1;
    height = 1;
    async decode() {}
  };
}
