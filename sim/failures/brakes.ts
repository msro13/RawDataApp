// LOSS OF BRAKING (FCOM PRO-ABN-32 p.255; QRH 32.01A p.65; FCTM AO-032
// p.270-271): the normal braking lost (neither the pedals nor the autobrake
// brake); in some runs the alternate braking with it (the user's choice of
// 8 Dec 2026: mixed, as the QRH has it). The A/SKID & N/W STRG switch, the
// BRAKES PRESS triple indicator (the yellow system's pressure, left and
// right, and its accumulator's), and the parking brake on the accumulator.
// Without anti-skid a wheel braked too hard at speed locks, and a wheel
// locked long enough bursts its tyre. Pure; the game steps it before the
// flight model (sim/game/tick.ts), which takes the friction it gives. The
// pressures, times and shares are the game's estimates.
import { MS_TO_KT } from "../units";

// What happens on this landing: the alternate braking works once A/SKID &
// N/W STRG is off, or does not (then only the parking brake brakes).
export type BrakePlan = { alternate: boolean };

// The crew's brake controls: the toe brakes (0..1, both pedals), the
// switch, the parking brake handle (on while held).
export type BrakeControls = { pedals: number; askidOff: boolean; parkBrk: boolean };

// The pedals' full travel gives the yellow system's pressure, progressively
// (the square of the travel: 1,000 PSI at 58 % of it, for a finger on a
// screen).
export const ALT_MAX_PSI = 3000;
export const pedalPsi = (pedals: number) => ALT_MAX_PSI * Math.min(1, Math.max(0, pedals)) ** 2;
// The QRH's limit without anti-skid; judged with this tolerance (a finger).
export const MAX_BRK_PSI = 1000;
export const MAX_BRK_TOLERANCE_PSI = 100;
// The pressure that gives all the grip there is.
export const FULL_GRIP_PSI = 2000;
// Above this, faster than LOW_GS_KT, a wheel without anti-skid locks after
// LOCK_AFTER_S; locked for BURST_AFTER_S its tyre bursts. Below LOW_GS_KT
// any pressure is fine ("at low ground speed, adjust as required").
export const LOCK_PSI = 1300;
export const LOW_GS_KT = 20;
export const LOCK_AFTER_S = 0.3;
export const BURST_AFTER_S = 1.0;
// A locked wheel slides: this share of the grip; on burst tyres, less.
export const LOCKED_SHARE = 0.45;
export const BURST_SHARE = 0.3;
// The yellow brake accumulator: charged, and what each parking brake
// application and each second of it costs. The parking brake gives the
// accumulator's pressure, at most PARK_PSI.
export const ACCU_PSI = 3000;
export const PARK_PSI = 2500;
const ACCU_PER_APP_PSI = 250;
const ACCU_PER_S_PSI = 150;
// Uneven braking from the parking brake (felt at each application, the
// QRH's note), and a burst tyre's pull: yaw rates the rudder can hold.
const PARK_SPLIT = 0.08; // the indicator's left and right differ by this share
const PARK_YAW_DPS = 1.2;
const BURST_YAW_DPS = 1.0;
const D2R = Math.PI / 180;

export type BrakeState = {
  accuPsi: number;
  leftPsi: number; // as the indicator reads them
  rightPsi: number;
  lockS: number; // over LOCK_PSI at speed, continuously
  locked: boolean;
  burst: boolean;
  parkOn: boolean;
  parkHoldS: number; // this application's
  apps: number; // parking brake applications
  side: 1 | -1; // which way the next application pulls (and a burst tyre)
};

export const brakesInit = (seed: number): BrakeState => ({
  accuPsi: ACCU_PSI,
  leftPsi: 0,
  rightPsi: 0,
  lockS: 0,
  locked: false,
  burst: false,
  parkOn: false,
  parkHoldS: 0,
  apps: 0,
  side: seed % 2 === 0 ? 1 : -1,
});

// What the wheels give the flight model (Inputs.wheelBrakes).
export type BrakeWheels = { share: number; nwsOff: boolean; yawRate: number };

export type BrakeStepOut = {
  state: BrakeState;
  wheels: BrakeWheels;
  psi: number; // the pressure braking (the higher side)
  altPsi: number; // of it, the pedals' in alternate
  gsKt: number;
  newApp: boolean; // a parking brake application began this step
  burstNow: boolean;
};

export function brakeStep(
  st: BrakeState,
  plan: BrakePlan,
  c: BrakeControls,
  m: { gsMs: number; onGround: boolean },
  dt: number
): BrakeStepOut {
  const gsKt = m.gsMs * MS_TO_KT;
  // The pedals reach the brakes only in alternate, and only if it works.
  const altPsi = c.askidOff && plan.alternate ? pedalPsi(c.pedals) : 0;
  // The parking brake: the accumulator's pressure, each application
  // costing some of it.
  const newApp = c.parkBrk && !st.parkOn;
  let accuPsi = st.accuPsi;
  let parkHoldS = c.parkBrk ? (newApp ? 0 : st.parkHoldS + dt) : 0;
  if (newApp) accuPsi -= ACCU_PER_APP_PSI;
  if (c.parkBrk) accuPsi -= ACCU_PER_S_PSI * dt;
  accuPsi = Math.max(0, accuPsi);
  const parkPsi = c.parkBrk ? Math.min(accuPsi, PARK_PSI) : 0;
  const side: 1 | -1 = newApp && st.apps > 0 ? (st.side === 1 ? -1 : 1) : st.side;
  const apps = st.apps + (newApp ? 1 : 0);
  const psi = Math.max(altPsi, parkPsi);
  const split = parkPsi > altPsi ? PARK_SPLIT * side : 0;
  const leftPsi = psi * (1 + split);
  const rightPsi = psi * (1 - split);
  // Without anti-skid: too much pressure at speed locks the wheels, and a
  // wheel locked long enough bursts its tyre.
  const rolling = m.onGround && m.gsMs > 0.5;
  const fast = rolling && gsKt > LOW_GS_KT;
  const lockS = fast && psi > LOCK_PSI ? st.lockS + dt : 0;
  const locked = lockS >= LOCK_AFTER_S;
  const burstNow = !st.burst && lockS >= LOCK_AFTER_S + BURST_AFTER_S;
  const burst = st.burst || burstNow;
  let share = Math.min(1, psi / FULL_GRIP_PSI);
  if (locked) share = Math.min(share, LOCKED_SHARE);
  if (burst) share = Math.min(share, BURST_SHARE);
  if (!m.onGround) share = 0;
  // Uneven braking pulls the nose: the parking brake's, a burst tyre's.
  let yawDps = 0;
  if (rolling && parkPsi > altPsi) yawDps += PARK_YAW_DPS * side * Math.min(1, parkPsi / FULL_GRIP_PSI);
  if (rolling && burst) yawDps += BURST_YAW_DPS * st.side * Math.min(1, gsKt / 60);
  return {
    state: { accuPsi, leftPsi, rightPsi, lockS, locked, burst, parkOn: c.parkBrk, parkHoldS, apps, side },
    wheels: { share, nwsOff: c.askidOff, yawRate: yawDps * D2R },
    psi,
    altPsi,
    gsKt,
    newApp,
    burstNow,
  };
}

// ---- The drill's figures ----

// What the crew did and how the aircraft stopped, from the touchdown (the
// alert: the brakes do nothing); things done before it count as at once.
export type BrakeRun = {
  sys: BrakeState;
  revMaxT: number | null;
  switchT: number | null; // A/SKID & N/W STRG OFF
  pedalsAtSwitch: number; // the pedals as it was switched
  psiAtSwitch: number; // the pressure that gave at once
  pressT: number | null; // the pedals pressed after it
  parkT: number | null; // the first parking brake application
  parkFirstKt: number | null;
  parkLongestS: number; // the longest application faster than LOW_GS_KT
  altPsiMax: number; // the pedals' highest pressure faster than LOW_GS_KT
  overS: number; // and how long it was over the limit
  burstKt: number | null; // the tyres burst at this ground speed
  tdDistM: number | null; // the touchdown, past the threshold
  stopT: number | null;
  stopDistM: number | null; // where it stopped, past the threshold
  maxCrossM: number; // the furthest off the centreline on the ground
  excursion: "end" | "side" | null;
};

export const brakeRunInit = (seed: number): BrakeRun => ({
  sys: brakesInit(seed),
  revMaxT: null,
  switchT: null,
  pedalsAtSwitch: 0,
  psiAtSwitch: 0,
  pressT: null,
  parkT: null,
  parkFirstKt: null,
  parkLongestS: 0,
  altPsiMax: 0,
  overS: 0,
  burstKt: null,
  tdDistM: null,
  stopT: null,
  stopDistM: null,
  maxCrossM: 0,
  excursion: null,
});

// Pedals this far down count as pressed; a lever this far into reverse is
// MAX REV; slower than this the aircraft has stopped.
export const PEDALS_PRESSED = 0.05;
export const REV_MAX_LEVER = -0.95;
export const STOPPED_KT = 1;
// The runway past the threshold (Malé's 36: its LDA), and how far off the
// centreline the wheels leave it (45 m wide, and its shoulders).
export const RUNWAY_SIDE_M = 30;

export type BrakeRunView = {
  since: number; // since the touchdown (0 before it)
  out: BrakeStepOut;
  controls: BrakeControls;
  lever: number;
  onGround: boolean;
  distM: number; // past the threshold
  crossM: number;
  runwayEndM: number;
  dt: number;
};

export function brakeRunStep(b: BrakeRun, v: BrakeRunView): BrakeRun {
  const { out, controls: c, since, dt } = v;
  const r: BrakeRun = { ...b, sys: out.state };
  const fast = out.gsKt > LOW_GS_KT;
  if (r.revMaxT === null && v.onGround && v.lever <= REV_MAX_LEVER) r.revMaxT = since;
  if (r.switchT === null && c.askidOff) {
    r.switchT = since;
    r.pedalsAtSwitch = c.pedals;
    r.psiAtSwitch = out.altPsi;
  }
  if (r.switchT !== null && r.pressT === null && c.askidOff && c.pedals > PEDALS_PRESSED) r.pressT = since;
  if (out.newApp && r.parkT === null && v.onGround) {
    r.parkT = since;
    r.parkFirstKt = out.gsKt;
  }
  if (c.parkBrk && fast && v.onGround) r.parkLongestS = Math.max(r.parkLongestS, out.state.parkHoldS);
  if (fast && v.onGround) {
    r.altPsiMax = Math.max(r.altPsiMax, out.altPsi);
    if (out.altPsi > MAX_BRK_PSI + MAX_BRK_TOLERANCE_PSI) r.overS += dt;
  }
  if (out.burstNow) r.burstKt = out.gsKt;
  if (v.onGround) {
    if (r.tdDistM === null) r.tdDistM = v.distM;
    r.maxCrossM = Math.max(r.maxCrossM, Math.abs(v.crossM));
    if (r.excursion === null && v.distM > v.runwayEndM) r.excursion = "end";
    if (r.excursion === null && Math.abs(v.crossM) > RUNWAY_SIDE_M) r.excursion = "side";
    if (r.stopT === null && out.gsKt < STOPPED_KT) {
      r.stopT = since;
      r.stopDistM = v.distM;
    }
  }
  return r;
}
