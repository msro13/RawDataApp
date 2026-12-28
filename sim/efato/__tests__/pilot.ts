// A scripted pilot flying for the engine failure after take-off: flies the
// flight director by hand, keeps the index centred with the feet, trims,
// and gives each order when the manuals ask for it. A test takes away or
// changes a habit to see what the crew and the debrief make of it.
import { stable } from "../handling";
import { P, type EfatoPlan } from "../flight";
import { apOn, efatoInit, efatoTick, questionOf, yawing, type EfatoWorld, type Hands, type Tap } from "../game";
import { TAKEOFF } from "../technique";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const DT = 1 / 60;
// How far the trim is from the rudder needed, which a pilot reads off the
// index and the marks.
export const trimOff = (w: EfatoWorld) => w.f.need - w.f.trim;

export const PLAN: EfatoPlan = {
  aircraft: "A320",
  kind: "FLAMEOUT",
  side: "L",
  at: { on: "RUNWAY", kt: TAKEOFF.v1Kt },
  coached: false,
  slip: null,
  secondAgent: false,
};

export type Habits = {
  hands?: (w: EfatoWorld, h: Hands) => Hands;
  // Each order, by the world: null, or not listed, leaves the usual moment.
  taps?: (w: EfatoWorld, usual: Tap[]) => Tap[];
  from?: (w: EfatoWorld) => EfatoWorld; // what else is done, before each step
  maxS?: number;
  each?: (w: EfatoWorld) => void;
};

export function goodHands(w: EfatoWorld): Hands {
  const { r, f, marks: m } = w;
  const h: Hands = { stickX: 0, stickY: 0, lever: P.leverMct, pedals: null, trim: 0 };
  if (f.s.onGround) {
    if (r.casKt >= TAKEOFF.vrKt) h.stickY = 0.95;
    h.pedals = clamp(f.need * 1.1 - r.crossM * 0.05 - r.trackErrDeg * 0.2, -1, 1);
    return h;
  }
  if (!apOn(w)) {
    const fd = f.af.fd;
    if (fd) {
      h.stickY = clamp((fd.pitchDeg - r.pitchDeg) * 0.12, -0.45, 0.45);
      h.stickX = clamp((fd.bankDeg - r.bankDeg) * 0.06, -0.45, 0.45);
    }
    // The feet centre the index, the trim takes the load off them.
    h.pedals = f.need;
    if (m.gear && Math.abs(trimOff(w)) > 0.02) h.trim = trimOff(w) > 0 ? 1 : -1;
  }
  if (w.lvrMct && w.climbing && f.t - (m.climb?.t ?? 0) > 3) {
    // The mode read, then CL, then back to MCT.
    h.lever = f.s.flexFrac > 0 ? P.leverCl : P.leverMct;
  }
  return h;
}

export function goodTaps(w: EfatoWorld): Tap[] {
  const { r, marks: m, ecam: e } = w;
  const q = questionOf(w);
  if (q && w.f.t - e.since > 1.2) {
    const no = w.plan.side === "L" ? 1 : 2;
    if (q.ask === "LEVER") return [no === 1 ? "LEVER_1" : "LEVER_2"];
    if (q.ask === "DAMAGE") return [w.plan.kind === "DAMAGE" ? "DAMAGE" : "NO_DAMAGE"];
    if (q.ask === "CLEAR") return ["CLEAR_ENG"];
    if (q.ask === "REMOVE") return ["REMOVE_STATUS"];
    return [q.side === w.plan.side ? "CONFIRM" : "NEGATIVE"];
  }
  if (m.positiveT !== null && w.gearDown && w.f.t - m.positiveT > 1) return ["GEAR_UP"];
  if (!m.fail) return [];
  if (m.mayday && w.f.af.af.athr === "OFF" && w.f.s.thrustCmd > 0) return ["ATHR"];
  const trimmed = Math.abs(trimOff(w)) < 0.04;
  if (
    stable(w) &&
    !m.ap &&
    !apOn(w) &&
    r.raFt > 120 &&
    w.f.t - (m.liftoff?.t ?? Infinity) > 6 &&
    (trimmed || !yawing(w)) &&
    w.f.t - m.fail.t > 4
  )
    return ["AP"];
  // Each once the one before has been said and answered.
  if (apOn(w) && !w.handling.verified && w.f.t - (m.ap?.t ?? 0) > 2) return ["VERIFY"];
  // The radio waits for the confirmations: never in the middle of them.
  const quiet = !e.on || e.step === "RELIGHT" || e.step === "AGENT1" || e.step === "FIRE_OUT";
  if (m.ap && !m.mayday && quiet && w.f.t - m.ap.t > 6) return ["MAYDAY"];
  if (stable(w) && !m.ecam && r.heightFt > TAKEOFF.ecamMinFt + 10 && m.alertT !== null && e.title) return ["ECAM"];
  if (e.secured && !m.stop && w.f.t - e.secured.t > 1) return ["STOP_ECAM"];
  if (!w.levelled && e.secured && !e.on && r.heightFt >= TAKEOFF.eoAccFt) return ["LEVEL_OFF"];
  if (w.levelled && !m.flaps1 && r.casKt >= r.fKt) return ["FLAPS_1"];
  if (w.flapsLever === 1 && !m.flaps0 && r.casKt >= r.sKt) return ["FLAPS_0"];
  if (w.levelled && w.flapsLever === 0 && !w.climbing && r.casKt >= r.greenDotKt - 1) return ["OP_CLB"];
  if (m.mct && !m.resume && w.f.t - m.mct.t > 4) return ["CONTINUE_ECAM"];
  if (e.status !== null && w.f.t - e.status > 2) return ["AFTER_TO"];
  return [];
}

export function fly(plan: Partial<EfatoPlan> = {}, habits: Habits = {}): EfatoWorld {
  let w = efatoInit({ ...PLAN, ...plan });
  const end = habits.maxS ?? 420;
  let last = -1;
  while (!w.ended && w.f.t < end) {
    if (habits.from) w = habits.from(w);
    const good = goodHands(w);
    const hands = habits.hands ? habits.hands(w, good) : good;
    // One order a moment, as a thumb gives them.
    let taps: Tap[] = [];
    if (w.f.t - last > 0.5) {
      const usual = goodTaps(w);
      taps = habits.taps ? habits.taps(w, usual) : usual;
      if (taps.length > 0) last = w.f.t;
    }
    w = efatoTick(w, hands, taps, DT).world;
    habits.each?.(w);
  }
  return w;
}
