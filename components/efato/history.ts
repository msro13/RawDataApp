// The engine failures flown, kept on the device (store.ts): each one's
// figures, not its debrief, so the page can say how it is going. Oldest
// first. Pure, tested in components/__tests__/efato.test.ts.
import type { EfatoWorld } from "@/sim/efato/game";
import type { EfatoScore } from "@/sim/efato/score";
import { EFATO_KINDS, type EfatoAircraft, type EfatoKind } from "@/sim/efato/technique";

export type EfatoEntry = {
  at: string; // ISO time
  aircraft: EfatoAircraft;
  kind: EfatoKind;
  where: "V1" | "AIR";
  coached: boolean;
  total: number;
  heading: string;
  missed: readonly string[]; // the items that fell short, by label
};
export const EFATO_HISTORY_MAX = 200;

export const entryOf = (w: EfatoWorld, score: EfatoScore, now = new Date()): EfatoEntry => ({
  at: now.toISOString(),
  aircraft: w.plan.aircraft,
  kind: w.plan.kind,
  where: w.plan.at.on === "RUNWAY" ? "V1" : "AIR",
  coached: w.plan.coached,
  total: score.total,
  heading: score.heading,
  missed: score.items.filter((i) => i.points < i.of).map((i) => i.label),
});

export const withEntry = (h: readonly EfatoEntry[], e: EfatoEntry): EfatoEntry[] => [...h, e].slice(-EFATO_HISTORY_MAX);

function parseEntry(o: unknown): EfatoEntry | null {
  if (!o || typeof o !== "object") return null;
  const e = o as Record<string, unknown>;
  const kind = EFATO_KINDS.find((k) => k === e.kind);
  if (!kind || typeof e.at !== "string" || typeof e.total !== "number" || !Number.isFinite(e.total)) return null;
  return {
    at: e.at,
    aircraft: e.aircraft === "A350" ? "A350" : "A320",
    kind,
    where: e.where === "AIR" ? "AIR" : "V1",
    coached: e.coached === true,
    total: e.total,
    heading: typeof e.heading === "string" ? e.heading : "",
    missed: Array.isArray(e.missed) ? e.missed.filter((m): m is string => typeof m === "string") : [],
  };
}
export function parseEfatoHistory(text: string | null): EfatoEntry[] | null {
  if (!text) return null;
  try {
    const o: unknown = JSON.parse(text);
    return Array.isArray(o) ? o.map(parseEntry).filter((e): e is EfatoEntry => e !== null) : null;
  } catch {
    return null;
  }
}

// What the page says of them: how many, the best flown without the coach,
// the last, and the item missed most of the last ten.
const RECENT = 10;
export type EfatoRecord = { flown: number; best: number | null; last: EfatoEntry | null; weak: string | null };
export function recordOf(h: readonly EfatoEntry[]): EfatoRecord {
  const alone = h.filter((e) => !e.coached);
  const missed = new Map<string, number>();
  for (const e of h.slice(-RECENT)) for (const m of e.missed) missed.set(m, (missed.get(m) ?? 0) + 1);
  // Once is a slip; twice, something to work on.
  const [weak] = [...missed].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
  return {
    flown: h.length,
    best: alone.length ? Math.max(...alone.map((e) => e.total)) : null,
    last: h[h.length - 1] ?? null,
    weak: weak?.[0] ?? null,
  };
}

// The line under its name in Train.
export const efatoLine = (r: EfatoRecord): string =>
  r.flown === 0 ? "Fly one by hand, from V1 to green dot" : `${r.flown} flown · ${r.best === null ? "none on your own yet" : `Best ${r.best}`}`;
