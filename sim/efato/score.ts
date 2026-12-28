// The debrief of an engine failure after take-off: what the manuals ask,
// item by item, against the figures the game measured (game.ts, Marks).
// Each says what was flown, and when it fell short what the manual asks,
// with its page. Pure.
import type { EfatoWorld, EndedHow } from "./game";
import { TAKEOFF, TECHNIQUE, engineNo } from "./technique";

export type Judged = {
  id: string;
  label: string;
  points: number;
  of: number;
  said: string; // what was flown
  tip?: string; // what is asked, when it fell short
  ref: string;
};

export type Grade = "good" | "fair" | "poor";
export type EfatoScore = {
  how: EndedHow;
  total: number; // 0..100
  grade: Grade;
  heading: string;
  line: string; // the one thing to take away
  items: Judged[];
};

// A lost aircraft scores at most this.
const LOST_MAX = 40;
const BIG = 8; // the points of an item the flight turns on

const s0 = (v: number) => `${Math.round(v)}`;
const feet = (v: number) => `${Math.round(v).toLocaleString("en-US")} ft`;
const seconds = (v: number) => `${Math.max(0, Math.round(v))} s`;

export function judge(w: EfatoWorld): EfatoScore {
  const { marks: m, plan, ecam: e } = w;
  const a = w.handling;
  const tech = TECHNIQUE[plan.aircraft];
  const no = engineNo(plan.side);
  const fire = plan.kind === "FIRE";
  const onRunway = plan.at.on === "RUNWAY";
  const items: Judged[] = [];
  // share: 1, a half, 0 of the item's points.
  const item = (id: string, label: string, of: number, share: number, said: string, tip: string, ref: string) =>
    items.push({ id, label, of, points: Math.round(of * share), said, ...(share < 1 ? { tip } : {}), ref });

  // --- On the runway ---
  if (onRunway && !fire) {
    const off = m.groundOffM;
    item(
      "ground",
      "Runway centreline",
      10,
      !m.liftoff || a.wrongFoot || a.responseS === null ? 0 : off <= 5 && a.responseS <= 1 ? 1 : off <= 10 ? 0.5 : 0,
      `${s0(off)} m maximum offset · ${a.wrongFoot ? "wrong pedal first" : a.responseS === null ? "no correction" : a.responseS.toFixed(2) + " s to correct rudder"}`,
      `Engine ${no} quits, ${plan.side === "L" ? "right" : "left"} rudder straight away, and hold it: past V1 the take-off goes on.`,
      tech.ref.ground
    );
  }
  if (onRunway) {
    const target = fire ? 15 : tech.pitchDeg;
    // The flight director takes over from the first attitude, and asks the
    // A350 for some 2.6° more within the seconds the peak is read over.
    const spare = fire ? 5 : 3.2;
    const wrong =
      (a.interrupted || a.rotationBank > tech.bankCallDeg ? 1 : 0) +
      (m.rotateKt === null || m.rotateKt < TAKEOFF.vrKt - 4 || m.rotateKt > TAKEOFF.vrKt + 8 ? 1 : 0) +
      (m.rotateDegS === null || m.rotateDegS < 1.5 || m.rotateDegS > 4.6 ? 1 : 0) +
      (Math.abs(m.pitchPeak - target) > spare ? 1 : 0);
    const tail = w.f.s.gear?.tailStrike === true;
    item(
      "rotate",
      "Rotation",
      8,
      m.rotateKt === null || tail ? 0 : wrong === 0 ? 1 : wrong === 1 ? 0.5 : 0,
      tail
        ? "The tail struck the runway"
        : m.rotateKt === null
          ? "Never rotated"
          : a.interrupted
            ? "The pull stopped during rotation"
            : a.rotationBank > tech.bankCallDeg
              ? "Excess bank at rotation"
              : `From ${s0(m.rotateKt)} kt${m.rotateDegS === null ? "" : `, ${m.rotateDegS.toFixed(1)}° a second`}, to ${s0(m.pitchPeak)}°`,
      `At VR, one steady pull, ${fire ? "about 3° a second" : tech.pull}, toward ${target}°, then the flight director.`,
      tech.ref.pitch
    );
  }

  // --- Airborne ---
  const gearS = m.gear && m.positiveT !== null ? m.gear.t - m.positiveT : null;
  item(
    "gear",
    "Gear up",
    6,
    gearS === null ? 0 : gearS <= 6 && m.gearEarly === 0 ? 1 : gearS <= 15 ? 0.5 : 0,
    gearS === null
      ? "Never ordered"
      : `${seconds(gearS)} after the positive climb${m.gearEarly > 0 ? ", first asked too early" : ""}`,
    "Order it on the positive climb: the gear is most of the drag you can lose.",
    tech.ref.gear
  );
  if (m.liftoff && (a.rollS > 0.6 || a.reversals >= 4 || a.released || a.wrongTrim || a.earlyTrim)) {
    item(
      "inputs",
      "Rudder technique",
      8,
      0,
      [
        a.rollS > 0.6 && "Roll with β displaced",
        a.reversals >= 4 && "Repeated pedal reversals",
        a.released && "Early release",
        a.wrongTrim && "Opposite trim",
        a.earlyTrim && "Trim before β centred",
      ]
        .filter(Boolean)
        .join(" · "),
      "Centre β with steady pedal pressure, trim the load away and ease off. Use bank for track.",
      tech.ref.trim
    );
  }
  if (m.betaS >= 2) {
    const share = m.betaOkS / m.betaS;
    item(
      "beta",
      "β target",
      14,
      share >= 0.7 ? 1 : share >= 0.4 ? 0.5 : 0,
      `Centred ${s0(share * 100)}% of the time by hand`,
      "Push the rudder toward the blue index until it sits under the bank pointer, without pedalling. The heading is held with bank.",
      tech.ref.beta
    );
  }
  if (m.liftoff && m.minOverV2Kt < Infinity) {
    const over = m.minOverV2Kt;
    item(
      "speed",
      "V2 at least",
      10,
      over >= -3.5 ? 1 : over >= -8 ? 0.5 : 0,
      over >= -0.5 ? "Never below it" : `Down to V2 − ${s0(-over)} kt`,
      "Follow the flight director: SRS trades pitch to keep V2 or the speed the engine failed at.",
      tech.ref.speed
    );
  }
  if (m.liftoff) {
    const { trackOffDeg: off, bankDeg: bank } = m;
    item(
      "path",
      "Runway track",
      8,
      off <= 5 && bank <= 15 ? 1 : off <= 12 && bank <= 25 ? 0.5 : 0,
      `${s0(off)}° off it at most, ${s0(bank)}° of bank`,
      "Hold the runway track with small bank angles, 15° at most at these speeds.",
      tech.ref.beta
    );
    const byHand = m.betaS > 0 && m.betaOkS / m.betaS >= 0.7;
    const trimmed = m.ap !== null && !a.apUnsafe;
    item(
      "ap",
      "Trim, then the autopilot",
      10,
      m.ap ? (!trimmed ? 0 : m.apLost === 0 && !a.apRefused ? 1 : 0.5) : byHand && m.handS > 60 ? 0.5 : 0,
      m.ap
        ? `AP at ${feet(m.ap.ft)}, ${trimmed ? "trimmed" : "before the rudder was trimmed"}${m.apLost > 0 ? ", lost again" : ""}`
        : "Flown by hand throughout",
      m.ap && !trimmed
        ? "Run the rudder trim until the pedals are free, then engage: the AP takes over a trimmed aircraft."
        : m.ap
          ? "Leave the pedals and the stick alone once it is in: a push takes it off."
          : "Once the rudder is trimmed, engage the AP: it is strongly recommended with an engine out.",
      tech.ref.ap
    );
  }

  if (m.ap) {
    item(
      "clearance",
      "Departure clearance",
      5,
      !a.verified ? 0 : a.failedCheck ? 0.5 : 1,
      a.verified ? "Runway track, managed speed, 5,000 ft" : "Clearance not verified",
      "Check the actual lateral mode, managed speed and altitude on the FCU or AFS CP.",
      "EFATO briefing (EBT), slides 14, 17"
    );
  }

  // --- The ECAM ---
  const ecamS = m.ecam && m.ecamFromT !== null ? m.ecam.t - m.ecamFromT : null;
  item(
    "ecam",
    "ECAM from 400 ft",
    10,
    ecamS === null ? 0 : ecamS <= 20 && m.ecamEarly === 0 && !a.unstableEcam ? 1 : ecamS <= 45 ? 0.5 : 0,
    m.ecam
      ? `Ordered at ${feet(m.ecam.ft)}${m.ecamEarly > 0 ? ", first asked below 400" : a.unstableEcam ? ", first asked before stable and confirmed" : ""}`
      : m.ecamEarly > 0
        ? "Only asked for below 400 ft"
        : "Never ordered",
    "Nothing but the gear before 400 ft with the path stable. Then the ECAM, without rushing it.",
    tech.ref.ecam
  );
  const guarded = e.done.includes("MASTER");
  const slips = m.wrongLever + m.wrongCall;
  item(
    "engine",
    "The right engine",
    12,
    w.doomed?.how === "WRONG_ENGINE" || !guarded ? 0 : slips === 0 ? 1 : slips === 1 ? 0.5 : 0,
    w.doomed?.how === "WRONG_ENGINE"
      ? `Engine ${plan.side === "L" ? 2 : 1} shut down, engine ${no} had failed`
      : !guarded
        ? "Not shut down"
        : m.wrongLever > 0
          ? "The wrong lever first"
          : m.wrongCall > 0
            ? `Refused the right one${m.caught > 0 ? ", stopped the wrong one" : ""}`
            : m.caught > 0
              ? "You stopped a hand on the wrong one"
              : `Engine ${no}, each guarded control confirmed`,
    "Lever, master and fire pushbutton cannot be undone: look at the number before you confirm.",
    tech.ref.confirm
  );
  if (!fire) {
    item(
      "damage",
      "Damage or not",
      4,
      m.damageRight === null ? 0 : m.damageRight ? 1 : plan.kind === "FLAMEOUT" ? 0.5 : 0,
      m.damageRight === null
        ? "Not judged"
        : m.damageRight
          ? plan.kind === "DAMAGE"
            ? "Damage, seen"
            : "A clean flameout, seen"
          : plan.kind === "DAMAGE"
            ? "The damage was missed"
            : "Taken for damage",
      "Two signs or more make it damage: EGT over the red line, N1 not turning, vibration, oil gone. A flameout only runs down.",
      tech.ref.secure
    );
  }
  item(
    "secure",
    "Secured, STOP ECAM",
    6,
    e.secured === null ? 0 : m.stop ? 1 : 0.5,
    e.secured === null ? "Never secured" : `Secured at ${feet(e.secured.ft)}${m.stop ? "" : ", the ECAM not stopped"}`,
    `Secured is ${fire ? "the fire out, or agent 2 discharged" : "the master off, or with damage agent 1 discharged"}. Stop the ECAM there and fly the acceleration.`,
    tech.ref.secure
  );

  // --- The acceleration and the climb ---
  const lvl = m.level;
  const due = Math.max(TAKEOFF.eoAccFt, e.secured?.ft ?? 0);
  item(
    "level",
    "Acceleration altitude",
    8,
    !lvl
      ? 0
      : !a.earlyLevel && lvl.secured && lvl.ft >= TAKEOFF.eoAccFt && lvl.ft <= due + 200
        ? 1
        : lvl.ft >= TAKEOFF.eoAccFt && lvl.ft <= due + 700
          ? 0.5
          : 0,
    !lvl ? "Never levelled off" : `Levelled off at ${feet(lvl.ft)}${a.earlyLevel ? ", attempted early" : ""}`,
    `At ${feet(TAKEOFF.eoAccFt)}, ${tech.levelOff.how}. Go above it only to finish securing the engine.`,
    tech.ref.accelerate
  );
  const flaps = m.flaps1 && m.flaps0;
  item(
    "flaps",
    "Flaps at F and S",
    8,
    !flaps ? 0 : m.flapsEarly === 0 && m.flapsLateKt <= 10 ? 1 : 0.5,
    !flaps
      ? m.flaps1
        ? "Left at CONF 1"
        : "Left at CONF 2"
      : m.flapsEarly > 0
        ? "Asked for too early"
        : m.flapsLateKt > 10
          ? `Up to ${s0(m.flapsLateKt)} kt late`
          : `At ${s0(m.flaps1!.kt)} and ${s0(m.flaps0!.kt)} kt`,
    "Flaps 1 at F speed, flaps 0 at S speed: each one lets the aircraft accelerate.",
    tech.ref.flaps
  );
  const near = m.climb !== null && Math.abs(m.climb.offKt) <= 10;
  const mctS = m.mct && m.greenDotT !== null ? m.mct.t - m.greenDotT : null;
  item(
    "climb",
    "Green dot, MCT",
    10,
    near && !a.earlyThrust && mctS !== null && mctS <= 15 ? 1 : m.climb ? 0.5 : 0,
    !m.climb
      ? "The climb was not resumed"
      : `Open climb at ${s0(m.climb.kt)} kt, ${a.earlyThrust ? "thrust reduced before green dot" : mctS === null ? "the lever left out of MCT" : mctS < 2 ? "MCT with it" : `MCT ${seconds(mctS)} after green dot`}`,
    "At green dot pull the altitude knob, and when LVR MCT flashes move the lever to CL and back to MCT.",
    tech.ref.climb
  );
  item(
    "status",
    "ECAM finished",
    4,
    m.afterTo ? 1 : m.resume ? 0.5 : 0,
    m.afterTo ? "Status read, checklist done" : m.resume ? "The checklist was not read" : "The ECAM was not finished",
    "Once climbing at green dot: continue the ECAM to the status page, then the after take-off checklist.",
    tech.ref.status
  );
  const early = m.mayday !== null && m.mayday.ft < 100;
  item(
    "mayday",
    "Mayday",
    4,
    !m.mayday ? 0 : early ? 0.5 : 1,
    m.mayday ? `Sent at ${feet(m.mayday.ft)}` : "Not sent",
    early ? "Fly first: call once the aircraft is under control." : "Tell ATC when the workload allows: Mayday, the failure, standby.",
    "EBT, communicate"
  );

  const how = w.ended?.how ?? "TEN_MINUTES";
  const of = items.reduce((n, i) => n + i.of, 0);
  const raw = Math.round((100 * items.reduce((n, i) => n + i.points, 0)) / of);
  const total = how === "DONE" ? raw : Math.min(LOST_MAX, raw);
  // One of the big things missed outright: safe at most, whatever the rest
  // adds up to.
  const missed = items.some((i) => i.of >= BIG && i.points === 0);
  const grade: Grade = how !== "DONE" || total < 55 ? "poor" : total < 75 || missed ? "fair" : "good";
  // The item that cost the most, first where two cost the same.
  const worst = items.reduce<Judged | null>((a, i) => (i.points < i.of && (!a || i.of - i.points > a.of - a.points) ? i : a), null);
  return {
    how,
    total,
    grade,
    heading: how !== "DONE" ? LOST_HEADING[how] : grade === "poor" ? "Fly it again" : grade === "fair" ? "Safe, not tidy" : total >= 90 ? "By the book" : "Well flown",
    line: how === "DONE" ? (a.first ?? worst?.tip ?? "Flown as the book has it, from V1 to the checklist.") : LOST[how],
    items,
  };
}

const LOST_HEADING: Record<Exclude<EndedHow, "DONE">, string> = {
  CRASH: "The aircraft was lost",
  EXCURSION: "Off the side of the runway",
  OVERRUN: "Off the end of the runway",
  REJECTED: "Stopped after V1",
  WRONG_ENGINE: "The good engine shut down",
  TEN_MINUTES: "Ten minutes of take-off thrust",
};
const LOST: Record<Exclude<EndedHow, "DONE">, string> = {
  CRASH: "Fly first: the flight director's pitch, the index centred, the wings near level. Everything else waits.",
  EXCURSION: "The yaw comes at once and does not stop by itself. Rudder toward the live engine as soon as the nose moves.",
  OVERRUN: "Rotate at VR: with an engine out the aircraft flies at the same speeds, it only takes more runway.",
  REJECTED: "Past V1 there is not the runway to stop on. Keep the thrust and take it flying.",
  WRONG_ENGINE: "The pilot monitoring had a hand on the wrong side. Read the number against the ECAM title before you confirm.",
  TEN_MINUTES: "Take-off thrust is limited to 10 minutes with an engine out: accelerate, clean up and set MCT within them.",
};
