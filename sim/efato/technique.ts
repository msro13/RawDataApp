// What the manuals ask of an engine failure after take-off (EFATO), as the
// practice game flies and judges it: each aircraft's figures and words, and
// the ECAM actions each kind of failure brings. In our own words, with the
// page each comes from (the A320's FCOM and FCTM, the A350's FCOM and FCTM,
// the operator's EFATO briefing: "EBT").
//
// Both aircraft have the A320's performance, as in the rest of the game, the
// A350 only slower to answer (sim/aircraft/profiles/a350-game.ts): its
// figures here are its technique (attitude, trim, words).
import type { PfCall } from "./calls";

export type EfatoAircraft = "A320" | "A350";
export const EFATO_KINDS = ["FLAMEOUT", "DAMAGE", "FIRE"] as const;
export type EfatoKind = (typeof EFATO_KINDS)[number];
export const KIND_LABEL: Record<EfatoKind, string> = {
  FLAMEOUT: "Flameout",
  DAMAGE: "Engine damage",
  FIRE: "Engine fire",
};
export type Side = "L" | "R";
export const engineNo = (side: Side) => (side === "L" ? 1 : 2);
export const otherSide = (side: Side): Side => (side === "L" ? "R" : "L");

export type Technique = {
  pitchDeg: number; // the first attitude with an engine out
  pull: string; // how the rotation is flown
  // Rudder trim, as a share of full rudder a second: slow, then fast once
  // the switch has been held for `fastAfterS`.
  trim: { slow: number; fast: number; fastAfterS: number };
  // The level-off (28 Dec 2026, the user: "press Alt on the 350 or vertical
  // speed 0 on the 320"): its button, the coach's words, what is said as it
  // is pressed (nothing in the A350), and the mode it gives, read on the FMA.
  levelOff: { button: string; cue: string; how: string; order?: PfCall; fma: PfCall };
  bankCallDeg: number; // the pilot monitoring's BANK, over this
  autoV1: boolean; // the aircraft calls V1 itself
  ref: {
    ground: string; // the centreline, and the take-off continued
    pitch: string;
    gear: string;
    beta: string;
    trim: string;
    ap: string;
    speed: string;
    ecam: string;
    confirm: string;
    secure: string;
    accelerate: string;
    flaps: string;
    climb: string;
    status: string;
    calls: string; // the standard callouts
  };
};

export const TECHNIQUE: Record<EfatoAircraft, Technique> = {
  A320: {
    pitchDeg: 12.5,
    pull: "slower than with both engines",
    trim: { slow: 0.09, fast: 0.09, fastAfterS: 0 },
    levelOff: { button: "V/S 0", cue: "Press V/S 0: level off", how: "push the V/S knob to level off", order: "PF_LEVEL_OFF", fma: "PF_VS_0" },
    bankCallDeg: 7,
    autoV1: false,
    ref: {
      ground: "FCOM PRO-ABN-10",
      pitch: "FCOM PRO-ABN-10, FCTM AO-020",
      gear: "FCOM PRO-ABN-10",
      beta: "FCTM AO-020, OP-020",
      trim: "FCTM AO-020",
      ap: "FCTM AO-020",
      speed: "FCOM PRO-ABN-10",
      ecam: "FCOM PRO-ABN-10, FCTM AO-020",
      confirm: "FCTM OP-040",
      secure: "FCTM AO-020",
      accelerate: "FCTM AO-020, EFATO briefing (EBT)",
      flaps: "FCOM PRO-ABN-10",
      climb: "FCOM PRO-ABN-10, FCTM AO-020",
      status: "FCTM AO-020",
      calls: "FCOM PRO-NOR-SOP-90, FCTM AO-020",
    },
  },
  A350: {
    pitchDeg: 10,
    pull: "about 3° a second",
    trim: { slow: 0.08, fast: 0.16, fastAfterS: 1.5 },
    levelOff: { button: "ALT", cue: "Press ALT: level off", how: "press the ALT pushbutton to level off", fma: "PF_ALT" },
    bankCallDeg: 6,
    autoV1: true,
    ref: {
      ground: "A350 FCTM PR-AEP-ENG",
      pitch: "A350 FCTM PR-AEP-ENG",
      gear: "A350 FCTM PR-AEP-ENG",
      beta: "A350 FCTM PR-AEP-ENG",
      trim: "A350 FCTM PR-AEP-ENG",
      ap: "A350 FCTM PR-AEP-ENG",
      speed: "A350 FCTM PR-AEP-ENG",
      ecam: "A350 FCTM AOP-30-30",
      confirm: "A350 FCTM AOP-30-20",
      secure: "A350 FCTM PR-AEP-ENG",
      accelerate: "A350 FCTM PR-AEP-ENG, EFATO briefing (EBT)",
      flaps: "A350 FCTM PR-AEP-ENG",
      climb: "A350 FCTM PR-AEP-ENG",
      status: "A350 FCTM PR-AEP-ENG, AOP-30-30",
      calls: "A350 FCOM PRO-NOR-SCO, FCTM AOP-30-30",
    },
  },
};

// The take-off: CONF 2, FLEX, and speeds for the game's weight on its
// flight model. V1 is well below VR, so a failure there leaves some runway
// to keep straight on.
export const TAKEOFF = {
  massKg: 60_000,
  v1Kt: 121,
  vrKt: 131,
  v2Kt: 135,
  flexTempC: 52,
  flexFrac: 0.9, // FLX thrust as a share of TOGA (an estimate, for the game)
  eoAccFt: 1000, // the EFATO briefing's default minimum (EBT, slide 13; 28 Dec 2026, the user: "Use the EBT default minimum of 1,000 ft AGL"), 1,500 ft before
  ecamMinFt: 400,
  apMinFt: 100,
  clearedFt: 5000,
  initialClimbKt: 250,
  thrustMaxS: 600, // take-off thrust: 10 minutes
} as const;

// The ECAM, line by line. LEVER is the pilot flying's (the pilot monitoring
// never touches the thrust levers); MASTER and FIRE_PB are guarded, done
// only once the pilot flying has confirmed them (A320 FCTM OP-040, A350
// FCTM AOP-30-20, which has the lever confirmed too); DAMAGE is not a line
// but the crew's judgement the lines depend on.
export type EcamStep =
  | "IGN"
  | "LEVER"
  | "DAMAGE"
  | "RELIGHT"
  | "MASTER"
  | "FIRE_PB"
  | "AGENT1"
  | "FIRE_OUT"
  | "AGENT2"
  | "SD_IGN"
  | "SD_FUEL"
  | "SD_TCAS"
  | "CLEAR" // the system page cleared, on the pilot flying's word
  | "STATUS"
  | "REMOVE"; // the status page reviewed and removed, on their word too

export const RELIGHT_S = 30; // no relight after 30 s: the master off
export const AGENT1_AFTER_S = 10; // from the FIRE pushbutton
export const AGENT2_AFTER_S = 30; // the fire still on, from agent 1

// The lines the E/WD shows. `cond`: a condition, not an action.
export type EcamLine = { step: EcamStep; label: string; action?: string; cond?: boolean };

export function ecamTitle(kind: EfatoKind, n: number): { text: string; red: boolean } {
  return kind === "FIRE" ? { text: `ENG ${n} FIRE`, red: true } : { text: `ENG ${n} FAIL`, red: false };
}

// ENG FAIL and ENG FIRE in flight (A320 FCOM PRO-ABN-70, PRO-ABN-26). The
// A350's own action lines were not in the pages at hand; the game uses the
// same ones for both aircraft.
export function ecamLines(kind: EfatoKind, n: number): EcamLine[] {
  const lever: EcamLine = { step: "LEVER", label: `THR LEVER ${n}`, action: "IDLE" };
  const master: EcamLine = { step: "MASTER", label: `ENG MASTER ${n}`, action: "OFF" };
  const firePb: EcamLine = { step: "FIRE_PB", label: `ENG ${n} FIRE P/B`, action: "PUSH" };
  const agent1: EcamLine = { step: "AGENT1", label: "AGENT 1 AFTER 10 S", action: "DISCH" };
  return kind === "FIRE"
    ? [
        lever,
        master,
        firePb,
        agent1,
        { step: "FIRE_OUT", label: "IF FIRE AFTER 30 S", cond: true },
        { step: "AGENT2", label: "AGENT 2", action: "DISCH" },
      ]
    : [
        { step: "IGN", label: "ENG MODE SEL", action: "IGN" },
        lever,
        { step: "RELIGHT", label: "IF NO RELIGHT AFTER 30 S", cond: true },
        master,
        { step: "DAMAGE", label: "IF DAMAGE", cond: true },
        firePb,
        agent1,
      ];
}

// What is left once the climb is resumed: ENG SHUT DOWN's lines (A320 FCOM
// PRO-ABN-70), then STATUS.
export function shutDownLines(): EcamLine[] {
  return [
    { step: "SD_IGN", label: "ENG MODE SEL", action: "IGN" },
    { step: "SD_FUEL", label: "IMBALANCE", action: "MONITOR" },
    { step: "SD_TCAS", label: "TCAS MODE SEL", action: "TA" },
  ];
}
