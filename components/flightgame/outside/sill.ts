// The windshield's lower edge, where the glareshield over the displays cuts
// the view (decided 11 Nov 2026, from the user's sketch: level over the
// displays, falling away to both sides, as from a pilot's seat). Level
// between x0 and x1 at y; either side it falls by `slope` for each unit
// across, then curves down more steeply and eases level into its full
// `drop`, running level from there to the edge (on a phone the edge may
// come first). All in the canvas's own units, from its top left. Pure
// geometry, shared by the scene (the clip and the edge it draws) and the
// screen's layout; tested in components/__tests__/sill.test.ts.
export type Sill = {
  y: number;
  x0: number;
  x1: number;
  slope: number;
  drop: number;
};

// The sides' shape (decided 18 Nov 2026, the user: the angled edge a
// continuous curve, leaving a little more of the view), in shares of the
// run a straight fall at `slope` would take to the full drop: straight at
// `slope` to STRAIGHT_TO, past the instruments nearest the edge (the PFD's
// V/S scale's top corner is 11 of its units under it, PFD_SILL), then a
// curve, steeper at first, easing level into the full drop at LEVEL_AT.
// Never above the straight fall it replaces; lower beyond STRAIGHT_TO.
export const STRAIGHT_TO = 0.415;
export const LEVEL_AT = 0.78;

// The fall in shares of the drop, at a share u of the run.
function profile(u: number): number {
  if (u <= 0) return 0;
  if (u <= STRAIGHT_TO) return u;
  if (u >= LEVEL_AT) return 1;
  // A cubic from (STRAIGHT_TO, STRAIGHT_TO), slope 1, to (LEVEL_AT, 1),
  // slope 0: monotone (its first slope is under the chord's 1.6).
  const h = LEVEL_AT - STRAIGHT_TO;
  const t = (u - STRAIGHT_TO) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * STRAIGHT_TO + (t3 - 2 * t2 + t) * h + (-2 * t3 + 3 * t2);
}

// How far the edge reaches out from the level part to its full drop.
const runOf = (s: Sill) => (s.slope > 0 ? s.drop / s.slope : 0);

// How far below its level part the edge is at x.
export function sillFall(x: number, s: Sill): number {
  const out = x < s.x0 ? s.x0 - x : x > s.x1 ? x - s.x1 : 0;
  const run = runOf(s);
  if (out <= 0) return 0;
  if (run <= 0) return s.drop;
  return s.drop * profile(out / run);
}

// The edge's deepest point below its level part across a view w wide: with
// y, the height the view needs.
export function sillDepth(w: number, s: Sill): number {
  return Math.max(sillFall(0, s), sillFall(w, s));
}

// Where the curve is drawn in steps of about this many units.
const CURVE_STEP = 2;

// The edge from the left of a view w wide to its right, as the corners of
// a line: its curves in short steps.
export function sillOutline(w: number, s: Sill): [number, number][] {
  const run = runOf(s);
  const at = (x: number): [number, number] => [x, s.y + sillFall(x, s)];
  // One side, from the view's edge in to the level part: `sign` −1 on the
  // left (x falls going out), +1 on the right.
  const side = (from: number, sign: -1 | 1): [number, number][] => {
    const pts: [number, number][] = [];
    const level = sign < 0 ? Math.max(0, from - LEVEL_AT * run) : Math.min(w, from + LEVEL_AT * run);
    const straight = from + sign * STRAIGHT_TO * run;
    const curveFrom = sign < 0 ? Math.max(0, straight) : Math.min(w, straight);
    const n = Math.max(1, Math.ceil(Math.abs(level - curveFrom) / CURVE_STEP));
    for (let k = 0; k <= n; k++) pts.push(at(level + ((curveFrom - level) * k) / n));
    return pts;
  };
  const pts: [number, number][] = [];
  if (s.x0 > 0) {
    if (s.x0 - LEVEL_AT * run > 0) pts.push(at(0));
    for (const p of side(s.x0, -1)) if (p[0] < s.x0) pts.push(p);
    if (pts.length === 0 || pts[0][0] > 0) pts.unshift(at(0));
    pts.push([s.x0, s.y]);
  } else {
    pts.push(at(0));
  }
  if (s.x1 < w) {
    pts.push([s.x1, s.y]);
    const right = side(s.x1, 1).reverse().filter((p) => p[0] > s.x1);
    pts.push(...right);
    if (s.x1 + LEVEL_AT * run < w) pts.push(at(w));
    if (pts[pts.length - 1][0] < w) pts.push(at(w));
  } else {
    pts.push(at(w));
  }
  // No repeated points.
  return pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
}
