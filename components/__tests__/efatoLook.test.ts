// The engine failure practice's view on the control being worked
// (components/efato/look): what it looks at and when, through whole flights
// by the scripted pilot; where each control is on the two flight decks,
// against the decks' own geometry; and where the view goes on the screen.
//
// Run with: npm run test:app
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { type Group, type Mesh, PerspectiveCamera, Vector3 } from "three";

import { fly, goodHands, PLAN } from "@/sim/efato/__tests__/pilot";
import { P, type EfatoPlan } from "@/sim/efato/flight";
import { apOn, efatoInit, efatoTick, questionOf, type EfatoWorld } from "@/sim/efato/game";
import type { EfatoAircraft, Side } from "@/sim/efato/technique";

import { paceInit, paceStep } from "../efato/display";
import { efatoLayout, type Rect } from "../efato/layout";
import { lookLayout } from "../efato/look/frame";
import { CONTROLS, HOLD_S, lookInit, lookStep, tapOf, type Control, type Look } from "../efato/look/look";
import { moveMatrix, PLACES, touchAt, type Handles } from "../efato/look/places";
import { partId, type Rig, rigOf, SIDES } from "../efato/look/rig";
import { DECKS, type DeckModel } from "../flightgame/cockpit/decks";

const AIRCRAFT: readonly EfatoAircraft[] = ["A320", "A350"];
const REST: Handles = { gear: 1, flaps: 2, levers: [P.leverMct, P.leverMct] };

// ---- What it looks at ----

// Every look of a flight, in order, each with the state it began and ended in.
type Seen = { look: Look; wide: boolean; from: EfatoWorld; done: boolean; words: Set<string> };
function looks(plan: Partial<EfatoPlan>): { seen: Seen[]; end: EfatoWorld } {
  const w0 = efatoInit({ ...PLAN, ...plan });
  const coached = plan.coached === true;
  let pace = paceInit(w0);
  let s = lookInit(w0);
  const seen: Seen[] = [];
  let climb = Infinity;
  const end = fly(plan, {
    // The lever a moment after the climb, and a moment at CL, as a hand is.
    hands: (w, h) => {
      if (w.climbing) climb = Math.min(climb, w.f.t);
      const since = w.f.t - climb;
      return { ...h, lever: since > 3 && since < 6 ? P.leverCl : P.leverMct };
    },
    each: (w) => {
      pace = paceStep(pace, w, coached, 1 / 60);
      const next = lookStep(s, w, coached ? pace.cue : null, 1 / 60);
      const { look } = next;
      if (look && look.key !== s.look?.key) seen.push({ look, wide: next.wide, from: w, done: look.done, words: new Set([look.words]) });
      else if (look) {
        const now = seen[seen.length - 1];
        now.done ||= look.done;
        now.words.add(look.words);
      }
      s = next;
    },
  });
  return { seen, end };
}
const keys = (seen: Seen[]) => seen.map((v) => v.look.key);

describe("what the practice looks at", () => {
  it("follows the whole procedure, coached: each control once, in its order, and each moved", () => {
    const { seen, end } = looks({ coached: true });
    assert.equal(end.ended?.how, "DONE");
    assert.deepEqual(keys(seen), ["GEAR", "AP", "IGN", "IDLE", "MASTER", "LEVEL", "FLAPS_1", "FLAPS_0", "ALT", "CL", "MCT", "SD_IGN", "TCAS"]);
    for (const v of seen) assert.ok(v.done, `${v.look.key} is left before it has moved`);
  });

  it("has the pilot monitoring's hand on their work, and the pilot flying's on their own", () => {
    const { seen } = looks({ coached: true });
    const by = (hand: Look["hand"]) => seen.filter((v) => v.look.hand === hand).map((v) => v.look.key);
    assert.deepEqual(by("PF"), ["AP", "IDLE", "LEVEL", "ALT", "CL", "MCT"]);
    assert.deepEqual(by("PM"), ["GEAR", "IGN", "MASTER", "FLAPS_1", "FLAPS_0", "SD_IGN", "TCAS"]);
  });

  it("holds the hand on a guarded control until the pilot flying confirms it", () => {
    const { seen } = looks({ coached: true, kind: "FIRE", secondAgent: true });
    assert.deepEqual(keys(seen).slice(2, 7), ["IDLE", "MASTER", "FIRE", "AGENT1", "WATCH"]);
    assert.ok(keys(seen).includes("AGENT2"));
    for (const key of ["MASTER", "FIRE"]) {
      const v = seen.find((o) => o.look.key === key)!;
      assert.equal(questionOf(v.from)?.ask, "CONFIRM");
      assert.equal(v.look.side, "L");
      assert.equal(v.look.words, "Confirm?");
      assert.equal(v.look.act, null);
    }
    // The agent's countdown, by the second.
    assert.ok(seen.find((o) => o.look.key === "AGENT1")!.words.has("3 s"));
  });

  it("points at the wrong engine's when that is where the hand is", () => {
    const { seen } = looks({ coached: true, slip: "MASTER" });
    const masters = seen.filter((v) => v.look.key === "MASTER");
    assert.equal(masters[0].look.side, "R");
  });

  it("points at nothing of the pilot flying's without the coach, and shows it as they do it", () => {
    const { seen } = looks({ coached: false });
    for (const v of seen) {
      if (v.look.hand === "PF") assert.ok(v.look.done, `${v.look.key} is given away`);
      if (v.look.key === "IDLE") assert.deepEqual([v.look.hand, v.look.side, v.look.words], [null, null, ""]);
    }
    assert.ok(keys(seen).includes("AP") && keys(seen).includes("LEVEL") && keys(seen).includes("MASTER"));
  });

  it("takes the displays' place only with the autopilot flying", () => {
    const { seen } = looks({ coached: true });
    for (const v of seen) assert.equal(v.wide, v.look.key !== "AP" && apOn(v.from), v.look.key);
    assert.equal(seen.find((v) => v.look.key === "GEAR")!.wide, false);
  });

  it("goes back to flying once what was asked has been shown done", () => {
    let w = fly({ coached: true }, { maxS: 12 });
    let s = lookInit(w);
    const cue = { id: "ap", text: "", why: "", target: null } as unknown as Parameters<typeof lookStep>[2];
    s = lookStep(s, w, cue, 0.1);
    assert.equal(s.look?.key, "AP");
    assert.equal(tapOf(s.look!), "AP");
    w = efatoTick(w, goodHands(w), [], 1 / 60).world;
    const on: EfatoWorld = { ...w, f: { ...w.f, af: { ...w.f.af, af: { ...w.f.af.af, ap: true, ap1: true } } } } as EfatoWorld;
    assert.ok(apOn(on));
    s = lookStep(s, on, null, 0.1);
    assert.equal(s.look?.done, true);
    assert.equal(tapOf(s.look!), null);
    for (let t = 0; t < HOLD_S + 0.2; t += 0.1) s = lookStep(s, on, null, 0.1);
    assert.equal(s.look, null);
  });
});

// ---- Where each control is ----

const TWO: readonly Control[] = ["MASTER", "FIRE", "AGENT1", "AGENT2"];
const ONE: readonly Control[] = ["MODE", "TCAS", "AP", "LEVEL", "ALT"];
const all = CONTROLS.flatMap((c): [Control, Side | null][] => (TWO.includes(c) || c === "LEVER" ? SIDES.map((s) => [c, s]) : [[c, null]]));

for (const aircraft of AIRCRAFT) {
  describe(`the ${aircraft}'s controls`, () => {
    let deck: DeckModel;
    let rig: Rig;
    before(async () => {
      page();
      deck = await DECKS[aircraft].load({ visibilityM: 10000, ceilingFt: 100000, light: "day", rain: "off", windKt: 0 } as never);
      rig = rigOf(aircraft, deck);
    });

    it("takes each one's own piece out of the deck, and moves that alone", () => {
      const { cabin } = deck;
      for (const [control, side] of all.filter(([c]) => TWO.includes(c) || ONE.includes(c))) {
        const id = partId(control, side);
        const was = cabin.children.map((c) => c.matrix.clone());
        rig.move(id, 1, 1);
        const moved = cabin.children.filter((c, i) => !c.matrix.equals(was[i])) as Group[];
        assert.equal(moved.length, 1, id);
        const triangles = moved[0].children.reduce((n, m) => n + ((m as Mesh).geometry.index?.count ?? 0) / 3, 0);
        assert.ok(triangles >= 12, `${id}: ${triangles} triangles`);
        rig.move(id, 0, 0);
      }
    });

    it("moves the two thrust levers apart", () => {
      const [left, right] = deck.thrust.children.slice(-2) as Group[];
      for (const g of [left, right]) assert.ok(g.children.length > 0);
      rig.levers(aircraft, 0.4, [0, 0.85]);
      const at = (g: Group) => g.position.z + g.rotation.x;
      assert.notEqual(at(left), at(right));
      rig.levers(aircraft, 0.4, [0.4, 0.4]);
      assert.equal(at(left), at(right));
    });

    it("has every control in its view, with room for the hand beside it", () => {
      for (const [control, side] of all) {
        const { eye, at, span } = PLACES[aircraft].shot(control, side);
        const e = new Vector3(...eye), d = new Vector3(...at).sub(e);
        const cam = new PerspectiveCamera(50, 1, 0.02, 10);
        cam.position.copy(e);
        cam.rotation.set(Math.asin(d.y / d.length()), -Math.atan2(d.x, -d.z), 0, "YXZ");
        cam.updateMatrixWorld();
        const mm = (d.length() * 1000 * Math.tan((25 * Math.PI) / 180));
        for (const t of control === "LEVER" ? [0, P.leverCl, 1] : [0]) {
          const spot = PLACES[aircraft].spot(control, side, { ...REST, levers: [t, t] });
          const [l, r, mid] = (["L", "R", "MID"] as const).map((w) => touchAt(spot, w, 0, 0).project(cam).multiplyScalar(mm));
          const name = `${aircraft} ${partId(control, side)} at ${t}`;
          assert.ok(Math.abs(mid.y) < span[1] / 2, `${name}: ${mid.y.toFixed(0)} mm up of ${span[1]}`);
          assert.ok(l.x > -span[0] / 2 && r.x < span[0] / 2, `${name}: ${l.x.toFixed(0)} to ${r.x.toFixed(0)} mm across of ${span[0]}`);
          // A hand is 0.3 of the width: most of it shows on its own side.
          const fromRight = control === "AGENT2" || (control !== "AGENT1" && (side === "R" || ["AP", "LEVEL", "ALT"].includes(control)));
          const room = (fromRight ? span[0] / 2 - r.x : l.x + span[0] / 2) / span[0];
          assert.ok(room > 0.2, `${name}: ${room.toFixed(2)} of the width for the hand`);
        }
      }
    });
  });
}

it("leaves a control where it was once let go", () => {
  for (const aircraft of AIRCRAFT) {
    for (const [control, side] of all) {
      const spot = PLACES[aircraft].spot(control, side, REST);
      const m = moveMatrix(spot, 0, 0).elements;
      // The masters lean as they stand.
      if (control === "MASTER" && aircraft === "A320") continue;
      m.forEach((v, i) => assert.ok(Math.abs(v - (i % 5 === 0 ? 1 : 0)) < 1e-6, `${aircraft} ${control}`));
    }
  }
});

// ---- Where it goes on the screen ----

const WINDOWS = {
  "iPhone SE": [{ w: 375, h: 667 }, { top: 20, bottom: 0, left: 0, right: 0 }],
  "iPhone 15 Pro": [{ w: 393, h: 852 }, { top: 59, bottom: 34, left: 0, right: 0 }],
  "iPhone 15 Pro, on its side": [{ w: 852, h: 393 }, { top: 0, bottom: 21, left: 59, right: 59 }],
  iPad: [{ w: 820, h: 1180 }, { top: 24, bottom: 20, left: 0, right: 0 }],
  "iPad, on its side": [{ w: 1180, h: 820 }, { top: 24, bottom: 20, left: 0, right: 0 }],
} as const;
const apart = (a: Rect, b: Rect) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const within = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w + 0.5 && a.y + a.h <= b.y + b.h + 0.5;

describe("the look's place on the screen", () => {
  for (const [name, [win, insets]] of Object.entries(WINDOWS)) {
    it(`is clear of the displays and the controls: ${name}`, () => {
      const l = efatoLayout(win, insets);
      for (const wide of [true, false]) {
        const o = lookLayout(l, wide);
        assert.ok(within(o.clear, o.clip) && within(o.clip, o.area));
        assert.ok(o.clear.w >= 125 && o.clear.h >= 80, `${o.clear.w}x${o.clear.h}`);
        for (const r of [o.pfd, o.ewd, o.strip, l.levers, l.trim, l.stick, l.deck, l.rudder]) {
          if (r) assert.ok(apart(o.clear, r), `${wide ? "wide" : "by hand"}: ${JSON.stringify(r)}`);
        }
        assert.ok(apart(o.pfd, o.strip) && (!o.ewd || (apart(o.ewd, o.strip) && apart(o.ewd, o.pfd))));
      }
      // By hand, the PFD is flown on as it is.
      assert.deepEqual(lookLayout(l, false).pfd, l.pfd);
    });
  }
});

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
