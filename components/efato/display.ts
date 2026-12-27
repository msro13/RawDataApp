// What the engine failure practice's screen shows of the exercise
// (sim/efato), worked out here with no React so the tests read it as the
// pilot does: the E/WD's page, the orders at hand, the answers to a
// question, how fast the time runs, and the PFD.
import { autoflightData, pfdData, pfdLive, type FmaMemory } from "@/components/flightgame/pfd/pfdData";
import type { PfdLive } from "@/components/flightgame/pfd/liveData";
import type { PFDData } from "@/components/flightgame/pfd/PFD";
import { canHurry, cueOf, type Cue } from "@/sim/efato/coach";
import { airborne, apOn, betaTarget, countdownS, failedNo, questionOf, speedTargetKt, type EfatoWorld, type Tap } from "@/sim/efato/game";
import { COURSE_DEG, contextOf, EFATO_ILS, P } from "@/sim/efato/flight";
import { ecamLines, ecamTitle, shutDownLines, TAKEOFF, TECHNIQUE, type EcamStep } from "@/sim/efato/technique";

// --- The E/WD ---

// `HEAD` a page's or a block's heading, white; `NOTE` a line of information,
// green; `INOP` amber.
export type RowTone = "RED" | "AMBER" | "ACTION" | "COND" | "HEAD" | "NOTE" | "INOP";
export type EcamRow = {
  key: string;
  text: string;
  value?: string; // after the dots
  tone: RowTone;
  now?: boolean; // the line being worked
  countS?: number; // what is left to wait on it
};
export type EcamPage = { rows: EcamRow[]; landAsap: "RED" | "AMBER" | null };

export function ecamPage(w: EfatoWorld): EcamPage {
  const { ecam: e, marks: m, plan } = w;
  if (m.alertT === null) return { rows: [], landAsap: null };
  const no = failedNo(w);
  const fire = plan.kind === "FIRE";
  const landAsap = fire ? "RED" : "AMBER";
  const line = (l: { step: EcamStep; label: string; action?: string; cond?: boolean }): EcamRow => {
    const now = e.on && e.step === l.step;
    const left = now ? countdownS(w) : null;
    return {
      key: l.step,
      text: l.cond ? `${l.label} :` : l.label,
      ...(l.action ? { value: l.action } : {}),
      tone: l.cond ? "COND" : "ACTION",
      ...(now ? { now: true } : {}),
      ...(left !== null ? { countS: Math.ceil(left) } : {}),
    };
  };
  const todo = (l: { step: EcamStep }) => !e.done.includes(l.step);

  // Removed: nothing left but LAND ASAP.
  if (e.done.includes("REMOVE")) return { rows: [], landAsap };
  if (e.status !== null) return { rows: statusRows(w), landAsap };
  if (e.secured) {
    return {
      rows: [{ key: "title", text: `ENG ${no} SHUT DOWN`, tone: "AMBER" }, ...shutDownLines().filter(todo).map(line)],
      landAsap,
    };
  }
  const title = ecamTitle(plan.kind, no);
  // Once judged, only the lines that go with it.
  const off: EcamStep[] = fire || e.damage === null ? [] : e.damage ? ["RELIGHT"] : ["DAMAGE", "FIRE_PB", "AGENT1"];
  return {
    rows: [
      { key: "title", text: title.text, tone: title.red ? "RED" : "AMBER" },
      ...ecamLines(plan.kind, no)
        .filter((l) => todo(l) && !off.includes(l.step))
        .map(line),
    ],
    landAsap,
  };
}

// The STATUS page after an engine shut down (A320 FCOM PRO-ABN-70 p.348).
function statusRows(w: EfatoWorld): EcamRow[] {
  const no = failedNo(w);
  const { ecam: e } = w;
  const inop = ["CAT 3 DUAL", `ENG ${no} BLEED`, `PACK ${no}`, "MAIN GALLEY", `GEN ${no}`, no === 1 ? "G ENG 1 PUMP" : "Y ENG 2 PUMP"];
  if (e.fireT !== null) inop.push("WING A.ICE", "AFT CRG HEAT");
  return [
    { key: "status", text: "STATUS", tone: "HEAD" },
    { key: "ldg", text: "LDG DIST PROC", value: "APPLY", tone: "ACTION" },
    ...(e.fireT === null
      ? ([
          { key: "nodmg", text: "IF NO DAMAGE :", tone: "COND" },
          { key: "relight", text: "RELIGHT", value: "CONSIDER", tone: "ACTION" },
        ] as EcamRow[])
      : []),
    { key: "cat3", text: "CAT 3 SINGLE ONLY", tone: "NOTE" },
    { key: "inop", text: "INOP SYS", tone: "HEAD" },
    ...inop.map((text): EcamRow => ({ key: text, text, tone: "INOP" })),
  ];
}

// The rows as text, for a column `chars` wide and `lines` high: dots
// between a label and its action, on two lines where they do not fit on
// one. Where there is not the room for all of them, `more`: the E/WD's
// green arrow.
const wrap = (text: string, chars: number): string[] =>
  text.split(/ (?!:)/).reduce<string[]>((got, word) => {
    const last = got[got.length - 1];
    if (last !== undefined && last.length + word.length + 1 <= chars) got[got.length - 1] = `${last} ${word}`;
    else got.push(word);
    return got;
  }, []);
export type EcamText = { key: string; text: string; tone: RowTone; now: boolean };
export function ecamText(rows: readonly EcamRow[], chars: number, lines: number): { shown: EcamText[]; more: boolean } {
  const out: EcamText[] = [];
  for (const r of rows) {
    // A wait counts down in the place of its seconds.
    const label = r.countS === undefined ? r.text : r.text.replace(/\d+ S\b/, `${r.countS} S`);
    const width = Math.min(chars, 22); // no longer than reads as one line
    const parts =
      r.value === undefined
        ? wrap(label, chars)
        : label.length + r.value.length + 1 <= chars
          ? [label.padEnd(Math.max(width - r.value.length, label.length + 1), ".") + r.value]
          : [...wrap(label, chars), r.value.padStart(width, ".")];
    parts.forEach((text, i) => out.push({ key: `${r.key}${i}`, text, tone: r.tone, now: r.now === true }));
  }
  const fit = Math.max(2, Math.floor(lines));
  return out.length > fit ? { shown: out.slice(0, fit), more: true } : { shown: out, more: false };
}

// --- The orders ---

export type DeckButton = {
  tap: Tap;
  title: string;
  on?: boolean; // lit: the AP
  off?: boolean; // done, nothing more to ask of it
};
// Five orders always at hand, each place moving on to its next as the last
// is done; never sooner or later than the pilot asks (the pilot monitoring
// says when it is too early).
export function deckOf(w: EfatoWorld): DeckButton[] {
  const { ecam: e, marks: m } = w;
  const gearing = !w.gearDown || w.hands.some((h) => h.do === "GEAR_UP");
  const to1 = w.flapsLever < 2 || w.hands.some((h) => h.do === "FLAPS_1");
  const to0 = w.flapsLever < 1 || w.hands.some((h) => h.do === "FLAPS_0");
  const lever: DeckButton = !gearing
    ? { tap: "GEAR_UP", title: "Gear up" }
    : !to1
      ? { tap: "FLAPS_1", title: "Flaps 1" }
      : { tap: "FLAPS_0", title: "Flaps 0", off: to0 };
  const ecam: DeckButton =
    e.status !== null
      ? { tap: "AFTER_TO", title: "After T/O C/L", off: m.afterTo !== null }
      : e.on
        ? { tap: "STOP_ECAM", title: "Stop ECAM" }
        : m.ecam
          ? { tap: "CONTINUE_ECAM", title: "Continue ECAM" }
          : { tap: "ECAM", title: "ECAM actions" };
  const vertical: DeckButton = w.levelled
    ? { tap: "OP_CLB", title: "Pull ALT", off: w.climbing }
    : { tap: "LEVEL_OFF", title: TECHNIQUE[w.plan.aircraft].levelOff.button };
  return [lever, { tap: "AP", title: "AP 1", on: apOn(w) }, { tap: "MAYDAY", title: "Mayday", off: m.mayday !== null }, ecam, vertical];
}

// The answers to the pilot monitoring's question, one where there is only
// the word to give; none for the thrust
// lever, which is the pilot flying's to move.
export function answersOf(w: EfatoWorld): DeckButton[] | null {
  const q = questionOf(w);
  if (q?.ask === "DAMAGE") {
    return [
      { tap: "NO_DAMAGE", title: "No damage" },
      { tap: "DAMAGE", title: "Damage" },
    ];
  }
  if (q?.ask === "CONFIRM") {
    return [
      { tap: "NEGATIVE", title: "Negative" },
      { tap: "CONFIRM", title: "Confirm" },
    ];
  }
  if (q?.ask === "CLEAR") return [{ tap: "CLEAR_ENG", title: "Clear engine" }];
  if (q?.ask === "REMOVE") return [{ tap: "REMOVE_STATUS", title: "Remove status" }];
  return null;
}

// --- The coach, and the time ---

// The coached flight slows down as something urgent comes up, once for
// each, to leave the time to read it; and with nothing to do but wait it
// may run faster.
export const SLOW = 0.3;
export const SLOW_S = 2.6; // of real time
export const FAST = 4;
export type Pace = { seen: readonly string[]; slowLeft: number; cue: Cue };
export const paceInit = (w: EfatoWorld): Pace => ({ seen: [], slowLeft: 0, cue: cueOf(w) });

export function paceStep(p: Pace, w: EfatoWorld, coached: boolean, realS: number): Pace {
  const cue = cueOf(w);
  const fresh = coached && cue.urgent === true && !p.seen.includes(cue.id);
  if (!fresh && cue.id === p.cue.id && cue.text === p.cue.text && p.slowLeft === 0) return p;
  // What was asked is being done: back to its own pace.
  const over = !cue.urgent;
  return {
    seen: fresh ? [...p.seen, cue.id] : p.seen,
    slowLeft: fresh ? SLOW_S : over ? 0 : Math.max(0, p.slowLeft - realS),
    cue,
  };
}
export const rateOf = (p: Pace, w: EfatoWorld, fast: boolean) => (p.slowLeft > 0 ? SLOW : fast && canHurry(w) ? FAST : 1);

// --- The PFD ---

export function efatoLive(w: EfatoWorld, headingDeg: number): PfdLive {
  const live = pfdLive(w.f.s, headingDeg, w.f.af, P, EFATO_ILS);
  return { ...live, simSeconds: w.f.t, slipDeg: w.r.slipDeg };
}

export function efatoPfd(w: EfatoWorld, headingDeg: number, accelMs2: number, memory: FmaMemory | null): { data: PFDData; memory: FmaMemory } {
  const { f, r } = w;
  const a = autoflightData(f.af, f.s, contextOf(f).perf, memory, f.t);
  const base = pfdData(P, f.s, EFATO_ILS, accelMs2, { ref: "BARO", ft: -10_000 });
  const up = airborne(w);
  const data: PFDData = {
    ...base,
    ...a.data,
    headingDeg,
    // The take-off on the runway is no landing, and what became of a lost
    // aircraft is the debrief's to say.
    onGround: false,
    crashed: false,
    mdaFt: undefined,
    speedTargetKt: speedTargetKt(w),
    betaTarget: betaTarget(w),
    // The runway's track stays the reference until green dot.
    selTrackDeg: COURSE_DEG,
    ...(up ? {} : { v1Kt: TAKEOFF.v1Kt, vrKt: TAKEOFF.vrKt }),
    speedTrendKt: r.casKt > 60 ? accelMs2 * 10 * 1.944 : 0,
  };
  if (data.fma) data.fma = fmaOf(w, data.fma);
  return { data, memory: a.memory };
}

// The FMA where the practice's crew acts for the FCU: LVR MCT flashing at
// green dot, THR MCT once it is set (A320 FCTM AO-020), ALT after the
// A350's ALT pushbutton.
type Fma = NonNullable<PFDData["fma"]>;
function fmaOf(w: EfatoWorld, was: Fma): Fma {
  let next = was;
  if (w.lvrMct) next = { ...next, thrustMessage: "LVR MCT" };
  else if (w.marks.mct) next = { ...next, thrust: ["THR MCT"], thrustMessage: undefined };
  if (w.plan.aircraft === "A350" && w.levelled && !w.climbing) next = { ...next, vertical: "ALT" };
  return next;
}
