// The engine failure after take-off, step by step, as the practice's page
// (app/efato.tsx) tells it before the flight: what the FCOM, the FCTM and
// the EFATO briefing (EBT) ask on each aircraft, in our own words, each
// with its page. The game's figures and words are sim/efato/technique.ts's.
import { TAKEOFF, TECHNIQUE, type EfatoAircraft } from "@/sim/efato/technique";

export type EfatoStep = { title: string; text: string; ref: string };

const feet = (v: number) => `${v.toLocaleString("en-US")} ft`;

export function efatoSteps(aircraft: EfatoAircraft): EfatoStep[] {
  const { ref, pitchDeg, pull, levelOff } = TECHNIQUE[aircraft];
  const a350 = aircraft === "A350";
  return [
    {
      title: "Past V1, go",
      text: "The take-off goes on. Rudder holds the centreline, used as on any crosswind day.",
      ref: ref.ground,
    },
    {
      title: `VR, rotate to ${pitchDeg}°`,
      text: `One continuous pull, ${pull}. Then the SRS bars, which may ask for a little less to hold the speed.`,
      ref: ref.pitch,
    },
    {
      title: "Positive climb, gear up",
      text: "The PM calls the climb, you order the gear.",
      ref: ref.gear,
    },
    {
      title: "Centre the blue index",
      text: "The β target is the least drag. Normal law already gives part of the rudder, so there is no rush: push toward the index, then hold the track with small bank angles. If full rudder does not centre it, accelerate.",
      ref: ref.beta,
    },
    {
      title: "Trim, then the autopilot",
      text: `Trim until your feet carry nothing, then AP on: it is ${a350 ? "the next step once trimmed" : "strongly recommended"}. From there the trim is the AP's, and your feet are off the pedals.`,
      ref: ref.ap,
    },
    {
      title: `${feet(TAKEOFF.ecamMinFt)}, ECAM actions`,
      text: `Below it the PM only cancels the warning. Above it, with the path stable, you order the ECAM.${
        a350 ? " It may start sooner if the flight path is already safe; the practice waits for the 400." : ""
      } The thrust lever is yours to move; the engine master and the FIRE pushbutton wait for your confirmation.`,
      ref: ref.ecam,
    },
    {
      title: "Secure the engine",
      text: "No damage: the master is off. Damage: agent 1 is discharged. Fire: it is out, or agent 2 is discharged. The acceleration may wait for this, and for nothing else.",
      ref: ref.secure,
    },
    {
      title: `${feet(TAKEOFF.eoAccFt)}, level off`,
      text: `Stop ECAM and ${levelOff.how}. Flaps 1 at F, flaps 0 at S. The faster you go, the less rudder it takes, and with the flaps in the index is the ordinary sideslip again.`,
      ref: ref.accelerate,
    },
    {
      title: "Green dot, open climb and MCT",
      text: "Pull the altitude knob as the trend arrow reaches green dot. LVR MCT flashes: lever to MCT, by way of CL if it was already in the FLX/MCT gate.",
      ref: ref.climb,
    },
    {
      title: "Continue ECAM",
      text: a350
        ? "Down to STATUS: the PM asks before clearing the engine's lines. Then the acceleration flow and its checklist, a relight if there was no damage, and the status review; the PM asks again before removing the status."
        : "Down to STATUS: the PM asks before clearing the engine's lines. Then the after take-off checklist, a computer reset if one is worth it, and the status review; the PM asks again before removing the status.",
      ref: ref.status,
    },
  ];
}

// What else the manuals say of it, that the flight does not make you do.
export function efatoNotes(aircraft: EfatoAircraft): EfatoStep[] {
  const { ref, bankCallDeg } = TECHNIQUE[aircraft];
  const a350 = aircraft === "A350";
  return [
    {
      title: "The PM's calls",
      text: `You will hear them all. The PM answers CHECKED to each mode you read on the FMA, and says SPEED, PITCH, BANK (past ${bankCallDeg}°), HEADING or SINK RATE when one drifts: correct it, no answer needed.`,
      ref: ref.calls,
    },
    {
      title: "TOGA",
      text: `Worth considering, not required after a FLEX take-off. It adds thrust fast, and with it more yaw and a stronger pitch-up.${
        a350 ? " After a derated take-off, never below F speed." : ""
      }`,
      ref: ref.secure,
    },
    {
      title: "Ten minutes",
      text: "The limit on take-off thrust with an engine out. It also sets the highest altitude you may put the acceleration off to.",
      ref: ref.secure,
    },
    {
      title: "Failure above V2",
      text: `Keep the SRS attitude, never below V2.${a350 ? " SRS holds the speed at which the engine failed, up to V2 + 15." : ""}`,
      ref: ref.speed,
    },
    {
      title: "Which way",
      text: "As briefed at the gate: the engine-out SID, with an eye on its decision point, the SID, or radar vectors. Noise abatement no longer applies.",
      ref: ref.climb,
    },
    {
      title: "Afterwards",
      text: "A decision on where to land, the nearest suitable airport, then the cabin, the passengers and the company.",
      ref: "EFATO briefing (EBT)",
    },
  ];
}
