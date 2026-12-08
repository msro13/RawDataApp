// The flight warning computer's attention getters and aural warnings, as
// the flight game's A320 has them (decided 1 Dec 2026, the user: the FCOM
// strictly; docs/extracts/systems/fwc-alerts.md, FCOM DSC-31-10 and 31-30):
// - Level 3 (red): MASTER WARN flashing with its aural: the continuous
//   repetitive chime for L/G GEAR NOT DOWN and OVER SPEED, the cavalry
//   charge for AP OFF. Pressing MASTER WARN puts the light out and stops the
//   aural, except the overspeed's (DSC-31-30).
// - Level 2 (amber): MASTER CAUT steady with a single chime; pressing it
//   puts it out.
// - The autopilot's disconnection: by the takeover pushbutton, the cavalry
//   charge for 1.5 s, a second push cancelling it; otherwise (the FCU's AP
//   pushbutton, a sidestick override, a protection) the cavalry charge goes
//   on with MASTER WARN until MASTER WARN or the takeover pushbutton is
//   pressed (DSC-31-10). The red AP OFF and amber A/THR OFF messages and
//   MASTER WARN with AP OFF are general A320 knowledge.
// - The A/THR's disconnection by its instinctive pushbutton or the FCU's:
//   A/THR OFF, a single chime and MASTER CAUT for 9 s (general knowledge);
//   by the levers to IDLE, nothing.
// - The triple click (0.5 s): a landing capability downgrade or a mode
//   reversion (the autoflight's clickN).
// - The red AUTOLAND light (FCOM PRO-NOR-SRP-01-70 p.689): LAND or FLARE
//   with an AP below 200 ft RA, then the APs lost, the localizer more than
//   ¼ dot off above 15 ft or the glideslope more than a dot off above
//   100 ft.
// - A failure's amber cautions (the UNRELIABLE SPEED drill's NAV IAS
//   DISCREPANCY, NAV ADR DISAGREE, F/CTL ALTN LAW, AUTO FLT A/THR OFF, ENG
//   THRUST LOCKED):
//   each new one a single chime and MASTER CAUT; the thrust locked (THR
//   LK), the single chime again every 5 s until the levers move (the
//   FCOM's thrust lock, general knowledge for the interval). Its OVER
//   SPEED on the ADR's speed (the PF's side's: false when its probe is
//   iced).
// - The altitude alert (general knowledge; the C-chord's page was not in
//   the extracts): coming within 750 ft of the FCU altitude, a C-chord and
//   the altitude window pulsing yellow until within 250 ft; once there,
//   leaving 250 ft, a C-chord and the window flashing amber. Inhibited with
//   the gear down and locked, and in G/S, LAND, FLARE and ROLL OUT.
// Pure: stepped by the game's step (sim/game/tick.ts) with the autoflight's
// state before and after the step; the A350 never runs it.
import { AF_CONTROLS } from "../autoflight/autoflight";
import type { AutoflightState } from "../autoflight/types";
import type { Command } from "../content/schema";
import { M_TO_FT } from "../units";
import type { AircraftProfile } from "./profile";
import type { AircraftState } from "./state";
import { gearNotDown, overspeedWarning } from "./warnings";

export const ATTN_CONTROLS = {
  MASTER_WARN: "GLARE.ATTN.MASTER_WARN",
  MASTER_CAUT: "GLARE.ATTN.MASTER_CAUT",
} as const;

export const CAVALRY_SHORT_S = 1.5;
export const MESSAGE_S = 9;
export const THR_LK_CHIME_S = 5;
const AUTOLAND_BELOW_FT = 200;
const ALT_ALERT = { far: 750, near: 250 };

export type FwcState = {
  t: number;
  crcSilenced: boolean; // L/G GEAR NOT DOWN silenced by MASTER WARN, until it clears
  overspeed: boolean;
  cavalry: "SHORT" | "CONT" | null;
  cavalryT: number; // when it began
  apOffT: number | null; // the red AP OFF since (the takeover's: 9 s)
  apOffWarn: boolean; // AP OFF as a level 3 warning (not the takeover's)
  athrOffT: number | null; // the amber A/THR OFF since
  caut: boolean; // MASTER CAUT lit
  clickN: number; // triple clicks heard
  autoland: boolean; // the red AUTOLAND light
  altAlert: "PULSE" | "AMBER" | null;
  altCaptured: boolean; // within 250 ft of the FCU altitude since it was set
  altTarget: number; // the FCU altitude it watches
  // A failure's cautions at the last step, and THR LK's last chime (absent:
  // none; the states before 8 Dec 2026).
  cautions?: readonly string[];
  thrLkChimeT?: number | null;
};

export const FWC_INIT: FwcState = {
  t: 0,
  crcSilenced: false,
  overspeed: false,
  cavalry: null,
  cavalryT: 0,
  apOffT: null,
  apOffWarn: false,
  athrOffT: null,
  caut: false,
  clickN: 0,
  autoland: false,
  altAlert: null,
  altCaptured: true,
  altTarget: NaN,
};

export type FwcSounds = {
  crc: boolean; // the continuous repetitive chime, on now
  cavalry: "SHORT" | "CONT" | "STOP" | null; // start one, or stop it
  singleChime: boolean;
  tripleClick: boolean;
  cChord: boolean;
};

export const NO_ATTENTION: FwcSounds = { crc: false, cavalry: null, singleChime: false, tripleClick: false, cChord: false };

export type FwcOut = {
  state: FwcState;
  warn: boolean; // MASTER WARN lit (it flashes)
  caut: boolean; // MASTER CAUT lit
  messages: { apOff: boolean; athrOff: boolean };
  sounds: FwcSounds;
};

export type FwcInput = {
  p: AircraftProfile;
  s: AircraftState;
  af0: AutoflightState; // before the step's commands
  af: AutoflightState; // after the step
  commands: readonly Command[];
  raFt: number;
  // The deviations the receivers give (sim/world/ils.ts, ilsReceiver).
  locDots: number | null;
  gsDots: number | null;
  dt: number;
  // A failure's air data (sim/failures/airdata.ts): the CAS the FWC reads
  // (the PF's side's ADR's), its amber cautions now, the thrust locked.
  adrCasKt?: number;
  cautions?: readonly string[];
  thrLocked?: boolean;
};

const pressed = (commands: readonly Command[], id: string) => commands.some((c) => "press" in c && c.press === id);
const apOn = (af: AutoflightState) => af.ap1 || af.ap2;

export function fwcStep(w: FwcState, i: FwcInput): FwcOut {
  const { p, s, af0, af, commands, raFt, dt } = i;
  const t = w.t + dt;
  const state: FwcState = { ...w, t };
  const sounds: FwcSounds = { crc: false, cavalry: null, singleChime: false, tripleClick: false, cChord: false };
  const warnPb = pressed(commands, ATTN_CONTROLS.MASTER_WARN);
  const cautPb = pressed(commands, ATTN_CONTROLS.MASTER_CAUT);
  const takeover = pressed(commands, AF_CONTROLS.AP_DISC);
  const athrPb = pressed(commands, AF_CONTROLS.ATHR_DISC) || pressed(commands, AF_CONTROLS.ATHR);

  // --- The autopilot: its disconnection's cavalry charge ---
  if (apOn(af0) && !apOn(af)) {
    if (takeover) {
      state.cavalry = "SHORT";
      state.apOffWarn = false;
    } else {
      state.cavalry = "CONT";
      state.apOffWarn = true;
    }
    state.cavalryT = t;
    state.apOffT = t;
    sounds.cavalry = state.cavalry;
  } else if (state.cavalry !== null) {
    // Cancelled by a second push of the takeover pushbutton, or (the
    // continuous one) by MASTER WARN; the short one ends by itself.
    const cancel = takeover || (state.cavalry === "CONT" && warnPb);
    if (cancel || (state.cavalry === "SHORT" && t - state.cavalryT >= CAVALRY_SHORT_S)) {
      if (cancel) sounds.cavalry = "STOP";
      state.cavalry = null;
      if (cancel) state.apOffWarn = false;
    }
  }
  if (state.apOffWarn && (warnPb || takeover)) state.apOffWarn = false;
  if (state.apOffT !== null && !state.apOffWarn && t - state.apOffT >= MESSAGE_S) state.apOffT = null;
  if (apOn(af)) {
    state.apOffT = null;
    state.apOffWarn = false;
  }

  // --- The A/THR: A/THR OFF by its pushbuttons ---
  if (af0.athr !== "OFF" && af.athr === "OFF" && athrPb) {
    state.athrOffT = t;
    state.caut = true;
    sounds.singleChime = true;
  }
  if (state.athrOffT !== null && t - state.athrOffT >= MESSAGE_S) {
    state.athrOffT = null;
    state.caut = false;
  }
  // --- A failure's cautions: a single chime and MASTER CAUT for each new
  // one; THR LK's chime again every THR_LK_CHIME_S ---
  const cautions = i.cautions ?? [];
  const before = w.cautions ?? [];
  if (cautions.some((c) => !before.includes(c))) {
    state.caut = true;
    sounds.singleChime = true;
  }
  state.cautions = cautions;
  if (i.thrLocked) {
    if (w.thrLkChimeT == null) state.thrLkChimeT = t;
    else if (t - w.thrLkChimeT >= THR_LK_CHIME_S) {
      state.thrLkChimeT = t;
      state.caut = true;
      sounds.singleChime = true;
    }
  } else state.thrLkChimeT = null;
  if (cautPb) state.caut = false;

  // --- L/G GEAR NOT DOWN and OVER SPEED: the repetitive chime ---
  const gear = gearNotDown(p, s, raFt);
  if (!gear) state.crcSilenced = false;
  else if (warnPb) state.crcSilenced = true;
  state.overspeed = overspeedWarning(p, s, w.overspeed, i.adrCasKt) !== null;
  const gearWarn = gear && !state.crcSilenced;
  sounds.crc = gearWarn || state.overspeed;

  // --- The triple click ---
  const clicks = af.clickN ?? 0;
  if (clicks > state.clickN) sounds.tripleClick = true;
  state.clickN = clicks;

  // --- AUTOLAND ---
  const landing = af0.vertical === "LAND" || af0.vertical === "FLARE";
  if (af.phase === "GO AROUND" || s.onGround) state.autoland = false;
  else if (landing && apOn(af0) && raFt < AUTOLAND_BELOW_FT) {
    const lost = !apOn(af);
    const loc = i.locDots !== null && raFt > 15 && Math.abs(i.locDots) > 0.25;
    const gs = i.gsDots !== null && raFt > 100 && Math.abs(i.gsDots) > 1;
    if (lost || loc || gs) state.autoland = true;
  }

  // --- The altitude alert ---
  const altFt = -s.z * M_TO_FT;
  const target = af.fcu.altitudeFt;
  if (target !== w.altTarget) {
    state.altTarget = target;
    state.altCaptured = Math.abs(altFt - target) < ALT_ALERT.near;
    state.altAlert = null;
  }
  const off = Math.abs(altFt - target);
  const inhibited =
    s.gearPos >= 1 || s.onGround || ["G/S*", "G/S", "LAND", "FLARE", "ROLL OUT"].includes(af.vertical ?? "");
  let alert: FwcState["altAlert"] = null;
  if (!inhibited) {
    if (off < ALT_ALERT.near) state.altCaptured = true;
    else if (state.altCaptured) alert = "AMBER";
    else if (off < ALT_ALERT.far) alert = "PULSE";
  } else if (off < ALT_ALERT.near) state.altCaptured = true;
  if (alert !== null && alert !== w.altAlert) sounds.cChord = true;
  state.altAlert = alert;

  const warn = gearWarn || state.overspeed || state.apOffWarn;
  return {
    state,
    warn,
    caut: state.caut,
    messages: { apOff: state.apOffT !== null, athrOff: state.athrOffT !== null },
    sounds,
  };
}
