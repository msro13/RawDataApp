import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cueOf } from "../coach";
import { clearanceError, type Selection } from "../fcu";
import { HANDS_OFF } from "../flight";
import { apOn, efatoInit, efatoTick, type EfatoWorld } from "../game";
import { observe, runwayCue, strokeOf, trimmed } from "../handling";
import { CHOICES_DEFAULT, drawPlan } from "../plan";
import { judge } from "../score";
import { TAKEOFF } from "../technique";
import { fly, goodHands, PLAN } from "./pilot";
const dt = 1 / 60;
describe("EFATO control handoffs", () => {
  for (const aircraft of ["A320", "A350"] as const) {
    for (const side of ["L", "R"] as const) {
      it(aircraft + " " + side + " calls for a correction on the first failure frame and catches excess input", () => {
        const plan = drawPlan(CHOICES_DEFAULT, aircraft, () => 0.99);
        assert.deepEqual(plan.at, { on: "RUNWAY", kt: 121 });
        let w = efatoInit({ ...plan, side });
        while (w.f.t < 14 && !w.f.dead) w = efatoTick(w, HANDS_OFF, [], dt).world;
        assert.ok(w.f.dead && w.f.dead.t - w.called.v1 <= dt + 1e-8);
        assert.equal(cueOf(w).side, side === "L" ? "R" : "L");
        const sign = side === "L" ? 1 : -1;
        const wrong = efatoTick(w, { ...HANDS_OFF, pedals: -0.5 * sign }, [], dt).world;
        assert.equal(wrong.handling.wrongFoot, true);
        assert.equal(w.handling.wrongFoot, false);
        for (let i = 0; i < 60; i++) w = efatoTick(w, { ...HANDS_OFF, pedals: sign }, [], dt).world;
        assert.match(runwayCue(w).text, /^Ease/);
        assert.equal(runwayCue(w).side, side);
      });
    }
    it(aircraft + " hands over without a rudder step and never calls a rejected AP on", () => {
      const w = fly({ aircraft }, { maxS: 29, taps: (_, taps) => taps.filter((t) => t !== "AP") });
      const hands = { ...goodHands(w), stickX: 0, stickY: 0 };
      assert.ok(trimmed(w));
      const on = efatoTick(w, hands, ["AP"], dt).world;
      assert.ok(apOn(on));
      assert.ok(Math.abs(on.f.rudder - w.f.rudder) < 0.003);
      const refused = efatoTick(w, { ...hands, stickY: 1 }, ["AP"], dt).world;
      assert.ok(!apOn(refused));
      assert.ok(!refused.lines.some((l) => l.text === "AP 1 ON"));
      assert.ok(!refused.soon.some((x) => "pm" in x && x.pm === "CHECKED"));
      const untrimmed = { ...w, f: { ...w.f, trim: 0 } };
      const early = efatoTick(untrimmed, hands, ["AP"], dt).world;
      assert.ok(apOn(early) && early.handling.apUnsafe);
      assert.ok(Math.abs(early.f.rudder - w.f.rudder) < 0.003);
      assert.equal(judge(early).items.find((x) => x.id === "ap")?.points, 0);
      assert.ok(efatoTick(untrimmed, { ...hands, pedals: null }, [], dt).world.handling.released);
    });
    it(aircraft + " uses actual altitude guidance, managed targets and MCT thrust", () => {
      let level: EfatoWorld | undefined;
      const end = fly(
        { aircraft },
        {
          each: (w) => {
            if (w.levelled && !level) level = w;
          },
        }
      );
      assert.equal(TAKEOFF.eoAccFt, 1000);
      assert.ok(level && level.marks.level!.ft >= 1000 && level.ecam.secured && !level.ecam.on);
      assert.equal(level.f.af.af.vertical, aircraft === "A350" ? "ALT" : "V/S");
      assert.equal(level.f.af.af.fcu.altitudeFt, 5000);
      assert.deepEqual(level.f.af.speed, { kt: 250, managed: true });
      assert.equal(end.f.af.af.thrustMode, "THR MCT");
      assert.equal(end.f.af.af.athr, "ACTIVE");
      assert.equal(end.ecam.done.includes("RELIGHT"), aircraft === "A320");
      assert.equal(end.ended?.how, "DONE");
    });
  }
  it("recognizes an actual control error separately from peak centreline offset", () => {
    const w = fly(PLAN, { maxS: 22, hands: (x, h) => (x.f.dead && x.f.s.onGround && x.f.t - x.f.dead.t < 2 ? { ...h, pedals: null } : h) });
    assert.ok(w.marks.groundOffM < 5);
    assert.ok(w.handling.responseS! >= 2);
    assert.ok(judge(w).items[0].points < 10);
  });
  it("distinguishes sustained roll with uncorrected sideslip from minor adjustments", () => {
    const w = fly(PLAN, { maxS: 25, taps: (_, taps) => taps.filter((t) => t !== "AP") });
    w.r = { ...w.r, slipDeg: 5, bankDeg: 0 };
    w.f = { ...w.f, rudder: 0, trim: 0 };
    const h = { ...HANDS_OFF, stickX: 0.3 };
    for (let i = 0; i < 50; i++) observe(w, w, h, dt);
    assert.ok(w.handling.rollS > 0.6);
    assert.match(cueOf(w).why, /rudder for sideslip/);
    const before = w.handling.reversals;
    for (const rudder of [0.01, -0.02, 0.01, -0.01]) {
      w.f.rudder = rudder;
      observe(w, w, h, dt);
    }
    assert.ok(w.handling.reversals <= before + 1);
    for (const rudder of [0.8, 0.15, 0.9, 0.2, 0.8]) {
      w.f.rudder = rudder;
      observe(w, w, h, dt);
    }
    assert.ok(w.handling.reversals >= before + 4);
  });
  it("distinguishes FCU preselection from active guidance and expires an unused preset", () => {
    const w = fly(PLAN, { maxS: 32 });
    assert.ok(apOn(w) && w.handling.verified);
    const turned = efatoTick(w, HANDS_OFF, [], dt, [{ fcu: "SPD", action: "turn", clicks: 3 }]).world;
    assert.equal(turned.presets.SPD?.value, Math.round(w.f.af.speed!.kt) + 3);
    assert.ok(turned.f.af.af.fcu.speedManaged && turned.handling.verified);
    const pulled = efatoTick(turned, HANDS_OFF, [], dt, [{ fcu: "SPD", action: "pull" }]).world;
    assert.equal(pulled.f.af.af.fcu.speedKt, turned.presets.SPD?.value);
    const expired = { ...turned, f: { ...turned.f, t: turned.f.t + 11 } };
    assert.equal(
      efatoTick(expired, HANDS_OFF, [], dt, [{ fcu: "SPD", action: "pull" }]).world.f.af.af.fcu.speedKt,
      Math.round(turned.f.af.speed!.kt)
    );
  });
  // 28 Dec 2026, the user: "display a knob. So that the pilot flying can pull
  // speed or manage speed", by hand as with the AP on.
  it("pulls and manages the speed on the pilot flying's word, with the AP or by hand, never on the runway", () => {
    const pull = [{ fcu: "SPD", action: "pull" }] as const;
    const push = [{ fcu: "SPD", action: "push" }] as const;
    const said = (w: EfatoWorld, was: EfatoWorld) => w.lines.filter((l) => l.id >= was.nextLine).map((l) => `${l.who}: ${l.text}`);
    const roll = fly(PLAN, { maxS: 5 });
    assert.ok(efatoTick(roll, HANDS_OFF, [], dt, pull).world.f.af.af.fcu.speedManaged);
    for (const maxS of [24, 32]) {
      const w = fly(PLAN, { maxS });
      assert.equal(apOn(w), maxS === 32);
      const pulled = efatoTick(w, goodHands(w), [], dt, pull).world;
      assert.equal(pulled.f.af.af.fcu.speedManaged, false);
      assert.deepEqual(said(pulled, w), ["PF: PULL SPEED"]);
      assert.equal(pulled.handling.verified, w.handling.verified);
      assert.equal(cueOf(pulled).id === "speed", maxS === 32); // by hand, the flying first
      // Pulled again: nothing to say.
      assert.deepEqual(said(efatoTick(pulled, goodHands(pulled), [], dt, pull).world, pulled), []);
      let back = efatoTick(pulled, goodHands(pulled), [], dt, push).world;
      assert.ok(back.f.af.af.fcu.speedManaged);
      assert.deepEqual(said(back, pulled), ["PF: MANAGE SPEED"]);
      for (let i = 0; i < 2.2 / dt; i++) back = efatoTick(back, goodHands(back), [], dt).world;
      assert.ok(said(back, w).includes("PM: CHECKED"));
    }
  });
  it("a selected speed is left alone in the acceleration, managed for the open climb, and flown in it", () => {
    const knob = (w: EfatoWorld, ...sel: Selection[]) => efatoTick(w, goodHands(w), [], dt, sel).world;
    let pulled = false;
    let cue = "";
    let w = efatoInit(PLAN);
    // To the open climb, with the speed pulled just after the level-off.
    w = fly(PLAN, {
      from: (x) => {
        if (pulled || !x.levelled) return x;
        pulled = true;
        return knob(x, { fcu: "SPD", action: "pull" });
      },
      maxS: 400,
      taps: (x, t) => {
        if (x.levelled && !x.climbing && !x.f.af.af.fcu.speedManaged) cue ||= cueOf(x).id === "speed" ? `${x.flapsLever}` : "";
        return t.filter((a) => a !== "CONTINUE_ECAM");
      },
    });
    assert.ok(pulled && !w.climbing, "no open climb on a selected speed");
    assert.equal(cue, "0"); // the coach waits for green dot
    w = knob(w, { fcu: "SPD", action: "push" });
    assert.equal(cueOf(w).id, "opclb");
  });
  it("rejects premature level-off and unstable ECAM, then accepts a corrected clearance", () => {
    let w = fly(PLAN, { maxS: 54, taps: (x, t) => t.filter((a) => a !== "ECAM") });
    const unstable = { ...w, r: { ...w.r, slipDeg: 8 } };
    const early = efatoTick(unstable, HANDS_OFF, ["ECAM", "LEVEL_OFF"], dt).world;
    assert.ok(early.handling.unstableEcam && early.handling.earlyLevel);
    assert.ok(!early.ecam.on && !early.levelled);
    w = efatoTick(w, HANDS_OFF, [], dt, [
      { fcu: "SPD", action: "pull" },
      { fcu: "ALT", action: "turn", clicks: 2 },
    ]).world;
    assert.ok(clearanceError(w));
    assert.equal(w.f.af.af.fcu.altitudeFt, 5200);
    assert.equal(w.f.af.af.fcu.speedManaged, false);
    w = efatoTick(w, HANDS_OFF, ["VERIFY"], dt).world;
    assert.ok(!w.handling.verified);
    w = efatoTick(w, HANDS_OFF, [], dt, [
      { fcu: "SPD", action: "push" },
      { fcu: "ALT", action: "turn", clicks: -2 },
      { fcu: "HDG", action: "pull" },
    ]).world;
    assert.equal(w.f.af.af.lateral, "HDG");
    assert.equal(clearanceError(w), null);
    assert.ok(efatoTick(w, HANDS_OFF, ["VERIFY"], dt).world.handling.verified);
  });

  // The coach once asked for more trim with the marks already together: it
  // measured the rudder the model needs, which no pilot can see.
  it("flown by the index and the marks alone, the coach's trim comes to an end and the feet can come off", () => {
    for (const plan of [
      { aircraft: "A320", side: "L" },
      { aircraft: "A350", side: "R", kind: "DAMAGE" },
    ] as const) {
      let feet = 0;
      let free = 0;
      const w = fly(
        { ...plan, coached: true },
        {
          maxS: 60,
          hands: (x, h) => {
            if (x.f.s.onGround || !x.f.dead) return { ...h, pedals: (feet = x.f.s.onGround ? (h.pedals ?? 0) : feet) };
            const cue = cueOf(x);
            feet = Math.max(-1, Math.min(1, feet + x.r.slipDeg * 0.25 * dt));
            if (cue.id === "ap") free = free || x.f.t;
            return { ...h, pedals: free ? null : feet, trim: cue.id === "trim" ? (cue.side === "R" ? 1 : -1) : 0 };
          },
          taps: (x, usual) => usual.filter((t) => t !== "AP" || (free > 0 && x.f.t - free > 2)),
        }
      );
      assert.ok(free > 0 && free < 40, `the feet off at ${free}`);
      assert.ok(w.marks.ap && !w.handling.apUnsafe && !w.handling.released, plan.aircraft);
    }
  });

  it("goes on asking for the pull until the attitude is there, and not for the runway again", () => {
    for (const aircraft of ["A320", "A350"] as const) {
      const ids = new Set<string>();
      let first: string | undefined;
      fly(
        { aircraft, coached: true },
        {
          maxS: 30,
          // Lets go as the wheels leave the ground.
          hands: (x, h) => (x.marks.liftoff && x.f.t - x.marks.liftoff.t < 1.5 ? { ...h, stickY: 0 } : h),
          each: (x) => {
            if (!x.marks.liftoff || x.f.t - x.marks.liftoff.t > 2.4) return;
            const cue = cueOf(x);
            first ??= cue.text;
            ids.add(cue.id);
          },
        }
      );
      assert.match(first ?? "", /^Keep pulling/);
      assert.ok(!ids.has("ground") && !ids.has("roll"), [...ids].join());
    }
  });

  it("a stroke up on the pedals is nothing on the runway, the gear once climbing, then the trim while there is load", () => {
    const strokes: (string | null)[] = [];
    fly(PLAN, {
      maxS: 45,
      each: (w) => {
        const now = strokeOf(w);
        if (now) assert.ok(!w.f.s.onGround && w.marks.positiveT !== null && !apOn(w));
        if (strokes.at(-1) !== now) strokes.push(now);
      },
    });
    assert.deepEqual(strokes.slice(0, 3), [null, "GEAR", "TRIM"]);
    assert.equal(strokes.at(-1), null);
  });
});
