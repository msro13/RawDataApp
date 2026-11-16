// Low visibility training (decided 16 Nov 2026, the user: the low
// visibility approaches as a feature of their own). An ILS in fog, flown by
// hand to the CAT I minimum, 200 ft on the radio altimeter (the game has no
// autoland, so nothing below CAT I): 3.5 NM out on the localizer and the
// glideslope in CONF FULL with the gear down, the flight directors on in
// LOC and G/S and the autothrust holding VAPP, calm. At MINIMUM the pilot
// decides (FCOM PRO-NOR-SOP-18-C p.543-544): CONTINUE if the visual
// references are sufficient, GO AROUND if not. A debrief then says what
// there was to see at the minimum and whether the call was the right one.
//
// Pure TypeScript: the game screen steps the recorder with the flight
// model; the tests fly it headless.
import { GAME_DH_FT } from "../aircraft/aural";
import { ilsAntennaUpM, radioHeightOr } from "../aircraft/gear";
import type { AircraftProfile } from "../aircraft/profile";
import { A320CEO_CFM56 } from "../aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "../aircraft/state";
import type { AutoflightContext } from "../autoflight/autoflight";
import type { AutoflightState } from "../autoflight/types";
import { gameAutoflight, gameStartPlan, type GameStart } from "../headless/scenarios";
import { MS_TO_KT } from "../units";
import { tasToCas } from "../world/atmosphere";
import { computeILSAndBird, defaultILS, type RunwayILS } from "../world/ils";
import { CALM } from "../world/wind";
import { RECORD_INIT, landingReport, recordStep, reportDue, type LandingRecord, type ReportItem, type Verdict } from "./landing";

export const LOWVIS_DH_FT = GAME_DH_FT;
export const LOWVIS_START: GameStart = { distNm: 3.5, angleDeg: 0, side: "R", wind: CALM };

export type LowVisWeather = { cloudBaseFt: number; visibilityM: number };
export type LowVisId = "above" | "minima" | "below" | "unknown";
export type LowVisScenario = {
  id: LowVisId;
  title: string;
  summary: string; // what to expect, on its card
  weather: LowVisWeather | null; // null: one of the others, not told
};

// The RVRs go with the cloud as on Setup's ceiling slider (estimates).
export const LOWVIS_SCENARIOS: LowVisScenario[] = [
  {
    id: "above",
    title: "Just above the minimum",
    summary: "The approach lights come into sight before MINIMUM. Continue and land.",
    weather: { cloudBaseFt: 300, visibilityM: 850 },
  },
  {
    id: "minima",
    title: "At the minimum",
    summary: "CAT I to the limit: the lights appear as MINIMUM is called.",
    weather: { cloudBaseFt: 200, visibilityM: 550 },
  },
  {
    id: "below",
    title: "Below the minimum",
    summary: "Still in cloud at 200 ft: nothing to see. Go around.",
    weather: { cloudBaseFt: 100, visibilityM: 300 },
  },
  {
    id: "unknown",
    title: "Unknown weather",
    summary: "One of the three, not told: decide at MINIMUM on what you see.",
    weather: null,
  },
];

export const lowVisScenario = (id: string | undefined): LowVisScenario =>
  LOWVIS_SCENARIOS.find((s) => s.id === id) ?? LOWVIS_SCENARIOS[1];

// The weather a scenario is flown in; the unknown one draws it from the
// others (`random`: 0..1).
export function lowVisWeather(sc: LowVisScenario, random: number = Math.random()): LowVisWeather {
  if (sc.weather) return sc.weather;
  const known = LOWVIS_SCENARIOS.filter((s) => s.weather !== null);
  return known[Math.min(known.length - 1, Math.floor(random * known.length))].weather!;
}

// "Cloud 200 ft, RVR 550 m".
export const lowVisWeatherText = (w: LowVisWeather) => `Cloud ${w.cloudBaseFt} ft, RVR ${w.visibilityM} m`;

// Whether the approach lights show through the windshield at a height on
// the glideslope (components/flightgame/outside/scene.ts): the aircraft is
// out of the cloud at its base, the cloud's ragged bottom thick a little
// above it; under it the lights carry half as far again as the visibility,
// and the glareshield hides the ground nearer than about 250 m.
const CLOUD_THICK_FT = 15;
const NEAREST_SEEN_M = 250;
export function lightsInSight(heightFt: number, w: LowVisWeather): boolean {
  return heightFt <= w.cloudBaseFt + CLOUD_THICK_FT && w.visibilityM * 1.5 >= NEAREST_SEEN_M;
}

// On the glideslope in the landing configuration, the thrust levers in the
// CL detent so the autothrust is active.
export function lowVisStart(p: AircraftProfile = A320CEO_CFM56): AircraftState {
  return { ...gameStartPlan(LOWVIS_START).state, thrustCmd: p.leverCl };
}

// The game's autoflight as it would be on this approach: the flight
// directors on with their bars (HDG-V/S) in LOC and G/S, the autothrust
// active in SPEED. The EFIS panel's FD pushbutton still takes them off for
// raw data; TOGA starts the go-around as in the game.
export function lowVisAutoflight(): { af: AutoflightState; ctx: AutoflightContext } {
  const { af, ctx } = gameAutoflight(LOWVIS_START);
  return {
    af: {
      ...af,
      fcu: { ...af.fcu, trkFpa: false },
      fd1: true,
      fd2: true,
      lateral: "LOC",
      vertical: "G/S",
      locArmed: false,
      gsArmed: false,
      athr: "ACTIVE",
      thrustMode: "SPEED",
    },
    ctx,
  };
}

// ---- What happened ----

export type LowVisRecord = {
  t: number;
  // Coming down through the minimum: the deviations in dots (positive: the
  // beam is to the right, above) and the speed against VAPP.
  atMinimum: { locDot: number; gsDot: number; casKt: number; vappKt: number } | null;
  goAround: { t: number; raFt: number; lowestFt: number } | null; // TOGA set, and the lowest after it
  landing: LandingRecord; // the touchdown, as the landing game records it
};

export const LOWVIS_RECORD_INIT: LowVisRecord = { t: 0, atMinimum: null, goAround: null, landing: RECORD_INIT };

export function lowVisStep(
  r: LowVisRecord,
  prev: AircraftState,
  s: AircraftState,
  dt: number,
  c: { p: AircraftProfile; vappKt: number; goAround: boolean; ils?: RunwayILS; dhFt?: number }
): LowVisRecord {
  const ils = c.ils ?? defaultILS;
  const dhFt = c.dhFt ?? LOWVIS_DH_FT;
  const t = r.t + dt;
  const raFt = radioHeightOr(c.p, s, ils.thresholdElevation_m);
  const next: LowVisRecord = { ...r, t, landing: recordStep(r.landing, prev, s, dt, c) };
  if (r.atMinimum === null && !s.onGround && raFt <= dhFt && r.goAround === null) {
    const d = computeILSAndBird(s, ils, 0, ilsAntennaUpM(c.p, s));
    next.atMinimum = { locDot: d.locNorm * 2, gsDot: d.gsNorm * 2, casKt: tasToCas(s.vTAS, -s.z) * MS_TO_KT, vappKt: c.vappKt };
  }
  if (c.goAround && !s.onGround) {
    next.goAround = r.goAround ? { ...r.goAround, lowestFt: Math.min(r.goAround.lowestFt, raFt) } : { t, raFt, lowestFt: raFt };
  }
  return next;
}

// The debrief comes 5 s after a touchdown (the landing game's), or this
// long into a go-around, once it climbs.
export const GO_AROUND_DEBRIEF_S = 10;
export function lowVisDue(r: LowVisRecord): boolean {
  if (r.landing.crashed) return reportDue(r.landing) || r.landing.touchdown === null;
  if (r.landing.touchdown !== null) return reportDue(r.landing);
  return r.goAround !== null && r.t - r.goAround.t >= GO_AROUND_DEBRIEF_S;
}

// ---- The debrief ----

export type LowVisOutcome = "landed" | "go-around" | "crashed";
export type LowVisReport = {
  outcome: LowVisOutcome;
  visual: boolean; // the lights were in sight at the minimum
  verdict: Verdict; // good: the right call; fair: safe, but not the one; poor: the wrong one
  headline: string;
  detail: string;
  weather: string;
  items: ReportItem[];
};

// Below the minimum by more than this without the lights, the go-around
// was late (the height lost in the manoeuvre itself comes after TOGA).
const LATE_FT = 20;
const dots = (v: number, plus: string, minus: string) =>
  Math.abs(v) < 0.05 ? "centred" : `${Math.abs(v).toFixed(1)} dot ${v > 0 ? plus : minus}`;
const within = (v: number, good: number, fair: number): Verdict => (Math.abs(v) <= good ? "good" : Math.abs(v) <= fair ? "fair" : "poor");
const item = (label: string, value: string, verdict: Verdict): ReportItem => ({ label, value, verdict, lost: 0 });

export function lowVisReport(r: LowVisRecord, w: LowVisWeather, dhFt: number = LOWVIS_DH_FT): LowVisReport {
  const visual = lightsInSight(dhFt, w);
  const td = r.landing.touchdown;
  const crashed = r.landing.crashed || !!td?.crashed;
  const ga = td === null ? r.goAround : null; // a go-around that ended on the runway is a landing
  const outcome: LowVisOutcome = crashed ? "crashed" : ga ? "go-around" : "landed";
  const seen = visual ? "The approach lights were in sight at the minimum" : `Nothing was in sight at ${dhFt} ft`;

  let verdict: Verdict;
  let headline: string;
  let detail: string;
  if (outcome === "crashed") {
    verdict = "poor";
    headline = "Crashed";
    detail = `${seen}.`;
  } else if (outcome === "go-around") {
    const late = !visual && ga!.raFt < dhFt - LATE_FT;
    const early = ga!.raFt > dhFt + 100;
    if (visual) {
      verdict = "fair";
      headline = "You could have landed";
      detail = `${seen}: the approach could have continued. A go-around is never wrong, though.`;
    } else if (late) {
      verdict = "poor";
      headline = "Late go-around";
      detail = `${seen}, and you went ${Math.round(dhFt - ga!.raFt)} ft below it before going around. At MINIMUM with no visual references: go around.`;
    } else {
      verdict = "good";
      headline = "Right call";
      detail = early
        ? `You went around from ${Math.round(ga!.raFt)} ft, before the minimum. ${seen}: the approach could not have ended in a landing.`
        : `${seen}, and you went around.`;
    }
  } else if (visual) {
    verdict = "good";
    headline = "Right call";
    detail = `${seen}, and you continued to a landing.`;
  } else {
    verdict = "poor";
    headline = "Landed with nothing in sight";
    detail = `${seen}, and you continued. Below the minimum the visual references must be the primary reference: with none, go around.`;
  }

  const items: ReportItem[] = [item("At the minimum", visual ? "lights in sight" : "nothing in sight", "good")];
  const m = r.atMinimum;
  if (m) {
    items.push(item("Localizer", dots(m.locDot, "left of it", "right of it"), within(m.locDot, 0.5, 1)));
    items.push(item("Glideslope", dots(m.gsDot, "low", "high"), within(m.gsDot, 0.5, 1)));
    const dv = m.casKt - m.vappKt;
    items.push(item("Speed", `${Math.round(m.casKt)} kt (${dv > 0 ? "+" : ""}${Math.round(dv)} kt VAPP)`, dv >= -5 && dv <= 10 ? "good" : dv >= -8 && dv <= 15 ? "fair" : "poor"));
  }
  if (outcome === "go-around") {
    items.push(item("Go-around from", `${Math.round(ga!.raFt)} ft`, !visual && ga!.raFt < dhFt - LATE_FT ? "poor" : "good"));
    items.push(item("Lowest", `${Math.round(ga!.lowestFt)} ft`, ga!.lowestFt >= 50 ? "good" : "fair"));
  } else {
    const landing = landingReport(r.landing);
    for (const label of ["Sink rate", "Touchdown", "Centreline"]) {
      const i = landing?.items.find((x) => x.label === label);
      if (i) items.push(item(i.label, i.value, i.verdict));
    }
  }
  return { outcome, visual, verdict, headline, detail, weather: lowVisWeatherText(w), items };
}
