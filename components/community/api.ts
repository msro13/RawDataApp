import { API_URL } from "@/components/account/config";

import { Offline } from "./offline";

export type Crew = { id: string; title: string; owner: number; code: string | null; members: number };
export type WeeklyBoard = {
  week: string;
  captain: { name: string; points: number } | null;
  challenge: string | null;
  badges: string[];
  places: { position: number; name: string; points: number; me: number }[];
};

const WAIT_MS = 20_000; // a replay on a poor connection

export async function community<T>(action: string, token: string | null, data?: Record<string, unknown>): Promise<T> {
  const offline = /^(replay|library|saveReplay|deleteReplay|visibility)/.test(action)
    ? "Replays are unavailable. Check your connection and try again."
    : "The board is offline. You can still practise.";
  if (!API_URL) throw new Offline(offline);
  const abort = new AbortController();
  const late = setTimeout(() => abort.abort(), WAIT_MS);
  try {
    const res = await fetch(API_URL + "/api/community/" + action, {
      method: data ? "POST" : "GET",
      headers: { ...(token ? { authorization: "Bearer " + token } : {}), ...(data ? { "content-type": "application/json" } : {}) },
      body: data ? JSON.stringify(data) : undefined,
      signal: abort.signal,
    }).catch(() => { throw new Offline(offline); });
    const body = await res.json().catch(() => null);
    if (abort.signal.aborted) throw new Offline(offline);
    if (!res.ok || !body) throw Error(body?.message ?? offline);
    return body as T;
  } finally {
    clearTimeout(late);
  }
}
