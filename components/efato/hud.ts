// What the practice's displays, strip and buttons show at a moment, all
// from the exercise's state: redrawn about ten times a second. Pure.
import { fcuView, hdgText, type FcuView } from "@/components/flightgame/fcu/display";
import type { FmaMemory } from "@/components/flightgame/pfd/pfdData";
import type { PFDData } from "@/components/flightgame/pfd/PFD";
import { aloft, pedalLoad, runwayCue, strokeOf } from "@/sim/efato/handling";
import { thrustS } from "@/sim/efato/flight";
import { apOn, questionOf, type EfatoWorld, type Line, type Tap } from "@/sim/efato/game";
import type { Cue } from "@/sim/efato/coach";
import { indications, leverN1, type Indications } from "@/sim/efato/engines";
import type { Side } from "@/sim/efato/technique";

import type { Guarded } from "./CrewStrip";
import { answersOf, deckOf, ecamPage, efatoPfd, type DeckButton } from "./display";
import type { EwdData } from "./EngineDisplay";
import type { LeverMode } from "./levers";

// The rudder trim's window: its full travel, 20° either way.
const TRIM_FULL_DEG = 20;

export type Hud = {
  pfd: PFDData;
  fcu: FcuView;
  track: string;
  verified: boolean;
  notice: string | null;
  airborne: boolean;
  correcting: boolean;
  lift: string; // the pedals' upward stroke, when it does something
  captionSide: Side; // of the pedals, clear of the knob
  motion: string;
  load: string;
  trimText: string;
  ewd: EwdData;
  lines: readonly Line[];
  cue: { text: string; why: string; wait: boolean } | null;
  guarded: Guarded | null;
  damage: boolean; // the pilot monitoring asks what the E/WD shows
  // The gear and the flaps as the pilot monitoring has set them.
  config: { gearDown: boolean; gearPos: number; flaps: number };
  deck: readonly DeckButton[];
  answers: readonly DeckButton[] | null;
  // Where the coach points.
  tap: Tap | null;
  stick: boolean;
  rudder: Side | null;
  trim: Side | null;
  speed: boolean; // the speed knob
  lever: Side | "BOTH" | null;
  levers: LeverMode;
  trimDeg: number;
  ap: boolean;
  master: "WARN" | "CAUT" | null;
  clock: string; // the take-off thrust's time, or MCT once it is set
};

const round = (i: Indications): Indications => ({
  n1: Math.round(i.n1 * 10) / 10,
  egtC: Math.round(i.egtC),
  n2: Math.round(i.n2 * 10) / 10,
  ff: Math.round(i.ff / 20) * 20,
  oilPsi: Math.round(i.oilPsi),
  vib: Math.round(i.vib * 10) / 10,
});
const clockOf = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function hudOf(
  w: EfatoWorld,
  now: Cue, // the coach's, also on a check, where it is not shown
  headingDeg: number,
  accelMs2: number,
  memory: FmaMemory | null
): { hud: Hud; memory: FmaMemory } {
  const { f, ecam: e, plan } = w;
  const pfd = efatoPfd(w, headingDeg, accelMs2, memory);
  const both = indications(w);
  const q = questionOf(w);
  const cue = plan.coached && !w.doomed ? now : null;
  const target = cue?.target ?? null;
  const levers: LeverMode = q?.ask === "LEVER" ? "APART" : e.leverT === null ? "TOGETHER" : "LIVE";
  const dir = (v: number, precision: number) =>
    (Math.abs(v) < 0.5 * 10 ** -precision ? "" : v < 0 ? "L" : "R") + Math.abs(v).toFixed(precision);
  const load = pedalLoad(w);
  const up = aloft(w);
  const stroke = strokeOf(w);
  const runway = !up && plan.kind !== "FIRE" && plan.coached && f.dead ? runwayCue(w) : null;
  const gearDue = w.marks.positiveT !== null && w.gearDown && !w.hands.some((h) => h.do === "GEAR_UP");
  const flash = Math.floor(f.t * 2) % 2 === 0;
  return {
    memory: pfd.memory,
    hud: {
      pfd: pfd.data,
      fcu: fcuView(f.af.af, w.presets, f.t),
      verified: w.handling.verified,
      track: f.af.af.lateral === "RWY TRK" ? "RWY " + hdgText(f.af.af.holdTrackDeg) + "°" : (f.af.af.lateral ?? "—"),
      correcting: now.target === "STICK" || now.target === "RUDDER" || now.target === "TRIM",
      airborne: up,
      notice: w.notice && f.t < w.notice.until ? w.notice.text : null,
      lift: stroke === null ? "" : `↑ ${stroke}`,
      captionSide: f.rudder < -0.1 ? "R" : "L",
      motion: up
        ? apOn(w)
          ? "AP 1"
          : "BANK " + dir(w.r.bankDeg, 1) + "°"
        : !plan.coached
          ? ""
          : "RWY " +
            dir(w.r.crossM, 1) +
            " m  " +
            (w.r.headingErrDeg < -1e-7 ? "◀ " : w.r.headingErrDeg > 1e-7 ? "▶ " : "") +
            Math.abs(w.r.headingErrDeg).toFixed(1) +
            "°",
      load: apOn(w) ? "AUTO" : "LOAD " + dir(load * 100, 0) + "%",
      trimText: up || (plan.aircraft === "A350" && f.dead) ? "RUD TRIM " + dir(f.trim * TRIM_FULL_DEG, 1) : "",
      ewd: {
        engines: { L: round(both.L), R: round(both.R) },
        tlaN1: Math.round(leverN1(w) * 10) / 10,
        flaps: String(w.flapsLever),
        flapsMoving: f.s.confPos !== f.s.confTarget,
        gear: f.s.gearPos >= 1 ? "DN" : f.s.gearPos <= 0 ? "UP" : "MOVING",
        page: ecamPage(w),
        flashOn: flash,
      },
      lines: w.lines.slice(-4),
      cue: cue && { text: cue.text, why: cue.why, wait: cue.wait === true },
      guarded:
        q?.ask === "CONFIRM" && (e.step === "MASTER" || e.step === "FIRE_PB")
          ? { control: e.step, hand: q.side, fire: plan.kind === "FIRE" ? plan.side : null }
          : null,
      damage: q?.ask === "DAMAGE",
      config: { gearDown: w.gearDown, gearPos: Math.round(f.s.gearPos * 20) / 20, flaps: w.flapsLever },
      deck: deckOf(w),
      answers: answersOf(w),
      tap:
        gearDue && plan.coached
          ? "GEAR_UP"
          : target === null || target === "STICK" || target === "RUDDER" || target === "TRIM" || target === "LEVER" || target === "SPEED"
            ? null
            : target,
      stick: target === "STICK",
      rudder: runway?.side ?? (target === "RUDDER" ? (cue?.side ?? null) : null),
      trim: target === "TRIM" ? (cue?.side ?? null) : null,
      speed: target === "SPEED",
      lever: target === "LEVER" ? (levers === "TOGETHER" ? "BOTH" : plan.side === "L" ? "R" : "L") : target === "LEVER_1" ? "L" : target === "LEVER_2" ? "R" : null,
      levers,
      trimDeg: Math.round(f.trim * TRIM_FULL_DEG * 10) / 10,
      ap: apOn(w),
      master: w.master,
      clock: w.marks.mct && !w.lvrMct ? "MCT" : clockOf(thrustS(f)),
    },
  };
}
