// The Challenge report's words (13 Dec 2026, the plan's "Fun and
// progression" row): a headline for each grade, and one tip for the
// figure that cost the most points, keyed by the report's labels
// (sim/game/landing.ts, landingReport). Chosen by
// components/flightgame/landing/coach.ts. The advice follows the FCTM's
// landing technique (NO-170: the flare at about 30 ft, 45 ft in the A350, RETARD, the decrab
// with the rudder) in a training captain's words.
import { TOUCHDOWN_ZONE_M, type Touchdown } from "@/sim/game/landing";

export const HEADLINES: Record<string, string> = {
  Butter: "Line-check standard. The cabin is clapping.",
  Smooth: "A good, safe landing.",
  Firm: "Safe, with one thing to fix.",
  Hard: "Down and safe, but it needs work.",
  Rough: "That one would earn a debrief.",
  Crash: "The aircraft did not survive that one.",
};

const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");

// Each tip from the touchdown's facts and where the aircraft's flare begins; null when it has nothing to say.
export const TIPS: Record<string, (td: Touchdown, flareFt: number) => string | null> = {
  "Load factor": (td, flareFt) =>
    `You met the runway at ${fmt(td.sinkFpm)} fpm. Start the flare at ${flareFt} ft and keep easing the stick back until the wheels touch.`,
  Touchdown: (td) =>
    td.distM < TOUCHDOWN_ZONE_M[0]
      ? `You touched down ${td.distM < 0 ? `${fmt(-td.distM)} m short of the runway` : `only ${fmt(td.distM)} m in`}. Stay on the glideslope down to the flare: the aiming point is about 300 m in.`
      : `You floated ${fmt(td.distM)} m down the runway. Flare less and let it settle: aim to be down by ${TOUCHDOWN_ZONE_M[1]} m.`,
  Centreline: (td) =>
    `${Math.abs(td.centreM).toFixed(1)} m ${td.centreM > 0 ? "right" : "left"} of the centreline. Small, early corrections on final; below 30 ft, keep the wings level and steer with the rudder.`,
  Speed: (td) => {
    const dv = td.casKt - td.vappKt;
    return dv > 0
      ? `${fmt(dv)} kt fast at the touchdown. Pull the levers to IDLE at "RETARD", not later.`
      : `${fmt(-dv)} kt slow at the touchdown: the flare went on too long. Flare a little later and less.`;
  },
  Pitch: (td) =>
    td.pitchDeg < 4
      ? `The nose was only ${td.pitchDeg.toFixed(1)}° up. Raise it a few degrees in the flare so the main wheels touch first.`
      : `The nose was ${td.pitchDeg.toFixed(1)}° up, close to the tail. Flare less, and touch down sooner.`,
  Bank: (td) => `${Math.abs(td.bankDeg).toFixed(1)}° of bank at the touchdown. Level the wings before the wheels touch.`,
  "Flare (50 ft to touchdown)": (td, flareFt) =>
    td.floatS === null ? null : `${td.floatS.toFixed(1)} s from 50 ft to the runway: a float. Begin the flare at ${flareFt} ft, not higher, and keep it short.`,
  "Thrust levers": () => `The levers were not at IDLE. At "RETARD", pull both thrust levers fully back.`,
  "Ground spoilers": () =>
    `NO SPOILER: the ground spoilers deploy only with the levers at IDLE (or in reverse), and the autobrake needs them.`,
  Crab: (td) =>
    td.crabDeg === undefined
      ? null
      : `${Math.abs(td.crabDeg).toFixed(1)}° of crab at the touchdown. In the flare, rudder lines the nose up with the runway.`,
  Bounce: () => `It bounced. Once the wheels touch, stop pulling: hold the attitude and let the nose come down.`,
  "Tail strike": () => `Tail strike. Keep the pitch under 10° in the flare: flare less and touch down sooner.`,
};

// When nothing cost a point.
export const PRAISE = "Nothing to fix. Fly it again for an even softer touchdown: the lowest g tops the ranking.";
