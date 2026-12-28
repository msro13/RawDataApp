// Handling observations for coaching and debrief. None feeds the aircraft.
// Thresholds for thumb jitter and scoring are exercise tolerances, not limits.
import { DETENT } from "../aircraft/engines";
import { ASYM_GROUND, P } from "./flight";
import type { EfatoWorld, Hands } from "./game";

export const TRIM_FREE = 0.04;
export const BETA_CENTRED_DEG = 1.6;

export const handlingInit = () => ({
  responseS: null as number | null,
  wrongFoot: false,
  released: false,
  rollS: 0,
  reversals: 0,
  extreme: 0,
  direction: 0,
  rotationBank: 0,
  interrupted: false,
  wrongTrim: false,
  earlyTrim: false,
  earlyLevel: false,
  earlyThrust: false,
  apUnsafe: false,
  apRefused: false,
  unstableEcam: false,
  verified: false,
  failedCheck: false,
  first: null as string | null,
});
// In the air, also through a skip on the main wheels: from the first
// lift-off the runway's guidance does not come back for a bounce.
export const SKIP_S = 4;
export const aloft = (w: EfatoWorld) => !w.f.s.onGround || (w.marks.liftoff !== null && w.f.t - w.marks.liftoff.t < SKIP_S);
export function stable(w: EfatoWorld) {
  const { f, r } = w;
  return (
    !f.s.onGround &&
    !f.s.alphaProt &&
    f.s.gamma > 0 &&
    r.casKt >= (f.af.speed?.kt ?? r.casKt) - 5 &&
    Math.abs(r.trackErrDeg) <= 5 &&
    Math.abs(r.bankDeg) <= 15 &&
    Math.abs(r.slipDeg) <= BETA_CENTRED_DEG &&
    Math.abs((f.af.fd?.pitchDeg ?? r.pitchDeg) - r.pitchDeg) <= 4
  );
}
// What the pedals still carry over the trim, right +. Read off the marks, as
// the pilot does: never the rudder the model knows it needs.
export const pedalLoad = (w: EfatoWorld) => w.f.rudder - w.f.trim;
// What an upward stroke of the thumb on the pedals does now: the gear order
// on the positive climb, then the trim, run toward the pedal held. Never on
// the runway, where a thumb steering may drift.
export function strokeOf(w: EfatoWorld): "GEAR" | "TRIM" | null {
  if (w.f.s.onGround || w.f.af.af.ap1 || w.f.af.af.ap2 || w.marks.positiveT === null) return null;
  if (w.gearDown && !w.hands.some((x) => x.do === "GEAR_UP")) return "GEAR";
  return Math.abs(pedalLoad(w)) > 0.01 ? "TRIM" : null;
}
// Trimmed: the index centred with nothing left on the pedals.
export const trimmed = (w: EfatoWorld) => Math.abs(pedalLoad(w)) <= TRIM_FREE && Math.abs(w.r.slipDeg) <= BETA_CENTRED_DEG;
// Consider both the heading trend and position. At the instant of failure
// the correct response is towards the live engine even as N1 starts to fall.
export function runwayCue(w: EfatoWorld) {
  const { f, r } = w;
  const live = w.plan.side === "L" ? 1 : -1;
  const along = f.rudder * live;
  const demand = f.need * ASYM_GROUND - r.trackErrDeg * 0.2 - r.crossM * 0.05;
  const error = demand - f.rudder;
  const first = along < 0.04 && Math.abs(r.trackErrDeg) < 0.1 && Math.abs(r.crossM) < 0.1;
  const dir = first ? live : Math.abs(error) < 0.055 ? 0 : Math.sign(error);
  const pedal = dir > 0 ? "Right" : "Left";
  const ease = f.rudder * dir < 0 && demand * f.rudder >= 0;
  const text =
    dir === 0
      ? "Hold rudder"
      : ease
        ? f.rudder > 0
          ? "Ease right rudder"
          : "Ease left rudder"
        : f.rudder * dir > 0.04
          ? "More " + pedal.toLowerCase() + " rudder"
          : pedal + " rudder, now";
  return { text, side: dir === 0 ? undefined : dir > 0 ? ("R" as const) : ("L" as const) };
}
export function observe(w: EfatoWorld, prev: EfatoWorld, h: Hands, dt: number) {
  const { marks: m, handling: a, f, r } = w;
  if (!m.fail) return;
  if (m.rotateT && (!m.liftoff || f.t - m.liftoff.t < 2)) {
    a.rotationBank = Math.max(a.rotationBank, Math.abs(r.bankDeg));
    if (!m.liftoff && r.pitchDeg > 1 && r.pitchDeg < 8 && h.stickY <= 0) a.interrupted = true;
  }
  if (h.lever < P.leverMct - DETENT && !m.greenDotT) a.earlyThrust = true;
  if (f.af.af.ap1 || f.af.af.ap2 || (w.plan.kind === "FIRE" && w.ecam.leverT === null)) return;
  const v = f.rudder * (w.plan.side === "L" ? 1 : -1);
  if (f.s.onGround) {
    if (v < -0.06 && a.responseS === null) {
      a.wrongFoot = true;
      a.first ??= "First input was toward the failed engine.";
    }
    if (v > 0.06) a.responseS ??= f.t - m.fail.t;
    if (a.responseS === null && f.t - m.fail.t > 1) a.first ??= "The nose started to swing before you applied corrective rudder.";
  } else if (Math.abs(f.need) > 0.12) {
    if (
      Math.abs(h.stickX) > 0.12 &&
      Math.abs(r.slipDeg) > BETA_CENTRED_DEG &&
      Math.abs(f.rudder - f.need) > 0.12 &&
      Math.abs(r.bankDeg) < 7
    )
      a.rollS += dt;
    if (a.rollS > 0.6) a.first ??= "Roll input left the sideslip uncorrected.";
    if (
      (h.pedals === null || h.releasing) &&
      Math.abs(prev.f.rudder - prev.f.trim) > 0.08 &&
      Math.abs(prev.f.need - prev.f.trim) > 0.08 &&
      !prev.f.af.af.ap1
    ) {
      a.released = true;
      a.first ??= "Pedal pressure came off before the trim took the load.";
    }
    if (h.trim && Math.abs(f.trim - f.need) > 0.06 && h.trim * (f.need - f.trim) < 0) a.wrongTrim = true;
    if (h.trim && Math.abs(r.slipDeg) > BETA_CENTRED_DEG) a.earlyTrim = true;
  }
  // Count substantial reversals, ignoring minor corrections near a hold.
  if (!a.direction || (v - a.extreme) * a.direction < -0.15) {
    if (Math.abs(v - a.extreme) > 0.15) {
      if (a.direction) a.reversals++;
      a.direction = Math.sign(v - a.extreme);
      a.extreme = v;
    }
  } else if ((v - a.extreme) * a.direction > 0) a.extreme = v;
}
