// The setup screen's map, drawn as the A350 navigation display in ARC mode,
// after a photo of the real one: heading up, the aircraft at the centre of
// the compass arc, dashed range rings, the top lines (speeds, wind,
// approach, TO waypoint) and the vertical display (VD) under the map.
//
// The route is the path the aircraft will fly, in green: ahead on its
// track to the localizer (INTCPT, rounded off by the turn onto it), then
// down the final approach course past the final approach fix (FF, where the
// glideslope meets 3,000 ft) to the threshold (RW). The localizer course
// outside the joining point is magenta. The range is the smallest of 10, 20
// and 40 NM that shows the runway on the map and in the VD. In a wind the
// map stays heading up, so the route and the track diamond lie off the
// lubber line by the drift; the top left shows the ground speed and the
// wind with its arrow.
//
// Plain views only, like the PFD (see pfd/prims.tsx). Design units: the
// display is at least 1000 wide, sized after the photo; k converts them to
// pixels.
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { Box, Poly, Seg, tightenDots } from "@/components/flightgame/pfd/prims";
import { COLORS, LINE_EM, PFD_FONT } from "@/components/flightgame/theme";
import { INTERCEPT_LEAD_NM, type GameStart, type GameStartPlan } from "@/sim/headless/scenarios";
import { D2R, KT_TO_MS, M_TO_FT, MS_TO_KT, NM_TO_M, PHYS, R2D } from "@/sim/units";
import { defaultILS } from "@/sim/world/ils";

type Props = {
  width: number;
  height: number;
  start: GameStart;
  plan: GameStartPlan;
  runwayId: string; // e.g. "09"
  gsInterceptNm: number; // where the glideslope meets 3,000 ft
  // Draw this much larger than the legible size where the width allows
  // (the setup screens: 1.25), keeping at least ZOOM_MIN_W units across.
  zoom?: number;
};

// The narrowest canvas a zoom may leave, in design units: the top lines
// (GS and TAS, ILS09, the TO waypoint) still clear each other, ILS09 kept
// right of the GS and TAS group (which ends about 300 units in) by
// ILS_MIN_X for its centre.
const ZOOM_MIN_W = 860;
const ILS_MIN_X = 385;

const C = {
  white: COLORS.white,
  green: COLORS.green,
  cyan: COLORS.cyan,
  magenta: COLORS.magenta,
  yellow: COLORS.yellow,
  vd: "#38424c", // the vertical display's background
};

const RANGES = [10, 20, 40]; // NM
const RUNWAY_NM = 1.6; // about 3 km
const TURN_BANK_DEG = 25; // the turn onto the localizer

// Layout, in design units.
const ARC_TOP = 187; // the top of the compass arc
const ARC_HALF = 50; // the compass arc each side of the heading, degrees
const RING_HALF = 85; // the range rings each side, degrees
const MAP_TOP = 108; // the map shows below the top two lines
const BELOW = 110; // the map below the aircraft, at least
const VD_GAP = 46; // from the map to the VD, for its distance scale
const VD_BOTTOM = 22; // under the VD
const MARGIN = 12;
const LINE_Y = [46, 88, 130]; // the top lines
const EDGE_L = 28;
const EDGE_R = 18;
// The VD's height scale, feet.
const VD_FT_MIN = -300;
const VD_FT_MAX = 4000;

type Pt = { x: number; y: number };
type Span = [text: string, color: string, size: number];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const wrap360 = (d: number) => ((d % 360) + 360) % 360;
const fmtNm = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
const hhmm = (t: number) => {
  const d = new Date(t);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

// A point r from (cx, cy), a degrees clockwise from straight up.
function polar(cx: number, cy: number, r: number, a: number): Pt {
  return { x: cx + r * Math.sin(a * D2R), y: cy - r * Math.cos(a * D2R) };
}

function useNow(everyMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}

// ---- The route ----

type Waypoint = {
  id: string;
  p: Pt; // NM from the aircraft: x to the right, y ahead
  along: number; // NM along the route
  altFt: number;
  cstr?: string; // altitude constraint
};

type Route = {
  path: Pt[]; // from the aircraft to the threshold
  join: Pt; // where it joins the localizer
  course: Pt; // the final approach course, inbound
  threshold: Pt;
  runwayEnd: Pt;
  waypoints: Waypoint[]; // ahead, in order: the first is the TO waypoint
  profile: { along: number; altFt: number }[]; // the vertical path
  thresholdAlong: number;
};

// The route in the aircraft's frame, from the start's geometry (as in
// gameStartPlan): u is the distance out from the threshold along the final
// approach course. Built along the track, then turned heading up.
function planRoute(start: GameStart, plan: GameStartPlan, runwayId: string, gsInterceptNm: number): Route {
  const ils = defaultILS;
  const theta = start.angleDeg * D2R;
  const lead = start.angleDeg > 0 ? INTERCEPT_LEAD_NM : 0;
  const side = start.side === "R" ? 1 : -1;
  // From the right of the course the aircraft heads left of it: the course
  // lies clockwise of the heading and it turns right onto it.
  const delta = side * theta;
  const course = { x: Math.sin(delta), y: Math.cos(delta) };
  const right = { x: Math.cos(delta), y: -Math.sin(delta) };
  const u0 = start.distNm + lead * Math.cos(theta);
  const v0 = side * lead * Math.sin(theta);
  const at = (u: number): Pt => ({
    x: -(u - u0) * course.x - v0 * right.x,
    y: -(u - u0) * course.y - v0 * right.y,
  });

  const threshold = at(0);
  const join = at(start.distNm);
  const path: Pt[] = [{ x: 0, y: 0 }];
  if (lead > 0) {
    // A fly-by turn, as the FMS draws it, at 25° of bank, kept inside the legs.
    const gs = plan.groundSpeedKt * KT_TO_MS;
    const radius = (gs * gs) / (PHYS.g * Math.tan(TURN_BANK_DEG * D2R)) / NM_TO_M;
    const t = Math.tan(theta / 2);
    const tangent = Math.min(radius * t, 0.8 * Math.min(lead, start.distNm));
    const r = tangent / t;
    const n = Math.ceil(start.angleDeg / 5);
    for (let i = 0; i <= n; i++) {
      const phi = (theta * i) / n;
      path.push({ x: side * r * (1 - Math.cos(phi)), y: lead - tangent + r * Math.sin(phi) });
    }
  }
  path.push(threshold);

  const gsFt = (u: number) =>
    (u * NM_TO_M * Math.tan(ils.glidePathDeg * D2R) + ils.tch_m + ils.thresholdElevation_m) * M_TO_FT;
  const thresholdAlong = lead + start.distNm;
  const waypoints: Waypoint[] = [];
  if (lead > 0) waypoints.push({ id: "INTCPT", p: join, along: lead, altFt: plan.altFt });
  if (gsInterceptNm < start.distNm) {
    waypoints.push({
      id: `FF${runwayId}`,
      p: at(gsInterceptNm),
      along: thresholdAlong - gsInterceptNm,
      altFt: plan.altFt,
      cstr: String(plan.altFt),
    });
  }
  waypoints.push({ id: `RW${runwayId}`, p: threshold, along: thresholdAlong, altFt: gsFt(0) });

  // Level to the glideslope, then down it.
  const gsAlong = lead + Math.max(0, start.distNm - gsInterceptNm);
  const profile = [
    { along: 0, altFt: plan.altFt },
    { along: gsAlong, altFt: plan.altFt },
    { along: thresholdAlong, altFt: gsFt(0) },
  ];
  // Heading up: a point straight ahead on the track lies the drift to the right.
  const cd = Math.cos(plan.driftDeg * D2R);
  const sd = Math.sin(plan.driftDeg * D2R);
  const turn = (p: Pt): Pt => ({ x: p.x * cd + p.y * sd, y: -p.x * sd + p.y * cd });
  return {
    path: path.map(turn),
    join: turn(join),
    course: turn(course),
    threshold: turn(threshold),
    runwayEnd: turn(at(-RUNWAY_NM)),
    waypoints: waypoints.map((wp) => ({ ...wp, p: turn(wp.p) })),
    profile,
    thresholdAlong,
  };
}

// ---- Layout ----

type Layout = {
  k: number;
  left: number; // the display's left edge, on the canvas
  w: number; // the display's width
  h: number;
  R: number; // the compass arc's radius: the range
  cx: number;
  cy: number; // the aircraft
  mapBottom: number;
  vd?: { x0: number; x1: number; top: number; bottom: number };
};

function layoutFor(width: number, height: number, zoom = 1): Layout {
  // The photo's proportions (1150 units tall for the map and the VD) where
  // the text stays legible at that scale (0.36 px a unit); else a shorter
  // canvas, at least 900 tall. At least 1000 wide, or ZOOM_MIN_W zoomed.
  const legible = Math.min(width / 1000, Math.max(height / 1150, Math.min(height / 900, 0.36)));
  const k = zoom > 1 ? Math.min(width / ZOOM_MIN_W, legible * zoom) : legible;
  const cw = width / k;
  const h = height / k;
  const sinArc = Math.sin(ARC_HALF * D2R);
  const rMax = (cw / 2 - MARGIN) / sinArc;
  let vdH = clamp(0.2 * h, 210, 320);
  let room = h - VD_BOTTOM - vdH - VD_GAP - BELOW - ARC_TOP;
  if (Math.min(room, rMax) < 420) {
    // No room for the VD as well as a compass with legible marks: the map
    // takes the height.
    vdH = 0;
    room = h - MARGIN - BELOW - ARC_TOP;
  }
  const R = Math.max(120, Math.min(room, rMax));
  // Height the radius cannot use (a tall box) goes below the aircraft, then
  // to the VD; width it cannot use (a wide box) stays outside the display.
  const spare = Math.max(0, room - R);
  const below = BELOW + Math.min(spare, 120);
  if (vdH > 0) vdH = Math.min(360, vdH + spare - (below - BELOW));
  const w = Math.min(cw, Math.max(1000, 2 * R * sinArc + 480));
  const cy = ARC_TOP + R;
  const mapBottom = cy + below;
  const vdTop = mapBottom + VD_GAP;
  return {
    k,
    left: (cw - w) / 2,
    w,
    h,
    R,
    cx: w / 2,
    cy,
    mapBottom,
    vd: vdH > 0 ? { x0: 0.27 * w, x1: 0.915 * w, top: vdTop, bottom: vdTop + vdH } : undefined,
  };
}

// The smallest range that shows the runway and the waypoints on the map,
// and the route to the end of the runway in the VD.
function rangeFor(route: Route, L: Layout): number {
  const pts = [route.threshold, route.runwayEnd, ...route.waypoints.map((wp) => wp.p)];
  const fits = (range: number) =>
    route.thresholdAlong + RUNWAY_NM <= range &&
    pts.every(({ x, y }) => {
      const sx = L.cx + (x * L.R) / range;
      const sy = L.cy - (y * L.R) / range;
      return sx > 40 && sx < L.w - 40 && sy > MAP_TOP + 40 && sy < L.mapBottom - 20;
    });
  return RANGES.find(fits) ?? RANGES[RANGES.length - 1];
}

// The part of the line a–b inside the box (Liang–Barsky), if any.
function clipLine(a: Pt, b: Pt, x0: number, y0: number, x1: number, y1: number): [Pt, Pt] | undefined {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  for (const [p, q] of [
    [-dx, a.x - x0],
    [dx, x1 - a.x],
    [-dy, a.y - y0],
    [dy, y1 - a.y],
  ]) {
    if (p === 0) {
      if (q < 0) return undefined;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return undefined;
  }
  return [
    { x: a.x + t0 * dx, y: a.y + t0 * dy },
    { x: a.x + t1 * dx, y: a.y + t1 * dy },
  ];
}

// ---- Drawing ----

// One line of text in the cockpit font, vertically centred on y, in spans
// of their own colour and size on a common baseline; turned by `rotate`
// degrees about its centre.
function Label({
  k,
  x,
  y,
  align = "left",
  rotate,
  spans,
}: {
  k: number;
  x: number;
  y: number;
  align?: "left" | "center" | "right";
  rotate?: number;
  spans: Span[];
}) {
  const size = Math.max(...spans.map((s) => s[2]));
  // Generous box: B612 Mono advances 0.635 em per character.
  const w = spans.reduce((sum, [t, , s]) => sum + t.length * 0.7 * s, 0) + 0.4 * size;
  const lh = size * LINE_EM;
  const left = align === "left" ? x : align === "right" ? x - w : x - w / 2;
  return (
    <Text
      numberOfLines={1}
      allowFontScaling={false}
      style={{
        position: "absolute",
        left: left * k,
        top: (y - lh / 2) * k,
        width: w * k,
        height: lh * k,
        fontFamily: PFD_FONT,
        fontSize: size * k,
        lineHeight: lh * k,
        textAlign: align,
        includeFontPadding: false,
        // Always a transform, never undefined: a compass number that comes
        // level (the heading on a ten) would otherwise go from a rotation to
        // undefined, which React Native's dev build passes to processTransform
        // as null and throws "Cannot read property 'forEach' of null".
        transform: [{ rotate: `${rotate ?? 0}deg` }],
      }}
    >
      {spans.map(([t, color, s], i) => (
        <Text key={i} style={{ color, fontSize: s * k }}>
          {tightenDots(t, -0.17 * s * k, ".:")}
        </Text>
      ))}
    </Text>
  );
}

// An arc of radius r round (cx, cy), `half` degrees each side of straight
// up: solid, or dashed symmetrically about the middle.
function Arc({
  k,
  cx,
  cy,
  r,
  half,
  w,
  color,
  dash,
  gap = 0,
}: {
  k: number;
  cx: number;
  cy: number;
  r: number;
  half: number;
  w: number;
  color: string;
  dash?: number;
  gap?: number;
}) {
  const span = 2 * half * D2R * r; // length
  const parts: [number, number][] = []; // from, to: design units along the arc
  if (dash === undefined) {
    const n = Math.max(4, Math.ceil(half)); // a chord every 2°
    for (let i = 0; i < n; i++) parts.push([(span * i) / n, (span * (i + 1)) / n]);
  } else {
    const n = Math.floor((span + gap) / (dash + gap));
    const pad = (span - (n * (dash + gap) - gap)) / 2;
    for (let i = 0; i < n; i++) parts.push([pad + i * (dash + gap), pad + i * (dash + gap) + dash]);
  }
  return (
    <>
      {parts.map(([s0, s1], i) => {
        const a = polar(cx, cy, r, -half + (s0 / r) * R2D);
        const b = polar(cx, cy, r, -half + (s1 / r) * R2D);
        return <Seg key={i} k={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} w={w} color={color} />;
      })}
    </>
  );
}

function DashedLine({
  k,
  a,
  b,
  dash,
  gap,
  w,
  color,
}: {
  k: number;
  a: Pt;
  b: Pt;
  dash: number;
  gap: number;
  w: number;
  color: string;
}) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 1) return null;
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const n = Math.ceil(len / (dash + gap));
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const s0 = i * (dash + gap);
        const s1 = Math.min(len, s0 + dash);
        return (
          <Seg key={i} k={k} x1={a.x + ux * s0} y1={a.y + uy * s0} x2={a.x + ux * s1} y2={a.y + uy * s1} w={w} color={color} />
        );
      })}
    </>
  );
}

function Diamond({ k, x, y, r, w = 3.5, color }: { k: number; x: number; y: number; r: number; w?: number; color: string }) {
  return (
    <Poly
      k={k}
      pts={[
        [x, y - r],
        [x + r * 0.8, y],
        [x, y + r],
        [x - r * 0.8, y],
      ]}
      w={w}
      color={color}
    />
  );
}

function Circle({ k, x, y, r, w, color }: { k: number; x: number; y: number; r: number; w: number; color: string }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: (x - r) * k,
        top: (y - r) * k,
        width: 2 * r * k,
        height: 2 * r * k,
        borderRadius: r * k,
        borderWidth: w * k,
        borderColor: color,
      }}
    />
  );
}

// The own-aircraft symbol, yellow, its reference where the wings cross the
// fuselage.
// The wind arrow, pointing where the wind blows, `a` degrees clockwise from
// straight up (the heading).
function WindArrow({ k, x, y, a }: { k: number; x: number; y: number; a: number }) {
  const L = 30; // half length
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: (x - L) * k,
        top: (y - L) * k,
        width: 2 * L * k,
        height: 2 * L * k,
        transform: [{ rotate: `${a}deg` }],
      }}
    >
      <Seg k={k} x1={L} y1={2 * L - 2} x2={L} y2={4} w={4} color={C.green} />
      <Seg k={k} x1={L} y1={2} x2={L - 11} y2={17} w={4} color={C.green} />
      <Seg k={k} x1={L} y1={2} x2={L + 11} y2={17} w={4} color={C.green} />
    </View>
  );
}

function Aircraft({ k, x, y }: { k: number; x: number; y: number }) {
  return (
    <>
      <Box k={k} x={x - 48} y={y - 4} w={96} h={8} fill={C.yellow} />
      <Box k={k} x={x - 4} y={y - 34} w={8} h={96} fill={C.yellow} />
      <Box k={k} x={x - 19} y={y + 44} w={38} h={7.5} fill={C.yellow} />
    </>
  );
}

type Rect = { x0: number; x1: number; y0: number; y1: number };
const overlaps = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

// A waypoint's ident (and constraint) beside its symbol, off along `dir` (a
// unit vector on the screen): to its right or left level with it, or
// centred above or below it; moved clear of `avoid` (the aircraft symbol).
function Tag({
  k,
  x,
  y,
  dir,
  off,
  lines,
  avoid,
}: {
  k: number;
  x: number;
  y: number;
  dir: Pt;
  off: number;
  lines: Span[];
  avoid: Rect;
}) {
  const align = dir.x > 0.35 ? "left" : dir.x < -0.35 ? "right" : "center";
  const step = 34;
  const tw = Math.max(...lines.map(([t, , s]) => t.length * 0.635 * s));
  let ax = x + dir.x * off;
  const ay = y + dir.y * off;
  let first = align === "center" && dir.y < 0 ? ay - step * (lines.length - 1) : ay;
  const x0 = align === "left" ? ax : align === "right" ? ax - tw : ax - tw / 2;
  const box = { x0, x1: x0 + tw, y0: first - 18, y1: first + step * (lines.length - 1) + 18 };
  if (overlaps(box, avoid)) {
    if (align === "left") ax = avoid.x1 + 6;
    else if (align === "right") ax = avoid.x0 - 6;
    else if (dir.y < 0) first = avoid.y0 - 18 - step * (lines.length - 1);
    else first = avoid.y1 + 18;
  }
  return (
    <>
      {lines.map((line, i) => (
        <Label key={i} k={k} x={ax} y={first + step * i} align={align} spans={[line]} />
      ))}
    </>
  );
}

function VerticalDisplay({
  k,
  vd,
  range,
  route,
  altFt,
}: {
  k: number;
  vd: NonNullable<Layout["vd"]>;
  range: number;
  route: Route;
  altFt: number;
}) {
  const vx = (nm: number) => vd.x0 + (nm / range) * (vd.x1 - vd.x0);
  const vy = (ft: number) => vd.bottom - ((ft - VD_FT_MIN) / (VD_FT_MAX - VD_FT_MIN)) * (vd.bottom - vd.top);
  const scaleX = vd.x0 - 52;
  const parts: React.ReactNode[] = [
    <Box key="bg" k={k} x={vd.x0} y={vd.top} w={vd.x1 - vd.x0} h={vd.bottom - vd.top} fill={C.vd} />,
  ];

  // Distance along the route, in quarters of the range.
  for (let i = 0; i <= 4; i++) {
    const x = vx((range * i) / 4);
    if (i < 4) {
      parts.push(
        <DashedLine key={`g${i}`} k={k} a={{ x, y: vd.top }} b={{ x, y: vd.bottom }} dash={14} gap={10} w={3} color={C.white} />
      );
    }
    parts.push(
      <Label key={`d${i}`} k={k} x={x} y={vd.top - 22} align="center" spans={[[fmtNm((range * i) / 4), C.cyan, 30]]} />
    );
  }
  parts.push(<Seg key="top" k={k} x1={vd.x0} y1={vd.top} x2={vd.x1} y2={vd.top} w={3.5} color={C.white} />);
  parts.push(<Seg key="end" k={k} x1={vd.x1} y1={vd.top} x2={vd.x1} y2={vd.bottom} w={3.5} color={C.white} />);

  // Height scale.
  parts.push(<Seg key="scale" k={k} x1={scaleX} y1={vd.top} x2={scaleX} y2={vd.bottom} w={3.5} color={C.white} />);
  for (let ft = 0; ft <= VD_FT_MAX; ft += 500) {
    const y = vy(ft);
    const thousand = ft % 1000 === 0;
    parts.push(<Seg key={`h${ft}`} k={k} x1={scaleX} y1={y} x2={scaleX + (thousand ? 16 : 9)} y2={y} w={3.5} color={C.white} />);
    if (thousand && ft > 0 && ft < VD_FT_MAX) {
      parts.push(<Label key={`hl${ft}`} k={k} x={scaleX - 10} y={y} align="right" spans={[[String(ft), C.white, 30]]} />);
    }
  }

  // The runway and the vertical path.
  const rwy = { x0: vx(route.thresholdAlong), x1: vx(Math.min(range, route.thresholdAlong + RUNWAY_NM)), y: vy(0) };
  parts.push(<Seg key="rwy" k={k} x1={rwy.x0} y1={rwy.y} x2={rwy.x1} y2={rwy.y} w={7} color={C.white} />);
  const path = route.profile.map((p) => ({ x: vx(p.along), y: vy(p.altFt) }));
  path.forEach((p, i) => {
    if (i > 0) parts.push(<Seg key={`p${i}`} k={k} x1={path[i - 1].x} y1={path[i - 1].y} x2={p.x} y2={p.y} w={4.5} color={C.green} />);
  });

  // Waypoints on the path, and their labels where there is room: clear of
  // the aircraft, the runway, the path, the other symbols and each other,
  // the runway's and the constraint's placed first.
  const ay = vy(altFt);
  const taken: Rect[] = [
    { x0: vd.x0 - 30, x1: vd.x0 + 14, y0: ay - 20, y1: ay + 6 }, // the aircraft
    { x0: rwy.x0, x1: rwy.x1, y0: rwy.y - 4, y1: rwy.y + 4 },
  ];
  const symbols = route.waypoints.map((wp) => {
    const x = vx(wp.along);
    const y = vy(wp.altFt);
    return wp.id.startsWith("RW") ? undefined : { x0: x - 10, x1: x + 10, y0: y - 18, y1: y + 18 };
  });
  const labels: React.ReactNode[] = [];
  route.waypoints.forEach((wp, i) => {
    const x = vx(wp.along);
    const y = vy(wp.altFt);
    const color = i === 0 ? C.white : C.green;
    if (wp.cstr) {
      // An "at" constraint: down and up triangles meeting at the altitude.
      parts.push(
        <Poly
          key={`c${i}`}
          k={k}
          pts={[
            [x - 8, y - 17],
            [x + 8, y - 17],
            [x, y - 2],
          ]}
          w={3}
          color={C.magenta}
        />,
        <Poly
          key={`c${i}b`}
          k={k}
          pts={[
            [x, y + 2],
            [x + 8, y + 17],
            [x - 8, y + 17],
          ]}
          w={3}
          color={C.magenta}
        />
      );
    } else if (!wp.id.startsWith("RW")) {
      parts.push(<Diamond key={`w${i}`} k={k} x={x} y={y} r={10} w={3} color={color} />);
    }
  });
  [...route.waypoints.keys()].reverse().forEach((i) => {
    const wp = route.waypoints[i];
    const x = vx(wp.along);
    const y = vy(wp.altFt);
    const tw = wp.id.length * 0.635 * 28;
    // Right or left of the symbol, above or below it, kept inside the box.
    for (const [dx, dy] of [
      [14, -24],
      [-14 - tw, -24],
      [14, 24],
      [-14 - tw, 24],
    ]) {
      const x0 = clamp(x + dx, vd.x0 + 4, vd.x1 - 4 - tw);
      const box = { x0, x1: x0 + tw, y0: y + dy - 16, y1: y + dy + 16 };
      const inside = box.y0 > vd.top && box.y1 < vd.bottom;
      const onPath = path.some((p, j) => j > 0 && clipLine(path[j - 1], p, box.x0, box.y0, box.x1, box.y1));
      const hits = taken.some((b) => overlaps(b, box)) || symbols.some((b, j) => j !== i && b && overlaps(b, box));
      if (inside && !onPath && !hits) {
        taken.push(box);
        labels.push(<Label key={`l${i}`} k={k} x={box.x0} y={y + dy} spans={[[wp.id, i === 0 ? C.white : C.green, 28]]} />);
        break;
      }
    }
  });
  parts.push(...labels);

  // The aircraft, and its height on the scale.
  parts.push(
    <Box key="ac" k={k} x={vd.x0 - 22} y={ay - 3.5} w={34} h={7} fill={C.yellow} />,
    <Seg key="fin" k={k} x1={vd.x0 - 19} y1={ay - 1} x2={vd.x0 - 27} y2={ay - 17} w={6} color={C.yellow} />,
    <Seg key="alt" k={k} x1={scaleX - 14} y1={ay} x2={scaleX} y2={ay} w={7} color={C.yellow} />
  );
  return <>{parts}</>;
}

export default function NavDisplay({ width, height, start, plan, runwayId, gsInterceptNm, zoom = 1 }: Props) {
  const now = useNow(15_000);
  if (width <= 0 || height <= 0) return null;

  const L = layoutFor(width, height, zoom);
  const { k, w, R, cx, cy } = L;
  const route = planRoute(start, plan, runwayId, gsInterceptNm);
  const range = rangeFor(route, L);
  const s = R / range;
  const xy = (p: Pt): Pt => ({ x: cx + p.x * s, y: cy - p.y * s });

  // ---- The map, below the top lines ----
  const map: React.ReactNode[] = [];
  // Range rings at a quarter, half and three quarters of the range.
  for (let i = 1; i <= 3; i++) {
    const r = (R * i) / 4;
    map.push(<Arc key={`ring${i}`} k={k} cx={cx} cy={cy} r={r} half={RING_HALF} dash={18} gap={11} w={4} color={C.white} />);
    if (i > 1) {
      for (const a of [-60, 60]) {
        const p = polar(cx, cy, r - 38, a);
        map.push(
          <Label key={`ring${i}${a}`} k={k} x={p.x} y={p.y} align="center" spans={[[fmtNm((range * i) / 4), C.cyan, 30]]} />
        );
      }
    }
  }

  // The localizer course outside the joining point.
  const j = xy(route.join);
  const loc = clipLine(j, { x: j.x - route.course.x * 5000, y: j.y + route.course.y * 5000 }, 0, MAP_TOP, w, L.mapBottom);
  if (loc) map.push(<DashedLine key="loc" k={k} a={loc[0]} b={loc[1]} dash={24} gap={14} w={3.5} color={C.magenta} />);

  // The runway, to scale but at least 12 units wide.
  const t = xy(route.threshold);
  const e = xy(route.runwayEnd);
  const len = Math.hypot(e.x - t.x, e.y - t.y);
  const nx = (-(e.y - t.y) / len) * 6;
  const ny = ((e.x - t.x) / len) * 6;
  map.push(
    <Poly
      key="rwy"
      k={k}
      pts={[
        [t.x + nx, t.y + ny],
        [e.x + nx, e.y + ny],
        [e.x - nx, e.y - ny],
        [t.x - nx, t.y - ny],
      ]}
      w={3.5}
      color={C.white}
    />
  );

  route.path.forEach((p, i) => {
    if (i === 0) return;
    const a = xy(route.path[i - 1]);
    const b = xy(p);
    map.push(<Seg key={`leg${i}`} k={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} w={4.5} color={C.green} />);
  });

  // Waypoints: the TO waypoint white, the others green; a magenta circle
  // round a constraint. Labels outside the turn at INTCPT, else right of
  // the course (screen y points down).
  const aircraftBox = { x0: cx - 52, x1: cx + 52, y0: cy - 38, y1: cy + 66 };
  route.waypoints.forEach((wp, i) => {
    const p = xy(wp.p);
    const color = i === 0 ? C.white : C.green;
    if (!wp.id.startsWith("RW")) map.push(<Diamond key={`wp${i}`} k={k} x={p.x} y={p.y} r={12} color={color} />);
    if (wp.cstr) map.push(<Circle key={`cs${i}`} k={k} x={p.x} y={p.y} r={22} w={3.5} color={C.magenta} />);
    let dir: Pt;
    if (wp.id === "INTCPT") {
      const ox = -route.course.x;
      const oy = 1 - route.course.y;
      const n = Math.hypot(ox, oy);
      dir = { x: ox / n, y: -oy / n };
    } else {
      dir = { x: route.course.y, y: route.course.x };
    }
    const lines: Span[] = [[wp.id, color, 34]];
    if (wp.cstr) lines.push([wp.cstr, C.magenta, 30]);
    map.push(<Tag key={`tag${i}`} k={k} x={p.x} y={p.y} dir={dir} off={wp.cstr ? 36 : 30} lines={lines} avoid={aircraftBox} />);
  });

  // ---- The compass arc: 5° marks, tens labelled, thirties larger ----
  const compass: React.ReactNode[] = [<Arc key="arc" k={k} cx={cx} cy={cy} r={R} half={ARC_HALF} w={4.5} color={C.white} />];
  const hdg = plan.headingDeg;
  for (let v = Math.ceil((hdg - ARC_HALF) / 5) * 5; v <= hdg + ARC_HALF; v += 5) {
    const a = v - hdg;
    const deg = wrap360(v);
    const ten = deg % 10 === 0;
    const p0 = polar(cx, cy, R, a);
    const p1 = polar(cx, cy, R + (ten ? 28 : 15), a);
    compass.push(<Seg key={`t${v}`} k={k} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} w={4} color={C.white} />);
    const big = deg % 30 === 0;
    const p = polar(cx, cy, R + (big ? 60 : 52), a);
    if (ten && Math.abs(a) < ARC_HALF - 3 && Math.abs(p.x - cx) < w / 2 - 34) {
      compass.push(
        <Label key={`n${v}`} k={k} x={p.x} y={p.y} align="center" rotate={a} spans={[[String(deg / 10), C.white, big ? 47 : 34]]} />
      );
    }
  }
  // Track, off the heading by the drift, then the yellow heading reference
  // over it.
  const trk = polar(cx, cy, R - 15, plan.driftDeg);
  compass.push(
    <Diamond key="trk" k={k} x={trk.x} y={trk.y} r={12} w={3.5} color={C.green} />,
    <Seg key="lubber" k={k} x1={cx} y1={cy - R - 32} x2={cx} y2={cy - R + 28} w={6} color={C.yellow} />
  );

  // ---- The top lines ----
  // The wind at the aircraft (from, true, and speed), its arrow shown from
  // 2 kt; the times on the ground speed.
  const tas = Math.round(plan.state.vTAS * MS_TO_KT);
  const gs = Math.max(1, Math.round(plan.groundSpeedKt));
  const windKt = Math.round(plan.windKt);
  const windDir = windKt > 0 ? String(Math.round(plan.windFromDeg) % 360).padStart(3, "0") : "000";
  const to = route.waypoints[0];
  const toNm = Math.hypot(to.p.x, to.p.y);
  const toBrg = wrap360(Math.round(hdg + Math.atan2(to.p.x, to.p.y) * R2D));
  const sp: Span = [" ", C.white, 18];

  return (
    <View pointerEvents="none" style={{ width, height, backgroundColor: "#000", overflow: "hidden" }}>
      <View style={{ position: "absolute", left: L.left * k, top: 0, width: w * k, height: L.h * k, overflow: "hidden" }}>
        <View
          style={{
            position: "absolute",
            left: 0,
            top: MAP_TOP * k,
            width: w * k,
            height: (L.mapBottom - MAP_TOP) * k,
            overflow: "hidden",
          }}
        >
          <View style={{ position: "absolute", left: 0, top: -MAP_TOP * k, width: w * k, height: L.h * k }}>{map}</View>
        </View>
        {compass}
        <Aircraft k={k} x={cx} y={cy} />

        <Label
          k={k}
          x={EDGE_L}
          y={LINE_Y[0]}
          spans={[["GS", C.white, 28], sp, [String(gs), C.green, 39], sp, ["TAS", C.white, 28], sp, [String(tas), C.green, 39]]}
        />
        <Label k={k} x={EDGE_L} y={LINE_Y[1]} spans={[[`${windDir}/${windKt}`, C.green, 39]]} />
        {plan.windKt >= 2 && <WindArrow k={k} x={EDGE_L + 30} y={LINE_Y[2] + 22} a={plan.windFromDeg + 180 - hdg} />}
        <Label k={k} x={Math.max(0.41 * w, ILS_MIN_X)} y={LINE_Y[0]} align="center" spans={[[`ILS${runwayId}`, C.green, 43]]} />
        <Label
          k={k}
          x={0.5 * w}
          y={LINE_Y[1]}
          align="center"
          spans={[[`LDG ${runwayId}`, C.green, 31], ["|", C.white, 31], ["DRY-6", C.green, 31]]}
        />
        <Label k={k} x={w - EDGE_R - 150} y={LINE_Y[0]} align="right" spans={[[to.id, C.white, 44]]} />
        <Label
          k={k}
          x={w - EDGE_R}
          y={LINE_Y[0]}
          align="right"
          spans={[[String(toBrg).padStart(3, "0"), C.green, 39], ["°", C.cyan, 30]]}
        />
        <Label
          k={k}
          x={w - EDGE_R}
          y={LINE_Y[1]}
          align="right"
          spans={[[toNm < 20 ? toNm.toFixed(1) : String(Math.round(toNm)), C.green, 39], [" ", C.white, 10], ["NM", C.cyan, 28]]}
        />
        <Label k={k} x={w - EDGE_R} y={LINE_Y[2]} align="right" spans={[[hhmm(now + (toNm / gs) * 3_600_000), C.green, 39]]} />

        {L.vd && <VerticalDisplay k={k} vd={L.vd} range={range} route={route} altFt={plan.altFt} />}
      </View>
    </View>
  );
}
