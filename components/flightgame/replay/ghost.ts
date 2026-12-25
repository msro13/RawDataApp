import { readText, writeText } from "@/components/storage/textStore";
import { SCORING } from "@/sim/game/landing";
import type { ReplayTrack } from "@/sim/game/replay";

// One local calm-air recording. Capture the previous best before replacing
// it so the new record can be compared against the one it just beat. A new
// scoring starts a new one: an old score could not be beaten.
const KEY = `challenge-ghost-v${SCORING}.json`;
type Best = { score: number; track: ReplayTrack };

export function ghostFor(track: ReplayTrack | null, score: number | null): ReplayTrack | null {
  let best: Best | null = null;
  try {
    const saved = JSON.parse(readText(KEY) ?? "null");
    const frames = saved?.track?.frames;
    if (Number.isInteger(saved?.score) && Array.isArray(frames) && frames.length > 1 && frames.length < 1200 &&
        frames.every(f => f && Number.isFinite(f.t) && Number.isFinite(f.n) && Number.isFinite(f.e) && Number.isFinite(f.h))) best = saved;
  } catch { /* Ignore a partial save. */ }
  if (track && score !== null && (!best || score > best.score)) {
    writeText(KEY, JSON.stringify({ score, track }));
  }
  return best?.track ?? null;
}
