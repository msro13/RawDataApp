// The windshield's lower edge, where the glareshield over the displays cuts
// the view: one arch from side to side (decided 18 Nov 2026, the user, from
// a curve drawn on a screenshot, after a level edge with angled sides since
// 11 Nov 2026). Highest at y, level for `flat` either side of x = cx (over
// a pair of displays; none over one), then falling by the arch's profile,
// round at the top and nearly straight on the sides, eased level into its
// full `drop`. `k` scales the profile, drawn in the display's design units
// (the PFD's: 1000 across), to the canvas. All in the canvas's own units,
// from its top left. Pure geometry, shared by the scene (the clip and the
// edge it draws) and the screen's layout; tested in
// components/__tests__/sill.test.ts.
export type Sill = {
  y: number;
  cx: number;
  flat: number;
  k: number;
  drop: number;
};

// The arch's fall below its top, d design units out from it (or from its
// level part): a hyperbola, round within about `round` of the top and then
// falling `slope` for each unit across, and past `steeper` (the PFD's
// speed tape, on a phone) falling faster, as the user drew it to the
// screen's sides.
export const ARCH = { slope: 0.4325, round: 230, steeper: 470, bend: 0.0015 };
export const archFall = (d: number) =>
  ARCH.slope * ARCH.round * (Math.sqrt(1 + (d / ARCH.round) ** 2) - 1) + ARCH.bend * Math.max(0, d - ARCH.steeper) ** 2;

// How far below its top the edge is at x: the arch, eased into the drop
// (a smooth minimum over a fifth of it), so the edge has no corner there.
export function sillFall(x: number, s: Sill): number {
  const e = Math.max(0, Math.abs(x - s.cx) - s.flat);
  const f = s.k > 0 ? s.k * archFall(e / s.k) : 0;
  const r = 0.2 * s.drop;
  if (r <= 0) return Math.min(f, s.drop);
  const h = Math.max(r - Math.abs(f - s.drop), 0) / r;
  return Math.min(f, s.drop) - (h * h * r) / 4;
}

// The edge's deepest point below its top across a view w wide: with y, the
// height the view needs.
export function sillDepth(w: number, s: Sill): number {
  return Math.max(sillFall(0, s), sillFall(w, s));
}

// Where the curve is drawn in steps of about this many units.
const CURVE_STEP = 3;

// The edge from the left of a view w wide to its right, as the corners of
// a line: the arch in short steps, its level part (if any) in one.
export function sillOutline(w: number, s: Sill): [number, number][] {
  const at = (x: number): [number, number] => [x, s.y + sillFall(x, s)];
  const steps = (from: number, to: number): [number, number][] => {
    if (to <= from) return [];
    const n = Math.max(1, Math.ceil((to - from) / CURVE_STEP));
    return Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n));
  };
  const l = Math.min(w, Math.max(0, s.cx - s.flat));
  const r = Math.min(w, Math.max(0, s.cx + s.flat));
  const pts = [...steps(0, l), ...(r > l ? [at(l), at(r)] : [at(l)]), ...steps(r, w)];
  // No repeated points.
  return pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0]);
}
