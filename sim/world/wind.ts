// The air the flight game's aircraft flies in: the tower's surface wind,
// stronger and veered with height (the gradient the FCTM warns of near the
// ground, NO-170 p.209), gusts along it, and turbulence after the Dryden
// low-altitude model (MIL-F-8785C). Pure and seeded, so a headless run is
// repeatable; the game gives each approach its own seed.
import type { AircraftState } from "../aircraft/state";
import { D2R, KT_TO_MS, M_TO_FT, MS_TO_KT, R2D } from "../units";

export type Turbulence = "NONE" | "LIGHT" | "MODERATE";

// The wind as the tower reports it: from fromDeg (true; the game has no
// magnetic variation) at speedKt, 10 m above the runway, gusting to gustKt.
export type WindSetting = {
  fromDeg: number;
  speedKt: number;
  gustKt?: number; // peak gust; no gusts if absent or not above speedKt
  turbulence?: Turbulence; // default NONE
};

export const CALM: WindSetting = { fromDeg: 0, speedKt: 0 };

// The air's motion at the aircraft, what the integrator needs at a step.
export type AirMotion = {
  n: number; // wind velocity, m/s, towards north
  e: number; // towards east
  u: number; // upwards
  p: number; // rad/s, the roll rate the turbulence gives the aircraft
};

export const STILL_AIR: AirMotion = { n: 0, e: 0, u: 0, p: 0 };

// ---- The mean wind with height ----

const REF_FT = 33; // the tower's anemometer, 10 m
const TOP_FT = 2_000; // above it the wind no longer changes with height
const LOW_FT = 10; // under it (the flare, the roll-out) it keeps its 10 ft value
// Power law of the wind over open, level ground in neutral air: about 1.6
// times the surface wind at 1,000 ft and 1.8 at 2,000 ft.
const SHEAR_EXP = 1 / 7;
// Away from the ground's friction the wind veers (northern hemisphere):
// this much more at 2,000 ft than at the surface.
const VEER_DEG = 20;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const wrap360 = (d: number) => ((d % 360) + 360) % 360;

// The mean wind at a height above the runway, without gusts or turbulence.
export function meanWind(w: WindSetting, heightFt: number): { fromDeg: number; speedKt: number } {
  const h = clamp(heightFt, LOW_FT, TOP_FT);
  const veer = VEER_DEG * clamp(Math.log(h / REF_FT) / Math.log(TOP_FT / REF_FT), 0, 1);
  return { fromDeg: wrap360(w.fromDeg + veer), speedKt: w.speedKt * Math.pow(h / REF_FT, SHEAR_EXP) };
}

// The wind's velocity, m/s north and east, from where it blows and how fast.
export function windVector(fromDeg: number, speedKt: number): { n: number; e: number } {
  if (speedKt === 0) return { n: 0, e: 0 };
  const v = speedKt * KT_TO_MS;
  return { n: -v * Math.cos(fromDeg * D2R), e: -v * Math.sin(fromDeg * D2R) };
}

// Where the wind blows from and how fast, from its velocity: the ND's wind.
export function windFrom(n: number, e: number): { fromDeg: number; speedKt: number } {
  const speedKt = Math.hypot(n, e) * MS_TO_KT;
  return { fromDeg: speedKt < 1e-9 ? 0 : wrap360(Math.atan2(-e, -n) * R2D), speedKt };
}

// Headwind (positive) and crosswind (positive from the right) components on
// a course, kt.
export function windComponents(fromDeg: number, speedKt: number, courseDeg: number) {
  const rel = (fromDeg - courseDeg) * D2R;
  return { headKt: speedKt * Math.cos(rel), crossKt: speedKt * Math.sin(rel) };
}

// ---- Gusts and turbulence ----

// METAR gusts are the peak over ten minutes; an approach of a few minutes
// sees about this many standard deviations of the gust process.
const GUST_PEAK_SIGMAS = 2.4;
const GUST_TAU_S = 4; // how long a gust lasts
const GUST_RISE_S = 1; // how fast it builds
// Dryden low-altitude intensities: σw = 0.1 × the wind at 20 ft (MIL-F-8785C).
const W20_KT: Record<Turbulence, number> = { NONE: 0, LIGHT: 15, MODERATE: 30 };
const DRYDEN_MAX_FT = 1_000; // the low-altitude model's top; above it its 1,000 ft values
const MIN_SPEED_MS = 20; // for the time constants when slow or stopped
// The A320's wing span: the turbulence finer than the wing averages out
// across it, and its rolling gusts depend on it.
export const A320_SPAN_M = 34.1;

// A first-order Gauss-Markov process (unit variance) and that process
// smoothed by a lag, which gives the turbulence a finite rate of change.
type Lagged = { x: number; y: number };
const LAG0: Lagged = { x: 0, y: 0 };

export type WindState = {
  rng: number; // the generator's state
  gust: Lagged;
  u: Lagged; // along the heading
  v: Lagged; // to the right
  w: Lagged; // up
  p: number; // roll
};

// Calm processes: the start is in the mean wind, and the gusts and the
// turbulence build up over their first seconds.
export function windInit(seed: number): WindState {
  return { rng: seed >>> 0 || 1, gust: LAG0, u: LAG0, v: LAG0, w: LAG0, p: 0 };
}

// mulberry32: small, fast and good enough for weather.
function nextUniform(state: number): [number, number] {
  const s = (state + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}

function nextNormal(state: number): [number, number] {
  const [u1, s1] = nextUniform(state);
  const [u2, s2] = nextUniform(s1);
  return [Math.sqrt(-2 * Math.log(Math.max(u1, 1e-12))) * Math.cos(2 * Math.PI * u2), s2];
}

// One step of the exact discrete process with time constant tau, then the
// lag. keep: the output keeps unit variance (the lag only shapes it);
// otherwise the lag takes what changes faster than it, as the wing averages
// out the gusts smaller than itself.
function markov(l: Lagged, noise: number, tau: number, lagS: number, dt: number, keep: boolean): Lagged & { out: number } {
  const a = Math.exp(-dt / tau);
  const x = a * l.x + Math.sqrt(1 - a * a) * noise;
  const y = l.y + (x - l.y) * (1 - Math.exp(-dt / lagS));
  return { x, y, out: keep ? y * Math.sqrt((tau + lagS) / tau) : y };
}

export type AirAt = {
  heightFt: number; // above the runway
  tasMs: number;
  headingRad: number;
};

// The air at the aircraft for the next step: the mean wind at its height,
// the gust along it and the turbulence in the aircraft's axes, turned to
// north, east and up.
export function windStep(
  wind: WindSetting,
  ws: WindState,
  at: AirAt,
  dt: number,
  spanM = A320_SPAN_M
): { state: WindState; air: AirMotion } {
  const mean = meanWind(wind, at.heightFt);
  const gustSigmaKt = Math.max(0, (wind.gustKt ?? 0) - wind.speedKt) / GUST_PEAK_SIGMAS;
  const w20 = W20_KT[wind.turbulence ?? "NONE"];
  let rng = ws.rng;
  const noise = () => {
    const [z, s] = nextNormal(rng);
    rng = s;
    return z;
  };
  const V = Math.max(at.tasMs, MIN_SPEED_MS);
  const next: WindState = { ...ws };

  let gustKt = 0;
  if (gustSigmaKt > 0) {
    const g = markov(ws.gust, noise(), GUST_TAU_S, GUST_RISE_S, dt, true);
    next.gust = { x: g.x, y: g.y };
    gustKt = gustSigmaKt * g.out;
  }
  const { n, e } = windVector(mean.fromDeg, Math.max(0, mean.speedKt + gustKt));
  if (w20 <= 0) return { state: { ...next, rng }, air: { n, e, u: 0, p: 0 } };

  // Dryden, low altitude: σu = σv = σw / (0.177 + 0.000823 h)^0.4, scale
  // lengths Lw = h and Lu = Lv = h / (0.177 + 0.000823 h)^1.2 (h in ft).
  const h = clamp(at.heightFt, LOW_FT, DRYDEN_MAX_FT);
  const sigmaW = 0.1 * w20 * KT_TO_MS;
  const f = 0.177 + 0.000823 * h;
  const sigmaU = sigmaW / Math.pow(f, 0.4);
  const lwM = h / M_TO_FT;
  const luM = lwM / Math.pow(f, 1.2);
  const lag = spanM / V;
  const tu = markov(ws.u, noise(), luM / V, lag, dt, false);
  const tv = markov(ws.v, noise(), luM / V, lag, dt, false);
  const tw = markov(ws.w, noise(), lwM / V, lag, dt, false);
  next.u = { x: tu.x, y: tu.y };
  next.v = { x: tv.x, y: tv.y };
  next.w = { x: tw.x, y: tw.y };
  // Rolling gusts, the vertical gust's difference across the span: the
  // Dryden p filter, σw·√(0.8/V)·(π/4b)^(1/6) / Lw^(1/3) / (1 + 4b/(πV)·s).
  const tauP = (4 * spanM) / (Math.PI * V);
  const gainP = (sigmaW * Math.sqrt(0.8 / V) * Math.pow(Math.PI / (4 * spanM), 1 / 6)) / Math.pow(lwM, 1 / 3);
  const a = Math.exp(-dt / tauP);
  next.p = a * ws.p + Math.sqrt(1 - a * a) * noise();
  next.rng = rng;

  const along = sigmaU * tu.out;
  const right = sigmaU * tv.out;
  const cp = Math.cos(at.headingRad);
  const sp = Math.sin(at.headingRad);
  return {
    state: next,
    air: {
      n: n + along * cp - right * sp,
      e: e + along * sp + right * cp,
      u: sigmaW * tw.out,
      p: (gainP / Math.sqrt(2 * tauP)) * next.p,
    },
  };
}

// The step's air for an aircraft state, the runway at groundElevM.
export function windAt(
  w: WindSetting,
  ws: WindState,
  s: AircraftState,
  dt: number,
  groundElevM = 0
): { state: WindState; air: AirMotion } {
  return windStep(w, ws, { heightFt: (-s.z - groundElevM) * M_TO_FT, tasMs: s.vTAS, headingRad: s.psi }, dt);
}

// ---- Text ----

const pad3 = (d: number) => String(Math.round(wrap360(d)) % 360 || 360).padStart(3, "0");

// "180/15G25" as on an ATIS; "CALM" with no wind.
export function windText(w: WindSetting): string {
  if (w.speedKt <= 0) return "CALM";
  const gust = w.gustKt !== undefined && w.gustKt > w.speedKt ? `G${Math.round(w.gustKt)}` : "";
  return `${pad3(w.fromDeg)}/${Math.round(w.speedKt)}${gust}`;
}

// The other way round; undefined if it does not read as a wind.
export function parseWindText(text: string | undefined, turbulence?: Turbulence): WindSetting | undefined {
  if (text === undefined) return undefined;
  if (text.trim().toUpperCase() === "CALM") return { ...CALM, turbulence };
  const m = /^\s*(\d{1,3})\/(\d{1,2})(?:G(\d{1,2}))?\s*$/i.exec(text);
  if (!m) return undefined;
  const fromDeg = Number(m[1]) % 360;
  const speedKt = Number(m[2]);
  const gustKt = m[3] !== undefined ? Number(m[3]) : undefined;
  return { fromDeg, speedKt, ...(gustKt !== undefined && gustKt > speedKt ? { gustKt } : {}), turbulence };
}
