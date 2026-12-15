// The flight game's haptics, in one place: the levers' detents, and the
// landing gear meeting the runway, stronger the harder the touchdown.
// expo-haptics has no intensity setting, so the strength is the impact
// style, and a hard landing adds further pulses close behind the first.
import * as Haptics from "expo-haptics";

import type { AircraftState } from "@/sim/aircraft/state";

const { Light, Medium, Heavy, Rigid } = Haptics.ImpactFeedbackStyle;

const impact = (style: Haptics.ImpactFeedbackStyle) => {
  Haptics.impactAsync(style).catch(() => {});
};

// Pulses of the given styles, `gapMs` apart.
function pulses(styles: Haptics.ImpactFeedbackStyle[], gapMs: number) {
  styles.forEach((style, i) => (i === 0 ? impact(style) : setTimeout(() => impact(style), i * gapMs)));
}

// A lever into a detent: a medium click (firmer than the selection tick the
// levers had); `stop`: an end stop or a gate (thrust IDLE and TOGA, the
// speedbrake's ARM step), heavier.
export function detent(stop = false) {
  impact(stop ? Heavy : Medium);
}

// An FCU knob's click as it turns: the selection tick, light enough for a
// quick turn of many clicks.
export function knobTick() {
  Haptics.selectionAsync().catch(() => {});
}

// The stall's buffet (sim/failures/stall.ts, 0 to 1): a tap every
// `BUFFET_TAP_MS` while it lasts, firmer the deeper the stall.
export const BUFFET_TAP_MS = 110;
export function buffetFeel(level: number) {
  if (level <= 0.05) return;
  impact(level < 0.5 ? Light : Medium);
}

// The main gear's touchdown, by the main wheels' sink rate (ft/min): a
// light tap for a greaser, up to three heavy blows for a hard landing
// (Airbus's 10 ft/s, 600 fpm, design sink rate), four for a crash.
export function touchdownFeel(sinkFpm: number, crashed: boolean) {
  if (crashed) pulses([Heavy, Heavy, Heavy, Heavy], 70);
  else if (sinkFpm < 120) impact(Light);
  else if (sinkFpm < 240) impact(Medium);
  else if (sinkFpm < 360) impact(Heavy);
  else if (sinkFpm < 480) pulses([Heavy, Rigid], 70);
  else pulses([Heavy, Heavy, Rigid], 70);
}

// The Challenge's report as it comes, by the landing
// (landing/celebration.ts): the system's success pattern for a good one,
// its warning for a hard landing, its error for a crash.
export function reportFeel(kind: "success" | "warning" | "error") {
  const { Success, Warning, Error } = Haptics.NotificationFeedbackType;
  Haptics.notificationAsync(kind === "success" ? Success : kind === "warning" ? Warning : Error).catch(() => {});
}

// The nose wheel coming down on the runway: lighter than the main gear,
// firmer when the nose is lowered quickly (deg/s).
export function noseGearFeel(rateDegS: number) {
  impact(rateDegS > 3 ? Medium : Light);
}

// What the gear felt between two simulation steps: a touchdown (main
// wheels, or a crash) or the nose wheel coming down after it.
export function gearFeel(prev: AircraftState, s: AircraftState, dt: number) {
  if (!prev.onGround && !prev.crashed && (s.onGround || s.crashed)) {
    touchdownFeel(s.gear?.sinkFpm ?? 0, s.crashed);
  } else if (s.onGround && s.landed && prev.gear && s.gear && !prev.gear.noseDown && s.gear.noseDown) {
    noseGearFeel((Math.abs(prev.theta - s.theta) * 180) / Math.PI / dt);
  }
}
