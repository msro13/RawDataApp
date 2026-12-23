// A shared landing to the server and back (sharedLanding.ts says what it
// is; server/ranking/landings.ts keeps it). No account either way.
import { API_URL } from "@/components/account/config";
import type { ReplayTrack } from "@/sim/game/replay";

import { landingId } from "./invite";
import { packLanding, unpackLanding, type SharedLanding } from "./sharedLanding";

const WAIT_MS = 8000;

async function call(path: string, init?: RequestInit): Promise<{ status: number; body: unknown } | null> {
  if (!API_URL) return null;
  const abort = new AbortController();
  const late = setTimeout(() => abort.abort(), WAIT_MS);
  try {
    const res = await fetch(API_URL + "/api/landings" + path, { ...init, signal: abort.signal });
    return { status: res.status, body: await res.json() };
  } catch {
    return null;
  } finally {
    clearTimeout(late);
  }
}

// Sent once a landing, however often it is shared: its film says which.
const sent = new WeakMap<ReplayTrack, Promise<string | null>>();

// The id for the link, or null when it could not be sent. A plain text
// body: a browser sends it without asking the server first.
export function sendLanding(landing: SharedLanding): Promise<string | null> {
  const known = sent.get(landing.track);
  if (known) return known;
  const sending = call("", { method: "POST", body: packLanding(landing) }).then((r) => {
    const id = r?.status === 200 ? landingId((r.body as { id?: unknown } | null)?.id) : null;
    if (!id) sent.delete(landing.track);
    return id;
  });
  sent.set(landing.track, sending);
  return sending;
}

export type Fetched = SharedLanding | "gone" | "offline";

export async function fetchLanding(id: string, flight: string): Promise<Fetched> {
  const r = await call("?id=" + id);
  if (!r || r.status >= 500) return "offline";
  return (r.status === 200 && unpackLanding(r.body, flight)) || "gone";
}
