// The FCU's logic, pure (decided 20 Nov 2026, the user: "a fully functional
// FCU like the one on the image", with what the autopilot flies: SPD/MACH,
// HDG/TRK, ALT, V/S-FPA, AP1, AP2, A/THR, LOC and APPR; NAV, EXPED and
// METRIC ALT drawn but not working yet). What its windows show for the
// autoflight's state, and the commands its knobs and pushbuttons give
// (sim/autoflight: applyCommand), as on the A320 (FCOM DSC-22_30):
// - a knob turned in a managed mode pre-selects a value, shown in its
//   window for PRESET_S, which a pull engages (in a selected mode it sets
//   the value at once, the window showing it from the knob for ECHO_S until
//   the autoflight has it);
// - pushed, a knob asks for the managed mode (the speed; the altitude's
//   managed climb; V/S or FPA 0, the level-off); pulled, the selected one
//   (the speed, HDG or TRK, OP CLB or OP DES, V/S or FPA);
// - managed, the speed's and the heading's windows show dashes and a dot.
import { AF_CONTROLS } from "@/sim/autoflight/autoflight";
import type { AutoflightState, LateralMode } from "@/sim/autoflight/types";
import type { Command } from "@/sim/content/schema";

export type FcuKnob = "SPD" | "HDG" | "ALT" | "VS";
export type FcuButton = "SPD_MACH" | "TRK_FPA" | "AP1" | "AP2" | "ATHR" | "LOC" | "APPR" | "EXPED" | "METRIC";
// A value from the knob, shown until `until` (the game's time, s).
export type Preset = { value: number; until: number };
export type FcuPresets = Partial<Record<FcuKnob, Preset>>;

export const PRESET_S = 10;
export const ECHO_S = 1.5;

// The knobs' steps and ranges.
export const SPD_KT = { step: 1, min: 100, max: 399 };
export const SPD_MACH = { step: 0.01, min: 0.1, max: 0.99 };
export const ALT_FT = { min: 100, max: 49_000 };
export const VS_FPM = { step: 100, min: -6000, max: 6000 };
export const FPA_DEG = { step: 0.1, min: -9.9, max: 9.9 };

// Lateral modes the FMGS manages: the heading window shows dashes and a
// dot, and turning its knob pre-selects. (The runway and go-around modes
// hold a track of their own: dashes, no dot.)
const LAT_MANAGED: readonly LateralMode[] = ["LOC*", "LOC"];
const LAT_OWN: readonly LateralMode[] = ["RWY", "RWY TRK", "GA TRK"];

export type FcuView = {
  spd: { mach: boolean; text: string; dot: boolean };
  hdg: { text: string; dot: boolean };
  trkFpa: boolean; // the HDG-V/S – TRK-FPA indication
  alt: { text: string; dot: boolean };
  vs: { text: string };
  lights: Record<FcuButton, boolean>;
};

const live = (p: Preset | undefined, t: number) => (p && p.until > t ? p : undefined);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round = (v: number, step: number) => Math.round(v / step) * step;
// 1 to 360.
const wrapHdg = (deg: number) => ((((Math.round(deg) - 1) % 360) + 360) % 360) + 1;

export const spdText = (v: number, mach: boolean) => (mach ? `.${String(Math.round(v * 100)).padStart(2, "0")}` : String(Math.round(v)).padStart(3, "0"));
export const hdgText = (deg: number) => String(wrapHdg(deg)).padStart(3, "0");
export const altText = (ft: number) => String(Math.round(ft)).padStart(5, "0");
// V/S in hundreds with its two small o's (-07oo, +15oo, 00oo); FPA to a
// tenth of a degree (-3.0).
export function vsText(v: number, fpa: boolean): string {
  const sign = v > 0 ? "+" : v < 0 ? "-" : " ";
  if (fpa) return `${sign}${Math.abs(v).toFixed(1)}`;
  return `${sign}${String(Math.round(Math.abs(v) / 100)).padStart(2, "0")}oo`;
}
const VS_DASHES = "-----";

// The pushbuttons' lights. APPR while the glideslope is armed or flown,
// LOC while the localizer alone is.
export function fcuLights(af: AutoflightState): Record<FcuButton, boolean> {
  const appr = af.gsArmed || af.vertical === "G/S*" || af.vertical === "G/S";
  const loc = !appr && (af.locArmed || af.lateral === "LOC*" || af.lateral === "LOC");
  return {
    SPD_MACH: false,
    TRK_FPA: false,
    AP1: af.ap1,
    AP2: af.ap2,
    ATHR: af.athr !== "OFF",
    LOC: loc,
    APPR: appr,
    EXPED: false,
    METRIC: false,
  };
}

const vsEngaged = (af: AutoflightState) => af.vertical === (af.fcu.trkFpa ? "FPA" : "V/S");

// What the windows show at the game's time t.
export function fcuView(af: AutoflightState, presets: FcuPresets, t: number): FcuView {
  const f = af.fcu;
  const spdP = live(presets.SPD, t);
  const hdgP = live(presets.HDG, t);
  const altP = live(presets.ALT, t);
  const vsP = live(presets.VS, t);
  const latManaged = af.lateral !== null && LAT_MANAGED.includes(af.lateral);
  const latOwn = af.lateral !== null && LAT_OWN.includes(af.lateral);
  const vsShown = vsP ? vsP.value : vsEngaged(af) ? (f.trkFpa ? f.fpaDeg : f.vsFpm) : null;
  return {
    spd: {
      mach: f.machMode,
      text: spdP ? spdText(spdP.value, f.machMode) : f.speedManaged ? "---" : spdText(f.machMode ? f.mach : f.speedKt, f.machMode),
      dot: f.speedManaged,
    },
    hdg: {
      text: hdgP ? hdgText(hdgP.value) : latManaged || latOwn ? "---" : hdgText(f.headingDeg),
      dot: latManaged,
    },
    trkFpa: f.trkFpa,
    alt: { text: altText(altP ? altP.value : f.altitudeFt), dot: af.vertical === "CLB" },
    vs: { text: vsShown === null ? VS_DASHES : vsText(vsShown, f.trkFpa) },
    lights: fcuLights(af),
  };
}

// What the knob starts from: its window's value, or the aircraft's (the
// managed speed target, the V/S or path of the moment).
export type Now = { t: number; speedTargetKt: number; machNow: number; vsFpm: number; fpaDeg: number };

// A knob turned `clicks` (negative: anticlockwise) from where it shows:
// the command for the autoflight (null for a pre-selection) and what its
// window shows now.
export function fcuTurn(
  knob: FcuKnob,
  af: AutoflightState,
  presets: FcuPresets,
  clicks: number,
  now: Now,
  altStep: 100 | 1000
): { command: Command | null; preset: Preset } {
  const f = af.fcu;
  const p = live(presets[knob], now.t);
  switch (knob) {
    case "SPD": {
      const r = f.machMode ? SPD_MACH : SPD_KT;
      const base = p ? p.value : f.speedManaged ? (f.machMode ? now.machNow : now.speedTargetKt) : f.machMode ? f.mach : f.speedKt;
      const value = clamp(round(round(base, r.step) + clicks * r.step, r.step), r.min, r.max);
      const v = f.machMode ? Math.round(value * 100) / 100 : value;
      return f.speedManaged
        ? { command: null, preset: { value: v, until: now.t + PRESET_S } }
        : { command: { fcu: "SPD", action: "set", value: v }, preset: { value: v, until: now.t + ECHO_S } };
    }
    case "HDG": {
      const value = wrapHdg((p ? p.value : f.headingDeg) + clicks);
      const managed = af.lateral !== null && (LAT_MANAGED.includes(af.lateral) || LAT_OWN.includes(af.lateral));
      return managed
        ? { command: null, preset: { value, until: now.t + PRESET_S } }
        : { command: { fcu: "HDG", action: "set", value }, preset: { value, until: now.t + ECHO_S } };
    }
    case "ALT": {
      const value = clamp((p ? p.value : f.altitudeFt) + clicks * altStep, ALT_FT.min, ALT_FT.max);
      return { command: { fcu: "ALT", action: "set", value }, preset: { value, until: now.t + ECHO_S } };
    }
    case "VS": {
      const r = f.trkFpa ? FPA_DEG : VS_FPM;
      const engaged = vsEngaged(af);
      const base = p ? p.value : engaged ? (f.trkFpa ? f.fpaDeg : f.vsFpm) : f.trkFpa ? now.fpaDeg : now.vsFpm;
      const raw = clamp(round(base, r.step) + clicks * r.step, r.min, r.max);
      const value = f.trkFpa ? Math.round(raw * 10) / 10 : Math.round(raw);
      return engaged
        ? { command: { fcu: f.trkFpa ? "FPA" : "VS", action: "set", value }, preset: { value, until: now.t + ECHO_S } }
        : { command: null, preset: { value, until: now.t + PRESET_S } };
    }
  }
}

// A knob pushed: the managed mode, or V/S (FPA) 0, the level-off. The
// heading's NAV needs the FMS: not yet.
export function fcuPush(knob: FcuKnob, af: AutoflightState): Command[] {
  switch (knob) {
    case "SPD":
      return [{ fcu: "SPD", action: "push" }];
    case "HDG":
      return [];
    case "ALT":
      return [{ fcu: "ALT", action: "push" }];
    case "VS":
      return [{ fcu: af.fcu.trkFpa ? "FPA" : "VS", action: "push" }];
  }
}

// A knob pulled: the selected mode, at its pre-selection if it has one.
export function fcuPull(knob: FcuKnob, af: AutoflightState, presets: FcuPresets, t: number): Command[] {
  const p = live(presets[knob], t);
  switch (knob) {
    case "SPD":
      // In Mach the pre-selection is the Mach number: set it, then pull.
      if (af.fcu.machMode) return [...(p ? [{ fcu: "SPD", action: "set", value: p.value } as Command] : []), { fcu: "SPD", action: "pull" }];
      return [{ fcu: "SPD", action: "pull", ...(p ? { value: p.value } : {}) }];
    case "HDG":
      return [{ fcu: "HDG", action: "pull", ...(p ? { value: p.value } : {}) }];
    case "ALT":
      return [{ fcu: "ALT", action: "pull" }];
    case "VS":
      return [{ fcu: af.fcu.trkFpa ? "FPA" : "VS", action: "pull", ...(p ? { value: p.value } : {}) }];
  }
}

// A pushbutton pressed. EXPED and METRIC ALT: not yet.
export function fcuPress(pb: FcuButton): Command[] {
  switch (pb) {
    case "SPD_MACH":
      return [{ press: AF_CONTROLS.SPD_MACH }];
    case "TRK_FPA":
      return [{ press: AF_CONTROLS.TRK_FPA }];
    case "AP1":
      return [{ press: AF_CONTROLS.AP1 }];
    case "AP2":
      return [{ press: AF_CONTROLS.AP2 }];
    case "ATHR":
      return [{ press: AF_CONTROLS.ATHR }];
    case "LOC":
      return [{ press: AF_CONTROLS.LOC }];
    case "APPR":
      return [{ press: AF_CONTROLS.APPR }];
    case "EXPED":
    case "METRIC":
      return [];
  }
}
