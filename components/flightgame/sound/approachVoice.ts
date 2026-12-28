// The pilot monitoring on final and in a go-around. Use the debrief's
// confirmed deviations, including its persistence and height limits.
// LOC and GLIDE have no matching pilot recording.
import { CREW_CLIPS } from "@/components/efato/voice/crewVoice.data";
import { verticalSpeed } from "@/sim/aircraft/kinematics";
import type { AircraftState } from "@/sim/aircraft/state";
import type { ApproachRecord } from "@/sim/game/approach";
import { MS_TO_FPM } from "@/sim/units";

type Call = "SINK_RATE" | "SPEED" | "BANK" | "PITCH" | "POSITIVE_CLIMB" | "GEAR_UP";
export type ApproachVoice = {
  active: Call[];
  waiting: { call: Call; at: number }[];
  freeAt: number;
  climbCalled: boolean;
  gearDown: boolean;
};
export const QUIET: ApproachVoice = { active: [], waiting: [], freeAt: 0, climbCalled: false, gearDown: false };

export function approachVoiceStep(
  v: ApproachVoice,
  r: ApproachRecord | null,
  s: AircraftState,
  now: number | null,
  // Aircraft voices interrupt the pilot. Warnings also discard pending calls.
  channel: "free" | "busy" | "warning"
): { voice: ApproachVoice; play: Call | null; hush: boolean } {
  if (!r || s.crashed || s.onGround || r.due || (r.landing.touchdown && !r.goAround)) {
    return { voice: QUIET, play: null, hush: true };
  }

  const active: Call[] = [];
  let climbCalled = v.climbCalled;
  if (r.goAround) {
    // Don't announce a climb at the selection of TOGA while still descending.
    if (r.raFt > r.goAround.lowestFt + 10 && verticalSpeed(s) * MS_TO_FPM > 250) {
      if (!climbCalled || v.active.includes("POSITIVE_CLIMB")) active.push("POSITIVE_CLIMB");
      climbCalled = true;
    }
    if (!s.gearDown && (v.gearDown || v.active.includes("GEAR_UP"))) active.push("GEAR_UP");
  } else {
    if (r.called["SINK RATE"]) active.push("SINK_RATE");
    if (r.called.SPEED) active.push("SPEED");
    if (r.called.BANK) active.push("BANK");
    if (r.called.PITCH) active.push("PITCH");
  }

  const voice: ApproachVoice = { active, waiting: [], freeAt: 0, climbCalled, gearDown: s.gearDown };
  if (now === null || channel === "warning") return { voice, play: null, hush: true };

  // Each deviation once, until corrected. Drop stale requests, including
  // any that cleared while another call was playing.
  voice.waiting = v.waiting.filter(x => active.includes(x.call) && now - x.at < 2);
  for (const call of active) {
    if (!v.active.includes(call)) voice.waiting.push({ call, at: now });
  }
  if (channel === "busy") return { voice, play: null, hush: true };
  voice.freeAt = v.freeAt;
  const play = now >= v.freeAt ? voice.waiting.shift()?.call ?? null : null;
  if (play) voice.freeAt = now + CREW_CLIPS[play][1] + 0.12;
  return { voice, play, hush: false };
}
