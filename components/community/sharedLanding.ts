// A landing shared with its link (23 Dec 2026, the user: a colleague who
// opens it sees "a detailed report of the landing", and its replay): the
// film, the weather and the touchdown's figures, kept on our server until
// the link expires (server/ranking/landings.ts). The report is worked out
// again from the figures where it opens, so no words travel. Pure, and
// shared by the app (landings.ts) and the server; tested in
// components/__tests__/sharedLanding.test.ts.
import { GAME_AIRCRAFT, isGameLivery, type GameAircraft, type GameLivery } from "@/components/aircraft/choice";
import type { OutsideWeather } from "@/components/flightgame/outside/scene";
import { landingReport, RECORD_INIT, type LandingReport, type Touchdown } from "@/sim/game/landing";
import type { ReplayFrame, ReplayTrack } from "@/sim/game/replay";

import { decodeInvite, resultOf, type Invite } from "./invite";

export type LandingFacts = { touchdown: Touchdown; peakG: number; spoilersOut: boolean };
export type SharedLanding = {
  flight: string; // the challenge in the link
  track: ReplayTrack;
  weather: OutsideWeather;
  aircraft?: GameAircraft;
  livery?: GameLivery; // its colours; absent from an older version, which shows the aircraft's first
  facts?: LandingFacts; // absent: a replay from the library, which keeps none
};

// Only what qualifies can be shared (rankingCheck), so the rest of the
// record is as it started: no bounce, tail strike or crash.
export const reportOf = (f: LandingFacts): LandingReport =>
  landingReport({ ...RECORD_INIT, touchdown: f.touchdown, peakG: f.peakG, spoilersOut: f.spoilersOut })!;

// Whether the figures are those of the challenge's own landing. Not by the
// score, which another version of the app may have worked out otherwise
// (SCORING in sim/game/landing.ts).
export function factsMatch(f: LandingFacts, flight: string, now = new Date()): boolean {
  const target = decodeInvite(flight, now)?.target;
  if (!target) return false;
  const r = resultOf(reportOf(f).score, Math.round(f.peakG * 100) / 100, f.touchdown);
  return r.g === target.g && r.centre === target.centre && r.distance === target.distance;
}

// The challenge as its landing scores today: a link sent before the scoring
// changed would ask for a score nobody can reach any more.
export const scoredToday = (i: Invite, f: LandingFacts): Invite => ({ ...i, target: { ...i.target, score: reportOf(f).score } });

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e7;
const flag = (v: unknown): v is boolean => typeof v === "boolean";

// The known fields only, or null when one does not read.
export function parseFacts(o: unknown): LandingFacts | null {
  const f = o as Partial<LandingFacts> | null;
  const td = f?.touchdown;
  if (!f || !td || !num(f.peakG) || !flag(f.spoilersOut)) return null;
  const { sinkFpm, distM, centreM, casKt, vappKt, pitchDeg, bankDeg, floatS, leversIdle, spoilersArmed, crabDeg } = td;
  if (![sinkFpm, distM, centreM, casKt, vappKt, pitchDeg, bankDeg].every(num) || !(floatS === null || num(floatS)) || !flag(leversIdle)) return null;
  if (!(spoilersArmed === undefined || flag(spoilersArmed)) || !(crabDeg === undefined || num(crabDeg))) return null;
  return {
    touchdown: {
      sinkFpm, distM, centreM, casKt, vappKt, pitchDeg, bankDeg, floatS, leversIdle, crashed: false,
      ...(spoilersArmed === undefined ? {} : { spoilersArmed }),
      ...(crabDeg === undefined ? {} : { crabDeg }),
    },
    peakG: f.peakG,
    spoilersOut: f.spoilersOut,
  };
}

// ---- The film, packed ----

// A column a figure instead of its name in every frame: under half the
// size, on the phone's connection and in the database.
const COLUMNS = ["t", "n", "e", "h", "hdg", "pitch", "bank", "strut", "gear", "conf", "spoilers", "rev", "n1", "raFt", "kt", "fpm"] as const;
export type PackedTrack = Omit<ReplayTrack, "frames"> & { columns: number[][]; wheels: string };

export function packTrack({ frames, ...rest }: ReplayTrack): PackedTrack {
  return { ...rest, columns: COLUMNS.map((k) => frames.map((f) => f[k])), wheels: frames.map((f) => (f.wheels ? "1" : "0")).join("") };
}

// The film again, or null when the columns do not fit together. Their
// figures are checked where they are kept (the server's recordingOf).
export function unpackTrack(o: unknown): ReplayTrack | null {
  const p = o as Partial<PackedTrack> | null;
  const wheels = p?.wheels;
  const columns = p?.columns;
  if (!p || typeof wheels !== "string" || !Array.isArray(columns) || columns.length !== COLUMNS.length) return null;
  if (wheels.length < 2 || !columns.every((c) => Array.isArray(c) && c.length === wheels.length)) return null;
  const frames = Array.from(
    wheels,
    (w, i) => ({ wheels: w === "1", ...Object.fromEntries(COLUMNS.map((k, c) => [k, columns[c][i]])) }) as ReplayFrame
  );
  return { frames, sinkFpm: p.sinkFpm as number, crashed: p.crashed as boolean, taxiSecondsAtTouchdown: p.taxiSecondsAtTouchdown };
}

export const packLanding = (l: SharedLanding) => JSON.stringify({ ...l, track: packTrack(l.track) });

// What the server answers, for the link it came with; null when it does
// not read, or is another flight's.
export function unpackLanding(o: unknown, flight: string): SharedLanding | null {
  const l = o as Record<string, unknown> | null;
  const track = unpackTrack(l?.track);
  const weather = l?.weather as OutsideWeather | undefined;
  if (!l || l.flight !== flight || !track || !weather || !num(weather.visibilityM)) return null;
  const facts = parseFacts(l.facts);
  const aircraft = GAME_AIRCRAFT.find((a) => a === l.aircraft);
  return { flight, track, weather, ...(aircraft ? { aircraft } : {}), ...(isGameLivery(l.livery) ? { livery: l.livery } : {}), ...(facts ? { facts } : {}) };
}
