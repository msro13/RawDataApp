import { GAME_AIRCRAFT, isGameLivery, type GameAircraft } from "../../components/aircraft/choice";
import { decodeInvite } from "../../components/community/invite";
import { conditionsOf } from "../../components/flightgame/setup/conditions";
import type { OutsideWeather } from "../../components/flightgame/outside/scene";
import type { ReplayFrame, ReplayTrack } from "../../sim/game/replay";
import type { Db } from "../db";
import { BadRequest, failure, json, text } from "../http";
import { scoreOf } from "./handlers";

// At most 15 s before touchdown and 8 s after it, sampled at about 30 Hz.
// Store the replay source so camera changes and clip export still work.
const numeric = ["t", "n", "e", "h", "hdg", "pitch", "bank", "strut", "gear", "conf", "spoilers", "rev", "n1", "raFt", "kt", "fpm"] as const;
const finite = (n: unknown) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) < 1e7;

export function recordingOf(data: Record<string, unknown>, now: Date) {
  const track = data.track as ReplayTrack;
  const w = data.weather as OutsideWeather;
  if (!Array.isArray(track?.frames) || track.frames.length < 2 || track.frames.length > 750 ||
      typeof track.crashed !== "boolean" || !finite(track.sinkFpm) || !finite(w?.visibilityM) ||
      (w.cloudBaseFt != null && !finite(w.cloudBaseFt)) ||
      (w.wind && (!finite(w.wind.fromDeg) || !finite(w.wind.speedKt)))) throw new BadRequest("Invalid recording");

  // Only persist known fields. In particular never relay client-provided profile data.
  const frames = track.frames.map((f: ReplayFrame, i) => {
    if (typeof f?.wheels !== "boolean" || !numeric.every(k => finite(f[k])) ||
        Math.abs(f.t) > 30 || (i && f.t <= track.frames[i - 1].t)) throw new BadRequest("Invalid frame");
    return { wheels: f.wheels, ...Object.fromEntries(numeric.map(k => [k, f[k]])) };
  });
  return {
    flight: decodeInvite(data.flight, now) ? (data.flight as string) : undefined,
    // The exterior it is drawn with; a recording without one is shown with the viewer's choice.
    aircraft: GAME_AIRCRAFT.includes(data.aircraft as GameAircraft) ? (data.aircraft as GameAircraft) : undefined,
    livery: isGameLivery(data.livery) ? data.livery : undefined,
    // The taxiing traffic's clock is not in every recording.
    track: {
      frames: frames as ReplayFrame[], crashed: track.crashed, sinkFpm: track.sinkFpm,
      taxiSecondsAtTouchdown: finite(track.taxiSecondsAtTouchdown) ? track.taxiSecondsAtTouchdown : undefined,
    },
    weather: {
      ...conditionsOf(w), visibilityM: w.visibilityM, cloudBaseFt: w.cloudBaseFt,
      wind: w.wind ? { fromDeg: w.wind.fromDeg, speedKt: w.wind.speedKt } : undefined,
    },
  };
}

// Recheck shared membership when opening a link, including after a crew departure.
const shared = `owner IN (SELECT theirs.account_id FROM crew_members mine JOIN crew_members theirs
  ON mine.crew = theirs.crew WHERE mine.account_id = ?)`;

export async function replayAction(db: Db, user: string | null, action: string, data: Record<string, unknown>, now: Date) {
  const missing = () => failure(404, "missing", "Replay unavailable or private.");
  if (action === "replay") {
    const row = await db.first<{ recording: string; score: number | null }>(
      `SELECT recording, score FROM replays WHERE id = ? AND
       (owner = ? OR audience = 'public' OR (audience = 'friends' AND ${shared}))`,
      [text(data.id, "id", 32, true), user, user]);
    const response = row ? json(200, { ...JSON.parse(row.recording), score: row.score ?? undefined }) : missing();
    if (!user) response.headers.set("access-control-allow-origin", "*");
    return response;
  }

  if (!user) return missing();
  if (action === "library") {
    const items = await db.all(`SELECT id, created, score, audience FROM replays WHERE owner = ? ORDER BY created DESC`, [user]);
    const friends = await db.all(`SELECT id, created, score, audience FROM replays WHERE owner <> ?
      AND audience <> 'private' AND ${shared} ORDER BY created DESC LIMIT 20`, [user, user]);
    return json(200, { items, friends });
  }
  if (action === "saveReplay") {
    const id = crypto.randomUUID().replace(/-/g, "");
    const result = await db.run(`INSERT INTO replays(id, owner, created, audience, score, recording)
      SELECT ?, ?, ?, 'private', ?, ? WHERE (SELECT COUNT(*) FROM replays WHERE owner = ?) < 100`,
      [id, user, now.toISOString(), scoreOf(data.score), JSON.stringify(recordingOf(data, now)), user]);
    return result.changes ? json(200, { id }) : failure(409, "full", "Delete a replay to make space.");
  }
  const id = text(data.id, "id", 32, true);
  if (action === "deleteReplay") {
    const result = await db.run("DELETE FROM replays WHERE id = ? AND owner = ?", [id, user]);
    return result.changes ? json(200, { ok: true }) : missing();
  }
  const audience = text(data.audience, "audience", 10, true);
  if (action !== "visibility" || !["private", "friends", "public"].includes(audience)) throw new BadRequest("Invalid audience");
  const result = await db.run("UPDATE replays SET audience = ? WHERE id = ? AND owner = ?", [audience, id, user]);
  return result.changes ? json(200, { ok: true }) : missing();
}
