// The engine failure after take-off (EFATO): the flight with an engine out,
// the crew, the ECAM, the scoring and the coach, flown by a scripted pilot
// (pilot.ts).
// Run with: npm run test:sim
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PM_CALLS } from "../calls";
import { canHurry, cueOf } from "../coach";
import { EGT_RED_C, indications, leverN1, OIL_RED_PSI, VIB_ADVISORY } from "../engines";
import { flightInit, flightStep, HANDS_OFF, NO_CUTS, P, readings, START_KT, type EfatoPlan, type Flight, type FlightControls } from "../flight";
import { apOn, betaTarget, efatoInit, efatoTick, questionOf, type EfatoWorld, type Hands, type Tap } from "../game";
import { CHOICES_DEFAULT, drawPlan } from "../plan";
import { judge } from "../score";
import { ecamLines, EFATO_KINDS, TAKEOFF, TECHNIQUE, type Side } from "../technique";
import { fly, PLAN, trimOff } from "./pilot";

const DT = 1 / 60;
const has = (w: EfatoWorld, text: string) => w.lines.some((l) => l.text.includes(text));

// Every line said in a flight.
function saying(plan: Partial<EfatoPlan>, habits: Parameters<typeof fly>[1] = {}) {
  const lines: string[] = [];
  let next = 0;
  const w = fly(plan, {
    ...habits,
    each: (x) => {
      for (const l of x.lines) if (l.id >= next) lines.push(`${l.who}: ${l.text}`);
      next = x.nextLine;
      habits.each?.(x);
    },
  });
  return { w, lines };
}

function flyFlight(plan: EfatoPlan, controls: (f: Flight) => FlightControls, s: number, each?: (f: Flight) => void): Flight {
  let f = flightInit();
  while (f.t < s && !f.s.crashed) {
    f = flightStep(f, plan, controls(f), [], NO_CUTS, DT);
    each?.(f);
  }
  return f;
}
const rotating = (f: Flight) => (f.s.onGround && readings(f).casKt >= TAKEOFF.vrKt ? 0.95 : 0);

describe("the flight with an engine out", () => {
  it("starts on the roll, straight, at the take-off thrust", () => {
    const f = flightInit();
    const r = readings(f);
    assert.ok(Math.abs(r.casKt - START_KT) < 1);
    assert.ok(f.s.onGround && Math.abs(r.crossM) < 0.01 && Math.abs(r.headingErrDeg) < 0.01);
    assert.equal(f.af.af.vertical, "SRS");
    assert.equal(f.af.af.thrustMode, "MAN FLX");
  });

  for (const side of ["L", "R"] as Side[]) {
    it(`leaves the centreline toward the dead engine with the feet off (${side})`, () => {
      const toward = side === "L" ? -1 : 1;
      let atLiftoff = 0;
      const f = flyFlight({ ...PLAN, side }, (x) => ({ ...HANDS_OFF, stickY: rotating(x) }), 24, (x) => {
        if (x.s.onGround) atLiftoff = readings(x).crossM;
      });
      assert.ok(atLiftoff * toward > 12, `${atLiftoff} m`);
      const r = readings(f);
      // Hands off, a bank of about 5° at most toward it (FCTM AO-020), the
      // index away from it: push toward the index.
      assert.ok(r.bankDeg * toward > 2 && r.bankDeg * toward < 5.5, `${r.bankDeg}°`);
      assert.ok(r.slipDeg * -toward > 4, `${r.slipDeg}°`);
    });

    it(`goes straight with the rudder in, the index centred (${side})`, () => {
      const f = flyFlight(
        { ...PLAN, side },
        (x) => ({ ...HANDS_OFF, stickY: rotating(x), pedals: x.need * (x.s.onGround ? 1.1 : 1) }),
        24
      );
      const r = readings(f);
      assert.ok(Math.abs(r.crossM) < 2 && Math.abs(r.slipDeg) < 0.6 && Math.abs(r.bankDeg) < 1);
      assert.equal(Math.sign(f.need), side === "L" ? 1 : -1);
    });
  }

  it("a fire keeps its thrust, and the yaw waits for the lever", () => {
    let f = flyFlight({ ...PLAN, kind: "FIRE" }, (x) => ({ ...HANDS_OFF, stickY: rotating(x) }), 20);
    assert.ok(f.dead && Math.abs(f.need) < 0.01 && f.dead.n1 === f.s.n1);
    for (let k = 0; k < 240; k++) f = flightStep(f, { ...PLAN, kind: "FIRE" }, HANDS_OFF, [], { ...NO_CUTS, lever: true }, DT);
    assert.ok(f.need > 0.3 && f.dead!.n1 < 0.3);
  });

  it("SRS keeps the speed the engine failed at, from V2 to V2 + 15", () => {
    const srs = (plan: Partial<EfatoPlan>) => fly(plan, { maxS: 40 }).f.af.af.srsTargetKt;
    assert.equal(srs({}), TAKEOFF.v2Kt);
    const air = srs({ at: { on: "AIR", raFt: 300 } });
    assert.ok(air > TAKEOFF.v2Kt && air <= TAKEOFF.v2Kt + 15, `${air}`);
  });

  it("the climb is an engine-out climb", () => {
    let vs = 0;
    fly({}, { maxS: 60, each: (w) => (vs = (w.f.s.vTAS * Math.sin(w.f.s.gamma) * 196.85)) });
    assert.ok(vs > 400 && vs < 1200, `${vs} ft/min`);
  });
});

describe("what the E/WD says of the engines", () => {
  const signs = (w: EfatoWorld) => {
    const i = indications(w)[w.plan.side];
    return [i.egtC > EGT_RED_C, i.oilPsi < OIL_RED_PSI, i.vib > VIB_ADVISORY, i.n1 < 5].filter(Boolean).length;
  };
  // Looked at while the pilot monitoring asks for the judgement.
  const asked = (kind: EfatoPlan["kind"]) => {
    let at: EfatoWorld | null = null;
    fly({ kind }, { maxS: 90, each: (w) => (questionOf(w)?.ask === "DAMAGE" ? (at = w) : null) });
    return at as EfatoWorld | null;
  };
  it("a flameout only runs down: no sign of damage when it is asked", () => {
    const w = asked("FLAMEOUT")!;
    assert.equal(signs(w), 0);
    const i = indications(w)[w.plan.side];
    assert.ok(i.egtC < 300 && i.ff < 5 && i.n1 > 8 && i.n1 < 20);
  });
  it("damage shows two signs or more, and still does when it is asked", () => {
    assert.ok(signs(asked("DAMAGE")!) >= 3);
  });
  it("the live engine reads as before, a fire's too until its lever", () => {
    const w = fly({ kind: "FIRE" }, { maxS: 25 });
    const { L, R } = indications(w);
    assert.deepEqual(L, R);
    assert.ok(L.egtC < EGT_RED_C && L.n1 > 80);
  });
});

describe("the N1 the levers ask for", () => {
  it("is the FLEX take-off's in the gate, CL's when they come back, then MCT's", () => {
    const at: Record<string, number> = {};
    fly({}, { each: (w) => {
      const n1 = leverN1(w);
      const where = w.marks.mct ? "MCT" : w.f.s.thrustCmd < P.leverMct - 0.05 ? "CL" : "FLX";
      if (where !== "FLX") at[where] ??= n1;
      // The live engine is where they ask it to be.
      else assert.ok(Math.abs(n1 - indications(w).R.n1) < 0.6, `${n1} for ${indications(w).R.n1}`);
      at[where] ??= n1;
    } });
    assert.ok(at.CL < at.FLX && at.CL < at.MCT, JSON.stringify(at));
  });
});

describe("the whole exercise, flown as the manuals have it", () => {
  for (const aircraft of ["A320", "A350"] as const) {
    for (const kind of EFATO_KINDS) {
      for (const at of [{ on: "RUNWAY", kt: TAKEOFF.v1Kt }, { on: "AIR", raFt: 150 }] as const) {
        it(`${aircraft} ${kind} ${at.on === "AIR" ? "airborne" : "at V1"}`, () => {
          const w = fly({ aircraft, kind, at, side: kind === "FIRE" ? "R" : "L" });
          const s = judge(w);
          assert.equal(w.ended?.how, "DONE");
          assert.ok(s.total === 100, `${s.total}: ${s.items.filter((i) => i.points < i.of).map((i) => `${i.label}: ${i.said}`)}`);
          assert.equal(w.flapsLever, 0);
          assert.equal(w.gearDown, false);
          assert.equal(w.f.af.af.vertical, "OP CLB");
          assert.equal(w.f.s.flexFrac, 0);
        });
      }
    }
  }

  it("the ECAM's order: a flameout waits 30 s, damage does not, a fire takes the agents", () => {
    const flameout = fly({ kind: "FLAMEOUT" });
    const at = (w: EfatoWorld) => w.ecam.secured!.t - w.ecam.leverT!;
    assert.deepEqual(flameout.ecam.done.slice(0, 5), ["IGN", "LEVER", "DAMAGE", "RELIGHT", "MASTER"]);
    assert.ok(at(flameout) >= 30 && at(flameout) < 36);
    const damage = fly({ kind: "DAMAGE" });
    assert.deepEqual(damage.ecam.done.slice(0, 6), ["IGN", "LEVER", "DAMAGE", "MASTER", "FIRE_PB", "AGENT1"]);
    assert.ok(damage.ecam.agentT! - damage.ecam.fireT! >= 10 && at(damage) < 20);
    const fire = fly({ kind: "FIRE" });
    assert.deepEqual(fire.ecam.done.slice(0, 5), ["LEVER", "MASTER", "FIRE_PB", "AGENT1", "FIRE_OUT"]);
    const again = fly({ kind: "FIRE", secondAgent: true });
    assert.deepEqual(again.ecam.done.slice(0, 6), ["LEVER", "MASTER", "FIRE_PB", "AGENT1", "FIRE_OUT", "AGENT2"]);
    assert.ok(again.ecam.secured!.t - again.ecam.agentT! >= 30);
  });

  it("the E/WD's lines are the failure's", () => {
    assert.deepEqual(ecamLines("FIRE", 2).map((l) => l.step), ["LEVER", "MASTER", "FIRE_PB", "AGENT1", "FIRE_OUT", "AGENT2"]);
    assert.ok(ecamLines("FLAMEOUT", 1).some((l) => l.cond && l.label.includes("30 S")));
    assert.ok(ecamLines("DAMAGE", 1).every((l) => !l.label.includes("2")));
  });

  it("the attitudes are the manuals': 12.5° for the A320, 10° for the A350", () => {
    assert.equal(TECHNIQUE.A320.pitchDeg, 12.5);
    assert.equal(TECHNIQUE.A350.pitchDeg, 10);
  });
});

// The usual pilot, but for one order given at another moment.
const when = (order: Tap, now: (w: EfatoWorld) => boolean) => {
  let given = false;
  return (w: EfatoWorld, usual: Tap[]): Tap[] => {
    if (!given && now(w)) {
      given = true;
      return [order];
    }
    return usual.filter((t) => t !== order);
  };
};
const never = (...orders: Tap[]) => (_: EfatoWorld, usual: Tap[]) => usual.filter((t) => !orders.includes(t));
const points = (w: EfatoWorld, id: string) => {
  const i = judge(w).items.find((x) => x.id === id);
  return i ? i.points / i.of : null;
};

describe("the pilot monitoring", () => {
  it("does not take the gear up before the positive climb", () => {
    let early = false;
    const { w, lines } = saying({}, { maxS: 40, taps: (x, usual) => {
      if (!early && !x.f.s.onGround && x.marks.positiveT === null) {
        early = true;
        return ["GEAR_UP"];
      }
      return usual;
    } });
    assert.ok(lines.includes("PM: No positive climb yet"));
    assert.equal(w.marks.gearEarly, 1);
    assert.equal(w.gearDown, false);
    assert.equal(points(w, "gear"), 0.5);
  });

  it("does not start the ECAM below 400 ft", () => {
    let early = false;
    const { w, lines } = saying({}, { maxS: 70, taps: (x, usual) => {
      if (!early && x.r.heightFt > 200) {
        early = true;
        return ["ECAM"];
      }
      return usual;
    } });
    assert.ok(lines.includes("PM: We are below 400 ft"));
    assert.ok(w.marks.ecam!.ft >= 400);
    assert.equal(points(w, "ecam"), 0.5);
  });

  it("holds flaps below F and lets the PF interrupt and resume before securing", () => {
    let flaps = false;
    let stop = false;
    const { w, lines } = saying({}, { taps: (x, usual) => {
      if (!flaps && x.levelled) {
        flaps = true;
        return ["FLAPS_1"];
      }
      if (stop && !x.ecam.on && !x.ecam.secured) return ["CONTINUE_ECAM"];
      if (!stop && x.ecam.on && x.ecam.step === "RELIGHT") {
        stop = true;
        return ["STOP_ECAM"];
      }
      return usual;
    } });
    assert.ok(lines.includes("PM: Below F speed") && lines.includes("PF: CONTINUE ECAM"));
    assert.equal(w.ended?.how, "DONE");
    assert.equal(points(w, "flaps"), 0.5);
  });

  it("the AP is refused below 100 ft", () => {
    let tried = false;
    const { w, lines } = saying({}, { maxS: 24, taps: (x, usual) => {
      if (!tried && !x.f.s.onGround) {
        tried = true;
        return ["AP"];
      }
      return usual.filter((t) => t !== "AP");
    } });
    assert.ok(lines.some((l) => l.startsWith("PM: The AP is not available")));
    assert.ok(!apOn(w));
  });

  it("a hand on the wrong master: NEGATIVE stops it, CONFIRM shuts the good engine down", () => {
    const caught = fly({ slip: "MASTER" });
    assert.equal(caught.ended?.how, "DONE");
    assert.equal(caught.marks.caught, 1);
    assert.equal(points(caught, "engine"), 1);
    const lost = fly({ slip: "MASTER" }, { taps: (w, usual) => (questionOf(w)?.ask === "CONFIRM" ? ["CONFIRM"] : usual) });
    assert.equal(lost.ended?.how, "WRONG_ENGINE");
    assert.ok(lost.f.liveDead);
    assert.ok(judge(lost).total <= 40);
    assert.equal(points(lost, "engine"), 0);
  });

  it("the wrong lever is refused, and counted", () => {
    let once = false;
    const { w, lines } = saying({}, { maxS: 70, taps: (x, usual) => {
      if (!once && questionOf(x)?.ask === "LEVER") {
        once = true;
        return ["LEVER_2"];
      }
      return usual;
    } });
    assert.ok(lines.includes("PM: Negative, engine 1 failed"));
    assert.equal(w.marks.wrongLever, 1);
    assert.ok(w.ecam.leverT !== null);
  });

  it("calls the take-off and the deviations", () => {
    const { lines } = saying({}, { maxS: 45, hands: (w, h) => (w.f.s.onGround ? h : { ...h, stickX: -0.4 }), taps: never("AP") });
    for (const call of ["THRUST SET", "ONE HUNDRED KNOTS", "V1", "ROTATE", "ENG 1 FAIL", "POSITIVE CLIMB", "BANK"]) {
      assert.ok(lines.includes(`PM: ${call}`), call);
    }
  });

  // The standard callouts, in the order the manuals have them (calls.ts).
  const inOrder = (lines: string[], calls: string[]) => {
    let from = 0;
    for (const c of calls) {
      const i = lines.indexOf(c, from);
      assert.ok(i >= 0, `"${c}" after "${lines[from - 1]}" in\n${lines.join("\n")}`);
      from = i + 1;
    }
  };
  for (const aircraft of ["A320", "A350"] as const) {
    it(`says the standard callouts of the whole exercise, in order (${aircraft})`, () => {
      const { w, lines } = saying({ aircraft });
      assert.equal(w.ended?.how, "DONE");
      inOrder(lines, [
        "PM: THRUST SET",
        "PM: ONE HUNDRED KNOTS",
        "PF: CHECKED",
        aircraft === "A350" ? "A/C: V1" : "PM: V1",
        "PM: ENGINE FAILURE",
        "PM: ROTATE",
        "PM: ENG 1 FAIL",
        "PM: POSITIVE CLIMB",
        "PF: GEAR UP",
        "PM: GEAR UP",
        "PF: RWY TRK",
        "PM: CHECKED",
        "PF: AP 1 ON",
        "PM: CHECKED",
        "PM: THR LEVER 1, IDLE",
        "PM: CONFIRM",
        "PM: Any engine damage?",
        "PM: ENG MASTER 1, confirm?",
        "PM: OFF",
        // Pressed, then read on the FMA: the A350 says no more than the mode.
        ...(aircraft === "A350" ? ["PF: ALT"] : ["PF: PUSH TO LEVEL OFF", "PF: V/S 0"]),
        "PM: CHECKED",
        "PF: FLAPS ONE",
        "PM: SPEED CHECKED",
        "PM: FLAPS ONE",
        "PF: FLAPS ZERO",
        "PM: SPEED CHECKED",
        "PM: FLAPS ZERO",
        "PF: OP CLB",
        "PM: CHECKED",
        "PF: THR MCT, OP CLB, A/THR",
        "PM: CHECKED",
        "PF: CONTINUE ECAM",
        "PM: ENG 1 SHUT DOWN",
        "PM: CLEAR ENGINE?",
        "PF: CLEAR ENGINE",
        "PM: STATUS",
        "PF: AFTER TAKEOFF/CLIMB C/L",
        "PM: Landing gear",
        "PF: UP",
        "PM: Flaps",
        "PF: ZERO",
        "PM: Down to the line",
        "PM: Engine relight, consider",
        "PM: REMOVE STATUS?",
        "PF: REMOVE STATUS",
        "PM: ECAM ACTIONS COMPLETED",
      ]);
    });
  }

  it("has nothing to call when the flight is flown as it should be", () => {
    const wrong = ["SPEED", "BANK", "PITCH", "SINK_RATE", "HEADING", "AP_OFF"] as const;
    for (const aircraft of ["A320", "A350"] as const) {
      for (const kind of EFATO_KINDS) {
        const { lines } = saying({ aircraft, kind, side: "R" });
        for (const c of wrong) assert.ok(!lines.includes(`PM: ${PM_CALLS[c]}`), `${aircraft} ${kind}: ${c}`);
      }
    }
  });

  it("does not call the attitude the flight director asks for", () => {
    // On fire the engine still pulls: with the lever left forward, SRS goes
    // past 18°. A pull the bars do not ask for is called.
    for (const aircraft of ["A320", "A350"] as const) {
      let peak = 0;
      const { lines } = saying({ aircraft, kind: "FIRE" }, { maxS: 45, taps: never("LEVER_1"), each: (w) => (peak = Math.max(peak, w.r.pitchDeg)) });
      assert.ok(peak > 18 && !lines.includes("PM: PITCH"), `${aircraft}: up to ${peak}°`);
      const pulled = saying({ aircraft }, { maxS: 45, taps: never("AP"), hands: (w, h) => (w.r.heightFt > 250 ? { ...h, stickY: 0.5 } : h) });
      assert.ok(pulled.lines.includes("PM: PITCH"), aircraft);
    }
  });

  it("calls the bank at the manuals' limit, not what the flight director asks for, and a climb lost", () => {
    for (const aircraft of ["A320", "A350"] as const) {
      const limit = TECHNIQUE[aircraft].bankCallDeg;
      let first = 0;
      const { lines } = saying({ aircraft }, { maxS: 45, taps: never("AP"), hands: (w, h) => (w.f.s.onGround ? h : { ...h, stickX: 0.15 }), each: (w) => {
        if (!first && w.called.bank !== undefined) first = Math.abs(w.r.bankDeg);
      } });
      assert.ok(lines.includes("PM: BANK") && first > limit && first < limit + 3, `${aircraft}: at ${first}°`);
    }
    const sinking = saying({}, { maxS: 45, taps: never("AP"), hands: (w, h) => (w.r.heightFt > 250 ? { ...h, stickY: -0.4 } : h) });
    assert.ok(sinking.lines.includes("PM: SINK RATE"));
  });

  it("reads the ECAM's title once V1 and ROTATE are said", () => {
    for (const kind of EFATO_KINDS) {
      const { lines } = saying({ kind }, { maxS: 30 });
      const title = lines.findIndex((l) => l.startsWith("PM: ENG 1 F"));
      assert.ok(title > lines.indexOf("PM: ROTATE") && title < lines.indexOf("PM: POSITIVE CLIMB"), lines.join("\n"));
    }
  });

  it("clears the ECAM and removes the status only on the pilot flying's word, and asks again", () => {
    const kept = saying({}, { taps: never("CLEAR_ENG"), maxS: 260 });
    assert.equal(kept.w.ecam.status, null);
    assert.ok(kept.lines.filter((l) => l === "PM: CLEAR ENGINE?").length >= 2);
    const read = saying({}, { taps: never("REMOVE_STATUS"), maxS: 400 });
    assert.equal(read.w.ended, null);
    assert.ok(read.lines.filter((l) => l === "PM: REMOVE STATUS?").length >= 2);
    // Climbing on meanwhile, to the 5,000 ft cleared.
    const at = read.lines.indexOf("PM: ONE THOUSAND TO GO");
    assert.ok(at > 0 && read.lines[at + 1] === "PF: CHECKED");
    assert.equal(read.lines.filter((l) => l === "PM: ONE THOUSAND TO GO").length, 1);
  });

  it("holds for acceleration when nobody stops ECAM", () => {
    const w = fly({ kind: "DAMAGE" }, { maxS: 110, taps: never("STOP_ECAM") });
    assert.equal(w.ecam.status, null);
    assert.equal(w.levelled, false);
    assert.equal(points(w, "secure"), 0.5);
  });
});

describe("how it ends badly", () => {
  it("off the side of the runway with the feet off and a late rotation", () => {
    const w = fly({}, { hands: (x, h) => ({ ...h, pedals: null, stickY: x.f.s.onGround ? 0 : h.stickY }) });
    assert.equal(w.ended?.how, "EXCURSION");
    assert.ok(judge(w).total <= 40);
  });

  it("off the end without rotating", () => {
    const w = fly({}, { hands: (x, h) => ({ ...h, stickY: 0 }) });
    assert.equal(w.ended?.how, "OVERRUN");
  });

  it("the levers closed after V1", () => {
    const w = fly({}, { hands: (x, h) => (x.r.casKt > 126 ? { ...h, lever: 0 } : h) });
    assert.equal(w.ended?.how, "REJECTED");
  });

  it("ten minutes of take-off thrust", () => {
    const w = fly({}, { maxS: 620, taps: never("LEVEL_OFF") });
    assert.equal(w.ended?.how, "TEN_MINUTES");
  });
});

describe("the hands and the feet", () => {
  it("engaging the AP untrimmed loses the trim item", () => {
    const w = fly({}, { maxS: 60, hands: (_, h) => ({ ...h, trim: 0 }), taps: when("AP", (x) => x.r.raFt > 130) });
    assert.ok(apOn(w));
    assert.equal(points(w, "ap"), 0);
    // The AP's own trim has taken the yaw over by then.
    assert.ok(Math.abs(trimOff(w)) < 0.02);
  });

  it("the index turns blue with the thrust uneven and the flaps out, and yellow again once clean", () => {
    const seen: string[] = [];
    fly({}, { each: (w) => {
      const now = `${betaTarget(w) ? "blue" : "yellow"} ${w.f.s.onGround ? "ground" : `flaps ${w.flapsLever}`}`;
      if (seen[seen.length - 1] !== now) seen.push(now);
    } });
    assert.deepEqual(seen, ["yellow ground", "blue flaps 2", "blue flaps 1", "yellow flaps 0"]);
    fly({ kind: "FIRE" }, { maxS: 40, each: (w) => assert.ok(!betaTarget(w) || w.ecam.leverT !== null) });
  });

  it("feet hard on the pedals take the AP off", () => {
    const w = fly({}, { maxS: 45, hands: (x, h) => (apOn(x) && x.f.t > 35 && x.f.t < 37 ? { ...h, pedals: -0.4 } : h), taps: (x, u) => (x.marks.apLost ? [] : u) });
    assert.equal(w.marks.apLost, 1);
    assert.ok(!apOn(w));
  });

  it("the index left alone costs the β target", () => {
    const w = fly({}, { maxS: 60, hands: (x, h) => (x.f.s.onGround ? h : { ...h, pedals: null, trim: 0 }), taps: never("AP") });
    assert.equal(points(w, "beta"), 0);
  });

  it("an unstable, untrimmed handoff cannot earn a good grade", () => {
    const w = fly({}, { hands: (x, h) => (x.f.s.onGround ? h : { ...h, pedals: (h.pedals ?? 0) * 0.5, trim: 0 }), taps: when("AP", (x) => x.r.raFt > 130) });
    const s = judge(w);
    assert.equal(points(w, "beta"), 0);
    assert.equal(points(w, "ap"), 0);
    assert.notEqual(s.grade, "good");
  });

  it("trims faster the longer it is held on the A350, at one rate on the A320", () => {
    const run = (aircraft: EfatoPlan["aircraft"]) => {
      let f = flightInit();
      const at: number[] = [];
      for (let k = 0; k < 180; k++) {
        f = flightStep(f, { ...PLAN, aircraft }, { ...HANDS_OFF, trim: 1 }, [], NO_CUTS, DT);
        if (k % 60 === 59) at.push(f.trim);
      }
      return [at[0], at[2] - at[1]];
    };
    const [a, b] = run("A320");
    assert.ok(Math.abs(a - b) < 1e-9);
    const [c, d] = run("A350");
    assert.ok(d > c * 1.8);
  });
});

describe("the coach", () => {
  // A pilot who only does what the coach says, and nothing else.
  const obey = (plan: Partial<EfatoPlan>) => {
    let w = efatoInit({ ...PLAN, ...plan, coached: true });
    let last = -1;
    while (!w.ended && w.f.t < 420) {
      const cue = cueOf(w);
      const h: Hands = { stickX: 0, stickY: 0, lever: P.leverMct, pedals: null, trim: 0 };
      const { f, r } = w;
      // The stick and the feet: what is on the screen, as anyone would fly it.
      if (f.s.onGround) {
        h.pedals = f.need * 1.1 - r.crossM * 0.05;
        if (cue.target === "STICK") h.stickY = 0.95;
      } else if (!apOn(w)) {
        const fd = f.af.fd!;
        h.stickY = Math.max(-0.45, Math.min(0.45, (fd.pitchDeg - r.pitchDeg) * 0.12));
        h.stickX = Math.max(-0.45, Math.min(0.45, (fd.bankDeg - r.bankDeg) * 0.06));
        h.pedals = f.need;
        if (cue.target === "TRIM") h.trim = cue.text.endsWith("R") ? 1 : -1;
      }
      if (cue.id === "cl") h.lever = P.leverCl;
      const taps: Tap[] = [];
      const t = cue.target;
      if (t && t !== "STICK" && t !== "RUDDER" && t !== "TRIM" && t !== "LEVER" && t !== "SPEED" && w.f.t - last > 1) {
        taps.push(t);
        last = w.f.t;
      }
      // Hurried along only while there is nothing to do.
      if (canHurry(w)) assert.ok(cueOf(w).wait);
      w = efatoTick(w, h, taps, DT).world;
    }
    return w;
  };
  for (const plan of [
    {},
    { kind: "DAMAGE", side: "R", slip: "FIRE_PB", aircraft: "A350" },
    { kind: "FIRE", slip: "MASTER", secondAgent: true },
    { kind: "FLAMEOUT", at: { on: "AIR", raFt: 400 }, side: "R" },
  ] as Partial<EfatoPlan>[]) {
    it(`followed to the letter, it is by the book: ${JSON.stringify(plan)}`, () => {
      const w = obey(plan);
      const s = judge(w);
      assert.equal(w.ended?.how, "DONE");
      assert.ok(s.total >= 90, `${s.total}: ${s.items.filter((i) => i.points < i.of).map((i) => `${i.label}: ${i.said}`)}`);
    });
  }

  it("asks for nothing but the attitude and the feet until the positive climb is called", () => {
    const ids = new Set<string>();
    fly({}, { maxS: 40, each: (w) => {
      if (w.marks.liftoff && w.marks.positiveT === null) ids.add(cueOf(w).id);
    } });
    assert.ok(ids.has("lift"));
    for (const id of ids) assert.ok(["rotate", "lift", "beta", "fd", "level"].includes(id), id);
  });

  it("the levers brought back before green dot: up again, before anything the ECAM asks", () => {
    for (const side of ["L", "R"] as Side[]) {
      const said = new Set<string>();
      const back = (x: EfatoWorld) => x.marks.ecam !== null && x.f.t - x.marks.ecam.t < 5;
      const w = fly({ side }, { hands: (x, h) => (back(x) ? { ...h, lever: 0 } : h), each: (x) => {
        const c = cueOf(x);
        if (c.id !== "thrust") return;
        said.add(c.text);
        assert.ok(x.f.s.thrustCmd < P.leverMct && c.target === "LEVER" && !canHurry(x));
      } });
      // Both, until the ECAM parts them; then the good engine's.
      assert.deepEqual([...said], ["Thrust levers up to FLX/MCT", `Thrust lever ${side === "L" ? 2 : 1} up to FLX/MCT`]);
      assert.equal(w.ended?.how, "DONE");
    }
  });

  it("says which rudder: toward the live engine", () => {
    for (const side of ["L", "R"] as Side[]) {
      let said = "";
      fly({ side }, { maxS: 14, hands: (_, h) => ({ ...h, pedals: null }), each: (w) => {
        const c = cueOf(w);
        if (c.id === "ground") said = c.text;
      } });
      assert.equal(said, side === "L" ? "Right rudder, now" : "Left rudder, now");
    }
  });
});

describe("what is drawn", () => {
  const seq = (v: number[]) => {
    let k = 0;
    return () => v[k++ % v.length];
  };
  it("V1 is on the runway, airborne is not, and a flameout has no fire pushbutton to slip on", () => {
    for (let k = 0; k < 200; k++) {
      const r = seq([((k * 37) % 100) / 100, ((k * 61) % 100) / 100, ((k * 17) % 100) / 100, ((k * 83) % 100) / 100, ((k * 7) % 100) / 100]);
      const v1 = drawPlan(CHOICES_DEFAULT, "A320", r);
      assert.ok(v1.at.on === "RUNWAY" && v1.at.kt >= TAKEOFF.v1Kt && v1.at.kt < TAKEOFF.vrKt);
      assert.notEqual(v1.slip, "FIRE_PB");
      assert.equal(v1.secondAgent, false);
      const air = drawPlan({ when: "AIR", what: "FIRE", coached: false }, "A350", r);
      assert.ok(air.at.on === "AIR" && air.at.raFt >= 40 && air.at.raFt <= 800);
      assert.equal(air.aircraft, "A350");
    }
  });
  it("a surprise draws them all, both sides", () => {
    const seen = new Set<string>();
    let n = 1;
    const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 300; k++) {
      const p = drawPlan({ when: "SURPRISE", what: "SURPRISE", coached: false }, "A320", r);
      seen.add(p.kind).add(p.side).add(p.at.on).add(String(p.slip)).add(`agent ${p.secondAgent}`);
    }
    for (const x of [...EFATO_KINDS, "L", "R", "RUNWAY", "AIR", "MASTER", "FIRE_PB", "null", "agent true", "agent false"]) assert.ok(seen.has(x), x);
  });
  it("the lines kept are the last few", () => {
    const w = fly({}, { maxS: 60 });
    assert.ok(w.lines.length <= 12 && has(w, "ENG MODE SEL"));
  });
});
