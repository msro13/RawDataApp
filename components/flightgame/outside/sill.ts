// The windshield's lower edge, where the glareshield over the displays cuts
// the view (decided 11 Nov 2026, from the user's sketch: level over the
// displays, falling away at an angle to both sides, as from a pilot's
// seat). Level between x0 and x1 at y; either side it falls by `slope` for
// each unit across, by `drop` at most, then runs level to the edge (on a
// phone the edge comes first). All in the canvas's own units, from its top
// left. Pure geometry, shared by the scene (the clip and the edge it
// draws) and the screen's layout; tested in
// components/__tests__/sill.test.ts.
export type Sill = {
  y: number;
  x0: number;
  x1: number;
  slope: number;
  drop: number;
};

// How far below its level part the edge is at x.
export function sillFall(x: number, s: Sill): number {
  const out = x < s.x0 ? s.x0 - x : x > s.x1 ? x - s.x1 : 0;
  return Math.min(s.drop, s.slope * out);
}

// The edge's deepest point below its level part across a view w wide: with
// y, the height the view needs.
export function sillDepth(w: number, s: Sill): number {
  return Math.max(sillFall(0, s), sillFall(w, s));
}

// The edge from the left of a view w wide to its right, as the corners of
// a line.
export function sillOutline(w: number, s: Sill): [number, number][] {
  const pts: [number, number][] = [[0, s.y + sillFall(0, s)]];
  const run = s.slope > 0 ? s.drop / s.slope : 0; // across, to fall all of the drop
  if (s.x0 - run > 0) pts.push([s.x0 - run, s.y + s.drop]);
  if (s.x0 > 0) pts.push([s.x0, s.y]);
  if (s.x1 < w) pts.push([s.x1, s.y]);
  if (s.x1 + run < w) pts.push([s.x1 + run, s.y + s.drop]);
  pts.push([w, s.y + sillFall(w, s)]);
  return pts;
}
