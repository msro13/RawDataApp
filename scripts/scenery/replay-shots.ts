// The replay's moments for Unity's pictures (Editor/WindshieldPreview.cs,
// the "Unity preview" workflow): a landing flown headless, as the app would
// send it, into Editor/ReplayShots.txt. A line each: its name, the messages
// OnReplay and OnFilm take and the picture's size in points.
//
//   npx tsx scripts/scenery/replay-shots.ts
//
// Rerun it when filmCsv.ts, film.ts or shot.ts changes what is sent.
import { writeFileSync } from "node:fs";

import { LIVERY_INFO, type GameLivery } from "../../components/aircraft/choice";
import { filmCsv, replayCsv } from "../../components/flightgame/outside/unity/filmCsv";
import { Film } from "../../components/flightgame/replay/film";
import { NO_LOOK, startOf, type CameraMode } from "../../components/flightgame/replay/shot";
import { flownLanding } from "../../sim/game/flownLanding";
import type { ReplayTrack } from "../../sim/game/replay";

type Shot = { name: string; livery: GameLivery; t: number; size: [number, number]; yaw?: number; pitch?: number; zoom?: number; mode?: CameraMode; ghost?: boolean; rain?: boolean };
const PHONE: [number, number] = [393, 852];
const WIDE: [number, number] = [852, 393];

export const SHOTS: Shot[] = [
  { name: "replay-start", livery: "lufthansa", t: -99, size: PHONE },
  { name: "replay-touchdown", livery: "vueling", t: 0.45, size: PHONE },
  { name: "replay-wide", livery: "vueling", t: 0.45, size: WIDE },
  { name: "replay-roll", livery: "lufthansa", t: 5, size: WIDE },
  { name: "replay-runway", livery: "delta", t: 0.3, size: WIDE, mode: "runway" },
  { name: "replay-orbit", livery: "iberia", t: -1, size: WIDE, yaw: 175, pitch: 8 },
  { name: "replay-near", livery: "lufthansa", t: 5, size: WIDE, yaw: 110, pitch: 4, zoom: 2.2 },
  { name: "replay-ghost", livery: "lufthansa", t: -1.5, size: WIDE, ghost: true },
  { name: "replay-spray", livery: "lufthansa", t: 3, size: WIDE, rain: true },
];

// The landing, its reversers out in the roll, which its test pilot leaves in.
export function landing(): ReplayTrack {
  const { track } = flownLanding();
  return { ...track, frames: track.frames.map((f) => ({ ...f, rev: Math.min(1, Math.max(0, (f.t - 1.5) / 1.5)) })) };
}

export function lines(track: ReplayTrack): string[] {
  const best = { ...track, frames: track.frames.map((f) => ({ ...f, n: f.n - 45, e: f.e + 6, h: f.h + 1.5 })) };
  return SHOTS.map(({ name, livery, t, size, yaw = 0, pitch = 0, zoom = 1, mode = "follow", ghost, rain }) => {
    const weather = { visibilityM: 10_000, ...(rain && { rain: "steady" as const }) };
    const film = new Film(track, LIVERY_INFO[livery].aircraft, weather);
    const look = yaw || pitch || zoom !== 1 ? { yawDeg: yaw, pitchDeg: pitch, zoom } : NO_LOOK;
    const { csv } = filmCsv(film, Math.max(t, startOf(track)), look, size[0] / size[1], mode, ghost ? best : null);
    return [name, replayCsv(livery, weather), size.join(","), csv].join("|");
  });
}

if (process.argv[1]?.endsWith("replay-shots.ts")) {
  writeFileSync("unity/Windshield/Assets/Editor/ReplayShots.txt", lines(landing()).join("\n") + "\n");
}
