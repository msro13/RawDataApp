// The coach of the engine failure after take-off: the one thing to do now,
// where on the screen, and why, in the order the manuals set (fly, then
// the path, then the ECAM). The same rules tell the screen when the flight
// may be hurried along: nothing to do but wait. Pure.
import { DETENT } from "../aircraft/engines";
import { P } from "./flight";
import { airborne, apOn, BETA_CENTRED_DEG, countdownS, failedNo, questionOf, trimOff, yawing, type EfatoWorld, type Tap } from "./game";
import { TAKEOFF, TECHNIQUE, type Side } from "./technique";

// Where to act: an order or an answer, or a control.
export type CueTarget = Tap | "STICK" | "RUDDER" | "TRIM" | "LEVER";
export type Cue = {
  id: string;
  text: string; // what to do
  why: string;
  target: CueTarget | null;
  side?: Side; // which way, for the rudder and its trim
  // Seconds count (the runway, the rotation): the coached flight slows down
  // while it is read.
  urgent?: boolean;
  wait?: boolean; // nothing to do
};

// Right for a rudder order of this sign.
const toward = (v: number) => (v > 0 ? "Right" : "Left");
const sideOf = (v: number): Side => (v > 0 ? "R" : "L");
const ft = (v: number) => `${v.toLocaleString("en-US")} ft`;

export function cueOf(w: EfatoWorld): Cue {
  const { f, r, marks: m, ecam: e } = w;
  const tech = TECHNIQUE[w.plan.aircraft];
  const no = failedNo(w);
  const fire = w.plan.kind === "FIRE";
  const wait = (id: string, text: string, why: string): Cue => ({ id, text, why, target: null, wait: true });

  // --- On the runway ---
  if (!airborne(w)) {
    if (r.casKt >= TAKEOFF.vrKt - 1 && !m.liftoff) {
      return m.fail && !fire
        ? {
            id: "rotate",
            text: `Stick back, to ${tech.pitchDeg}°`,
            why: `One steady pull, ${tech.pull}. Keep the rudder in.`,
            target: "STICK",
            urgent: true,
          }
        : { id: "rotate", text: "Stick back, to 15°", why: "Both engines still pull: a normal rotation, 3° a second.", target: "STICK", urgent: true };
    }
    if (m.fail && yawing(w)) {
      const short = f.need - f.rudder;
      return Math.abs(short) > 0.18
        ? {
            id: "ground",
            text: `${toward(f.need)} rudder, now`,
            why: `Engine ${no} has failed. Past V1 the take-off goes on: hold the centreline.`,
            target: "RUDDER",
            side: sideOf(f.need),
            urgent: true,
          }
        : wait("hold", "Hold it there", "On the centreline until the PM calls rotate.");
    }
    if (m.fail && fire) return wait("fire", "Keep going", "A fire past V1 is dealt with in the air. The engine still pulls.");
    return wait("roll", "Keep straight", "Take-off thrust is set. The failure comes at V1 or later.");
  }

  // --- Fly ---
  const q = questionOf(w);
  if (!w.climbing && f.s.thrustCmd < P.leverMct - DETENT) {
    // Both, until the ECAM parts them: then the good engine's.
    const which = q?.ask === "LEVER" || e.leverT !== null ? `Thrust lever ${3 - no}` : "Thrust levers";
    return {
      id: "thrust",
      text: `${which} up to FLX/MCT`,
      why: "Take-off thrust stays set until green dot.",
      target: "LEVER",
      urgent: true,
    };
  }
  const ap = apOn(w);
  const fd = f.af.fd;
  const up = f.t - (m.liftoff?.t ?? f.t);
  if (!ap && fd && up > 1.5 && Math.abs(fd.pitchDeg - r.pitchDeg) > 4) {
    const low = fd.pitchDeg > r.pitchDeg;
    return {
      id: "fd",
      text: low ? "Pitch up to the green bar" : "Pitch down to the green bar",
      why: "SRS gives the attitude that holds V2, or the speed the engine failed at.",
      target: "STICK",
      urgent: true,
    };
  }
  if (!ap && Math.abs(r.bankDeg) > 12) {
    return { id: "level", text: "Wings level", why: "Bank holds the heading, 15° at most at this speed.", target: "STICK", urgent: true };
  }
  const slipping = !ap && yawing(w) && Math.abs(r.slipDeg) > BETA_CENTRED_DEG;
  if (slipping && up > 1) {
    return {
      id: "beta",
      text: `${toward(r.slipDeg)} rudder: centre the blue index`,
      why: "The β target is the least drag. Push toward it, no hurry, then keep it there.",
      target: "RUDDER",
      side: sideOf(r.slipDeg),
    };
  }
  if (m.positiveT !== null && w.gearDown && !w.hands.some((x) => x.do === "GEAR_UP")) {
    return { id: "gear", text: "Gear up", why: "Positive climb: lose the gear's drag.", target: "GEAR_UP" };
  }
  if (!m.fail) return wait("climb", "Follow the flight director", "It is still to come. Runway track, V2 and a little more.");
  if (m.positiveT === null) return wait("lift", "Hold the attitude", "The PM calls the positive climb.");
  if (!ap && yawing(w) && Math.abs(trimOff(w)) > 0.06) {
    return {
      id: "trim",
      text: `Hold rudder trim ${sideOf(trimOff(w))}`,
      why: "Until its mark meets the pedals: then your feet carry nothing.",
      target: "TRIM",
      side: sideOf(trimOff(w)),
    };
  }
  if (!ap && r.raFt >= TAKEOFF.apMinFt && up > 5.2 && !m.apLost && !(q || r.heightFt > TAKEOFF.ecamMinFt + 150)) {
    return { id: "ap", text: "AP 1", why: "Trimmed and stable: the autopilot is strongly recommended.", target: "AP" };
  }

  // --- The ECAM ---
  if (q) {
    if (q.ask === "LEVER") {
      return { id: "lever", text: `Thrust lever ${no} to idle`, why: "The levers are the pilot flying's. Check the number first.", target: no === 1 ? "LEVER_1" : "LEVER_2" };
    }
    if (q.ask === "DAMAGE") {
      return w.plan.kind === "DAMAGE"
        ? { id: "damage", text: "Damage", why: "N1 not turning, EGT over its limit, vibration: two signs or more.", target: "DAMAGE" }
        : { id: "damage", text: "No damage", why: "It only ran down: N1 windmilling, EGT falling, no vibration.", target: "NO_DAMAGE" };
    }
    if (q.ask === "CLEAR") return { id: "clear", text: "Clear engine", why: "Its lines are done. One word from you, and the PM goes on to the status page.", target: "CLEAR_ENG" };
    if (q.ask === "REMOVE") return { id: "remove", text: "Remove status", why: "The checklist is done and the status read: nothing more on the ECAM.", target: "REMOVE_STATUS" };
    return q.side === w.plan.side
      ? { id: `confirm-${e.step}`, text: "Confirm", why: `Engine ${no} failed, and the PM's hand is on it.`, target: "CONFIRM" }
      : { id: `wrong-${e.step}`, text: "Negative", why: `The hand is on the good engine. Engine ${no} failed.`, target: "NEGATIVE" };
  }
  if (!m.ecam && m.alertT !== null && r.heightFt >= TAKEOFF.ecamMinFt) {
    return { id: "ecam", text: "ECAM actions", why: "Above 400 ft with the path stable, and not before.", target: "ECAM" };
  }
  if (!m.mayday && (ap || r.heightFt > 600) && m.alertT !== null) {
    return { id: "mayday", text: "Tell ATC", why: "Flown, then steered, now said: Mayday, the failure, standby.", target: "MAYDAY" };
  }
  if (e.on && e.secured && !m.stop) {
    return { id: "stop", text: "Stop ECAM", why: "The engine is secured. The acceleration comes first.", target: "STOP_ECAM" };
  }

  // --- The acceleration ---
  if (!w.levelled) {
    if (r.heightFt >= TAKEOFF.eoAccFt - 20 && e.secured) {
      return { id: "accelerate", text: tech.levelOff.button, why: `${ft(TAKEOFF.eoAccFt)}: level off and let the speed build.`, target: "LEVEL_OFF" };
    }
    if (!m.ecam) return wait("to400", "Climb to 400 ft", "Nothing but the gear and the path before it.");
    if (!e.secured) {
      const left = countdownS(w);
      return wait("secure", left === null ? "The ECAM is being worked" : `${Math.ceil(left)} s`, "The acceleration waits until the engine is secured.");
    }
    return wait("to1500", `Climb to ${ft(TAKEOFF.eoAccFt)}`, "The engine-out acceleration altitude. Take-off thrust is good for 10 minutes.");
  }
  if (w.flapsLever === 2) {
    return r.casKt >= r.fKt && !w.hands.length
      ? { id: "flaps1", text: "Flaps one", why: "F speed.", target: "FLAPS_1" }
      : wait("toF", "Accelerate to F", "Less rudder is needed as the speed builds.");
  }
  if (w.flapsLever === 1) {
    return r.casKt >= r.sKt && !w.hands.length
      ? { id: "flaps0", text: "Flaps zero", why: "S speed.", target: "FLAPS_0" }
      : wait("toS", "Accelerate to S", "Then the last of the flaps.");
  }

  // --- The climb ---
  if (!w.climbing) {
    return r.casKt >= r.greenDotKt - 3
      ? { id: "opclb", text: "Pull altitude: open climb", why: "Green dot, the best climb with one engine.", target: "OP_CLB" }
      : wait("toGD", "Accelerate to green dot", "The index is yellow again: the flaps are in.");
  }
  if (w.lvrMct) {
    return f.s.flexFrac > 0
      ? { id: "cl", text: "Lever back to CL", why: "LVR MCT flashes. From FLX, MCT comes by way of CL.", target: "LEVER" }
      : { id: "mct", text: "Lever to MCT", why: "Maximum continuous thrust, for as long as you need it.", target: "LEVER" };
  }
  if (!e.on && e.status === null) {
    return { id: "continue", text: "Continue ECAM", why: "Climbing at green dot: finish it, to the status page.", target: "CONTINUE_ECAM" };
  }
  if (e.status !== null && !m.afterTo) {
    return { id: "afterto", text: "After take-off checklist", why: "Status shown. Then the relight, if there was no damage, and the status.", target: "AFTER_TO" };
  }
  return wait("end", "Climb at green dot", "The nearest suitable airport comes next.");
}

// The flight may run faster: the AP has it, there is nothing to do, and
// nothing is about to be due (it slows down a little before, so the moment
// itself is still the pilot's to see).
export function canHurry(w: EfatoWorld): boolean {
  const { r, ecam: e } = w;
  if (!apOn(w) || w.ended || w.doomed || w.master !== null || w.hands.length > 0 || w.soon.length > 0) return false;
  if (cueOf(w).wait !== true) return false;
  const left = countdownS(w);
  if (left !== null) return left > 5;
  if (e.on) return false;
  if (!w.levelled) {
    const next = w.marks.ecam || w.marks.ecamEarly > 0 ? TAKEOFF.eoAccFt : TAKEOFF.ecamMinFt;
    return r.heightFt < next - 80 && (w.marks.ecam === null || e.secured !== null);
  }
  if (w.climbing) return false;
  const next = w.flapsLever === 2 ? r.fKt : w.flapsLever === 1 ? r.sKt : r.greenDotKt;
  return r.casKt < next - 5;
}
