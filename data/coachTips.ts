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

// Over a tail strike's tip, whatever the grade.
export const TAIL_STRIKE_HEADLINE = "The tail hit the runway. The aircraft needs an inspection.";

// What led to it, from the touchdown's own figures: FCTM NO-170 p.209 gives a
// prolonged hold-off or a high flare, the speed lost with it, and the pitch
// that follows. The touchdown's attitude is about 7.6° (p.208), the PM calls
// PITCH at 10° (FCOM PRO-NOR-SOP-19 p.565), and with no normal touchdown in
// reach a go-around is due (p.209).
const TAIL = { longM: 600, slowKt: 8, pitchDeg: 10 };
function tailStrikeTip(td: Touchdown): string {
  if (td.pitchDeg < TAIL.pitchDeg)
    return `The nose was ${td.pitchDeg.toFixed(1)}° up as the wheels touched and rose after it. Once down, or after a bounce, stop pulling: hold the attitude, then lower the nosewheel.`;
  const slow = td.vappKt - td.casKt;
  const led = [
    ...(td.distM > TAIL.longM ? [`you floated to ${fmt(td.distM)} m`] : []),
    ...(slow > TAIL.slowKt ? [`the speed fell ${fmt(slow)} kt below VAPP`] : []),
    `the nose rose to ${td.pitchDeg.toFixed(1)}°`,
  ];
  const chain = led.length > 1 ? `${led.slice(0, -1).join(", ")} and ${led[led.length - 1]}` : led[0];
  return `${chain[0].toUpperCase()}${chain.slice(1)}. Don't hold it off for a softer touchdown: let it land at about 7°, never past 10°. If it keeps floating, go around.`;
}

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
  "Tail strike": tailStrikeTip,
};

// When nothing cost a point.
export const PRAISE = "Nothing to fix. Fly it again for an even softer touchdown: the lowest g tops the ranking.";
