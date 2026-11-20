// Levers and surfaces: slats/flaps, landing gear, speedbrakes, ground
// spoilers, reversers, autobrake and the FLEX setting. Each step reads the
// crew's inputs (omitted = unchanged) and moves the surfaces at their rates.
import { confIndex, ladderLength } from "./aero";
import { DETENT } from "./engines";
import type { Inputs } from "./integrator";
import { FLAPS_LEVER_CONF, type AircraftProfile, type AutobrakeMode } from "./profile";
import type { AircraftState } from "./state";
import { PHYS } from "../units";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const moveToward = (v: number, target: number, maxDelta: number) =>
  v + clamp(target - v, -maxDelta, maxDelta);

export type Systems = Pick<
  AircraftState,
  | "flapsLever"
  | "confTarget"
  | "confPos"
  | "takeoffConf"
  | "gearDown"
  | "gearPos"
  | "speedbrakeLever"
  | "speedbrakePos"
  | "spoilersArmed"
  | "groundSpoilerPos"
  | "reverser"
  | "autobrake"
  | "autobrakeSel"
  | "autobrakeActive"
  | "autobrakeTimer"
  | "flexFrac"
>;

export type SystemsContext = {
  onGround: boolean;
  casKt: number;
  lever: number; // thrust lever, negative = reverse
  // α-prot, α-floor or levers beyond MCT: the speedbrakes retract.
  speedbrakeInhibit: boolean;
};

// The DECEL light in the armed mode's pushbutton: on the ground after the
// touchdown, decelerating at 80 % of the mode's rate or more (the profile's
// LO and MED rates; MAX all the friction there is), whatever does the
// braking. General A320 knowledge (FCOM DSC-32-30), to check.
export const DECEL_SHARE = 0.8;
export function autobrakeDecelLit(p: AircraftProfile, s: AircraftState): boolean {
  const br = p.brakes;
  if (!br || s.autobrake === "OFF" || !s.onGround || !s.landed) return false;
  const rate =
    s.autobrake === "LO" ? br.autobrakeDecel.LO : s.autobrake === "MED" ? br.autobrakeDecel.MED : br.muMax * PHYS.g;
  return -s.vDot >= DECEL_SHARE * rate;
}

// Everything stowed, clean, gear down.
export const SYSTEMS_DEFAULT: Systems = {
  flapsLever: 0,
  confTarget: 0,
  confPos: 0,
  takeoffConf: false,
  gearDown: true,
  gearPos: 1,
  speedbrakeLever: 0,
  speedbrakePos: 0,
  spoilersArmed: false,
  groundSpoilerPos: 0,
  reverser: 0,
  autobrake: "OFF",
  autobrakeSel: "OFF",
  autobrakeActive: false,
  autobrakeTimer: 0,
  flexFrac: 0,
};

// Ladder index the slats and flaps go to for a lever position. Lever 1
// gives CONF 1+F on the ground (take-off) and when coming back from CONF 2
// or more below the auto-retraction speed; CONF 1 (slats only) otherwise.
// Above that speed 1+F retracts to CONF 1 and does not come back.
export function confTargetFor(
  p: AircraftProfile,
  lever: number,
  onGround: boolean,
  current: number,
  casKt: number
): number {
  const hl = p.highLift;
  if (!hl) return 0;
  const id = FLAPS_LEVER_CONF[lever];
  const onePlusF = confIndex(p, "1+F");
  if (
    id === "1" &&
    onePlusF > 0 &&
    (onGround || (current >= onePlusF && casKt < hl.autoRetractKt))
  ) {
    return onePlusF;
  }
  const k = confIndex(p, id);
  return k >= 0 ? k : current;
}

// The surfaces move one ladder row at a time, each row change taking that
// row's transit time.
export function moveAlongLadder(
  p: AircraftProfile,
  pos: number,
  target: number,
  dt: number
): number {
  const configs = p.highLift?.configs;
  if (!configs) return 0;
  let left = dt;
  while (left > 0 && pos !== target) {
    const up = target > pos;
    const row = up ? Math.floor(pos) + 1 : Math.ceil(pos);
    const transitS = configs[row - 1].transitS;
    const end = up ? Math.min(row, target) : Math.max(row - 1, target);
    const need = Math.abs(end - pos) * transitS;
    if (need <= left) {
      pos = end;
      left -= need;
    } else {
      pos += ((up ? 1 : -1) * left) / transitS;
      left = 0;
    }
  }
  return pos;
}

export function systemsStep(
  p: AircraftProfile,
  s: AircraftState,
  i: Inputs,
  dt: number,
  ctx: SystemsContext
): Systems {
  // Slats and flaps
  const hl = p.highLift;
  const flapsLever = hl
    ? clamp(Math.round(i.flapsLever ?? s.flapsLever), 0, FLAPS_LEVER_CONF.length - 1)
    : 0;
  const confTarget = hl
    ? Math.min(
        confTargetFor(p, flapsLever, ctx.onGround, s.confTarget, ctx.casKt),
        ladderLength(p) - 1
      )
    : 0;
  const confPos = hl ? moveAlongLadder(p, s.confPos, confTarget, dt) : 0;
  // Take-off VLS (1.13 VS) on the ground, at take-off and after a touch
  // and go, until one step of flaps is retracted (FCOM PRO-SUP-10 p.799).
  const takeoffConf =
    !!hl && (ctx.onGround || (s.takeoffConf && confTarget >= s.confTarget));

  // Landing gear: it cannot retract with weight on the wheels.
  const gear = p.gear;
  const gearDown = !gear || ctx.onGround ? true : (i.gearDown ?? s.gearDown);
  const gearPos =
    !gear || ctx.onGround
      ? 1
      : moveToward(s.gearPos, gearDown ? 1 : 0, dt / (gearDown ? gear.extendS : gear.retractS));

  // Speedbrakes: in flight only, inhibited in CONF FULL.
  const sb = p.speedbrake;
  const speedbrakeLever = sb ? clamp(i.speedbrakeLever ?? s.speedbrakeLever, 0, 1) : 0;
  const sbAllowed =
    !ctx.onGround && !ctx.speedbrakeInhibit && FLAPS_LEVER_CONF[flapsLever] !== "FULL";
  const speedbrakePos = sb
    ? moveToward(s.speedbrakePos, sbAllowed ? speedbrakeLever : 0, dt / sb.fullS)
    : 0;

  // Ground spoilers: armed, they extend at touchdown with the levers at idle,
  // or in a rejected take-off above minArmedRtoKt, and stay out until the
  // levers are advanced or the spoilers disarmed. Reverse selection extends
  // them even when not armed.
  const gs = p.groundSpoilers;
  const spoilersArmed = gs ? (i.spoilersArmed ?? s.spoilersArmed) : false;
  const reverseSelected = ctx.lever < 0;
  // A bounce (gear model: still landing, off the ground) keeps them out
  // while the levers stay at idle (general A320 knowledge, to check against
  // FCOM DSC-27).
  const bounce = !!p.landingGear && !ctx.onGround && s.landed && s.groundSpoilerPos > 0;
  const extend =
    !!gs &&
    (ctx.onGround || bounce) &&
    (reverseSelected ||
      (spoilersArmed &&
        ctx.lever <= p.idleLeverMax &&
        (s.landed || ctx.casKt > gs.minArmedRtoKt || s.groundSpoilerPos > 0)));
  const groundSpoilerPos = gs
    ? moveToward(s.groundSpoilerPos, extend ? 1 : 0, dt / gs.fullS)
    : 0;

  // Reversers deploy on the ground only.
  const rv = p.reverser;
  const reverser = rv
    ? moveToward(s.reverser, ctx.onGround && reverseSelected ? 1 : 0, dt / rv.deployS)
    : 0;

  // Autobrake: a new selection arms it; pedals or the ground spoilers
  // retracting disarm it. It brakes once the ground spoilers have been out
  // for the mode's delay. A press of a mode's pushbutton (autobrakePb)
  // disarms that mode when it is the armed one (FCOM LIM-32 p.1080), and
  // otherwise arms it.
  // The game's rule (autobrakeAtTouchdown; decided 18 Nov 2026, the user:
  // the autobrake on every landing): the delay runs from the touchdown,
  // with or without the ground spoilers and whatever the thrust levers do;
  // it disarms with its pushbutton, or with the levers at FLX/MCT or TOGA on
  // the ground (a touch and go: no braking against take-off thrust).
  const br = p.brakes;
  let autobrakeSel: AutobrakeMode = s.autobrakeSel;
  let autobrake: AutobrakeMode = "OFF";
  let autobrakeTimer = 0;
  let autobrakeActive = false;
  if (br) {
    autobrakeSel = i.autobrake ?? s.autobrakeSel;
    autobrake = autobrakeSel !== s.autobrakeSel ? autobrakeSel : s.autobrake;
    if (i.autobrakePb) {
      autobrake = autobrake === i.autobrakePb ? "OFF" : i.autobrakePb;
      autobrakeSel = autobrake;
    }
    if (ctx.onGround && (i.brakes ?? 0) > br.pedalDisarm) autobrake = "OFF";
    const atTouchdown = !!i.autobrakeAtTouchdown;
    const rolling = atTouchdown ? ctx.onGround && s.landed : extend;
    if (atTouchdown) {
      if (rolling && ctx.lever >= p.leverMct - DETENT) autobrake = "OFF";
    } else if (s.autobrakeTimer > 0 && !extend) {
      autobrake = "OFF";
    }
    autobrakeTimer = rolling ? s.autobrakeTimer + dt : 0;
    const delay =
      autobrake === "LO"
        ? br.autobrakeDelayS.LO
        : autobrake === "MED"
          ? br.autobrakeDelayS.MED
          : 0;
    autobrakeActive = autobrake !== "OFF" && rolling && autobrakeTimer >= delay;
  }

  // FLEX: set on the ground; in flight it is lost once the levers leave the
  // FLX/MCT detent (back in the detent they then give MCT).
  const flexFrac = ctx.onGround
    ? clamp(i.flexFrac ?? s.flexFrac, 0, 1)
    : Math.abs(ctx.lever - p.leverMct) < DETENT
      ? s.flexFrac
      : 0;

  return {
    flapsLever,
    confTarget,
    confPos,
    takeoffConf,
    gearDown,
    gearPos,
    speedbrakeLever,
    speedbrakePos,
    spoilersArmed,
    groundSpoilerPos,
    reverser,
    autobrake,
    autobrakeSel,
    autobrakeActive,
    autobrakeTimer,
    flexFrac,
  };
}
