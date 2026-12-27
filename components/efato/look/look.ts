// Where the engine failure practice looks (27 Dec 2026, the user: "The view
// should point automatically towards the item and then expect an action from
// the user … just a hand pointing the control"): the control being worked at
// this moment, whose hand is on it, and what is expected. The pilot
// monitoring's work is always shown: what they move, and the guarded
// controls they wait on a word for. What the pilot flying is to press, pull
// or move is pointed at when the coach is on; on their own, it is shown as
// they do it. The rest of the time the view is the windshield's.
//
// Pure, stepped with the exercise in real time (LookView.tsx draws it);
// tested in components/__tests__/efatoLook.test.ts.
import type { Cue } from "@/sim/efato/coach";
import { P } from "@/sim/efato/flight";
import { apOn, countdownS, questionOf, type EfatoWorld, type Tap } from "@/sim/efato/game";
import { otherSide, type Side } from "@/sim/efato/technique";

export const CONTROLS = [
  "GEAR",
  "FLAPS",
  "LEVER", // a thrust lever, or both
  "MODE", // the engines' mode selector
  "MASTER",
  "FIRE", // the FIRE pushbutton
  "AGENT1",
  "AGENT2",
  "TCAS",
  "AP",
  "LEVEL", // the V/S knob, or the A350's ALT pushbutton
  "ALT", // the altitude knob
] as const;
export type Control = (typeof CONTROLS)[number];
// How the pilot flying works it, in the view itself.
export type Act = "PRESS" | "PULL" | "LEVER";

export type Look = {
  key: string; // one thing to do: another key, another look
  control: Control;
  side: Side | null; // which engine's; null for both, or none
  hand: "PM" | "PF" | null; // whose hand points at it
  act: Act | null; // the pilot flying's, and due now
  words: string; // by the hand
  done: boolean; // it has been moved
};

export type LookState = {
  look: Look | null;
  // Flown by the autopilot as the look began: the view may take the
  // displays' place. By hand, the PFD stays as it is.
  wide: boolean;
  doneS: number; // since it was moved
  goneS: number; // since there was nothing more to look at
  // What the pilot flying has set, to tell when it has just been done.
  set: Readonly<Record<"AP" | "LEVEL" | "ALT", boolean>>;
};

// Real seconds: a control moved is left in view, less when there is another
// to go to, a view with nothing more to show turns back, and one that starts
// with the deed has to get there.
export const HOLD_S = 1.2;
export const NEXT_S = 0.7;
export const GONE_S = 0.35;
export const THERE_S = 0.7;
// The agents: the second is waited for by its last seconds alone.
const AGENT2_LAST_S = 5;
const FIRE_WATCH_S = 4;

const setOf = (w: EfatoWorld) => ({ AP: apOn(w), LEVEL: w.levelled, ALT: w.climbing });
export const lookInit = (w: EfatoWorld): LookState => ({ look: null, wide: false, doneS: 0, goneS: 0, set: setOf(w) });

const LEVEL_WORD = { A320: "Push", A350: "Press" } as const;

// What there is to look at now, whatever is in view.
export function lookNow(w: EfatoWorld, cue: Cue | null): Look | null {
  if (w.ended || w.doomed) return null;
  const { ecam: e, plan } = w;
  const pm = (key: string, control: Control, words = "PM", side: Side | null = null): Look => ({ key, control, side, hand: "PM", act: null, words, done: false });

  // The pilot monitoring's hand moving what was ordered.
  const moving = w.hands[0];
  if (moving) return moving.do === "GEAR_UP" ? pm("GEAR", "GEAR") : pm(moving.do, "FLAPS");

  const q = questionOf(w);
  if (q?.ask === "CONFIRM") {
    const control = e.step === "FIRE_PB" ? "FIRE" : "MASTER";
    return pm(control, control, "Confirm?", q.side);
  }
  if (q?.ask === "LEVER") {
    // Which one is the pilot flying's to tell; the coach points at it.
    const idle: Look = { key: "IDLE", control: "LEVER", side: null, hand: null, act: "LEVER", words: "", done: false };
    return cue ? { ...idle, side: plan.side, hand: "PF", words: "Pull to IDLE" } : idle;
  }
  if (q) return null; // the damage, the ECAM cleared, the status removed: read on the E/WD

  const due = cue && dueOf(cue, w);
  if (due && !isDone(due, w)) return due;

  if (!e.on) return null;
  switch (e.step) {
    case "IGN":
    case "SD_IGN":
      return pm(e.step, "MODE");
    case "SD_FUEL":
      // Read on the ECAM, between two controls side by side.
      return { ...pm("SD_IGN", "MODE"), done: true };
    case "SD_TCAS":
      return pm("TCAS", "TCAS");
    case "AGENT1":
      return pm("AGENT1", "AGENT1", `${Math.ceil(countdownS(w) ?? 0)} s`, plan.side);
    case "FIRE_OUT": {
      if (w.f.t - (e.agentT ?? 0) < FIRE_WATCH_S) return { ...pm("WATCH", "FIRE", "", plan.side), hand: null };
      const left = countdownS(w) ?? 0;
      return plan.secondAgent && left <= AGENT2_LAST_S ? pm("AGENT2", "AGENT2", `${Math.ceil(left)} s`, plan.side) : null;
    }
    default:
      return null;
  }
}

// What the coach has the pilot flying press, pull or move now.
function dueOf(cue: Cue, w: EfatoWorld): Look | null {
  const live = otherSide(w.plan.side);
  const pf = (key: string, control: Control, act: Act, words: string, side: Side | null = null): Look => ({ key, control, side, hand: "PF", act, words, done: false });
  switch (cue.id) {
    case "ap":
      return pf("AP", "AP", "PRESS", "Press");
    case "accelerate":
      return pf("LEVEL", "LEVEL", "PRESS", LEVEL_WORD[w.plan.aircraft]);
    case "opclb":
      return pf("ALT", "ALT", "PULL", "Pull");
    case "cl":
      return pf("CL", "LEVER", "LEVER", "Back to CL", live);
    case "mct":
      return pf("MCT", "LEVER", "LEVER", w.f.s.thrustCmd > P.leverMct + 0.02 ? "Back to MCT" : "Up to MCT", live);
    default:
      return null;
  }
}

// It has been moved: the levers by the pilot flying, the rest by either.
function isDone(l: Look, w: EfatoWorld): boolean {
  const { ecam: e } = w;
  const wrong = w.doomed?.how === "WRONG_ENGINE";
  switch (l.key) {
    case "GEAR":
      return !w.gearDown;
    case "FLAPS_1":
      return w.flapsLever <= 1;
    case "FLAPS_0":
      return w.flapsLever === 0;
    case "IGN":
    case "SD_IGN":
      return e.done.includes(l.key);
    case "TCAS":
      return e.done.includes("SD_TCAS");
    case "IDLE":
      return e.leverT !== null;
    case "MASTER":
      return e.masterT !== null || wrong;
    case "FIRE":
      return e.fireT !== null || wrong;
    case "AGENT1":
      return e.agentT !== null;
    case "AGENT2":
      return e.done.includes("AGENT2");
    case "AP":
      return apOn(w);
    case "LEVEL":
      return w.levelled;
    case "ALT":
      return w.climbing;
    case "CL":
      return w.f.s.flexFrac === 0;
    case "MCT":
      return w.marks.mct !== null && !w.lvrMct;
    default:
      return false;
  }
}

const same = (a: Look, b: Look) =>
  a.key === b.key && a.side === b.side && a.hand === b.hand && a.act === b.act && a.words === b.words && a.done === b.done;

export function lookStep(s: LookState, w: EfatoWorld, cue: Cue | null, realS: number): LookState {
  const set = setOf(w);
  const fresh = (["AP", "LEVEL", "ALT"] as const).find((k) => set[k] && !s.set[k]);
  const kept: LookState = fresh || set.AP !== s.set.AP ? { ...s, set } : s;
  const to = (look: Look, doneS = 0): LookState => ({ look, wide: apOn(w) && look.key !== "AP", doneS, goneS: 0, set });
  // The pilot flying has just done it, with nothing in view: shown at once.
  const deed = (key: "AP" | "LEVEL" | "ALT"): Look => ({ key, control: key, side: null, hand: "PF", act: null, words: "", done: true });

  const cur = s.look;
  if (w.ended) return cur ? { ...kept, look: null } : kept;
  if (cur && !cur.done && isDone(cur, w)) {
    return { ...kept, look: { ...cur, act: null, words: "", done: true }, doneS: 0, goneS: 0 };
  }
  const now = lookNow(w, cue);
  if (cur?.done && s.doneS < (now && !now.done && now.key !== cur.key ? NEXT_S : HOLD_S)) return { ...kept, doneS: s.doneS + realS };
  if (fresh && (!now || now.hand === "PF")) return to(deed(fresh), -THERE_S);
  if (now) {
    if (!cur || now.key !== cur.key || (cur.done && !now.done)) return to(now, now.done ? HOLD_S : 0);
    return same(cur, now) && s.goneS === 0 ? kept : { ...kept, look: same(cur, now) ? cur : now, goneS: 0 };
  }
  if (!cur) return kept;
  if (cur.done || s.goneS >= GONE_S) return { ...kept, look: null, goneS: 0 };
  return { ...kept, goneS: s.goneS + realS };
}

// The order the pilot flying's own touch on the control gives: the levers
// say their own (TwinLevers.tsx).
export function tapOf(l: Look): Tap | null {
  if (l.done || l.act === null || l.act === "LEVER") return null;
  return l.control === "AP" ? "AP" : l.control === "LEVEL" ? "LEVEL_OFF" : l.control === "ALT" ? "OP_CLB" : null;
}
