import { utcDay } from "./daily";
import type { WindSetting } from "../world/wind";

const WEEK = 7 * 86400000;
const EPOCH = Date.UTC(2026, 11, 14);

export function weekOf(date = new Date()) {
  return utcDay(new Date(EPOCH + Math.floor((date.getTime() - EPOCH) / WEEK) * WEEK));
}

// By index, which the server scores by. The third is a guest captain's own
// challenge in a week that has one (app/community.tsx).
const events = [
  ["Crosswind Week", "Highest landing score in gusty conditions."],
  ["Centreline Week", "Closest to the centreline wins."],
  ["Landing Cup", "Highest landing score wins."],
  ["Consistency Cup", "Best average of three consecutive qualifying landings."],
  ["Perfect Approach", "80% landing score plus 20 points for a stable approach."],
] as const;

export function weeklyEvent(week: string) {
  const n = Math.floor((Date.parse(week) - EPOCH) / WEEK);
  const index = ((n % events.length) + events.length) % events.length;
  const [title, rule] = events[index];
  const wind: WindSetting = index === 0
    ? { fromDeg: 260, speedKt: 18, gustKt: 25, turbulence: "LIGHT" }
    : { fromDeg: 330, speedKt: 10 };
  return { week, title, rule, index, wind, seed: (Math.imul(n + 1, 2654435761) >>> 0) || 1 };
}

export type Attempt = { score: number; centre: number; stable: boolean };
// Integer units, higher wins. Centreline precision is stored as negative centimetres.
export function eventPoints(index: number, runs: Attempt[]) {
  const last = runs.at(-1);
  if (!last || (index === 3 && runs.length < 3)) return null;
  if (index === 1) return -Math.abs(last.centre);
  if (index === 3) return runs.slice(-3).reduce((sum, r) => sum + r.score, 0);
  if (index === 4) return 4 * last.score + (last.stable ? 100 : 0);
  return last.score;
}

export function eventValue(index: number, points: number) {
  if (index === 1) return (Math.abs(points) / 100).toFixed(2) + " m";
  if (index === 3) return (points / 3).toFixed(1) + " avg";
  if (index === 4) return (points / 5).toFixed(1) + " pts";
  return points + "/100";
}
