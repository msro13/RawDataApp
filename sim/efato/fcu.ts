// The clearance, checked on the FCU or the AFS control panel once the AP is
// on (28 Dec 2026, the user's brief: engage once trimmed, then heading, speed
// and altitude; their answer: "Keep runway track, managed speed and existing
// 5,000 ft clearance, with no invented MSA or turn").
import { COURSE_DEG } from "./flight";
import type { EfatoWorld } from "./game";
import { TAKEOFF } from "./technique";

export type WindowName = "SPD" | "HDG" | "ALT";
// EFATO uses the normal FCU's 10 s selection window (flightgame/fcu/display).
export type Presets = Partial<Record<"SPD" | "HDG", { value: number; until: number }>>;
export const PRESET_S = 10;
export type Selection = { fcu: WindowName; action: "turn"; clicks: number } | { fcu: WindowName; action: "push" | "pull" };

export function turned(name: WindowName, current: number, clicks: number) {
  if (name === "HDG") return (((current + clicks) % 360) + 360) % 360;
  if (name === "ALT") return Math.min(49000, Math.max(100, current + clicks * 100));
  return Math.min(399, Math.max(100, current + clicks));
}

export const MANAGE_SPEED = "Tap SPD: managed speed";
// Runway track, managed speed, cleared altitude. No invented turn or MSA.
export function clearanceError(w: EfatoWorld): string | null {
  const af = w.f.af.af;
  if (!af.fcu.speedManaged) return MANAGE_SPEED;
  if (af.lateral !== "RWY TRK" && af.lateral !== "HDG" && af.lateral !== "TRK") return "Check lateral mode";
  const track = af.lateral === "RWY TRK" ? af.holdTrackDeg : af.fcu.headingDeg;
  if (Math.abs(((track - COURSE_DEG + 540) % 360) - 180) > 1) return "Set " + Math.round(COURSE_DEG) + "° and pull HDG";
  if (af.fcu.altitudeFt !== TAKEOFF.clearedFt) return "Set ALT " + TAKEOFF.clearedFt;
  return null;
}
