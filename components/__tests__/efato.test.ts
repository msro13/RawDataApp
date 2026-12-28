// The engine failure practice's screens (23 Dec 2026, the user: "an
// interactive and dynamic Hands on Game to practice EFATO"): where
// everything goes on each device, what the E/WD, the orders and the PFD
// show as the flight goes, the coach's pace, the choices and the flights
// kept, and the debrief's picture of the flight.
// components/efato; the exercise itself is sim/efato/__tests__.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { efatoDecisions, efatoNotes, efatoSteps } from "../../data/efato";
import { noseHeading } from "../../sim/aircraft/kinematics";
import { cueOf } from "../../sim/efato/coach";
import { apOn, efatoInit, type EfatoWorld } from "../../sim/efato/game";
import { WHEN } from "../../sim/efato/plan";
import { judge } from "../../sim/efato/score";
import { engineNo, TAKEOFF } from "../../sim/efato/technique";
import { fly, PLAN } from "../../sim/efato/__tests__/pilot";
import { R2D } from "../../sim/units";
import { paramsOf, parseSetup, SETUP_DEFAULT, setupOf, SKIES, SKY_LABEL, weatherOf, WHAT_LABEL, WHAT_NOTE, WHATS, WHEN_LABEL, WHEN_NOTE } from "../efato/choices";
import { pedalPosition, pedalTravel, releasedPedal } from "../efato/pedalInput";
import { answersOf, deckOf, ecamPage, ecamText, FAST, nextCue, rateOf } from "../efato/display";
import { EFATO_HISTORY_MAX, efatoLine, entryOf, parseEfatoHistory, recordOf, withEntry, type EfatoEntry } from "../efato/history";
import { hudOf } from "../efato/hud";
import { BAR_H, efatoLayout, insetsOf, STRIP_H, type EfatoLayout, type Rect } from "../efato/layout";
import { atIdle, goesBack } from "../efato/levers";
import { AXIS_H, momentsOf, PLOT_H, profileLabel, profileOf, readingAt } from "../efato/trace";
import { crosses, overlaps } from "../flightgame/landing/runwayTrace";

// ---- Where it all goes ----

const DEVICES = {
  "iPhone SE": { w: 375, h: 667, up: [20, 0], side: [0, 0, 0] },
  "iPhone 13 mini": { w: 375, h: 812, up: [50, 34], side: [21, 50, 50] },
  "iPhone 15 Pro": { w: 393, h: 852, up: [59, 34], side: [21, 59, 59] },
  "iPhone 17 Pro Max": { w: 440, h: 956, up: [62, 34], side: [21, 62, 62] },
  "iPad mini": { w: 744, h: 1133, up: [24, 20], side: [20, 0, 0] },
  "iPad Pro 13": { w: 1032, h: 1376, up: [24, 20], side: [20, 0, 0] },
} as const;
const PANELS = ["pfd", "ewd", "strip", "speed", "deck", "levers", "config", "trim", "stick", "rudder"] as const;

const apart = (a: Rect, b: Rect) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;

function check(l: EfatoLayout, win: { w: number; h: number }, inset: { left: number; right: number; top: number }, name: string) {
  for (const k of PANELS) {
    const r = l[k];
    assert.ok(r.x >= inset.left && r.x + r.w <= win.w - inset.right, `${name}: the ${k} is within the sides`);
    assert.ok(r.y >= inset.top + BAR_H && r.y + r.h <= win.h, `${name}: the ${k} is under the bar and on the screen`);
    for (const o of PANELS) if (o > k) assert.ok(apart(r, l[o]), `${name}: the ${k} is off the ${o}`);
  }
  assert.ok(l.pfd.w === l.pfd.h && l.pfd.w >= 160, `${name}: the PFD is square, ${l.pfd.w}`);
  assert.ok(l.ewd.w >= 138, `${name}: the E/WD's columns fit, ${l.ewd.w}`);
  assert.ok(l.rudder.h >= 40 && l.rudder.w >= 128, `${name}: room for a thumb on the rudder`);
  assert.ok(Math.min(l.stick.w, l.stick.h) >= 110, `${name}: and on the stick`);
  assert.ok(l.levers.w >= 88 && l.levers.h >= 100, `${name}: and on the levers, ${l.levers.w} by ${l.levers.h}`);
  assert.ok(l.deck.h >= 78, `${name}: two rows of orders`);
  assert.ok(Math.min(l.speed.w, l.speed.h) >= 70, `${name}: the speed knob under its window`);
  assert.ok(l.config.w >= 84 && l.config.h >= 100, `${name}: the gear and the flaps side by side, ${l.config.w} by ${l.config.h}`);
  assert.ok(l.trim.w >= 160 && l.trim.h >= 42, `${name}: the trim's two switches, its window and RESET`);
  // The left thumb's half and the right one's (28 Dec 2026, the user's
  // drawing): the levers over the rudder, the trim over the stick.
  const middle = win.w / 2 + (inset.left - inset.right) / 2;
  for (const k of ["rudder", "levers", "config"] as const) assert.ok(l[k].x + l[k].w <= middle, `${name}: the ${k} under the left thumb`);
  for (const k of ["trim", "stick"] as const) assert.ok(l[k].x >= middle, `${name}: the ${k} under the right one`);
  assert.ok(l.levers.y + l.levers.h <= l.rudder.y && l.config.y + l.config.h <= l.rudder.y);
  assert.ok(l.trim.y + l.trim.h <= l.stick.y && l.trim.x === l.stick.x && l.trim.w === l.stick.w);
  assert.ok(l.strip.h >= STRIP_H, `${name}: the strip holds what was said, the cue and two lines of why, ${l.strip.h}`);
}

describe("the practice's layout", () => {
  for (const [name, d] of Object.entries(DEVICES)) {
    it(`${name}, upright: nothing over anything, the windshield above the panel`, () => {
      const [top, bottom] = d.up;
      const l = efatoLayout(d, { top, bottom, left: 0, right: 0 });
      check(l, d, { left: 0, right: 0, top }, name);
      assert.equal(l.landscape, false);
      assert.ok(l.view.h <= l.pfd.y && l.view.h - (top + BAR_H) >= 70, `${l.view.h - top - BAR_H} pt of windshield clear of the bar`);
    });
    it(`${name}, on its side: the same, the windshield behind`, () => {
      const [bottom, left, right] = d.side;
      const win = { w: d.h, h: d.w };
      const l = efatoLayout(win, { top: 0, bottom, left, right });
      check(l, win, { left, right, top: 0 }, name);
      assert.equal(l.landscape, true);
      assert.deepEqual(l.view, { x: 0, y: 0, w: win.w, h: win.h });
      assert.ok(l.viewFoot - BAR_H >= 50, `${l.viewFoot - BAR_H} pt of windshield clear of the bar and the panel`);
      // The rudder under the left thumb, the stick under the right one.
      assert.ok(l.rudder.x < l.pfd.x && l.stick.x > l.ewd.x);
    });
  }

  it("the web's address can give a phone's insets", () => {
    const own = { top: 1, bottom: 2, left: 3, right: 4 };
    assert.deepEqual(insetsOf("59,34", own), { top: 59, bottom: 34, left: 0, right: 0 });
    assert.deepEqual(insetsOf("0,21,59,59", own), { top: 0, bottom: 21, left: 59, right: 59 });
    assert.deepEqual(insetsOf("x", own), own);
    assert.deepEqual(insetsOf(undefined, own), own);
  });
});

// ---- As the flight goes ----

// What the screen shows at the moments of a flight flown by the book.
type Shot = { w: EfatoWorld; hud: ReturnType<typeof hudOf>["hud"] };
function film(plan: Partial<typeof PLAN>) {
  const shots: Record<string, Shot> = {};
  let n = 0;
  let memory: Parameters<typeof hudOf>[4] = null;
  let cue = cueOf(efatoInit({ ...PLAN, ...plan }));
  const pages: ReturnType<typeof ecamPage>[] = [];
  const w = fly(plan, {
    each: (now) => {
      cue = nextCue(cue, now);
      if (n++ % 6 !== 0 && !now.lvrMct) return;
      const h = hudOf(now, cue, noseHeading(now.f.s) * R2D, now.f.s.vDot, memory);
      memory = h.memory;
      const key = !now.marks.fail
        ? "roll"
        : now.f.s.onGround
          ? "failed"
          : now.ecam.status !== null
            ? "status"
            : now.marks.mct
              ? "mct"
              : now.lvrMct
                ? "lvr"
                : now.levelled
                  ? "level"
                  : now.ecam.secured
                    ? "secured"
                    : now.ecam.on
                      ? now.ecam.step
                      : "climb";
      if (key) shots[key] ??= { w: now, hud: h.hud };
      pages.push(h.hud.ewd.page);
    },
  });
  return { w, shots, pages, score: judge(w) };
}
const damage = film({ kind: "DAMAGE", coached: true, slip: "MASTER" });
const fire = film({ aircraft: "A350", kind: "FIRE", side: "R", at: { on: "AIR", raFt: 500 }, secondAgent: true });
const flights = { damage, fire };

describe("the displays, as the flight goes", () => {
  it("V1 and VR on the speed tape until airborne, the blue index from the failure to flaps up", () => {
    const { roll, failed, climb, mct } = damage.shots;
    assert.equal(roll.hud.pfd.v1Kt, TAKEOFF.v1Kt);
    assert.equal(roll.hud.pfd.vrKt, TAKEOFF.vrKt);
    assert.equal(roll.hud.pfd.betaTarget, false);
    assert.equal(failed.hud.pfd.vrKt, TAKEOFF.vrKt);
    assert.equal(climb.hud.pfd.v1Kt, undefined);
    assert.equal(climb.hud.pfd.betaTarget, true);
    assert.equal(mct.hud.pfd.betaTarget, false);
  });

  it("the FMA: MAN FLX, LVR MCT at green dot, then THR MCT, and the clock gives way to MCT", () => {
    assert.deepEqual(damage.shots.roll.hud.pfd.fma?.thrust, ["MAN", "FLX +52"]);
    assert.equal(damage.shots.lvr.hud.pfd.fma?.thrustMessage, "LVR MCT");
    assert.deepEqual(damage.shots.mct.hud.pfd.fma?.thrust, ["THR MCT"]);
    const { spd, hdg, alt } = damage.shots.level.hud.fcu;
    assert.ok(spd.dot && spd.text === "---");
    assert.equal(hdg.text, "---");
    assert.equal(alt.text, "05000");
    assert.match(damage.shots.level.hud.clock, /^\d:\d\d$/);
    assert.equal(damage.shots.mct.hud.clock, "MCT");
  });

  it("the E/WD: nothing before the failure, then its title, red for a fire, and LAND ASAP", () => {
    assert.deepEqual(damage.shots.roll.hud.ewd.page, { rows: [], landAsap: null });
    const failRows = damage.shots.LEVER.hud.ewd.page.rows;
    assert.deepEqual([failRows[0].text, failRows[0].tone], ["ENG 1 FAIL", "AMBER"]);
    assert.equal(damage.shots.LEVER.hud.ewd.page.landAsap, "AMBER");
    const fireRows = fire.shots.LEVER.hud.ewd.page.rows;
    assert.deepEqual([fireRows[0].text, fireRows[0].tone], ["ENG 2 FIRE", "RED"]);
    assert.equal(fire.shots.LEVER.hud.ewd.page.landAsap, "RED");
    assert.equal(damage.shots.secured.hud.ewd.page.rows[0].text, "ENG 1 SHUT DOWN");
    assert.equal(damage.shots.status.hud.ewd.page.rows[0].text, "STATUS");
  });

  it("marks the line being worked, once, and only while the ECAM is on", () => {
    for (const { pages } of Object.values(flights)) {
      for (const p of pages) assert.ok(p.rows.filter((r) => r.now).length <= 1);
      assert.ok(pages.some((p) => p.rows.some((r) => r.now)));
      assert.ok(pages.some((p) => p.rows.some((r) => r.countS !== undefined && r.countS >= 0)), "a wait is counted down");
    }
    assert.ok(damage.shots.climb.hud.ewd.page.rows.every((r) => !r.now));
  });

  it("a wait counts down in its own line, in the place of its seconds", () => {
    const waiting = Object.values(flights).flatMap(({ pages }) => pages.flatMap((p) => p.rows.filter((r) => r.countS !== undefined)));
    const said = new Set(waiting.map((r) => ecamText([r], 60, 9).shown[0].text.replace(/\.*DISCH$/, "")));
    assert.ok(said.has("AGENT 1 AFTER 7 S"));
    assert.ok(said.has("IF FIRE AFTER 21 S :"));
    for (const text of said) assert.equal(text.match(/\d+ S\b/g)?.length, 1, text);
  });

  it("every page fits its column, however narrow, and says when there is more", () => {
    for (const { pages } of Object.values(flights)) {
      const seen = new Set<string>();
      for (const p of pages) {
        const key = JSON.stringify(p.rows);
        if (seen.has(key)) continue;
        seen.add(key);
        for (const chars of [19, 22, 26, 40]) {
          const all = ecamText(p.rows, chars, 99);
          assert.equal(all.more, false);
          for (const l of all.shown) {
            // A label's colon stays with its last word: two over at most.
            assert.ok(l.text.length <= chars + (l.text.endsWith(" :") ? 2 : 0), `"${l.text}" in ${chars}`);
            assert.notEqual(l.text, ":");
          }
          assert.equal(new Set(all.shown.map((l) => l.key)).size, all.shown.length);
          const some = ecamText(p.rows, chars, 3);
          assert.ok(some.shown.length <= 3);
          assert.equal(some.more, all.shown.length > 3);
        }
      }
    }
  });

  it("the orders: each place moves on to its next", () => {
    const titles = (s: Shot) => s.hud.deck.map((b) => b.title);
    assert.deepEqual(titles(damage.shots.roll), ["Gear up", "AP 1", "Mayday", "ECAM actions", "V/S 0"]);
    assert.deepEqual(titles(damage.shots.LEVER), ["Flaps 1", "AP 1", "Mayday", "Stop ECAM", "V/S 0"]);
    assert.deepEqual(titles(damage.shots.lvr), ["Flaps 0", "AP 1", "Mayday", "Continue ECAM", "Pull ALT"]);
    assert.deepEqual(titles(damage.shots.status).slice(3), ["After T/O C/L", "Pull ALT"]);
    assert.notEqual(titles(fire.shots.roll)[4], "V/S 0"); // the A350's ALT pushbutton
    // Done is off; the AP lit.
    const off = damage.shots.mct.hud.deck.filter((b) => b.off).map((b) => b.title);
    assert.deepEqual(off, ["Flaps 0", "Mayday", "Pull ALT"]);
    assert.equal(damage.shots.mct.hud.deck[1].on, true);
    for (const b of deckOf(damage.shots.roll.w).slice(0, 3)) assert.ok(b.title.length <= 8, `${b.title}: three across`);
  });

  it("the answers: damage or not, confirm or negative, none for the lever, which is moved", () => {
    const { shots } = damage;
    assert.equal(answersOf(shots.LEVER.w), null);
    assert.deepEqual(answersOf(shots.roll.w), null);
    const seen = new Set<string>();
    fly(
      { kind: "DAMAGE" },
      {
        each: (w) => {
          const a = answersOf(w);
          if (a) seen.add(a.map((b) => b.title).join(" / "));
        },
      }
    );
    assert.deepEqual([...seen].sort(), ["Clear engine", "Negative / Confirm", "No damage / Damage", "Remove status"]);
  });

  it("MASTER WARN for a fire, MASTER CAUT for a failure, until the PM cancels it", () => {
    const kinds = (f: typeof damage) => new Set(Object.values(f.shots).map((s) => s.hud.master));
    assert.ok(!kinds(damage).has("WARN"));
    assert.ok(!kinds(fire).has("CAUT"));
    assert.equal(damage.shots.secured.hud.master, null);
  });
});

// ---- The thrust levers ----

describe("the thrust levers, apart while the ECAM asks for one", () => {
  it("one at IDLE is reported; both there, pulled back a moment early, is the failed engine's", () => {
    assert.equal(atIdle("APART", "R", "R", 0), "R");
    assert.equal(atIdle("APART", "L", "R", 0), "L"); // the good one: the PM says no
    assert.equal(atIdle("APART", "BOTH", "R", 0), "R");
    assert.equal(atIdle("APART", "R", "R", 0.2), null);
    for (const mode of ["TOGETHER", "LIVE"] as const) assert.equal(atIdle(mode, "BOTH", "R", 0), null);
  });

  it("let go of, the good engine's goes back from a pull and stays where it was pushed up to", () => {
    assert.equal(goesBack("APART", "R", "R", 0.7, 0), false); // the failed engine's, at IDLE
    assert.equal(goesBack("APART", "R", "R", 0.7, 0.3), true);
    assert.equal(goesBack("APART", "L", "R", 0.7, 0), true);
    assert.equal(goesBack("APART", "L", "R", 0, 0.7), false);
    assert.equal(goesBack("APART", "BOTH", "R", 0.7, 0.3), false);
    for (const mode of ["TOGETHER", "LIVE"] as const) assert.equal(goesBack(mode, "L", "R", 0.7, 0.3), false);
  });

  it("pulled back too far, the coach points at both while they go together, then at the good one", () => {
    const ring: Record<string, Set<string | null>> = {};
    fly(
      { side: "R", coached: true },
      {
        maxS: 90,
        hands: (w, h) => (w.marks.ecam && w.f.t - w.marks.ecam.t < 5 ? { ...h, lever: 0 } : h),
        each: (w) => {
          const cue = cueOf(w);
          if (cue.id !== "thrust") return;
          const { hud } = hudOf(w, cue, 0, 0, null);
          (ring[hud.levers] ??= new Set()).add(hud.lever);
        },
      }
    );
    assert.deepEqual(Object.fromEntries(Object.entries(ring).map(([k, v]) => [k, [...v]])), { TOGETHER: ["BOTH"], APART: ["L"], LIVE: ["L"] });
  });
});

// ---- On a check ----

describe("on a check", () => {
  it("nothing points at what to do, on the runway or after", () => {
    fly(
      {},
      {
        each: (w) => {
          const { hud } = hudOf(w, cueOf(w), 0, 0, null);
          assert.equal(hud.cue, null);
          for (const at of [hud.tap, hud.rudder, hud.trim, hud.lever]) assert.equal(at, null);
          assert.equal(hud.stick, false);
          if (w.f.s.onGround) assert.ok(!hud.motion);
        },
      }
    );
  });
});

describe("the rudder trim on the PFD", () => {
  it("shows on the A350 from the failure, where the trim is", () => {
    const seen = new Set<string>();
    fly(
      { aircraft: "A350" },
      {
        maxS: 60,
        each: (w) => {
          const { rudTrim } = hudOf(w, cueOf(w), 0, 0, null).hud.pfd;
          assert.equal(rudTrim, w.f.dead ? w.f.trim : undefined);
          seen.add(typeof rudTrim);
        },
      }
    );
    assert.deepEqual([...seen], ["undefined", "number"]);
    fly({}, { maxS: 30, each: (w) => assert.equal(hudOf(w, cueOf(w), 0, 0, null).hud.pfd.rudTrim, undefined) });
  });
});

// ---- The pace ----

describe("the flight's pace", () => {
  it("is real time while it is flown by hand, coached or not, whatever was asked", () => {
    for (const coached of [true, false]) {
      const rates = new Set<number>();
      fly({ coached }, { each: (w) => void (apOn(w) || rates.add(rateOf(w, true))) });
      assert.deepEqual([...rates], [1]);
    }
  });

  it("runs faster only where there is nothing to do and it was asked", () => {
    const slow = new Set<number>();
    const asked = new Set<number>();
    const busy = new Set<number>();
    fly(
      {},
      {
        each: (w) => {
          slow.add(rateOf(w, false));
          asked.add(rateOf(w, true));
          if (answersOf(w) || w.f.s.onGround) busy.add(rateOf(w, true));
        },
      }
    );
    assert.deepEqual([...slow], [1]);
    assert.deepEqual([...asked].sort(), [1, FAST]);
    assert.deepEqual([...busy], [1]);
  });
});

// ---- The choices ----

describe("the choices", () => {
  it("go to the flight's address and to the device, and come back the same", () => {
    for (const when of WHEN) {
      for (const what of WHATS) {
        for (const sky of SKIES) {
          for (const coached of [true, false]) {
            const s = { when, what, sky, coached };
            assert.deepEqual(setupOf(paramsOf(s)), s);
            assert.deepEqual(parseSetup(JSON.stringify(s)), s);
          }
        }
      }
    }
  });
  it("anything else is the first take-off", () => {
    assert.deepEqual(setupOf({}), SETUP_DEFAULT);
    assert.deepEqual(setupOf({ when: "LATE", what: 3, sky: null }), SETUP_DEFAULT);
    assert.equal(parseSetup(null), null);
    assert.equal(parseSetup("{"), null);
    assert.equal(parseSetup("3"), null);
  });
  it("each has its name and what it brings", () => {
    for (const w of WHEN) assert.ok(WHEN_LABEL[w] && WHEN_NOTE[w]);
    for (const w of WHATS) assert.ok(WHAT_LABEL[w] && WHAT_NOTE[w]);
    for (const s of SKIES) assert.ok(SKY_LABEL[s]);
  });
  it("into cloud is a ceiling under 400 ft; night is dark", () => {
    assert.ok((weatherOf("CLOUD").cloudBaseFt ?? Infinity) < TAKEOFF.ecamMinFt);
    assert.equal(weatherOf("DAY").cloudBaseFt, undefined);
    assert.equal(weatherOf("NIGHT").timeOfDay, "night");
  });
});

describe("the procedure, step by step", () => {
  it("ten steps on each aircraft, each with its page", () => {
    for (const aircraft of ["A320", "A350"] as const) {
      const steps = efatoSteps(aircraft);
      assert.equal(steps.length, 10);
      for (const s of [...steps, ...efatoNotes(aircraft)]) assert.ok(s.title && s.text.length > 20 && s.ref, `${aircraft}: ${s.title}`);
      for (const d of efatoDecisions(aircraft)) assert.ok(d.title.endsWith("?") && d.options[d.right] && d.brief.length > 40, d.title);
    }
    assert.notEqual(efatoSteps("A320")[1].title, efatoSteps("A350")[1].title); // 12.5° and 10°
  });
});

// ---- The flights kept ----

describe("the flights kept", () => {
  const at = new Date("2026-12-23T09:00:00Z");
  const one = entryOf(damage.w, damage.score, at);
  const entry = (o: Partial<EfatoEntry>): EfatoEntry => ({ ...one, ...o });

  it("one's figures, as read back from the device", () => {
    assert.deepEqual(
      { ...one, heading: "" },
      { at: at.toISOString(), aircraft: "A320", kind: "DAMAGE", where: "V1", coached: true, total: damage.score.total, heading: "", missed: [] }
    );
    const two = entryOf(fire.w, fire.score, at);
    assert.deepEqual([two.aircraft, two.kind, two.where], ["A350", "FIRE", "AIR"]);
    assert.deepEqual(parseEfatoHistory(JSON.stringify([one, two])), [one, two]);
  });
  it("drops what it cannot read", () => {
    assert.equal(parseEfatoHistory(null), null);
    assert.equal(parseEfatoHistory("{}"), null);
    assert.equal(parseEfatoHistory("["), null);
    assert.deepEqual(parseEfatoHistory(JSON.stringify([null, 3, { ...one, kind: "BIRD" }, { ...one, total: "9" }, one])), [one]);
  });
  it("keeps the last ones", () => {
    let h: EfatoEntry[] = [];
    for (let i = 0; i < EFATO_HISTORY_MAX + 5; i++) h = withEntry(h, entry({ total: i }));
    assert.equal(h.length, EFATO_HISTORY_MAX);
    assert.equal(h[h.length - 1].total, EFATO_HISTORY_MAX + 4);
  });
  it("the best is flown alone; twice short is something to work on", () => {
    assert.deepEqual(recordOf([]), { flown: 0, best: null, last: null, weak: null });
    const h = [
      entry({ total: 100, coached: true, missed: ["Gear up"] }),
      entry({ total: 71, coached: false, missed: ["β target", "Mayday"] }),
      entry({ total: 64, coached: false, missed: ["β target"] }),
    ];
    const r = recordOf(h);
    assert.deepEqual([r.flown, r.best, r.last?.total, r.weak], [3, 71, 64, "β target"]);
    assert.equal(recordOf(h.slice(0, 2)).weak, null);
    assert.equal(efatoLine(recordOf([])), "Fly one by hand, from V1 to green dot");
    assert.equal(efatoLine(recordOf(h.slice(0, 1))), "1 flown · none on your own yet");
    assert.equal(efatoLine(r), "3 flown · Best 71");
  });
});

// ---- The debrief's picture ----

describe("the flight in the debrief", () => {
  for (const [name, f] of Object.entries(flights)) {
    const moments = momentsOf(f.w, f.score);
    it(`${name}: the moments in the order flown, on the line`, () => {
      assert.ok(moments.length >= 11, `${moments.length} moments`);
      moments.forEach((m, i) => assert.ok(i === 0 || m.t >= moments[i - 1].t));
      assert.equal(moments.find((m) => m.key === "fail")?.said, `Engine ${engineNo(f.w.plan.side)} fails`);
    });
    // An iPhone SE's card, a 15 Pro's, the widest upright, an iPad's column.
    for (const width of [279, 297, 344, 388]) {
      it(`${name}, ${width} wide: every name inside, clear of the line and of the others`, () => {
        const p = profileOf(f.w.trace, moments, width);
        assert.ok(p);
        for (const d of [...p.line, ...p.dots]) assert.ok(d.x >= 0 && d.x <= width && d.y >= 0 && d.y <= PLOT_H + 0.01, `${d.x}, ${d.y}`);
        p.line.forEach((q, i) => assert.ok(i === 0 || q.x >= p.line[i - 1].x));
        const names = [...p.labels, ...p.levels, ...(p.fail ? [p.fail] : [])];
        for (const n of names) {
          const { x, y, w, h } = n.at;
          assert.ok(x >= 0 && x + w <= width && y >= -1 && y + h <= PLOT_H + AXIS_H, `${n.text} is on the picture`);
          assert.ok(!crosses(n.at, p.line), `${n.text} is off the line`);
          for (const o of names) if (o !== n) assert.ok(!overlaps(n.at, o.at), `${n.text} is off ${o.text}`);
        }
        assert.ok(p.labels.length >= 3, `the main ones are named: ${p.labels.map((l) => l.text).join(", ")}`);
        assert.ok(p.minutes.length >= 1);
      });
    }
    it(`${name}: a finger reads the moment under it, or the flight there`, () => {
      const p = profileOf(f.w.trace, moments, 320);
      assert.ok(p);
      const level = moments.find((m) => m.key === "level");
      assert.ok(level);
      const on = readingAt(p, f.w.trace, moments, p.x(level.t));
      assert.equal(on.said, "Level off");
      assert.equal(on.ft, Math.round(level.ft).toLocaleString("en-US") + " ft");
      assert.ok(level.ft >= Math.max(TAKEOFF.eoAccFt, f.w.ecam.secured!.ft));
      const start = readingAt(p, f.w.trace, [], 0);
      assert.equal(start.said, null);
      assert.match(start.clock, /^[−+]\d:\d\d$/);
      assert.match(profileLabel(moments), new RegExp(`Engine ${engineNo(f.w.plan.side)} fails at`));
    });
  }
  it("a flight that ended at once has no picture", () => {
    assert.equal(profileOf([], [], 320), null);
    assert.equal(profileOf(damage.w.trace.slice(0, 1), [], 320), null);
  });
});
describe("EFATO pedal travel", () => {
  it("takes up where the rudder was, with no dead zone or jump on re-grip", () => {
    let last = -Infinity;
    for (let i = -100; i <= 100; i++) {
      const v = pedalPosition(i / 100);
      assert.ok(v > last && Math.abs(pedalTravel(v) - i / 100) < 1e-9);
      last = v;
    }
  });
  it("unloads in either direction to the trim and never holds the input in flight", () => {
    for (const side of [1, -1]) {
      let p: number | null = 0.6 * side;
      for (let i = 0; i < 12; i++) {
        p = releasedPedal(p, 0.2 * side, 1 / 60);
        if (p !== null) assert.ok(p * side >= 0.2 && p * side < 0.6);
      }
      assert.equal(p, null);
    }
  });
});
