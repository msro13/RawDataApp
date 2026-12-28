// The engine failure after take-off as a game: the flight (flight.ts), the
// pilot monitoring who calls, moves what is ordered and works the ECAM line
// by line, the orders the pilot flying gives and when, and the figures the
// debrief judges (score.ts). Stepped 60 times a second by the screen, and by
// the tests, which script the pilot flying. Pure.
import { DETENT } from "../aircraft/engines";
import { NO_ATTENTION, type FwcSounds } from "../aircraft/fwc";
import { AF_CONTROLS } from "../autoflight/autoflight";
import type { Command } from "../content/schema";
import { M_TO_FT, MS_TO_FPM } from "../units";
import {
  flightInit,
  flightStep,
  P,
  readings,
  RUNWAY_HALF_WIDTH_M,
  runwayLeftM,
  thrustS,
  type EfatoPlan,
  type Flight,
  type Readings,
} from "./flight";
import { BETA_CENTRED_DEG, handlingInit, observe, stable, trimmed } from "./handling";
import { clearanceError, PRESET_S, turned, type Presets, type Selection } from "./fcu";
import { PF_CALLS, PM_CALLS, type CrewCall, type PfCall, type PmCall } from "./calls";
import {
  AGENT1_AFTER_S,
  AGENT2_AFTER_S,
  engineNo,
  otherSide,
  RELIGHT_S,
  TAKEOFF,
  TECHNIQUE,
  type EcamStep,
  type Side,
} from "./technique";

// What the pilot flying orders, at any time; what the pilot monitoring asks.
export const ORDERS = [
  "GEAR_UP",
  "AP",
  "VERIFY",
  "ATHR",
  "MAYDAY",
  "ECAM",
  "STOP_ECAM",
  "LEVEL_OFF",
  "FLAPS_1",
  "FLAPS_0",
  "OP_CLB",
  "CONTINUE_ECAM",
  "AFTER_TO",
] as const;
export type Order = (typeof ORDERS)[number];
// Orders that only make sense with an engine out.
const AFTER_FAILURE: readonly Tap[] = ["MAYDAY", "ECAM", "LEVEL_OFF", "FLAPS_1", "FLAPS_0", "OP_CLB"];
export type Answer = "LEVER_1" | "LEVER_2" | "DAMAGE" | "NO_DAMAGE" | "CONFIRM" | "NEGATIVE" | "CLEAR_ENG" | "REMOVE_STATUS";
export type Tap = Order | Answer;

// The pilot flying's hands and feet this step.
export type Hands = {
  stickX: number;
  stickY: number;
  lever: number;
  pedals: number | null; // null: feet off, the rudder is the trim's
  trim: -1 | 0 | 1;
  trimReset?: boolean;
  releasing?: boolean;
};

// What is said in the cockpit; "A/C" the aircraft's own voice. The two
// pilots' words are calls.ts's, heard too.
export type Line = { id: number; t: number; who: "PM" | "PF" | "ATC" | "A/C"; text: string; call?: CrewCall };
const LINES_KEPT = 12;

export type EcamRun = {
  title: boolean; // the pilot monitoring has read it out
  on: boolean; // ordered, and not stopped
  step: EcamStep | null; // the line being worked
  since: number; // when it began
  hand: Side | null; // the engine the pilot monitoring's hand is on, for a confirmation
  asked: boolean; // waiting for the pilot flying's answer
  done: readonly EcamStep[];
  damage: boolean | null; // the crew's judgement
  leverT: number | null; // the failed engine's lever at idle
  masterT: number | null; // its master off
  fireT: number | null; // its FIRE pushbutton pushed
  agentT: number | null; // the first agent discharged
  fireOut: boolean;
  secured: Moment | null;
  status: number | null; // the STATUS page, since
};

export type Moment = { t: number; ft: number; kt: number };
export type Marks = {
  fail: Moment | null;
  alertT: number | null;
  liftoff: Moment | null;
  groundOffM: number; // the most off the centreline on the runway, after the failure
  groundAsym: boolean; // the failure had the aircraft yawing on the runway
  rotateKt: number | null; // the nose coming up
  rotateT: number | null;
  rotateDegS: number | null; // from 1° to 8°
  pitchPeak: number; // in the first 6 s airborne
  positiveT: number | null;
  gear: Moment | null;
  gearEarly: number; // ordered before a positive climb
  betaS: number; // flown by hand with the yaw to hold, s
  betaOkS: number; // of it with the index centred
  minOverV2Kt: number; // the lowest speed over V2 in the climb-out
  trackOffDeg: number; // the most off the runway track
  bankDeg: number; // the steepest
  ap: Moment | null; // the first engagement
  apLost: number; // disconnected by the feet or the stick
  apS: number; // airborne after the failure with the AP on, s
  handS: number; // and flown by hand
  mayday: Moment | null;
  ecamFromT: number | null; // 400 ft reached with the title read out
  ecam: Moment | null;
  ecamEarly: number; // ordered below 400 ft
  wrongLever: number;
  wrongCall: number; // NEGATIVE to the right engine
  caught: number; // the pilot monitoring's wrong hand, stopped
  damageRight: boolean | null;
  stop: Moment | null;
  level: (Moment & { secured: boolean }) | null;
  flaps1: Moment | null;
  flaps0: Moment | null;
  flapsEarly: number;
  flapsLateKt: number; // the most over the next retraction speed before it was ordered
  climb: (Moment & { offKt: number }) | null; // OP CLB, and the speed over green dot
  greenDotT: number | null; // reached
  mct: Moment | null;
  resume: Moment | null; // CONTINUE ECAM
  afterTo: Moment | null;
};

const MARKS: Marks = {
  fail: null,
  alertT: null,
  liftoff: null,
  groundOffM: 0,
  groundAsym: false,
  rotateKt: null,
  rotateT: null,
  rotateDegS: null,
  pitchPeak: 0,
  positiveT: null,
  gear: null,
  gearEarly: 0,
  betaS: 0,
  betaOkS: 0,
  minOverV2Kt: Infinity,
  trackOffDeg: 0,
  bankDeg: 0,
  ap: null,
  apLost: 0,
  apS: 0,
  handS: 0,
  mayday: null,
  ecamFromT: null,
  ecam: null,
  ecamEarly: 0,
  wrongLever: 0,
  wrongCall: 0,
  caught: 0,
  damageRight: null,
  stop: null,
  level: null,
  flaps1: null,
  flaps0: null,
  flapsEarly: 0,
  flapsLateKt: 0,
  climb: null,
  greenDotT: null,
  mct: null,
  resume: null,
  afterTo: null,
};

// The flight as the debrief draws it, a sample a second.
export type Sample = { t: number; ft: number; kt: number };

// What comes a moment later: the FMA read out and its answer, the status
// page's review, the end.
export type Soon = { at: number } & ({ pf: PfCall } | { pm: PmCall } | { then: "REMOVE" | "END" });

export type EndedHow = "DONE" | "CRASH" | "EXCURSION" | "OVERRUN" | "REJECTED" | "WRONG_ENGINE" | "TEN_MINUTES";
export type Ended = { how: EndedHow; t: number };

export type EfatoWorld = {
  plan: EfatoPlan;
  handling: ReturnType<typeof handlingInit>;
  presets: Presets;
  notice: { text: string; until: number } | null;
  f: Flight;
  r: Readings; // the flight's, now
  flapsLever: number;
  gearDown: boolean;
  lines: readonly Line[];
  nextLine: number;
  // The pilot monitoring's hands: ordered, done a moment later.
  hands: readonly { do: "GEAR_UP" | "FLAPS_1" | "FLAPS_0"; at: number }[];
  soon: readonly Soon[]; // and what is said, or comes, a moment later
  called: Readonly<Record<string, number>>; // what was called, and when last
  // MASTER WARN (a fire) or MASTER CAUT, until the pilot monitoring cancels it.
  master: "WARN" | "CAUT" | null;
  cavalryUntil: number; // the AP's disconnection
  levelled: boolean;
  climbing: boolean; // OP CLB at green dot
  lvrMct: boolean; // LVR MCT flashing
  pedalHeldS: number; // pushed against the AP
  rejectS: number;
  ecam: EcamRun;
  marks: Marks;
  trace: readonly Sample[];
  doomed: { how: EndedHow; at: number } | null; // lost, shown a moment before the end
  ended: Ended | null;
};

const ECAM_INIT: EcamRun = {
  title: false,
  on: false,
  step: null,
  since: 0,
  hand: null,
  asked: false,
  done: [],
  damage: null,
  leverT: null,
  masterT: null,
  fireT: null,
  agentT: null,
  fireOut: false,
  secured: null,
  status: null,
};

export function efatoInit(plan: EfatoPlan): EfatoWorld {
  const f = flightInit();
  return {
    plan,
    handling: handlingInit(),
    presets: {},
    notice: null,
    f,
    r: readings(f),
    flapsLever: 2,
    gearDown: true,
    lines: [],
    nextLine: 0,
    hands: [],
    soon: [],
    called: {},
    master: null,
    cavalryUntil: 0,
    levelled: false,
    climbing: false,
    lvrMct: false,
    pedalHeldS: 0,
    rejectS: 0,
    ecam: ECAM_INIT,
    marks: MARKS,
    trace: [],
    doomed: null,
    ended: null,
  };
}

// The pilot monitoring's pace, s (estimates).
const READ_S: Partial<Record<EcamStep, number>> = { IGN: 2.2, SD_IGN: 4.6, SD_FUEL: 2.4, SD_TCAS: 3 }; // reads a line and does it
const FMA_S = 1.2; // a mode changes, and the pilot flying reads it
const CHECKED_S = 0.9; // the answer to what was read
// The longer read-outs, as long as they take to say: the answer waits.
const READ_OUT_S: Partial<Record<PfCall, number>> = { PF_CLEARANCE: 2.7, PF_CLEARANCE_HDG: 2.3, PF_MCT: 2.8 };
const REVIEW_S = 6; // the checklist said, on to the status page
const TITLE_AFTER_CALL_S = 1.2; // the title waits for ROTATE to be said
const TITLE_AFTER_S = 2.5; // cancels the warning and reads the title
const ALERT_AFTER_S: Record<EfatoPlan["kind"], number> = { FLAMEOUT: 1.6, DAMAGE: 0.8, FIRE: 0 };
const HANDS_S = 1;
const LEVER_SAID_S = 2.3; // the lever's two confirmations, before the next question
const RWY_TRK_AFTER_S = 2.4; // the gear ordered and answered, then the FMA
const FIRE_OUT_S = 4;
const REPEAT_S = 8; // asks again
const DEVIATION_S = 7; // between two calls of the same deviation
export { BETA_CENTRED_DEG };
const RUDDER_AP_OFF = 0.33; // the pedals 10° off the trim take the AP off
const YAWING = 0.12; // there is an index to centre above this much rudder

const feet = (v: number) => `${v.toLocaleString("en-US")} ft`;
const both = (w: EfatoWorld): EfatoWorld => ({
  ...w,
  handling: { ...w.handling },
  marks: { ...w.marks },
  ecam: { ...w.ecam },
  called: { ...w.called },
});

export const apOn = (w: EfatoWorld) => w.f.af.af.ap1 || w.f.af.af.ap2;
export const airborne = (w: EfatoWorld) => !w.f.s.onGround;
export const failedNo = (w: EfatoWorld) => engineNo(w.plan.side);
// Between the failure and the first moment the yaw is there to hold.
export const yawing = (w: EfatoWorld) => Math.abs(w.f.need) > YAWING;

// The PFD's sideslip index turned blue, the β target: slats and flaps out,
// one engine above 80% N1 and the two more than 35% apart (general A320
// knowledge; the 80% is in FCOM PRO-SUP-27-30 too). It goes back to yellow
// once clean (FCOM PRO-ABN-10).
export const betaTarget = (w: EfatoWorld) =>
  airborne(w) && w.f.dead !== null && w.flapsLever > 0 && w.f.s.n1 > 0.8 && w.f.s.n1 - w.f.dead.n1 > 0.35;

export type TickOut = { world: EfatoWorld; sounds: FwcSounds };

export function efatoTick(w0: EfatoWorld, h: Hands, taps: readonly Tap[], dt: number, selections: readonly Selection[] = []): TickOut {
  if (w0.ended) return { world: w0, sounds: NO_ATTENTION };
  const w = both(w0);
  const m = w.marks;
  const e = w.ecam;
  const sounds: FwcSounds = { ...NO_ATTENTION };
  const commands: Command[] = [];
  const notice = (text: string) => {
    w.notice = { text, until: w.f.t + 3 };
  };
  const a = w.handling;
  let requestedAp = false;
  const no = failedNo(w);
  const tech = TECHNIQUE[w.plan.aircraft];
  const say = (who: Line["who"], text: string, call?: CrewCall) => {
    w.lines = [...w.lines, { id: w.nextLine, t: w.f.t, who, text, ...(call ? { call } : {}) }].slice(-LINES_KEPT);
    w.nextLine += 1;
  };
  const pm = (call: PmCall) => say("PM", PM_CALLS[call], call);
  const pf = (call: PfCall) => say("PF", PF_CALLS[call], call);
  const later = (...what: Soon[]) => {
    w.soon = [...w.soon, ...what];
  };
  // The pilot monitoring's CHECKED to what the pilot flying reads on the
  // FMA, `inS` from now (A320 FCOM PRO-NOR-SOP-90, A350 FCOM PRO-NOR-SCO):
  // one for modes read together.
  const isChecked = (x: Soon) => "pm" in x && x.pm === "CHECKED";
  const checked = (inS = 0) => {
    w.soon = w.soon.filter((x) => !isChecked(x));
    later({ at: w.f.t + inS + CHECKED_S, pm: "CHECKED" });
  };
  // Read out by the pilot flying, and answered.
  const read = (call: PfCall) => {
    pf(call);
    checked(Math.max(0, (READ_OUT_S[call] ?? 0) - CHECKED_S));
  };
  // Said once; or again after `every` seconds.
  const call = (key: string, what: PmCall, every = Infinity) => {
    const last = w.called[key];
    if (last !== undefined && w.f.t - last < every) return false;
    (w.called as Record<string, number>)[key] = w.f.t;
    pm(what);
    return true;
  };
  const now = (): Moment => ({ t: w.f.t, ft: w.r.heightFt, kt: w.r.casKt });

  // --- The orders ---
  const win = w.f.af.af.fcu;
  // The AP's heading and altitude; the speed by hand too, once airborne (28
  // Dec 2026, the user: "display a knob. So that the pilot flying can pull
  // speed or manage speed").
  const selected = selections.filter((x) => (x.fcu === "SPD" ? airborne(w) : apOn(w)));
  if (selected.length) {
    const { t } = w.f;
    const preset = (key: "SPD" | "HDG") => {
      const p = w.presets[key];
      return p && p.until > t ? p.value : undefined;
    };
    const values = {
      SPD: preset("SPD") ?? (win.speedManaged ? Math.round(speedTargetKt(w)) : win.speedKt),
      HDG: preset("HDG") ?? win.headingDeg,
      ALT: win.altitudeFt,
    };
    for (const sel of selected) {
      const { fcu, action } = sel;
      if (action === "turn") {
        values[fcu] = turned(fcu, values[fcu], sel.clicks);
        if ((fcu === "SPD" && win.speedManaged) || (fcu === "HDG" && w.f.af.af.lateral === "RWY TRK")) {
          w.presets = { ...w.presets, [fcu]: { value: values[fcu], until: t + PRESET_S } };
        } else {
          if (fcu !== "SPD") a.verified = false;
          commands.push({ fcu, action: "set", value: values[fcu] });
        }
      } else if (fcu === "ALT") {
        if (action === "pull") order("OP_CLB");
        else notice("ALT push needs NAV. Use the level-off control.");
      } else if (fcu === "HDG" && action === "push") {
        notice("No NAV route loaded. Pull for selected heading.");
      } else if (fcu === "SPD") {
        // Pulled to select, pushed to manage; nothing where it is already so.
        if (win.speedManaged === (action === "push")) continue;
        commands.push({ fcu, action, value: values[fcu] });
        w.presets = { ...w.presets, [fcu]: undefined };
        read(action === "pull" ? "PF_PULL_SPEED" : "PF_MANAGE_SPEED");
      } else {
        a.verified = false;
        commands.push({ fcu, action, value: values[fcu] });
        w.presets = { ...w.presets, [fcu]: undefined };
      }
    }
  }
  for (const tap of taps) order(tap);

  function order(tap: Tap) {
    const { t } = w.f;
    const r = w.r;
    // What was just read is answered before the next order; not what is
    // still to be read.
    const owed = (x: Soon) => isChecked(x) && !w.soon.some((y) => "pf" in y && y.at < x.at);
    if (w.soon.some(owed)) {
      w.soon = w.soon.filter((x) => !owed(x));
      pm("CHECKED");
    }
    if (!m.fail && AFTER_FAILURE.includes(tap)) {
      pm("BOTH_RUNNING");
      return;
    }
    switch (tap) {
      case "GEAR_UP":
        if (!w.gearDown || w.hands.some((x) => x.do === "GEAR_UP")) return;
        pf("PF_GEAR_UP");
        if (m.positiveT === null) {
          m.gearEarly += 1;
          pm("NO_CLIMB");
          return;
        }
        m.gear = m.gear ?? now();
        w.hands = [...w.hands, { do: "GEAR_UP", at: t + HANDS_S }];
        return;
      case "ATHR":
        if (airborne(w) && w.f.af.af.athr === "OFF") commands.push({ press: AF_CONTROLS.ATHR });
        return;
      case "VERIFY": {
        if (!apOn(w)) return;
        const error = clearanceError(w);
        if (error || selected.length) {
          a.failedCheck = true;
          notice(error ?? "Check the new indications");
        } else {
          a.verified = true;
          w.notice = null;
          read(w.f.af.af.lateral === "RWY TRK" ? "PF_CLEARANCE" : "PF_CLEARANCE_HDG");
        }
        return;
      }
      case "AP": {
        if (apOn(w)) {
          commands.push({ press: AF_CONTROLS.AP_DISC });
          read("PF_AP_OFF");
          w.cavalryUntil = t + 1.5;
          sounds.cavalry = "SHORT";
          return;
        }
        if (!airborne(w) || r.raFt < TAKEOFF.apMinFt) {
          pm("AP_MIN");
          return;
        }
        commands.push({ press: AF_CONTROLS.AP1 });
        requestedAp = true;
        return;
      }
      case "MAYDAY":
        if (m.mayday) return;
        m.mayday = now();
        pf(w.plan.kind === "FIRE" ? "PF_MAYDAY_FIRE" : "PF_MAYDAY_FAILURE");
        w.called = { ...w.called, atc: t };
        return;
      case "ECAM":
        if (e.on || m.ecam || e.done.length > 0) return;
        pf("PF_ECAM");
        if (m.alertT === null) {
          pm("ECAM_EMPTY");
          return;
        }
        if (!airborne(w) || r.heightFt < TAKEOFF.ecamMinFt) {
          m.ecamEarly += 1;
          pm("BELOW_ECAM");
          return;
        }
        if (!e.title || !stable(w)) {
          a.unstableEcam = true;
          notice(!e.title ? "Wait for the PM to confirm the failure" : "Stabilize the flight path first");
          return;
        }
        m.ecam = now();
        e.on = true;
        e.step = w.plan.kind === "FIRE" ? "LEVER" : "IGN";
        begin(e.step);
        return;
      case "STOP_ECAM":
        if (!e.on) return;
        pf("PF_STOP_ECAM");
        // The PF may interrupt any procedure to fly (Efato p.5).
        if (e.secured) m.stop ??= now();
        e.on = false;
        return;
      case "CONTINUE_ECAM":
        if (e.on || !m.ecam || e.status !== null) return;
        pf("PF_CONTINUE_ECAM");
        if (!e.secured) {
          if (!stable(w)) {
            a.unstableEcam = true;
            notice("Stabilize the flight path first");
            return;
          }
          e.on = true;
          if (e.step && e.asked) {
            const q = questionOf(w);
            if (q) pm(q.call);
            e.since = t;
          }
          return;
        }
        if (!w.climbing || !m.mct || w.lvrMct || w.f.af.af.athr !== "ACTIVE") {
          notice("Clean up and establish the MCT climb first");
          return;
        }
        m.resume ??= now();
        e.on = true;
        if (e.step === null) begin("SD_IGN");
        else if (e.asked) {
          e.since = t;
          const q = questionOf(w);
          if (q) pm(q.call);
        }
        return;
      case "LEVEL_OFF":
        if (w.levelled) return;
        if (!airborne(w) || r.heightFt < TAKEOFF.eoAccFt || !e.secured || e.on) {
          a.earlyLevel = true;
          if (!e.secured) pm("NOT_SECURED");
          notice(!e.secured ? "Secure the engine first" : e.on ? "Stop ECAM for acceleration" : `Climb to ${feet(TAKEOFF.eoAccFt)}`);
          return;
        }
        if (tech.levelOff.order) pf(tech.levelOff.order);
        m.level = { ...now(), secured: e.secured !== null };
        w.levelled = true;
        if (w.plan.aircraft === "A320") commands.push({ fcu: "VS", action: "push" });
        later({ at: t + FMA_S, pf: tech.levelOff.fma });
        checked(FMA_S);
        return;
      case "FLAPS_1":
      case "FLAPS_0": {
        const one = tap === "FLAPS_1";
        if (w.flapsLever !== (one ? 2 : 1) || w.hands.some((x) => x.do === tap)) return;
        const min = one ? r.fKt : r.sKt;
        pf(one ? "PF_FLAPS_1" : "PF_FLAPS_0");
        if (!airborne(w) || !w.levelled || r.casKt < min) {
          m.flapsEarly += 1;
          pm(one ? "BELOW_F" : "BELOW_S");
          return;
        }
        m.flapsLateKt = Math.max(m.flapsLateKt, r.casKt - min);
        if (one) m.flaps1 = now();
        else m.flaps0 = now();
        pm("SPEED_CHECKED");
        w.hands = [...w.hands, { do: tap, at: t + HANDS_S }];
        return;
      }
      case "OP_CLB":
        if (w.climbing) return;
        if (!w.levelled || w.flapsLever !== 0 || r.casKt < r.greenDotKt - 1) {
          pm(w.flapsLever !== 0 ? "FLAPS_FIRST" : "BELOW_GD");
          return;
        }
        if (win.altitudeFt <= -w.f.s.z * M_TO_FT + 50 || win.altitudeFt !== TAKEOFF.clearedFt || !win.speedManaged) {
          notice("Check cleared altitude and managed speed");
          return;
        }
        m.climb = { ...now(), offKt: r.casKt - r.greenDotKt };
        w.climbing = true;
        commands.push({ fcu: "ALT", action: "pull" });
        later({ at: t + FMA_S, pf: "PF_OP_CLB" });
        checked(FMA_S);
        return;
      case "AFTER_TO":
        if (m.afterTo) return;
        pf("PF_AFTER_TO");
        if (e.status === null || !w.climbing) {
          pm("AFTER_STATUS");
          return;
        }
        if (w.gearDown || w.f.s.gearPos > 0 || w.flapsLever !== 0 || w.f.s.confPos > 0) {
          notice("Check landing gear and flaps");
          return;
        }
        m.afterTo = now();
        // Item by item, each as the one before has been said.
        later({ at: t + 1.8, pm: "CHECK_GEAR" }, { at: t + 2.8, pf: "PF_UP" }, { at: t + 3.5, pm: "CHECK_FLAPS" });
        later({ at: t + 4.4, pf: "PF_ZERO" }, { at: t + 5.2, pm: "DOWN_LINE" });
        if (e.damage === false) later({ at: t + 6.4, pm: "CONSIDER_RELIGHT" });
        later({ at: t + REVIEW_S + 2.5, then: "REMOVE" });
        return;
      default:
        answer(tap);
    }
  }

  // The answer to what the pilot monitoring asks.
  function answer(a: Answer) {
    if (!e.on || !e.asked) return;
    if (e.step === "LEVER" && (a === "LEVER_1" || a === "LEVER_2")) {
      const pulled = a === "LEVER_1" ? 1 : 2;
      pf(`PF_LEVER_${pulled}`);
      if (pulled !== no) {
        m.wrongLever += 1;
        pm(`NEGATIVE_${no}`);
        return;
      }
      e.leverT = w.f.t;
      pm("CONFIRM");
      finish("LEVER");
    } else if (e.step === "DAMAGE" && (a === "DAMAGE" || a === "NO_DAMAGE")) {
      e.damage = a === "DAMAGE";
      m.damageRight = e.damage === (w.plan.kind === "DAMAGE");
      pf(e.damage ? "PF_DAMAGE" : "PF_NO_DAMAGE");
      finish("DAMAGE");
    } else if (e.step === "CLEAR" && a === "CLEAR_ENG") {
      pf("PF_CLEAR_ENG");
      finish("CLEAR");
    } else if (e.step === "REMOVE" && a === "REMOVE_STATUS") {
      pf("PF_REMOVE_STATUS");
      finish("REMOVE");
    } else if ((e.step === "MASTER" || e.step === "FIRE_PB") && (a === "CONFIRM" || a === "NEGATIVE")) {
      const right = e.hand === w.plan.side;
      pf(a === "CONFIRM" ? "PF_CONFIRM" : "PF_NEGATIVE");
      if (a === "NEGATIVE") {
        if (right) {
          m.wrongCall += 1;
          pm(`FAILED_${no}`);
        } else {
          m.caught += 1;
          e.hand = w.plan.side;
          pm("CORRECTION");
        }
        pm(guard(e.step, w.plan.side));
        e.since = w.f.t;
      } else if (right) {
        pm(e.step === "MASTER" ? "OFF" : "PUSHED");
        if (e.step === "FIRE_PB") e.fireT = w.f.t;
        else e.masterT = w.f.t;
        finish(e.step);
      } else {
        // The good engine shut down: there is no more thrust to fly on.
        pm(e.step === "MASTER" ? "OFF" : "PUSHED");
        w.doomed = w.doomed ?? { how: "WRONG_ENGINE", at: w.f.t + 4 };
        e.asked = false;
      }
    }
  }

  // --- The ECAM, a line at a time ---
  function begin(step: EcamStep) {
    const { t } = w.f;
    e.step = step;
    e.since = t;
    e.asked = false;
    e.hand = null;
    switch (step) {
      case "IGN":
        pm("IGN");
        break;
      case "LEVER":
        e.asked = true;
        pm(`LEVER_${no}`);
        break;
      case "DAMAGE":
        // Give the lever confirmation its own voice slot before offering
        // answers. A fast tap must not erase the damage question.
        break;
      case "RELIGHT":
        pm("RELIGHT");
        break;
      case "MASTER":
      case "FIRE_PB":
        e.asked = true;
        e.hand = w.plan.slip === step && m.caught === 0 ? otherSide(w.plan.side) : w.plan.side;
        pm(guard(step, e.hand));
        break;
      case "AGENT1":
        pm("AGENT1_WAIT");
        break;
      case "FIRE_OUT":
        break;
      case "SD_IGN":
        pm(`SHUT_DOWN_${no}`);
        pm("IGN");
        break;
      case "SD_FUEL":
        pm("FUEL");
        break;
      case "SD_TCAS":
        pm("TCAS");
        break;
      case "CLEAR":
        e.asked = true;
        pm("CLEAR_ENG");
        break;
      case "REMOVE":
        e.on = true;
        e.asked = true;
        pm("REMOVE_STATUS");
        break;
      case "STATUS":
        e.status = t;
        e.on = false;
        pm("STATUS");
        break;
    }
  }

  function finish(step: EcamStep) {
    e.done = [...e.done, step];
    const secure = () => {
      e.secured = e.secured ?? { t: w.f.t, ft: w.r.heightFt, kt: w.r.casKt };
      e.step = null;
      e.asked = false;
      e.since = w.f.t;
    };
    const fire = w.plan.kind === "FIRE";
    switch (step) {
      case "IGN":
        return begin("LEVER");
      case "LEVER":
        return begin(fire ? "MASTER" : "DAMAGE");
      case "DAMAGE":
        // A350 tutorial pp.5,9: defer relight consideration to STATUS.
        return begin(e.damage || w.plan.aircraft === "A350" ? "MASTER" : "RELIGHT");
      case "RELIGHT":
        return begin("MASTER");
      case "MASTER":
        return fire || e.damage ? begin("FIRE_PB") : secure();
      case "FIRE_PB":
        return begin("AGENT1");
      case "AGENT1":
        e.agentT = w.f.t;
        return fire ? begin("FIRE_OUT") : secure();
      case "FIRE_OUT":
      case "AGENT2":
        return secure();
      case "SD_IGN":
        return begin("SD_FUEL");
      case "SD_FUEL":
        return begin("SD_TCAS");
      case "SD_TCAS":
        return begin("CLEAR");
      case "CLEAR":
        return begin("STATUS");
      case "STATUS":
        return;
      case "REMOVE":
        // The ECAM is finished with, and so is the exercise.
        e.on = false;
        e.asked = false;
        later({ at: w.f.t + CHECKED_S, pm: "ECAM_DONE" }, { at: w.f.t + CHECKED_S + 3, then: "END" });
        return;
    }
  }

  function ecamStep() {
    if (!e.on) return;
    const { t } = w.f;
    const held = t - e.since;
    // Wait for STOP ECAM. Only CONTINUE after the MCT climb opens SD.
    if (e.step === null) return;
    if (e.asked) {
      if (held > REPEAT_S) {
        e.since = t;
        const q = questionOf(w);
        if (q) pm(q.call);
      }
      return;
    }
    switch (e.step) {
      case "DAMAGE":
        if (held >= LEVER_SAID_S) {
          e.since = t;
          e.asked = true;
          pm("ANY_DAMAGE");
        }
        return;
      case "IGN":
      case "SD_IGN":
      case "SD_FUEL":
      case "SD_TCAS":
        if (held > (READ_S[e.step] ?? 0)) finish(e.step);
        return;
      case "RELIGHT":
        if (t - (e.leverT ?? t) >= RELIGHT_S) {
          pm("NO_RELIGHT");
          finish("RELIGHT");
        }
        return;
      case "AGENT1":
        if (t - (e.fireT ?? t) >= AGENT1_AFTER_S) {
          pm("AGENT1");
          finish("AGENT1");
        }
        return;
      case "FIRE_OUT": {
        const since = t - (e.agentT ?? t);
        if (!w.plan.secondAgent && since >= FIRE_OUT_S) {
          e.fireOut = true;
          pm("FIRE_OUT");
          finish("FIRE_OUT");
        } else if (since >= AGENT2_AFTER_S) {
          e.fireOut = true;
          pm("AGENT2");
          e.done = [...e.done, "FIRE_OUT"];
          finish("AGENT2");
        }
        return;
      }
    }
  }

  // --- The flight ---
  const cuts = {
    lever: e.leverT !== null,
    master: e.done.includes("MASTER"),
    wrongMaster: w.doomed?.how === "WRONG_ENGINE",
  };
  const apBefore = apOn(w);
  let f = w.f;
  if (w.climbing && f.af.af.phase !== "GO AROUND") {
    // Green dot is the managed speed once the climb is resumed with an
    // engine out: the autoflight's go-around phase holds it.
    f = { ...f, af: { ...f.af, af: { ...f.af.af, phase: "GO AROUND" } } };
  }
  // The feet hard against the AP's rudder take it off.
  const pushing = apBefore && h.pedals !== null && Math.abs(h.pedals - f.trim) > RUDDER_AP_OFF;
  w.pedalHeldS = pushing ? w.pedalHeldS + dt : 0;
  if (w.pedalHeldS > 0.5) commands.push({ press: AF_CONTROLS.AP_DISC });
  const was = f;
  f = flightStep(
    f,
    w.plan,
    {
      ...h,
      flapsLever: w.flapsLever,
      gearDown: w.gearDown,
      openClimb: w.climbing,
      levelFt: w.levelled && !w.climbing && m.level ? m.level.ft : undefined,
    },
    commands,
    cuts,
    dt
  );
  w.f = f;
  w.r = readings(f);
  const { t } = f;
  const r = w.r;
  const vsFpm = f.s.vTAS * Math.sin(f.s.gamma) * MS_TO_FPM;

  // The AP: engaged, or taken off by the stick or the feet.
  const ap = apOn(w);
  if (ap && !apBefore) {
    m.ap ??= now();
    read("PF_AP_ON");
    if (!trimmed(w0) || !stable(w0)) {
      a.apUnsafe = true;
      a.first ??= "AP engaged before the flight path and rudder were settled.";
      notice("AP engaged before stable, feet-off trim");
    }
  } else if (apBefore && !ap && w.cavalryUntil <= t) {
    w.soon = w.soon.filter((x) => !isChecked(x));
    m.apLost += 1;
    w.cavalryUntil = t + 1.5;
    sounds.cavalry = "SHORT";
    pm("AP_OFF");
  }

  if (taps.includes("ATHR") && was.af.af.athr === "OFF" && f.af.af.athr !== "OFF") {
    read("PF_ATHR");
  }
  if (requestedAp && !ap) {
    a.apRefused = true;
    notice("AP did not engage. Check controls and FMA.");
  }
  if (apBefore && !ap) {
    a.verified = false;
    w.presets = {};
  }
  if (
    ap &&
    selected.some((x) => x.fcu === "HDG" && x.action !== "turn") &&
    f.af.af.lateral !== was.af.af.lateral
  ) {
    read("PF_HDG");
  }
  // The take-off's lateral mode, read once the gear is on its way up.
  if (m.gear && t - m.gear.t >= RWY_TRK_AFTER_S && f.af.af.lateral === "RWY TRK" && w.called.rwyTrk === undefined) {
    w.called = { ...w.called, rwyTrk: t };
    read("PF_RWY_TRK");
  }
  // --- The pilot monitoring's hands ---
  const due = w.hands.filter((x) => x.at <= t);
  if (due.length > 0) w.hands = w.hands.filter((x) => x.at > t);
  for (const { do: what } of due) {
    if (what === "GEAR_UP") {
      w.gearDown = false;
      pm("GEAR_UP");
    } else if (what === "FLAPS_1") {
      w.flapsLever = 1;
      pm("FLAPS_1");
    } else {
      w.flapsLever = 0;
      pm("FLAPS_0");
    }
  }
  const come = w.soon.filter((x) => x.at <= t);
  if (come.length > 0) w.soon = w.soon.filter((x) => x.at > t);
  for (const what of come) {
    if ("pf" in what) pf(what.pf);
    else if ("pm" in what) pm(what.pm);
    else if (what.then === "REMOVE") begin("REMOVE");
    else w.ended = { how: "DONE", t };
  }

  // --- The calls on the runway ---
  if (r.casKt < 80 && t > 0.8) call("thrust", "THRUST_SET");
  if (r.casKt >= 100 && call("100", "KNOTS_100")) pf("PF_CHECKED");
  // The A350's own voice calls V1.
  if (r.casKt >= TAKEOFF.v1Kt && w.called.v1 === undefined) {
    if (tech.autoV1) {
      w.called = { ...w.called, v1: t };
      say("A/C", PM_CALLS.V1);
    } else call("v1", "V1");
  }
  if (r.casKt >= TAKEOFF.vrKt) call("vr", "ROTATE");

  // --- The failure, its warning, and its title read out ---
  if (f.dead && !m.fail) m.fail = now();
  // Give V1 and ROTATE priority. A generic recognition call precedes
  // reading the numbered ECAM title. A fire alone need not lose thrust.
  if (
    m.fail &&
    w.plan.kind !== "FIRE" &&
    w.called.recognition === undefined &&
    t - m.fail.t >= 1 &&
    w.called.v1 !== undefined &&
    (w.called.vr === undefined || t - w.called.vr > TITLE_AFTER_CALL_S)
  )
    call("recognition", "ENGINE_FAILURE");
  if (m.fail && m.alertT === null && t - m.fail.t >= ALERT_AFTER_S[w.plan.kind]) {
    m.alertT = t;
    w.master = w.plan.kind === "FIRE" ? "WARN" : "CAUT";
    if (w.master === "CAUT") sounds.singleChime = true;
  }
  // Between V1 and the rotation, those are said first.
  const calling = f.s.onGround && (w.called.vr === undefined || t - w.called.vr < TITLE_AFTER_CALL_S);
  if (m.alertT !== null && !e.title && t - m.alertT >= TITLE_AFTER_S && !calling) {
    e.title = true;
    w.master = null;
    pm(w.plan.kind === "FIRE" ? `FIRE_${no}` : `FAIL_${no}`);
  }
  sounds.crc = w.master === "WARN";

  // --- Off the ground ---
  if (!f.s.onGround && !m.liftoff) m.liftoff = now();
  if (m.liftoff && m.positiveT === null && t - m.liftoff.t > 1.5 && vsFpm > 250 && r.raFt > 10) {
    m.positiveT = t;
    call("climb", "POSITIVE_CLIMB");
  }
  if (airborne(w) && !(w.levelled && !w.climbing) && r.heightFt >= TAKEOFF.clearedFt - 1000 && call("toGo", "TO_GO")) pf("PF_CHECKED");
  if (w.called.atc !== undefined && t - w.called.atc > 3.5 && w.called.atcSaid === undefined) {
    w.called = { ...w.called, atcSaid: t };
    say("ATC", "MAYDAY acknowledged, standing by");
    later({ at: t + 2, pf: "PF_DEPARTURE" });
  }

  ecamStep();
  observe(w, w0, h, dt);
  measure();
  deviations();
  const lastSample = w.trace[w.trace.length - 1];
  if (!lastSample || t - lastSample.t >= 1) w.trace = [...w.trace, { t, ft: r.heightFt, kt: r.casKt }];

  // The figures the debrief judges.
  function measure() {
    const pitch = r.pitchDeg;
    if (m.rotateT === null && r.casKt > TAKEOFF.v1Kt - 20 && f.s.onGround && pitch > 1) {
      m.rotateT = t;
      m.rotateKt = r.casKt;
    }
    if (m.rotateT !== null && m.rotateDegS === null && pitch >= 8) m.rotateDegS = 7 / Math.max(0.2, t - m.rotateT);
    if (m.liftoff && t - m.liftoff.t < 6) m.pitchPeak = Math.max(m.pitchPeak, pitch);
    if (!m.fail) return;
    const asym = yawing(w);
    if (f.s.onGround) {
      m.groundOffM = Math.max(m.groundOffM, Math.abs(r.crossM));
      if (asym) m.groundAsym = true;
      return;
    }
    const up = t - (m.liftoff?.t ?? t);
    const since = Math.min(up, t - m.fail.t);
    if (e.title && m.ecamFromT === null && r.heightFt >= TAKEOFF.ecamMinFt && stable(w)) m.ecamFromT = t;
    if (ap) m.apS += dt;
    else m.handS += dt;
    // Time to get hold of it first; then the index is to stay centred.
    if (asym && !ap && since > 5) {
      m.betaS += dt;
      if (Math.abs(r.slipDeg) <= BETA_CENTRED_DEG) m.betaOkS += dt;
    }
    if (since > 3 && !w.levelled) m.minOverV2Kt = Math.min(m.minOverV2Kt, r.casKt - TAKEOFF.v2Kt);
    if (since > 2) {
      m.trackOffDeg = Math.max(m.trackOffDeg, Math.abs(r.trackErrDeg));
      m.bankDeg = Math.max(m.bankDeg, Math.abs(r.bankDeg));
    }
    if (w.levelled && w.flapsLever === 2 && !m.flaps1) m.flapsLateKt = Math.max(m.flapsLateKt, r.casKt - r.fKt);
    if (w.levelled && w.flapsLever === 1 && !m.flaps0) m.flapsLateKt = Math.max(m.flapsLateKt, r.casKt - r.sKt);
    if (w.levelled && w.flapsLever === 0 && m.greenDotT === null && r.casKt >= r.greenDotKt - 1) m.greenDotT = t;
    // LVR MCT flashes at green dot until the lever has been to CL and back.
    const inMct = Math.abs(h.lever - P.leverMct) < DETENT;
    if (m.greenDotT !== null && !m.mct) {
      if (f.af.af.thrustMode === "THR MCT" && f.af.af.athr === "ACTIVE" && f.af.af.vertical === "OP CLB") {
        m.mct = now();
        w.soon = w.soon.filter((x) => !("pf" in x && x.pf === "PF_OP_CLB"));
        read("PF_MCT");
      }
    }
    w.lvrMct = m.greenDotT !== null && !(f.s.flexFrac === 0 && inMct);
  }

  // What the pilot monitoring calls when it goes wrong: the speed, the bank
  // over the manuals' limit, no climb, and the attitude, whose go-around
  // limits (10° to 20°) are for two engines: SRS asks for less with one.
  // Neither the bank nor the attitude the flight director asks for.
  function deviations() {
    if (!m.liftoff || w.doomed) return;
    const up = t - m.liftoff.t;
    if (up < 4) return;
    if (!w.levelled && r.casKt < TAKEOFF.v2Kt - 5) call("speed", "SPEED", DEVIATION_S);
    else if (w.climbing && r.casKt < r.greenDotKt - 10) call("speed", "SPEED", DEVIATION_S);
    else if (w.levelled && !w.climbing && w.flapsLever > 0 && r.casKt > (w.flapsLever === 2 ? 195 : 210)) call("speed", "SPEED", DEVIATION_S);
    const asked = { bank: f.af.fd?.bankDeg ?? 0, pitch: f.af.fd?.pitchDeg ?? r.pitchDeg };
    if (Math.abs(r.bankDeg) > tech.bankCallDeg && Math.abs(r.bankDeg - asked.bank) > 3) call("bank", "BANK", DEVIATION_S);
    if (!w.levelled && vsFpm < -50) call("sink", "SINK_RATE", DEVIATION_S);
    if (!w.levelled && (r.pitchDeg > 18 || r.pitchDeg < 5) && Math.abs(r.pitchDeg - asked.pitch) > 3) call("pitch", "PITCH", DEVIATION_S);
    if (Math.abs(r.trackErrDeg) > 10) call("track", "HEADING", DEVIATION_S);
  }

  // --- How it ends ---
  if (!w.ended && !w.doomed) {
    if (f.s.crashed) w.doomed = { how: "CRASH", at: t + 1.5 };
    else if (f.s.onGround && Math.abs(r.crossM) > RUNWAY_HALF_WIDTH_M) w.doomed = { how: "EXCURSION", at: t + 0.8 };
    else if (f.s.onGround && runwayLeftM(r) < 0) w.doomed = { how: "OVERRUN", at: t + 0.8 };
    else if (thrustS(f) > TAKEOFF.thrustMaxS && !m.mct) w.doomed = { how: "TEN_MINUTES", at: t };
    w.rejectS = f.s.onGround && w.called.v1 !== undefined && h.lever < P.leverCl - 0.1 ? w.rejectS + dt : 0;
    if (w.rejectS > 0.4) w.doomed = { how: "REJECTED", at: t + 0.5 };
  }
  if (w.doomed && !w.ended && t >= w.doomed.at) w.ended = { how: w.doomed.how, t };
  return { world: w, sounds };
}

const guard = (step: "MASTER" | "FIRE_PB", side: Side) => `${step}_${engineNo(side)}` as const;

// The question on the table, for the screen's buttons, and the pilot
// monitoring's words for it.
export type Question =
  | { ask: "LEVER"; call: PmCall }
  | { ask: "DAMAGE"; call: PmCall }
  | { ask: "CONFIRM"; call: PmCall; side: Side }
  | { ask: "CLEAR"; call: PmCall }
  | { ask: "REMOVE"; call: PmCall };
export function questionOf(w: EfatoWorld): Question | null {
  const e = w.ecam;
  if (!e.on || !e.asked || w.doomed) return null;
  switch (e.step) {
    case "LEVER":
      return { ask: "LEVER", call: `LEVER_${failedNo(w)}` };
    case "DAMAGE":
      return { ask: "DAMAGE", call: "ANY_DAMAGE" };
    case "MASTER":
    case "FIRE_PB":
      return e.hand && { ask: "CONFIRM", call: guard(e.step, e.hand), side: e.hand };
    case "CLEAR":
      return { ask: "CLEAR", call: "CLEAR_ENG" };
    case "REMOVE":
      return { ask: "REMOVE", call: "REMOVE_STATUS" };
    default:
      return null;
  }
}

// The ECAM's countdown on show: to the master off, the agents.
export function countdownS(w: EfatoWorld): number | null {
  const e = w.ecam;
  const { t } = w.f;
  if (!e.on) return null;
  if (e.step === "RELIGHT") return Math.max(0, RELIGHT_S - (t - (e.leverT ?? t)));
  if (e.step === "AGENT1") return Math.max(0, AGENT1_AFTER_S - (t - (e.fireT ?? t)));
  if (e.step === "FIRE_OUT") return Math.max(0, AGENT2_AFTER_S - (t - (e.agentT ?? t)));
  return null;
}

// The speed the PFD's target shows: SRS's in the climb-out, the initial
// climb speed from the level-off, green dot once climbing (A320 FCOM
// PRO-ABN-10's figure).
export const speedTargetKt = (w: EfatoWorld) => w.f.af.speed?.kt ?? TAKEOFF.v2Kt;
