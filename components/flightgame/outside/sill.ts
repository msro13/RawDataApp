// The windshield's lower edge, where the glareshield over the displays cuts
// the view: level just above the PFD's FMA, then easing down at the sides
// (decided 20 Nov 2026, the user, from four sketches: "A320 glareshield",
// as the real one runs level over the instruments and curves down at its
// ends; it was an arch from the PFD's middle since 18 Nov 2026, whose sides
// came down over the FMA's outer columns). Highest at y, level for `flat`
// either side of x = cx, then bending down through the shoulder's `round`
// into a straight fall of `slope` a unit across, eased level into its full
// `drop`. `k` scales the shoulder, drawn in the display's design units (the
// PFD's: 1000 across), to the canvas. All in the canvas's own units, from
// its top left. Pure geometry, shared by the scene (the clip and the edge it
// draws) and the screen's layout; tested in components/__tests__/sill.test.ts.
export type Shoulder = { slope: number; round: number };
export type Sill = {
  y: number;
  cx: number;
  flat: number;
  k: number;
  drop: number;
  shoulder: Shoulder;
};

// The shoulders, in design units: in portrait a gentle one, about 55 units
// down at a phone's edges, as sketched; in landscape a quicker one, down to
// the controls' top just beyond the PFD's sides (the controls either side
// start there).
export const SHOULDER: { portrait: Shoulder; landscape: Shoulder } = {
  portrait: { slope: 1, round: 150 },
  landscape: { slope: 1.6, round: 90 },
};

// The shoulder's fall below the level, d design units out from its end: a
// hyperbola, level at first, round within about `round`, then falling
// `slope` for each unit across.
export const shoulderFall = (d: number, sh: Shoulder) =>
  sh.slope * sh.round * (Math.sqrt(1 + (d / sh.round) ** 2) - 1);

// How far below its top the edge is at x: the shoulder, eased into the drop
// (a smooth minimum over a fifth of it), so the edge has no corner there.
export function sillFall(x: number, s: Sill): number {
  const e = Math.max(0, Math.abs(x - s.cx) - s.flat);
  const f = s.k > 0 ? s.k * shoulderFall(e / s.k, s.shoulder) : 0;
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
// a line: the shoulders in short steps, the level part (if any) in one.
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

// How far beyond its level end the shoulder stays within `f` (design
// units) of the level: shoulderFall's inverse.
export const shoulderReach = (f: number, sh: Shoulder) =>
  f <= 0 ? 0 : sh.round * Math.sqrt((f / (sh.slope * sh.round) + 1) ** 2 - 1);
