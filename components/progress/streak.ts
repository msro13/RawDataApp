// Currency (13 Dec 2026, the plan's "Fun and progression" row, Phase 2):
// the days in a row the pilot has flown, a landing or a drill, counted in
// local days, one missed day a week forgiven (the standby day); and recent
// in the regulator's sense, three landings in the last 90 days. From the
// histories' times. The numbers in data/progression.ts. Pure: tested in
// components/__tests__/progress.test.ts.
import { CURRENCY } from "@/data/progression";

const DAY_MS = 86_400_000;

// The local day of a time, as "2026-12-13".
export function localDay(at: string | Date): string {
  const d = typeof at === "string" ? new Date(at) : at;
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

// The local day before one, by the calendar (a clock change does not skip
// or repeat a day).
function prevDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return localDay(new Date(y, m - 1, d - 1, 12));
}

function nextDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return localDay(new Date(y, m - 1, d + 1, 12));
}

// The run of days ending at `end` (counted if flown): a missed day is
// forgiven when the day before it was flown and no other was forgiven in
// the week before; the run ends at the first that is not. `openEnd`: `end`
// itself may be the missed day (yesterday, today not flown yet).
function runEndingAt(active: ReadonlySet<string>, end: string, openEnd = false): { days: number; standbyAt: string | null } {
  let days = 0;
  let lastGap = -Infinity;
  let standbyAt: string | null = null;
  let d = end;
  for (let i = 0; i < 2000; i++) {
    if (active.has(d)) days++;
    else {
      const before = prevDay(d);
      if ((days > 0 || (openEnd && i === 0)) && i - lastGap >= CURRENCY.standbyEveryDays && active.has(before)) {
        lastGap = i;
        if (standbyAt === null) standbyAt = d;
      } else break;
    }
    d = prevDay(d);
  }
  return { days, standbyAt };
}

export type Currency = {
  days: number; // the run of days, today's included once flown
  today: boolean; // flown today
  standby: boolean; // a missed day forgiven in the last week
  longest: number; // the longest run there has been
  recent: number; // landings in the last 90 days
  current: boolean; // three or more of them
};

export function currencyOf(landingTimes: readonly string[], drillTimes: readonly string[], now: Date = new Date()): Currency {
  const active = new Set<string>();
  for (const t of landingTimes) active.add(localDay(t));
  for (const t of drillTimes) active.add(localDay(t));
  const today = localDay(now);
  const flownToday = active.has(today);
  // Not flown today: the run is not over until the day is; it counts to
  // yesterday, which may be the standby day.
  const { days, standbyAt } = flownToday ? runEndingAt(active, today) : runEndingAt(active, prevDay(today), true);
  let longest = days;
  // The longest: walked back from each day that ends a run of flown days.
  for (const d of active) if (!active.has(nextDay(d))) longest = Math.max(longest, runEndingAt(active, d).days);
  const since = now.getTime() - CURRENCY.recentDays * DAY_MS;
  const recent = landingTimes.filter((t) => {
    const ms = Date.parse(t);
    return Number.isFinite(ms) && ms >= since && ms <= now.getTime() + DAY_MS;
  }).length;
  const weekAgo = localDay(new Date(now.getTime() - CURRENCY.standbyEveryDays * DAY_MS));
  return {
    days,
    today: flownToday,
    standby: standbyAt !== null && standbyAt > weekAgo,
    longest,
    recent,
    current: recent >= CURRENCY.recentLandings,
  };
}

// Home's chip: "5 days", or what keeps it going.
export function currencyLine(c: Currency): string {
  if (c.days === 0) return "Fly today to start a run";
  const days = `${c.days} ${c.days === 1 ? "day" : "days"}`;
  return c.today ? days : `${days} · fly today to keep it`;
}
