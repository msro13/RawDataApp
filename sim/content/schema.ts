// Data types for session content: procedures (flows), checklists, callouts,
// navigation data and chapters. Content files are built from the reviewed
// extracts in docs/extracts/ (format: docs/intake/extract-format.md) and
// carry a source reference on every item.
import type { LatLon } from "../world/geo";

// Source reference, for example "PRO-NOR-SOP-12 P3", "om-a p.214" or
// "chart EGSS_RNP_RWY22".
export type Ref = string;

export const ACTORS = ["CM1", "CM2", "PF", "PM", "BOTH", "ATC", "CABIN", "GND", "AIRCRAFT"] as const;
export type Actor = (typeof ACTORS)[number];

// A cockpit control: "<PANEL>.<SYSTEM>.<CONTROL>" in capitals, for example
// "OVHD.ELEC.BAT1" or "PED.FLAPS.LEVER".
export type ControlId = string;
export const CONTROL_ID = /^[A-Z0-9]+(\.[A-Z0-9_]+)+$/;

// Something said aloud: callout, checklist challenge or response, R/T.
export type Line = {
  text: string;
  voice?: string; // voice id for the audio generator (CAPT, FO, GATWICK_TWR…)
  audio?: string; // generated clip id, filled in by the voice generator
};

// Conditions are plain data so content stays serialisable. Variables are
// dotted paths into the simulation state (for example "aircraft.casKt",
// "controls.PED.FLAPS.LEVER", "fma.vertical"); see conditions.ts.
export type Comparison = "<" | "<=" | ">" | ">=" | "==" | "!=";
export type Condition =
  | { var: string; op: Comparison; value: number | string | boolean }
  | { event: string } // an event of this type happened since the step became due
  | { phase: string } // the current flight phase
  | { elapsedS: number } // seconds since the step became due
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition };

// What a crew member does: the same commands drive the AI crew and the user.
export type Command =
  | { set: ControlId; to: string | number | boolean } // switch, selector, lever, knob
  | { press: ControlId } // momentary pushbutton
  | { fcu: "SPD" | "HDG" | "ALT" | "VS" | "FPA"; action: "set" | "push" | "pull"; value?: number }
  | { mcdu: "L" | "R"; keys: string[] } // key sequence on the captain's or F/O's MCDU
  | { efb: string }; // chart shown on the EFB pane

export type StepKind = "action" | "check" | "callout" | "challenge" | "response" | "atc" | "wait";

export type Step = {
  id: string;
  ref: Ref;
  actor: Actor;
  kind: StepKind;
  item: string; // verbatim item name, for example "PARKING BRAKE"
  value?: string; // verbatim action or state, for example "ON"
  when?: Condition; // default: right after the previous step
  effects?: Command[];
  say?: Line;
  expect?: Condition; // what must hold once the step is done (sensed items)
  durationS?: number; // how long the action takes
};

// A flow or procedure: ordered steps for one phase.
export type Procedure = {
  id: string;
  title: string;
  ref: Ref;
  phase: string;
  steps: Step[];
};

export type ChecklistItem = {
  challenge: string;
  response: string;
  readBy: Actor;
  answeredBy: Actor;
  ref: Ref;
  sensed?: Condition; // completed automatically when this holds
};

export type Checklist = {
  id: string;
  title: string;
  ref: Ref;
  items: ChecklistItem[];
};

// A callout made whenever its condition becomes true (once per arming).
export type Callout = {
  id: string;
  ref: Ref;
  who: Actor;
  when: Condition;
  say: Line;
  reply?: { who: Actor; say: Line };
  armedIn?: string[]; // phases in which it can trigger
};

// Navigation data, from the charts (ARINC 424 leg types).
export type LegType =
  | "IF" | "TF" | "CF" | "DF" | "CA" | "CD" | "CI" | "FA" | "VA" | "VM" | "VI" | "HM" | "HA" | "HF" | "RF";

export type AltitudeConstraint = { at?: number; atOrAbove?: number; atOrBelow?: number }; // ft

export type Fix = { id: string; pos: LatLon; ref: Ref };

export type Leg = {
  type: LegType;
  fix?: string; // Fix.id
  courseMagDeg?: number;
  distanceNm?: number;
  altitude?: AltitudeConstraint;
  speed?: { max?: number; min?: number }; // kt
  turn?: "L" | "R";
  flyOver?: boolean;
  arcCentre?: string; // Fix.id, RF legs
  ref: Ref;
};

export type NavProcedure = {
  id: string; // for example "EGSS RNP Z 22"
  kind: "SID" | "ROUTE" | "STAR" | "HOLD" | "APPROACH" | "MISSED";
  legs: Leg[];
  ref: Ref;
};

export type Runway = {
  id: string; // "22", "26L"
  threshold: LatLon;
  thresholdElevationFt: number;
  oppositeThreshold: LatLon;
  ref: Ref;
};

// A chapter of the session: where a jump can start, and how time runs in it.
export type Chapter = {
  id: string;
  title: string;
  startsWhen: Condition;
  time: "realtime" | { compress: number };
};
