// The Daily Challenge (13 Dec 2026, the plan's "Fun and progression" row,
// Phase 2): one landing a day, the same for every pilot, the Challenge's
// 340 ft start in a wind and a cloud base drawn from the UTC date. Its
// ranges are here, inside what the setup offers (components/flightgame/
// setup/weather.ts: wind to 40 kt and gusts to 20 more, the tailwind to
// 10 kt; the sim stays on its own, without the app's data). Pure: tested
// in sim/game/__tests__/daily.test.ts.
import { D2R } from "../units";
import { TURN_DEG, turnWind } from "../world/runways";
import type { Turbulence, WindSetting } from "../world/wind";

export const DAILY = {
  maxKt: 25, // the mean wind
  gustFromKt: 10, // gusts only in a wind this strong
  gustChance: 0.45,
  gustExtraKt: [5, 12] as const, // above the mean
  tailwindMaxKt: 10, // a stronger tail and the wind turns round
  ceilings: [null, null, 1000, 600, 400, 300, 250] as const, // drawn evenly; null: no ceiling
  runwayCourseDeg: 350, // runway 35
} as const;

export type DailyLevel = { day: string; wind: WindSetting; ceilingFt: number | null };

// The day by UTC, as "2026-12-13": the same for every pilot at once.
export function utcDay(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

// The day before, as "2026-12-12".
export function dayBefore(day: string): string {
  const t = Date.parse(`${day}T00:00:00Z`);
  return utcDay(new Date(t - 86_400_000));
}

// A well-formed day ("2026-12-13", a real date).
export function isDay(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const t = Date.parse(`${v}T00:00:00Z`);
  return Number.isFinite(t) && utcDay(new Date(t)) === v;
}

// Milliseconds to the next UTC midnight, when the next day's comes.
export function msToNextDay(now: Date = new Date()): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return next - now.getTime();
}

// FNV-1a over the day's text, then mulberry32.
function seedOf(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A wind's tail on the runway, to a hundredth of a knot. Rounded so that a
// tail of exactly the limit (20 kt from 110°, 10 kt from 170°) is the same
// on every device: the last bit of a cosine differs from one JavaScript
// engine to another, and the day's wind must not.
export function tailwindKt(speedKt: number, fromDeg: number): number {
  return Math.round(-speedKt * Math.cos((fromDeg - DAILY.runwayCourseDeg) * D2R) * 100) / 100;
}

// The day's level: the same day, the same level, everywhere.
export function dailyOf(day: string): DailyLevel {
  const r = mulberry32(seedOf(`fly-the-bus:${day}`));
  const speedKt = Math.round(r() * DAILY.maxKt);
  // Drawn for runway 36 and turned with the runway, so a day is flown in the
  // same wind across it as in a version made before runway 35.
  let { fromDeg } = turnWind({ fromDeg: (Math.floor(r() * 36) + 1) * 10 }, TURN_DEG); // 010 to 360
  // A tail beyond the limit: the wind turns round to a head.
  if (tailwindKt(speedKt, fromDeg) > DAILY.tailwindMaxKt) fromDeg = ((fromDeg + 180 - 10) % 360) + 10;
  const gustRoll = r();
  const extra = DAILY.gustExtraKt[0] + Math.round(r() * (DAILY.gustExtraKt[1] - DAILY.gustExtraKt[0]));
  const gustKt = speedKt >= DAILY.gustFromKt && gustRoll < DAILY.gustChance ? speedKt + extra : undefined;
  const turbRoll = r();
  const turbulence: Turbulence =
    speedKt < 10 ? "NONE" : speedKt < 18 ? (turbRoll < 0.6 ? "LIGHT" : "NONE") : turbRoll < 0.65 ? "LIGHT" : "MODERATE";
  const ceilingFt = DAILY.ceilings[Math.floor(r() * DAILY.ceilings.length)];
  const wind: WindSetting =
    speedKt === 0
      ? { fromDeg: 360, speedKt: 0 }
      : { fromDeg, speedKt, ...(gustKt !== undefined ? { gustKt } : {}), ...(turbulence !== "NONE" ? { turbulence } : {}) };
  return { day, wind, ceilingFt };
}
