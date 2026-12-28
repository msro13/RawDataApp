// The coach of the engine failure after take-off: the one thing to do now,
// where on the screen, and why, in the order the manuals set (fly, then
// the path, then the ECAM). The same rules tell the screen when the flight
// may be hurried along: nothing to do but wait. Pure.
import { DETENT } from "../aircraft/engines";
import { clearanceError, MANAGE_SPEED } from "./fcu";
import { P } from "./flight";
import { apOn, BETA_CENTRED_DEG, countdownS, failedNo, questionOf, yawing, type EfatoWorld, type Tap } from "./game";
import { aloft, pedalLoad, runwayCue, stable, trimmed, TRIM_FREE } from "./handling";
import { TAKEOFF, TECHNIQUE, type Side } from "./technique";

// Where to act: an order or an answer, or a control.
export type CueTarget = Tap | "STICK" | "RUDDER" | "TRIM" | "LEVER" | "SPEED";
export type Cue = {
  id: string;
  text: string; // what to do
  why: string;
  target: CueTarget | null;
  side?: Side; // which way, for the rudder and its trim
  wait?: boolean; // nothing to do
};

// Right for a rudder order of this sign.
const toward = (v: number) => (v > 0 ? "Right" : "Left");
const sideOf = (v: number): Side => (v > 0 ? "R" : "L");
// From the lift-off to the flight director's attitude, s.
const ROTATED_S = 2.5;
const ft = (v: number) => `${v.toLocaleString("en-US")} ft`;

export function cueOf(w: EfatoWorld): Cue {
  const { f, r, marks: m, ecam: e } = w;
  const tech = TECHNIQUE[w.plan.aircraft];
  const no = failedNo(w);
  const fire = w.plan.kind === "FIRE";
  const wait = (id: string, text: string, why: string): Cue => ({ id, text, why, target: null, wait: true });

  // The attitude to rotate to. Until it is there the pull goes on, also in
  // the first moments off the ground: let go early, the aircraft sinks back.
  const aim = m.fail && !fire ? tech.pitchDeg : 15;
  const sinceLiftoffS = f.t - (m.liftoff?.t ?? f.t);
  if (m.liftoff && sinceLiftoffS <= ROTATED_S && r.pitchDeg < aim - 1.5) {
    return {
      id: "rotate",
      text: `Keep pulling, to ${aim}°`,
      why: yawing(w) ? "Not at the attitude yet. Wings level, and the same rudder." : "Not at the attitude yet. Wings level.",
      target: "STICK",
    };
  }

  // --- On the runway ---
  if (!aloft(w)) {
    if (r.casKt >= TAKEOFF.vrKt && !m.liftoff) {
      return m.fail && !fire
        ? {
            id: "rotate",
            text: `Stick back, to ${tech.pitchDeg}°`,
            why: `Smooth pull, wings level. ${runwayCue(w).text}.`,
            target: "STICK",
          }
        : { id: "rotate", text: "Stick back, to 15°", why: "Both engines still pull: a normal rotation, 3° a second.", target: "STICK" };
    }
    if (m.fail && !fire) {
      const cue = runwayCue(w);
      return {
        id: "ground",
        text: cue.text,
        why: "Hold the centreline with pedals. Keep the wings level at rotation.",
        target: "RUDDER",
        side: cue.side,
      };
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
    };
  }
  if (f.af.af.athr === "OFF" && m.mayday) {
    return { id: "athr", text: "Re-arm A/THR", why: "The levers went to idle. Confirm A/THR on the FMA.", target: "ATHR" };
  }
  const ap = apOn(w);
  const fd = f.af.fd;
  if (!ap && fd && sinceLiftoffS > ROTATED_S && Math.abs(fd.pitchDeg - r.pitchDeg) > 4) {
    const low = fd.pitchDeg > r.pitchDeg;
    return {
      id: "fd",
      text: low ? "Pitch up to the green bar" : "Pitch down to the green bar",
      why: "SRS gives the attitude that holds V2, or the speed the engine failed at.",
      target: "STICK",
    };
  }
  if (!ap && Math.abs(r.bankDeg) > tech.bankCallDeg) {
    return { id: "level", text: "Wings level", why: "Bank holds the heading, 15° at most at this speed.", target: "STICK" };
  }
  const slipping = !ap && yawing(w) && Math.abs(r.slipDeg) > BETA_CENTRED_DEG;
  if (slipping && sinceLiftoffS > 1) {
    return {
      id: "beta",
      text: `${toward(r.slipDeg)} rudder: centre the blue index`,
      why:
        w.handling.rollS > 0.6
          ? "Use rudder for sideslip and small bank corrections for track."
          : w.handling.released
            ? "Pressure came off early. Re-centre β and hold while trimming."
            : "Push toward β, then hold steady. Use bank for track.",
      target: "RUDDER",
      side: sideOf(r.slipDeg),
    };
  }
  if (m.positiveT !== null && w.gearDown && !w.hands.some((x) => x.do === "GEAR_UP")) {
    return { id: "gear", text: "Gear up", why: "Positive climb: lose the gear's drag.", target: "GEAR_UP" };
  }
  if (!m.fail) return wait("climb", "Follow the flight director", "It is still to come. Runway track, V2 and a little more.");
  if (m.positiveT === null) return wait("lift", "Hold the attitude", "The PM calls the positive climb.");
  if (!ap && Math.abs(r.trackErrDeg) > 5) {
    return {
      id: "track",
      text: "Recover runway track",
      why: `A small bank ${r.trackErrDeg > 0 ? "left" : "right"}. Keep β centred with rudder.`,
      target: "STICK",
    };
  }
  const load = pedalLoad(w);
  if (!ap && yawing(w) && Math.abs(load) > TRIM_FREE) {
    return {
      id: "trim",
      text: `Hold rudder trim ${sideOf(load)}`,
      why: "β is centred: trim until the marks meet. Hold the key, or slide up on the pedals and hold.",
      target: "TRIM",
      side: sideOf(load),
    };
  }
  if (!ap && trimmed(w) && r.raFt < TAKEOFF.apMinFt) {
    return wait("apMin", `AP 1 from ${TAKEOFF.apMinFt} ft`, "Nothing left on the pedals. Follow the flight director meanwhile.");
  }
  if (!ap && trimmed(w) && r.raFt >= TAKEOFF.apMinFt && sinceLiftoffS > 5.2 && stable(w) && !q && !w.levelled && !e.on) {
    return {
      id: "ap",
      text: "AP 1",
      why: `${yawing(w) ? "The marks meet: feet off, and β stays centred. " : "The path is stable. "}The autopilot is strongly recommended.`,
      target: "AP",
    };
  }

  // A selected speed is the pilot flying's to choose. The clearance has it
  // managed, and so does the open climb; in between the thrust is set and
  // the speed only builds.
  const atGreenDot = w.levelled && w.flapsLever === 0 && r.casKt >= r.greenDotKt - 1;
  if (!f.af.af.fcu.speedManaged && !w.climbing && !q && (atGreenDot || !w.levelled)) {
    return {
      id: "speed",
      text: MANAGE_SPEED,
      why: atGreenDot ? "Managed, the climb is flown at green dot." : "SRS holds the climb-out speed. Managed is what the climb to come needs.",
      target: "SPEED",
    };
  }
  if (ap && !q && !e.on && !w.levelled && !w.handling.verified) {
    return {
      id: "verify",
      text: clearanceError(w) ?? "Check and verify the clearance",
      why: "Runway track, managed speed, 5,000 ft. HDG and ALT: slide to turn, drag down to pull.",
      target: "VERIFY",
    };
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
  if (!e.secured && m.ecam && !e.on && stable(w)) {
    return { id: "resume", text: "Continue ECAM", why: "The path is stable: take up the action where it stopped.", target: "CONTINUE_ECAM" };
  }
  if (!m.ecam && e.title && r.heightFt >= TAKEOFF.ecamMinFt && stable(w)) {
    return { id: "ecam", text: "ECAM actions", why: "Above 400 ft with the path stable, and not before.", target: "ECAM" };
  }
  if (!m.mayday && (ap || r.heightFt > 600) && e.title) {
    return { id: "mayday", text: "Tell ATC", why: "Flown, then steered, now said: Mayday, the failure, standby.", target: "MAYDAY" };
  }
  if (e.on && e.secured && !m.stop) {
    return { id: "stop", text: "Stop ECAM", why: "The engine is secured. The acceleration comes first.", target: "STOP_ECAM" };
  }

  // --- The acceleration ---
  if (!w.levelled) {
    if (r.heightFt >= TAKEOFF.eoAccFt && e.secured) {
      return { id: "accelerate", text: tech.levelOff.cue, why: `${ft(TAKEOFF.eoAccFt)}: level off and let the speed build.`, target: "LEVEL_OFF" };
    }
    if (!m.ecam && r.heightFt >= TAKEOFF.ecamMinFt) {
      return wait("path", "Settle the path first", "SRS, bank, runway track and β, and the title read, before the ECAM.");
    }
    if (!m.ecam) return wait("to400", "Climb to 400 ft", "Nothing but the gear and the path before it.");
    if (!e.secured) {
      const left = countdownS(w);
      return wait("secure", left === null ? "The ECAM is being worked" : `${Math.ceil(left)} s`, "The acceleration waits until the engine is secured.");
    }
    return wait(
      "toAcceleration",
      `Climb to ${ft(TAKEOFF.eoAccFt)}`,
      "The engine-out acceleration altitude. Take-off thrust is good for 10 minutes."
    );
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
    const wrong = ap ? clearanceError(w) : null;
    if (wrong) return { id: "verify", text: wrong, why: "The clearance first, then the open climb.", target: "VERIFY" };
    return r.casKt >= r.greenDotKt - 1
      ? { id: "opclb", text: "Pull altitude: open climb", why: "Green dot, the best climb with one engine.", target: "OP_CLB" }
      : wait("toGD", "Accelerate to green dot", "The index is yellow again: the flaps are in.");
  }
  if (w.lvrMct) {
    return f.s.flexFrac > 0
      ? { id: "cl", text: "Lever back to CL", why: "LVR MCT flashes. From FLX, MCT comes by way of CL.", target: "LEVER" }
      : {
          id: "mct",
          text: f.s.thrustCmd > P.leverMct ? "Lever back to MCT" : "Lever to MCT",
          why: "Maximum continuous thrust, for as long as you need it.",
          target: "LEVER",
        };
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
  if (!apOn(w) || !w.handling.verified || w.ended || w.doomed || w.master !== null || w.hands.length > 0 || w.soon.length > 0) return false;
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
