import { comparable, type LandingEntry } from "../flightgame/landing/history";
import { costsOf } from "../flightgame/landing/runwayTrace";

export function markLabel({ x, y }: { x: number; y: number }) {
  const along = y < 0 ? -y + " m short" : y + " m past the threshold";
  return along + ", " + (x === 0 ? "on the centreline" : Math.abs(x) + " m " + (x < 0 ? "left" : "right") + " of centre");
}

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
  // Use the same whole points pilots see in the report. Choose the most
  // costly recurring issue, ignoring one-offs and fractional deductions
  // that never cost a point.
  const causes = new Map<string, { count: number; points: number }>();
  for (const flight of recent) {
    for (const item of costsOf(flight.report)) {
      const cause = causes.get(item.label) ?? { count: 0, points: 0 };
      cause.count++;
      cause.points += item.lost;
      causes.set(item.label, cause);
    }
  }
  const issue = [...causes].filter(([, c]) => c.count >= 3)
    .sort(([, a], [, b]) => b.points - a.points || b.count - a.count)[0];
  const focus = issue ? {
    issue: issue[0], ...issue[1], total: recent.length,
    lateral: ["Centreline", "Crab", "Bank"].includes(issue[0]),
  } : null;
  return { scores, marks, focus, average, spread, offset: offsets.length ? mean(offsets) : null };
}
