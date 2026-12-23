import { readText, persistText } from "@/components/storage/textStore";
import type { GameAircraft, GameLivery } from "@/components/aircraft/choice";
import type { OutsideWeather } from "@/components/flightgame/outside/scene";
import type { ReplayTrack } from "@/sim/game/replay";

// `aircraft`, `livery`: the exterior it was saved with; older saves have neither, or the aircraft alone.
export type Recording = { flight?: string; track: ReplayTrack; weather: OutsideWeather; score?: number; aircraft?: GameAircraft; livery?: GameLivery };
export type Entry = { id: string; created: string; score?: number | null; audience: "private" | "friends" | "public" };
type Local = Entry & { recording: Recording };
const filename = "guest-replays-v1.json";

export function localLibrary(): Local[] {
  try {
    const items = JSON.parse(readText(filename) ?? "[]");
    if (Array.isArray(items)) return items.filter(item => item?.recording?.track?.frames?.length > 1 && item.recording.weather);
  } catch { /* Leave unreadable storage intact. */ }
  throw Error("Could not read the replays on this device.");
}

export async function updateLocal(items: Local[]) {
  try {
    await persistText(filename, JSON.stringify(items));
  } catch {
    throw Error("Device storage unavailable or full.");
  }
}

export function saveLocal(recording: Recording) {
  const items = localLibrary();
  if (items.length >= 12) throw Error("Delete a device replay first.");
  const now = new Date();
  const entry: Local = {
    id: String(now.getTime()), created: now.toISOString(), audience: "private", score: recording.score, recording,
  };
  return updateLocal([entry, ...items]);
}
