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
      text: "The take-off goes on. As the nose swings, press toward the operating engine. Arrest the swing, then adjust to hold the centreline.",
      ref: ref.ground,
    },
    {
      title: `VR, rotate to ${pitchDeg}°`,
      text: `One continuous pull, ${pull}. Keep the wings level and hold rudder. Follow SRS for speed after the initial pitch target.`,
      ref: ref.pitch,
    },
    {
      title: "Positive climb, gear up",
      text: "The PM calls the climb, you order the gear.",
      ref: ref.gear,
    },
    {
      title: "Centre the blue index",
      text: "The β target is the least drag. Push toward the index and hold. Use small bank corrections for track. If full rudder does not centre it, accelerate.",
      ref: ref.beta,
    },
    {
      title: "Trim, then the autopilot",
      text: `Trim until your feet carry nothing, then AP on: it is ${a350 ? "the next step once trimmed" : "strongly recommended"}. Check the FMA. Verify runway track, managed speed and 5,000 ft. Declare MAYDAY and advise ATC of the engine-out route when workload allows.`,
      ref: ref.ap,
    },
    {
      title: `${feet(TAKEOFF.ecamMinFt)}, ECAM actions`,
      text: `At or above it, once stable and the PM has read the title, order ECAM actions. Interrupt as needed to fly. You move the thrust lever. Confirm the engine master and FIRE pushbutton before the PM operates them.`,
      ref: ref.ecam,
    },
    {
      title: "Secure the engine",
      text: "With no damage, check the master is off. With damage, check agent 1 has discharged. For a fire, confirm it is out or agent 2 has discharged.",
      ref: ref.secure,
    },
    {
      title: `${feet(TAKEOFF.eoAccFt)}, level off`,
      text: `Stop ECAM once secured. At or above that height, ${levelOff.how}. Flaps 1 at F, flaps 0 at S. The faster you go, the less rudder it takes, and with the flaps in the index is the ordinary sideslip again.`,
      ref: ref.accelerate,
    },
    {
      title: "Green dot, open climb and MCT",
      text: "At green dot, pull ALT for open climb. When LVR MCT flashes, move from FLEX through CL and back to MCT, or from TOGA back to MCT. Check THR MCT, OP CLB and A/THR.",
      ref: ref.climb,
    },
    {
      title: "Continue ECAM",
      text: a350
        ? "Down to STATUS: the PM asks before clearing the engine's lines. Then the acceleration flow and its checklist, consider relight if there was no damage, and the status review; the PM asks again before removing the status."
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
      text: `The PM answers CHECKED to each mode you read on the FMA, and says SPEED, PITCH, BANK (past ${bankCallDeg}°), HEADING or SINK RATE when one drifts: correct it, no answer needed.`,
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
      text: "From brake release to clean configuration and MCT. A delay securing the engine does not restart this clock.",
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

// What the crew decides once it is flown, asked in the debrief
// (components/efato/DecisionReview.tsx) and not scored with the flying: the
// briefing's DODAR, NITS and engine-out routes (EBT, slides 12 to 17).
export type EfatoDecision = { title: string; options: readonly [string, string]; right: 0 | 1; brief: string };
export const DECISIONS_REF = "EFATO briefing (EBT), slides 12–17";

export function efatoDecisions(aircraft: EfatoAircraft): EfatoDecision[] {
  return [
    {
      title: "Where will you land?",
      options: ["Continue to destination", "Nearest suitable aerodrome"],
      right: 1,
      brief:
        "One engine left of two: the nearest suitable aerodrome. Work it through with DODAR: diagnose, options, decide, assign tasks, review.",
    },
    {
      title: "What governs the first turn?",
      options: ["The briefed route and decision point", "Reaching acceleration altitude"],
      right: 0,
      brief:
        "Runway track here. Elsewhere the engine-out SID or the SID, by the decision point: a special one names the time, height or place of its turn. Select no altitude below the MSA, and 5 NM legs if it ends in a hold.",
    },
    {
      title: "What does the cabin manager need?",
      options: ["Only the destination", "A NITS briefing"],
      right: 1,
      brief:
        "Nature of the emergency, intentions, time available, special instructions. Then the passengers, and the company if time permits.",
    },
    {
      title: "What goes into the approach briefing?",
      options: ["STATUS and landing distance", "Only the normal arrival"],
      right: 0,
      brief: `The standard briefing, the STATUS page, the landing distance and a possible overweight landing.${
        aircraft === "A350" ? " No soft go-around with an engine out: set TOGA." : ""
      }`,
    },
  ];
}
