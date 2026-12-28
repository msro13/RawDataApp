// What the two pilots say in the engine failure practice: every line, as the
// crew's strip shows it. The pilot monitoring's (27 Dec 2026, the user: "add
// the standard callouts from the PM in each situation"), then the pilot
// flying's (28 Dec 2026, the user: "I need to listen as well to the voice of
// the pilot flying. Whenever he's commanding anything or checking any
// parameter, always following the standard callouts"). The keys name the
// recordings too (components/efato/voice/crewVoice.data.ts, one for each), so
// a new line needs its words in scripts/sound/crew.py.
//
// The standard callouts are the manuals' (A320 FCOM PRO-NOR-SOP-90, FCTM
// AO-020 and OP-040; A350 FCOM PRO-NOR-SCO, FCTM AOP-30-30): the take-off
// roll, POSITIVE CLIMB, SPEED CHECKED before the flaps, CHECKED to what the
// pilot flying reads on the FMA, the ECAM's CLEAR and STATUS, the deviations.
// The refusals and the answers are the practice's own. Pure.
import { TAKEOFF } from "./technique";

export const PM_CALLS = {
  // The take-off
  THRUST_SET: "THRUST SET",
  KNOTS_100: "ONE HUNDRED KNOTS",
  V1: "V1",
  ROTATE: "ROTATE",
  // Whoever sees it first says so (28 Dec 2026, the user: "make sure all the
  // PM appropriate callouts are there"; the A350's tutorial, p. 11).
  ENGINE_FAILURE: "ENGINE FAILURE",
  POSITIVE_CLIMB: "POSITIVE CLIMB",
  GEAR_UP: "GEAR UP",
  CHECKED: "CHECKED",
  SPEED_CHECKED: "SPEED CHECKED",
  FLAPS_1: "FLAPS ONE",
  FLAPS_0: "FLAPS ZERO",
  TO_GO: "ONE THOUSAND TO GO",
  // The deviations
  SPEED: "SPEED",
  BANK: "BANK",
  PITCH: "PITCH",
  SINK_RATE: "SINK RATE",
  HEADING: "HEADING",
  AP_OFF: "AP OFF",
  // The ECAM
  FAIL_1: "ENG 1 FAIL",
  FAIL_2: "ENG 2 FAIL",
  FIRE_1: "ENG 1 FIRE",
  FIRE_2: "ENG 2 FIRE",
  IGN: "ENG MODE SEL, IGN",
  LEVER_1: "THR LEVER 1, IDLE",
  LEVER_2: "THR LEVER 2, IDLE",
  CONFIRM: "CONFIRM",
  ANY_DAMAGE: "Any engine damage?",
  RELIGHT: "Waiting 30 s for a relight",
  NO_RELIGHT: "No relight",
  MASTER_1: "ENG MASTER 1, confirm?",
  MASTER_2: "ENG MASTER 2, confirm?",
  OFF: "OFF",
  FIRE_PB_1: "ENG 1 FIRE P/B, confirm?",
  FIRE_PB_2: "ENG 2 FIRE P/B, confirm?",
  PUSHED: "PUSHED",
  AGENT1_WAIT: "AGENT 1 after 10 s",
  AGENT1: "AGENT 1, DISCH",
  FIRE_OUT: "The fire is out",
  AGENT2: "Still on fire: AGENT 2, DISCH",
  SHUT_DOWN_1: "ENG 1 SHUT DOWN",
  SHUT_DOWN_2: "ENG 2 SHUT DOWN",
  FUEL: "Fuel imbalance, monitor",
  TCAS: "TCAS MODE SEL, TA",
  CLEAR_ENG: "CLEAR ENGINE?",
  STATUS: "STATUS",
  // The after take-off checklist, item by item: the pilot flying answers.
  CHECK_GEAR: "Landing gear",
  CHECK_FLAPS: "Flaps",
  DOWN_LINE: "Down to the line",
  CONSIDER_RELIGHT: "Engine relight, consider",
  REMOVE_STATUS: "REMOVE STATUS?",
  ECAM_DONE: "ECAM ACTIONS COMPLETED",
  // The answers
  NEGATIVE_1: "Negative, engine 1 failed",
  NEGATIVE_2: "Negative, engine 2 failed",
  FAILED_1: "Engine 1 failed",
  FAILED_2: "Engine 2 failed",
  CORRECTION: "Correction",
  // Too soon, or not now
  BOTH_RUNNING: "Both engines are running",
  NO_CLIMB: "No positive climb yet",
  AP_MIN: `The AP is not available below ${TAKEOFF.apMinFt} ft`,
  BELOW_ECAM: `We are below ${TAKEOFF.ecamMinFt} ft`,
  ECAM_EMPTY: "Nothing on the ECAM",
  NOT_SECURED: "The engine is not secured yet",
  BELOW_F: "Below F speed",
  BELOW_S: "Below S speed",
  FLAPS_FIRST: "Flaps first",
  BELOW_GD: "Below green dot",
  AFTER_STATUS: "After the ECAM's status page",
} as const;
export type PmCall = keyof typeof PM_CALLS;

// The pilot flying's: the orders, the answers to the pilot monitoring's
// questions, and what they read on the FMA, as the manuals above word them
// (the A350's level-off, STOP and CONTINUE ECAM: its engine failure
// tutorial). PULL and MANAGE are the user's words for the speed knob.
export const PF_CALLS = {
  PF_CHECKED: "CHECKED",
  PF_GEAR_UP: "GEAR UP",
  PF_FLAPS_1: "FLAPS ONE",
  PF_FLAPS_0: "FLAPS ZERO",
  // The FMA, as it changes
  PF_RWY_TRK: "RWY TRK",
  PF_HDG: "HDG",
  PF_AP_ON: "AP 1 ON",
  PF_AP_OFF: "AP OFF",
  PF_ATHR: "A/THR",
  PF_VS_0: "V/S 0",
  PF_ALT: "ALT",
  PF_OP_CLB: "OP CLB",
  PF_MCT: "THR MCT, OP CLB, A/THR",
  // The guidance
  PF_CLEARANCE: `Runway track, managed speed, ${TAKEOFF.clearedFt.toLocaleString("en-US")} blue`,
  PF_CLEARANCE_HDG: `Heading, managed speed, ${TAKEOFF.clearedFt.toLocaleString("en-US")} blue`,
  PF_PULL_SPEED: "PULL SPEED",
  PF_MANAGE_SPEED: "MANAGE SPEED",
  PF_LEVEL_OFF: "PUSH TO LEVEL OFF",
  // The radio
  PF_MAYDAY_FAILURE: "MAYDAY, MAYDAY, MAYDAY, engine failure, standby",
  PF_MAYDAY_FIRE: "MAYDAY, MAYDAY, MAYDAY, engine fire, standby",
  PF_DEPARTURE: "Engine-out departure, straight ahead",
  // The ECAM
  PF_ECAM: "ECAM ACTIONS",
  PF_STOP_ECAM: "STOP ECAM",
  PF_CONTINUE_ECAM: "CONTINUE ECAM",
  PF_LEVER_1: "Thrust lever 1, confirm?",
  PF_LEVER_2: "Thrust lever 2, confirm?",
  PF_DAMAGE: "Engine damage",
  PF_NO_DAMAGE: "No damage",
  PF_CONFIRM: "CONFIRM",
  PF_NEGATIVE: "NEGATIVE",
  PF_CLEAR_ENG: "CLEAR ENGINE",
  PF_REMOVE_STATUS: "REMOVE STATUS",
  // The after take-off checklist
  PF_AFTER_TO: "AFTER TAKEOFF/CLIMB C/L",
  PF_UP: "UP",
  PF_ZERO: "ZERO",
} as const;
export type PfCall = keyof typeof PF_CALLS;
export type CrewCall = PmCall | PfCall;

// What waits for the pilot flying's answer.
export const ASKS: readonly PmCall[] = [
  "LEVER_1",
  "LEVER_2",
  "ANY_DAMAGE",
  "MASTER_1",
  "MASTER_2",
  "FIRE_PB_1",
  "FIRE_PB_2",
  "CLEAR_ENG",
  "REMOVE_STATUS",
];
// What cannot wait for the rest to be said.
export const AT_ONCE: readonly PmCall[] = ["V1", "ROTATE", "POSITIVE_CLIMB", "SPEED", "BANK", "PITCH", "SINK_RATE", "HEADING"];
