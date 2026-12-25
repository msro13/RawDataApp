import { comparable, type LandingEntry } from "../flightgame/landing/history";

// Use only calm, unassisted Challenge runs. A failed attempt is part of
// the trend even though it cannot be shared or win a place on the board.
export function trends(history: readonly LandingEntry[]) {
  const flights = comparable(history.filter(e => e.kind === "challenge")).slice(-10);
  if (!flights.length) return null;
  const scores = flights.map(e => e.report.score);
  const mean = (a: number[]) => a.reduce((sum, x) => sum + x, 0) / a.length;
  const average = mean(scores);
  const spread = Math.sqrt(mean(scores.map(v => (v - average) ** 2)));
  const offsets = flights.flatMap(e => e.td ? [Math.abs(e.td.centreM)] : []);
  const marks = flights.flatMap(e => e.td?.distM !== undefined ? [{ x: e.td.centreM, y: e.td.distM }] : []);
  const recent = flights.slice(-5);
  const causes = new Map<string, number>();
  for (const flight of recent) {
    for (const item of flight.report.items) {
      if (item.lost > 0) causes.set(item.label, (causes.get(item.label) ?? 0) + 1);
    }
  }
  const issue = [...causes].sort((a, b) => b[1] - a[1])[0];
  const focus = issue && issue[1] >= 3 ? {
    issue: issue[0], count: issue[1], total: recent.length,
    lateral: ["Centreline", "Crab", "Bank"].includes(issue[0]),
  } : null;
  return { scores, marks, focus, average, spread, offset: offsets.length ? mean(offsets) : null };
}
