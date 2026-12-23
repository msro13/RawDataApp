// The engine failure after take-off as a game: the flight (flight.ts), the
// pilot monitoring who calls, moves what is ordered and works the ECAM line
// by line, the orders the pilot flying gives and when, and the figures the
// debrief judges (score.ts). Stepped 60 times a second by the screen, and by
// the tests, which script the pilot flying. Pure.
import { DETENT } from "../aircraft/engines";
import { NO_ATTENTION, type FwcSounds } from "../aircraft/fwc";
import { AF_CONTROLS } from "../autoflight/autoflight";
import type { Command } from "../content/schema";
import { MS_TO_FPM } from "../units";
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
import {
  AGENT1_AFTER_S,
  AGENT2_AFTER_S,
  ecamTitle,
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
export type Answer = "LEVER_1" | "LEVER_2" | "DAMAGE" | "NO_DAMAGE" | "CONFIRM" | "NEGATIVE";
export type Tap = Order | Answer;

// The pilot flying's hands and feet this step.
export type Hands = {
  stickX: number;
  stickY: number;
  lever: number;
  pedals: number | null; // null: feet off, the rudder is the trim's
  trim: -1 | 0 | 1;
  trimReset?: boolean;
};

// What is said in the cockpit.
export type Line = { id: number; t: number; who: "PM" | "PF" | "ATC"; text: string };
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
  ap: (Moment & { trimOff: number }) | null; // the first engagement, and how far the trim was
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

export type EndedHow = "DONE" | "CRASH" | "EXCURSION" | "OVERRUN" | "REJECTED" | "WRONG_ENGINE" | "TEN_MINUTES";
export type Ended = { how: EndedHow; t: number };

export type EfatoWorld = {
  plan: EfatoPlan;
  f: Flight;
  r: Readings; // the flight's, now
  flapsLever: number;
  gearDown: boolean;
  lines: readonly Line[];
  nextLine: number;
  // The pilot monitoring's hands: ordered, done a moment later.
  hands: readonly { do: "GEAR_UP" | "FLAPS_1" | "FLAPS_0" | "END"; at: number }[];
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
    f,
    r: readings(f),
    flapsLever: 2,
    gearDown: true,
    lines: [],
    nextLine: 0,
    hands: [],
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
const READ_S = 1.6; // reads a line and does it
const TITLE_AFTER_S = 2.5; // cancels the warning and reads the title
const ALERT_AFTER_S: Record<EfatoPlan["kind"], number> = { FLAMEOUT: 1.6, DAMAGE: 0.8, FIRE: 0 };
const HANDS_S = 1;
const NEXT_ECAM_S = 6; // the engine secured, on to the next page unless stopped
const FIRE_OUT_S = 4;
const REPEAT_S = 8; // asks again
const DEVIATION_S = 7; // between two calls of the same deviation
export const BETA_CENTRED_DEG = 1.6;
const RUDDER_AP_OFF = 0.33; // the pedals 10° off the trim take the AP off
const YAWING = 0.12; // there is an index to centre above this much rudder

const both = (w: EfatoWorld): EfatoWorld => ({ ...w, marks: { ...w.marks }, ecam: { ...w.ecam }, called: { ...w.called } });

export const apOn = (w: EfatoWorld) => w.f.af.af.ap1 || w.f.af.af.ap2;
export const airborne = (w: EfatoWorld) => !w.f.s.onGround;
export const failedNo = (w: EfatoWorld) => engineNo(w.plan.side);
// The rudder the pilot flying would leave with the feet off, against what
// the yaw asks for: 0 when trimmed.
export const trimOff = (w: EfatoWorld) => w.f.need - w.f.trim;
// Between the failure and the first moment the yaw is there to hold.
export const yawing = (w: EfatoWorld) => Math.abs(w.f.need) > YAWING;

// The PFD's sideslip index turned blue, the β target: slats and flaps out,
// one engine above 80% N1 and the two more than 35% apart (general A320
// knowledge; the 80% is in FCOM PRO-SUP-27-30 too). It goes back to yellow
// once clean (FCOM PRO-ABN-10).
export const betaTarget = (w: EfatoWorld) =>
  airborne(w) && w.f.dead !== null && w.flapsLever > 0 && w.f.s.n1 > 0.8 && w.f.s.n1 - w.f.dead.n1 > 0.35;

export type TickOut = { world: EfatoWorld; sounds: FwcSounds };

export function efatoTick(w0: EfatoWorld, h: Hands, taps: readonly Tap[], dt: number): TickOut {
  if (w0.ended) return { world: w0, sounds: NO_ATTENTION };
  const w = both(w0);
  const m = w.marks;
  const e = w.ecam;
  const sounds: FwcSounds = { ...NO_ATTENTION };
  const commands: Command[] = [];
  const no = failedNo(w);
  const tech = TECHNIQUE[w.plan.aircraft];
  const say = (who: Line["who"], text: string) => {
    w.lines = [...w.lines, { id: w.nextLine, t: w.f.t, who, text }].slice(-LINES_KEPT);
    w.nextLine += 1;
  };
  // Said once; or again after `every` seconds.
  const call = (key: string, text: string, every = Infinity) => {
    const last = w.called[key];
    if (last !== undefined && w.f.t - last < every) return false;
    (w.called as Record<string, number>)[key] = w.f.t;
    say("PM", text);
    return true;
  };
  const now = (): Moment => ({ t: w.f.t, ft: w.r.heightFt, kt: w.r.casKt });

  // --- The orders ---
  for (const tap of taps) order(tap);

  function order(tap: Tap) {
    const { t } = w.f;
    const r = w.r;
    if (!m.fail && AFTER_FAILURE.includes(tap)) {
      say("PM", "Both engines are running");
      return;
    }
    switch (tap) {
      case "GEAR_UP":
        if (!w.gearDown || w.hands.some((x) => x.do === "GEAR_UP")) return;
        say("PF", "GEAR UP");
        if (m.positiveT === null) {
          m.gearEarly += 1;
          say("PM", "No positive climb yet");
          return;
        }
        m.gear = m.gear ?? now();
        w.hands = [...w.hands, { do: "GEAR_UP", at: t + HANDS_S }];
        return;
      case "AP": {
        if (apOn(w)) {
          commands.push({ press: AF_CONTROLS.AP_DISC });
          say("PF", "AP off");
          w.cavalryUntil = t + 1.5;
          sounds.cavalry = "SHORT";
          return;
        }
        if (!airborne(w) || r.raFt < TAKEOFF.apMinFt) {
          say("PM", `The AP is not available below ${TAKEOFF.apMinFt} ft`);
          return;
        }
        commands.push({ press: AF_CONTROLS.AP1 });
        say("PF", "AP 1 ON");
        return;
      }
      case "MAYDAY":
        if (m.mayday) return;
        m.mayday = now();
        say("PF", `MAYDAY, MAYDAY, MAYDAY, engine ${w.plan.kind === "FIRE" ? "fire" : "failure"}, standby`);
        w.called = { ...w.called, atc: t };
        return;
      case "ECAM":
        if (e.on || e.done.length > 0) return;
        say("PF", "ECAM ACTION");
        if (m.alertT === null) {
          say("PM", "Nothing on the ECAM");
          return;
        }
        if (!airborne(w) || r.heightFt < TAKEOFF.ecamMinFt) {
          m.ecamEarly += 1;
          say("PM", `We are below ${TAKEOFF.ecamMinFt} ft`);
          return;
        }
        m.ecam = now();
        e.on = true;
        e.step = w.plan.kind === "FIRE" ? "LEVER" : "IGN";
        begin(e.step);
        return;
      case "STOP_ECAM":
        if (!e.on) return;
        say("PF", "STOP ECAM");
        if (!e.secured) {
          say("PM", "The engine is not secured yet");
          return;
        }
        m.stop = m.stop ?? now();
        e.on = false;
        return;
      case "CONTINUE_ECAM":
        if (e.on || !m.ecam || e.status !== null) return;
        say("PF", "CONTINUE ECAM");
        m.resume = m.resume ?? now();
        e.on = true;
        begin(e.step ?? "SD_IGN");
        return;
      case "LEVEL_OFF":
        if (w.levelled) return;
        say("PF", tech.levelOff.button.toUpperCase());
        if (!airborne(w) || r.heightFt < TAKEOFF.ecamMinFt) {
          say("PM", `Not below ${TAKEOFF.ecamMinFt} ft`);
          return;
        }
        m.level = { ...now(), secured: e.secured !== null };
        w.levelled = true;
        commands.push({ fcu: "VS", action: "push" });
        return;
      case "FLAPS_1":
      case "FLAPS_0": {
        const one = tap === "FLAPS_1";
        if (w.flapsLever !== (one ? 2 : 1) || w.hands.some((x) => x.do === tap)) return;
        const min = one ? r.fKt : r.sKt;
        say("PF", one ? "FLAPS ONE" : "FLAPS ZERO");
        if (!airborne(w) || r.casKt < min - 1) {
          m.flapsEarly += 1;
          say("PM", `Below ${one ? "F" : "S"} speed`);
          return;
        }
        m.flapsLateKt = Math.max(m.flapsLateKt, r.casKt - min);
        if (one) m.flaps1 = now();
        else m.flaps0 = now();
        say("PM", "Speed checked");
        w.hands = [...w.hands, { do: tap, at: t + HANDS_S }];
        return;
      }
      case "OP_CLB":
        if (w.climbing) return;
        say("PF", "OP CLIMB");
        if (!w.levelled || w.flapsLever !== 0 || r.casKt < r.greenDotKt - 10) {
          say("PM", w.flapsLever !== 0 ? "Flaps first" : "Below green dot");
          return;
        }
        m.climb = { ...now(), offKt: r.casKt - r.greenDotKt };
        w.climbing = true;
        commands.push({ fcu: "ALT", action: "pull" });
        return;
      case "AFTER_TO":
        if (m.afterTo) return;
        say("PF", "AFTER TAKEOFF/CLIMB C/L");
        if (e.status === null || !w.climbing) {
          say("PM", "After the ECAM's status page");
          return;
        }
        m.afterTo = now();
        say("PM", "Gear up, flaps zero, packs on: down to the line");
        w.hands = [...w.hands, { do: "END", at: t + 3 }];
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
      say("PF", `Thrust lever ${pulled}`);
      if (pulled !== no) {
        m.wrongLever += 1;
        say("PM", `Negative, engine ${no} failed`);
        return;
      }
      e.leverT = w.f.t;
      say("PM", "Idle");
      finish("LEVER");
    } else if (e.step === "DAMAGE" && (a === "DAMAGE" || a === "NO_DAMAGE")) {
      e.damage = a === "DAMAGE";
      m.damageRight = e.damage === (w.plan.kind === "DAMAGE");
      say("PF", e.damage ? "Engine damage" : "No damage");
      finish("DAMAGE");
    } else if ((e.step === "MASTER" || e.step === "FIRE_PB") && (a === "CONFIRM" || a === "NEGATIVE")) {
      const right = e.hand === w.plan.side;
      say("PF", a === "CONFIRM" ? "CONFIRM" : "NEGATIVE");
      if (a === "NEGATIVE") {
        if (right) {
          m.wrongCall += 1;
          say("PM", `Engine ${no} failed. ${guard(e.step, w.plan.side)}, confirm?`);
        } else {
          m.caught += 1;
          e.hand = w.plan.side;
          say("PM", `Correction. ${guard(e.step, w.plan.side)}, confirm?`);
        }
        e.since = w.f.t;
      } else if (right) {
        say("PM", e.step === "MASTER" ? "OFF" : "PUSHED");
        if (e.step === "FIRE_PB") e.fireT = w.f.t;
        else e.masterT = w.f.t;
        finish(e.step);
      } else {
        // The good engine shut down: there is no more thrust to fly on.
        say("PM", e.step === "MASTER" ? "OFF" : "PUSHED");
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
        say("PM", "ENG MODE SEL, IGN");
        break;
      case "LEVER":
        e.asked = true;
        say("PM", `THR LEVER ${no}, IDLE`);
        break;
      case "DAMAGE":
        e.asked = true;
        say("PM", "Any engine damage?");
        break;
      case "RELIGHT":
        say("PM", "Waiting 30 s for a relight");
        break;
      case "MASTER":
      case "FIRE_PB":
        e.asked = true;
        e.hand = w.plan.slip === step && m.caught === 0 ? otherSide(w.plan.side) : w.plan.side;
        say("PM", `${guard(step, e.hand)}, confirm?`);
        break;
      case "AGENT1":
        say("PM", "AGENT 1 after 10 s");
        break;
      case "FIRE_OUT":
        break;
      case "SD_IGN":
        say("PM", `ENG ${no} SHUT DOWN. ENG MODE SEL, IGN`);
        break;
      case "SD_FUEL":
        say("PM", "Fuel imbalance, monitor");
        break;
      case "SD_TCAS":
        say("PM", "TCAS MODE SEL, TA");
        break;
      case "STATUS":
        e.status = t;
        e.on = false;
        say("PM", "STATUS");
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
        return begin(e.damage ? "MASTER" : "RELIGHT");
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
        return begin("STATUS");
      case "STATUS":
        return;
    }
  }

  function ecamStep() {
    if (!e.on) return;
    const { t } = w.f;
    const held = t - e.since;
    // Secured and not stopped: on to the next page.
    if (e.step === null) {
      if (e.secured && held > NEXT_ECAM_S) begin("SD_IGN");
      return;
    }
    if (e.asked) {
      if (held > REPEAT_S) {
        e.since = t;
        if (e.step === "LEVER") say("PM", `THR LEVER ${no}, IDLE`);
        else if (e.step === "DAMAGE") say("PM", "Any engine damage?");
        else if (e.hand) say("PM", `${guard(e.step, e.hand)}, confirm?`);
      }
      return;
    }
    switch (e.step) {
      case "IGN":
      case "SD_IGN":
      case "SD_FUEL":
      case "SD_TCAS":
        if (held > READ_S) finish(e.step);
        return;
      case "RELIGHT":
        if (t - (e.leverT ?? t) >= RELIGHT_S) {
          say("PM", "No relight");
          finish("RELIGHT");
        }
        return;
      case "AGENT1":
        if (t - (e.fireT ?? t) >= AGENT1_AFTER_S) {
          say("PM", "AGENT 1, DISCH");
          finish("AGENT1");
        }
        return;
      case "FIRE_OUT": {
        const since = t - (e.agentT ?? t);
        if (!w.plan.secondAgent && since >= FIRE_OUT_S) {
          e.fireOut = true;
          say("PM", "The fire is out");
          finish("FIRE_OUT");
        } else if (since >= AGENT2_AFTER_S) {
          e.fireOut = true;
          say("PM", "Still on fire: AGENT 2, DISCH");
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
    { ...h, flapsLever: w.flapsLever, gearDown: w.gearDown },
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
    m.ap = m.ap ?? { ...now(), trimOff: Math.abs(was.need - was.trim) };
  } else if (apBefore && !ap && w.cavalryUntil <= t) {
    m.apLost += 1;
    w.cavalryUntil = t + 1.5;
    sounds.cavalry = "SHORT";
    say("PM", "AP off");
  }

  // --- The pilot monitoring's hands ---
  const due = w.hands.filter((x) => x.at <= t);
  if (due.length > 0) w.hands = w.hands.filter((x) => x.at > t);
  for (const { do: what } of due) {
    if (what === "GEAR_UP") {
      w.gearDown = false;
      say("PM", "GEAR UP");
    } else if (what === "FLAPS_1") {
      w.flapsLever = 1;
      say("PM", "FLAPS ONE");
    } else if (what === "FLAPS_0") {
      w.flapsLever = 0;
      say("PM", "FLAPS ZERO");
    } else w.ended = { how: "DONE", t };
  }

  // --- The calls on the runway ---
  if (r.casKt < 80 && t > 0.8) call("thrust", "THRUST SET");
  if (r.casKt >= 100 && call("100", "ONE HUNDRED KNOTS")) say("PF", "CHECKED");
  if (r.casKt >= TAKEOFF.v1Kt) call("v1", "V1");
  if (r.casKt >= TAKEOFF.vrKt) call("vr", "ROTATE");

  // --- The failure, its warning, and its title read out ---
  if (f.dead && !m.fail) m.fail = now();
  if (m.fail && m.alertT === null && t - m.fail.t >= ALERT_AFTER_S[w.plan.kind]) {
    m.alertT = t;
    w.master = w.plan.kind === "FIRE" ? "WARN" : "CAUT";
    if (w.master === "CAUT") sounds.singleChime = true;
  }
  if (m.alertT !== null && !e.title && t - m.alertT >= TITLE_AFTER_S) {
    e.title = true;
    w.master = null;
    say("PM", ecamTitle(w.plan.kind, no).text);
  }
  sounds.crc = w.master === "WARN";

  // --- Off the ground ---
  if (!f.s.onGround && !m.liftoff) m.liftoff = now();
  if (m.liftoff && m.positiveT === null && t - m.liftoff.t > 1.5 && vsFpm > 250 && r.raFt > 10) {
    m.positiveT = t;
    call("climb", "POSITIVE CLIMB");
  }
  if (w.called.atc !== undefined && t - w.called.atc > 3.5 && w.called.atcSaid === undefined) {
    w.called = { ...w.called, atcSaid: t };
    say("ATC", "MAYDAY acknowledged, standing by");
  }

  ecamStep();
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
    if (e.title && m.ecamFromT === null && r.heightFt >= TAKEOFF.ecamMinFt) m.ecamFromT = t;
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
      if (f.s.flexFrac === 0 && inMct && w.climbing) m.mct = now();
    }
    w.lvrMct = m.greenDotT !== null && !(f.s.flexFrac === 0 && inMct);
  }

  // What the pilot monitoring calls when it goes wrong.
  function deviations() {
    if (!m.liftoff || w.doomed) return;
    const up = t - m.liftoff.t;
    if (up < 4) return;
    if (!w.levelled && r.casKt < TAKEOFF.v2Kt - 5) call("speed", "SPEED", DEVIATION_S);
    else if (w.climbing && r.casKt < r.greenDotKt - 10) call("speed", "SPEED", DEVIATION_S);
    else if (w.levelled && !w.climbing && w.flapsLever > 0 && r.casKt > (w.flapsLever === 2 ? 195 : 210)) call("speed", "SPEED", DEVIATION_S);
    if (Math.abs(r.bankDeg) > 15) call("bank", "BANK", DEVIATION_S);
    if (!w.levelled && (r.pitchDeg > 18 || r.pitchDeg < 5)) call("pitch", "PITCH", DEVIATION_S);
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

const guard = (step: EcamStep, side: Side) =>
  step === "MASTER" ? `ENG MASTER ${engineNo(side)}` : `ENG ${engineNo(side)} FIRE P/B`;

// The question on the table, for the screen's buttons.
export type Question =
  | { ask: "LEVER"; text: string }
  | { ask: "DAMAGE"; text: string }
  | { ask: "CONFIRM"; text: string; side: Side };
export function questionOf(w: EfatoWorld): Question | null {
  const e = w.ecam;
  if (!e.on || !e.asked || w.doomed) return null;
  if (e.step === "LEVER") return { ask: "LEVER", text: `THR LEVER ${failedNo(w)}, IDLE` };
  if (e.step === "DAMAGE") return { ask: "DAMAGE", text: "Any engine damage?" };
  if (e.hand && e.step) return { ask: "CONFIRM", text: `${guard(e.step, e.hand)}, confirm?`, side: e.hand };
  return null;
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
export const speedTargetKt = (w: EfatoWorld) =>
  w.climbing ? w.r.greenDotKt : w.levelled ? TAKEOFF.initialClimbKt : (w.f.af.speed?.kt ?? TAKEOFF.v2Kt);
