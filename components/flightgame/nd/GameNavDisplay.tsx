// The game's navigation display, after the A320's, in the three modes of
// its EFIS knob the game offers:
// - ARC: heading up, the aircraft low on the display under a 100° compass
//   arc, the range (10, 20 or 40 NM) to the arc, dashed rings at its
//   quarters; the route ahead in green (INTCPT, FF, RW), the localizer
//   course outside the joining point in magenta, the runway.
// - ROSE NAV: the same on a full compass rose round the aircraft, the range
//   across the rose (half of it to the rose), a dashed ring at a quarter.
// - ROSE LS: the ILS on the rose, the "classic needles": the magenta course
//   pointer at the localizer course with the deviation bar between its dots
//   (2 dots = 2.5°, as on the PFD), the glideslope scale and diamond on the
//   right, the ILS frequency, course and ident top right and the DME
//   distance bottom left.
// Top left the ground speed, true airspeed and wind, with its arrow; in ARC
// and ROSE NAV top right the TO waypoint, its bearing, distance and ETA.
// A windshear the predictive system sees (sim/failures, W/S AHEAD): its
// icon at a range of 10 NM or less, else "W/S SET RNG 10 NM". The TCAS
// drill's traffic (sim/world/traffic.ts): its symbol in every mode, with
// its relative altitude and its climb or descent arrow.
//
// The compass, the map and the course pointer are drawn once and turned and
// slid on the UI thread with the aircraft (the live values, see
// pfd/live.ts), like the PFD's moving parts; the text redraws with `data`.
// Design units: the display is 1000 wide and at least 820 tall; k converts
// them to pixels.
import React from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { MOVING, type PfdLiveValue } from "@/components/flightgame/pfd/live";
import { Poly, Seg } from "@/components/flightgame/pfd/prims";
import { COLORS } from "@/components/flightgame/theme";
import type { WsAhead } from "@/sim/failures/types";
import { D2R, NM_TO_M, R2D } from "@/sim/units";

import {
  Aircraft,
  Arc,
  Circle,
  clamp,
  DashedLine,
  Diamond,
  fmtNm,
  hhmm,
  Label,
  ND_COLORS as C,
  polar,
  useNow,
  WIND_ARROW_L,
  WindArrowStrokes,
  type Span,
} from "./draw";
import type { GroundPt, NdRoute, ToWaypoint } from "./route";

export type NdMode = "LS" | "NAV" | "ARC";
export const ND_MODES: readonly NdMode[] = ["LS", "NAV", "ARC"];
// The A320's 10, 20 and 40 NM, and 5 and 2.5 below them to zoom in on the
// final approach (the user's choice). A flight starts at the smallest
// (7 Dec 2026, the user; it was 10).
export const ND_RANGES: readonly number[] = [2.5, 5, 10, 20, 40];
export const ND_DEFAULT_RANGE = ND_RANGES[0];

// What the text and the needles show, refreshed with the other displays.
export type NdData = {
  gsKt: number;
  tasKt: number;
  windFromDeg: number; // true
  windKt: number;
  to?: ToWaypoint;
  locNorm: number; // ±1 = 2 dots
  gsNorm: number;
  locValid: boolean;
  gsValid: boolean;
  dmeNm: number;
  selTrackDeg?: number; // the FCU's selected heading or track
  // The windshear the predictive system sees: its true bearing and
  // distance from the aircraft, its radius, and the PFD's alert.
  pws?: { brgDeg: number; distNm: number; radiusNm: number; level: WsAhead | null };
  // The TCAS's traffic: its bearing from the heading (deg), its distance,
  // its altitude relative to the aircraft in hundreds of feet, its arrow.
  traffic?: TrafficShow;
};

export type TrafficShow = {
  relBrgDeg: number;
  distNm: number;
  relAltHundreds: number;
  arrow: "UP" | "DOWN" | null;
  level: "RA" | "TA" | "PROX" | "OTHER";
};

type Props = {
  width: number;
  height: number;
  mode: NdMode;
  rangeNm: number;
  live: PfdLiveValue;
  data: NdData;
  route: NdRoute;
};

// The game's runway is not a real one: its ILS frequency and ident are made up.
const ILS_FREQ = "109.50";
const ILS_IDENT = "IFT";

const ARC_TOP = 190; // the top of the compass arc
const ARC_HALF = 50; // the compass arc each side of the heading, degrees
const RING_HALF = 85; // ARC's range rings each side, degrees
const BELOW = 100; // the map below the aircraft in ARC, at least
const MAP_TOP = 108; // the map shows below the top two lines
const LINE_Y = [46, 88, 130]; // the top lines
const EDGE_L = 28;
const EDGE_R = 18;
const ROSE_AC = 0.75; // the aircraft symbol at the rose's centre
// The predictive windshear's icon is shown at this range or less
// (FCOM DSC-31-45).
const PWS_MAX_RANGE_NM = 10;
const LOC_DOT = 0.17; // of the rose's radius
const GS_DOT = 0.2;
const GS_X = 948;

type Layout = { k: number; left: number; w: number; h: number; cx: number; cy: number; R: number };

function layoutFor(width: number, height: number, mode: NdMode): Layout {
  const k = Math.min(width / 1000, height / 820);
  const w = 1000;
  const h = height / k;
  const left = (width / k - w) / 2;
  if (mode === "ARC") {
    const rMax = (w / 2 - 12) / Math.sin(ARC_HALF * D2R);
    const R = Math.max(200, Math.min(rMax, h - ARC_TOP - BELOW));
    return { k, left, w, h, cx: w / 2, cy: ARC_TOP + R, R };
  }
  return { k, left, w, h, cx: w / 2, cy: h / 2 + 20, R: clamp(h / 2 - 95, 180, 360) };
}

// ---- Turning and sliding with the aircraft ----

// Turned about (cx, cy) by `deg(heading, drift)` degrees, every frame.
function Turning({
  k,
  cx,
  cy,
  half,
  live,
  by,
  children,
}: {
  k: number;
  cx: number;
  cy: number;
  half: number;
  live: PfdLiveValue;
  by: "heading" | "drift" | number; // a number: that bearing, heading up
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const v = live.get();
    const deg = by === "heading" ? -v.headingDeg : by === "drift" ? v.driftDeg : by - v.headingDeg;
    return { transform: [{ rotate: `${deg}deg` }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[MOVING, { position: "absolute", left: (cx - half) * k, top: (cy - half) * k, width: 2 * half * k, height: 2 * half * k }, style]}
    >
      {children}
    </Animated.View>
  );
}

// Kept upright on the map as it turns: a waypoint's symbol and ident,
// drawn round (UP, UP) in a square centred on (x, y). (Not a zero-size box:
// on the web a text is no wider than its parent.)
const UP = 260;
function Upright({ k, x, y, live, children }: { k: number; x: number; y: number; live: PfdLiveValue; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${live.get().headingDeg}deg` }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: (x - UP) * k, top: (y - UP) * k, width: 2 * UP * k, height: 2 * UP * k }, style]}
    >
      {children}
    </Animated.View>
  );
}

// ---- The compass ----

// North up round (S, S) in a 2S square, turned heading up by the caller:
// 5° marks, the tens longer; numbers every 10° on the arc (thirties larger),
// every 30° on the rose; the selected heading or track as a blue triangle.
const Compass = React.memo(function Compass({
  k,
  R,
  rose,
  selTrackDeg,
}: {
  k: number;
  R: number;
  rose: boolean;
  selTrackDeg?: number;
}) {
  const S = R + 80;
  const parts: React.ReactNode[] = [<Circle key="ring" k={k} x={S} y={S} r={R + 2} w={4.5} color={C.white} />];
  for (let v = 0; v < 360; v += 5) {
    const ten = v % 10 === 0;
    const p0 = polar(S, S, R, v);
    const p1 = polar(S, S, R + (ten ? 28 : 15), v);
    parts.push(<Seg key={`t${v}`} k={k} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} w={4} color={C.white} />);
    const big = v % 30 === 0;
    if (rose ? big : ten) {
      const p = polar(S, S, R + (big ? 60 : 52), v);
      parts.push(
        <Label key={`n${v}`} k={k} x={p.x} y={p.y} align="center" rotate={v} spans={[[String(v / 10), C.white, big ? 47 : 34]]} />
      );
    }
  }
  if (selTrackDeg !== undefined) {
    const tip = polar(S, S, R + 4, selTrackDeg);
    const a = polar(S, S, R + 34, selTrackDeg - 3.2);
    const b = polar(S, S, R + 34, selTrackDeg + 3.2);
    parts.push(
      <Poly
        key="sel"
        k={k}
        pts={[
          [tip.x, tip.y],
          [a.x, a.y],
          [b.x, b.y],
        ]}
        w={4}
        color={C.cyan}
      />
    );
  }
  return <>{parts}</>;
});

// ---- ROSE LS: the course pointer and the deviation bar ----

// Up the square towards the localizer course (the caller turns it there):
// the head and tail of the course pointer, the dots across it, and the
// deviation bar off it by the localizer deviation.
const CoursePointer = React.memo(function CoursePointer({
  k,
  R,
  locNorm,
  locValid,
}: {
  k: number;
  R: number;
  locNorm: number;
  locValid: boolean;
}) {
  const S = R + 80;
  const dot = LOC_DOT * R;
  const end = R - 22;
  const parts: React.ReactNode[] = [
    <Seg key="head" k={k} x1={S} y1={S - 0.42 * R} x2={S} y2={S - end} w={7} color={C.magenta} />,
    <Poly
      key="arrow"
      k={k}
      pts={[
        [S, S - end - 8],
        [S - 20, S - end + 30],
        [S + 20, S - end + 30],
      ]}
      w={5}
      color={C.magenta}
    />,
    <Seg key="tail" k={k} x1={S} y1={S + 0.42 * R} x2={S} y2={S + end} w={7} color={C.magenta} />,
  ];
  for (const i of [-2, -1, 1, 2]) parts.push(<Circle key={`d${i}`} k={k} x={S + i * dot} y={S} r={9} w={3.5} color={C.white} />);
  if (locValid) {
    const x = S + clamp(locNorm, -1.1, 1.1) * 2 * dot;
    parts.push(<Seg key="bar" k={k} x1={x} y1={S - 0.38 * R} x2={x} y2={S + 0.38 * R} w={7} color={C.magenta} />);
  }
  return <>{parts}</>;
});

// ---- The map ----

// The route north up, origin at the threshold, s design units a metre;
// the caller slides it to the aircraft and turns it heading up. The idents
// stay upright: the TO waypoint's white, the others green.
const MapLayer = React.memo(function MapLayer({
  k,
  route,
  s,
  toId,
  live,
}: {
  k: number;
  route: NdRoute;
  s: number;
  toId?: string;
  live: PfdLiveValue;
}) {
  const o = route.threshold;
  const xy = (p: GroundPt) => ({ x: (p.e - o.e) * s, y: -(p.n - o.n) * s });
  const parts: React.ReactNode[] = [];
  parts.push(<DashedLine key="loc" k={k} a={xy(route.locFrom)} b={xy(route.locTo)} dash={24} gap={14} w={3.5} color={C.magenta} />);
  // The runway, to scale but at least 12 units wide.
  const t = xy(route.threshold);
  const e = xy(route.runwayEnd);
  const len = Math.hypot(e.x - t.x, e.y - t.y);
  const nx = (-(e.y - t.y) / len) * 6;
  const ny = ((e.x - t.x) / len) * 6;
  parts.push(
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
    parts.push(<Seg key={`leg${i}`} k={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} w={4.5} color={C.green} />);
  });
  route.waypoints.forEach((wp, i) => {
    const p = xy(wp.at);
    const color = wp.id === toId ? C.white : C.green;
    const lines: Span[] = [[wp.id, color, 34]];
    if (wp.cstr) lines.push([wp.cstr, C.magenta, 30]);
    // Right of the symbol; left when the waypoint before is close by.
    const prev = route.waypoints[i - 1];
    const left = prev !== undefined && Math.abs(prev.outNm - wp.outNm) < 2;
    const off = wp.cstr ? 36 : 30;
    parts.push(
      <Upright key={`wp${wp.id}`} k={k} x={p.x} y={p.y} live={live}>
        {!wp.id.startsWith("RW") && <Diamond k={k} x={UP} y={UP} r={12} color={color} />}
        {wp.cstr && <Circle k={k} x={UP} y={UP} r={22} w={3.5} color={C.magenta} />}
        {lines.map((line, j) => (
          <Label key={j} k={k} x={UP + (left ? -off : off)} y={UP + j * 34} align={left ? "right" : "left"} spans={[line]} />
        ))}
      </Upright>
    );
  });
  return <>{parts}</>;
});

// The range rings, fixed round the aircraft: ARC's at the quarters of the
// range (the outer two labelled), ROSE NAV's at a quarter.
const Rings = React.memo(function Rings({ k, cx, cy, R, rangeNm, rose }: { k: number; cx: number; cy: number; R: number; rangeNm: number; rose: boolean }) {
  const parts: React.ReactNode[] = [];
  if (rose) {
    parts.push(<Arc key="r" k={k} cx={cx} cy={cy} r={R / 2} half={180} dash={18} gap={11} w={4} color={C.white} />);
    // Labelled where it reads cleanly: 1.25, not 0.625.
    for (const a of Number.isInteger((rangeNm / 4) * 100) ? [-45, 45] : []) {
      const p = polar(cx, cy, R / 2 - 38, a);
      parts.push(<Label key={`l${a}`} k={k} x={p.x} y={p.y} align="center" spans={[[fmtNm(rangeNm / 4), C.cyan, 30]]} />);
    }
    return <>{parts}</>;
  }
  for (let i = 1; i <= 3; i++) {
    const r = (R * i) / 4;
    parts.push(<Arc key={`ring${i}`} k={k} cx={cx} cy={cy} r={r} half={RING_HALF} dash={18} gap={11} w={4} color={C.white} />);
    // The half and three-quarter rings labelled (the latter only where it
    // reads cleanly: 7.5, not 1.875).
    if (i === 2 || (i === 3 && Number.isInteger(((rangeNm * i) / 4) * 2))) {
      for (const a of [-60, 60]) {
        const p = polar(cx, cy, r - 38, a);
        parts.push(<Label key={`l${i}${a}`} k={k} x={p.x} y={p.y} align="center" spans={[[fmtNm((rangeNm * i) / 4), C.cyan, 30]]} />);
      }
    }
  }
  return <>{parts}</>;
});

// ---- The predictive windshear ----

// The icon (FCOM DSC-31-45; DSC-34-60-30): the shear's extent in red and
// black bands, five across it, between the two bearings that bound it, and
// a yellow radial along each of them from the icon out to the compass, to
// find it by; north up round (S, S), turned heading up by the caller.
// s: design units a metre.
const PWS_BANDS = 5;
const PwsIcon = React.memo(function PwsIcon({
  k,
  R,
  s,
  brgDeg,
  distNm,
  radiusNm,
}: {
  k: number;
  R: number;
  s: number;
  brgDeg: number;
  distNm: number;
  radiusNm: number;
}) {
  const S = R + 80;
  const d = distNm * NM_TO_M * s;
  const rr = radiusNm * NM_TO_M * s;
  if (d <= rr * 1.05) return null; // in it
  const half = Math.asin(rr / d) * R2D;
  const band = (2 * rr) / PWS_BANDS;
  const parts: React.ReactNode[] = [];
  // The red bands (the black ones between are the display's).
  for (let i = 0; i < PWS_BANDS; i += 2) {
    const r = d - rr + (i + 0.5) * band;
    const n = Math.max(3, Math.ceil(half));
    for (let j = 0; j < n; j++) {
      const a = polar(S, S, r, brgDeg - half + ((2 * half) / n) * j);
      const b = polar(S, S, r, brgDeg - half + ((2 * half) / n) * (j + 1));
      parts.push(<Seg key={`b${i}-${j}`} k={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} w={band + 0.6} color={COLORS.red} />);
    }
  }
  const out = d + rr;
  if (out < R) {
    for (const side of [-1, 1]) {
      const a = polar(S, S, out, brgDeg + side * half);
      const b = polar(S, S, R, brgDeg + side * half);
      parts.push(<Seg key={`r${side}`} k={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} w={4} color={C.yellow} />);
    }
  }
  return <>{parts}</>;
});

// The TCAS's traffic symbol (FCOM DSC-34-80): a red square for an RA, an
// amber disc for a TA, a white diamond, filled when proximate; its relative
// altitude in hundreds of feet above it ("+05") or below it ("-03"), and an
// arrow beside it when it climbs or descends. Placed from the aircraft at
// (ax, ay), heading up; drawn upright.
const TRAFFIC_R = 15;
const TrafficSymbol = React.memo(function TrafficSymbol({
  k,
  ax,
  ay,
  s,
  t,
}: {
  k: number;
  ax: number;
  ay: number;
  s: number;
  t: TrafficShow;
}) {
  const p = polar(ax, ay, t.distNm * NM_TO_M * s, t.relBrgDeg);
  const color = t.level === "RA" ? COLORS.red : t.level === "TA" ? COLORS.amber : C.white;
  const r = TRAFFIC_R;
  const symbol =
    t.level === "RA" ? (
      <View style={{ position: "absolute", left: (p.x - r * 0.85) * k, top: (p.y - r * 0.85) * k, width: 1.7 * r * k, height: 1.7 * r * k, backgroundColor: color }} />
    ) : t.level === "TA" ? (
      <View style={{ position: "absolute", left: (p.x - r) * k, top: (p.y - r) * k, width: 2 * r * k, height: 2 * r * k, borderRadius: r * k, backgroundColor: color }} />
    ) : t.level === "PROX" ? (
      <View
        style={{
          position: "absolute",
          left: (p.x - r * 0.7) * k,
          top: (p.y - r * 0.7) * k,
          width: 1.4 * r * k,
          height: 1.4 * r * k,
          backgroundColor: color,
          transform: [{ rotate: "45deg" }],
        }}
      />
    ) : (
      <Diamond k={k} x={p.x} y={p.y} r={r} w={3.5} color={color} />
    );
  const above = t.relAltHundreds > 0;
  const alt = `${above ? "+" : t.relAltHundreds < 0 ? "-" : ""}${String(Math.min(99, Math.abs(t.relAltHundreds))).padStart(2, "0")}`;
  return (
    <>
      {symbol}
      <Label k={k} x={p.x} y={above ? p.y - r - 18 : p.y + r + 18} align="center" spans={[[alt, color, 28]]} />
      {t.arrow && (
        <Label k={k} x={p.x + r + 14} y={p.y} align="center" spans={[[t.arrow === "UP" ? "↑" : "↓", color, 34]]} />
      )}
    </>
  );
});

// ---- The text ----

function TopLines({
  k,
  w,
  h,
  mode,
  courseDeg,
  data,
  live,
}: {
  k: number;
  w: number;
  h: number;
  mode: NdMode;
  courseDeg: number;
  data: NdData;
  live: PfdLiveValue;
}) {
  const now = useNow(15_000);
  const sp: Span = [" ", C.white, 18];
  const windKt = Math.round(data.windKt);
  const windDir = windKt > 0 ? String(Math.round(data.windFromDeg) % 360 || 360).padStart(3, "0") : "000";
  const windTo = data.windFromDeg + 180;
  const arrowStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${windTo - live.get().headingDeg}deg` }] }));
  const L = WIND_ARROW_L;
  const gs = Math.max(0, Math.round(data.gsKt));
  const to = data.to;
  return (
    <>
      <Label
        k={k}
        x={EDGE_L}
        y={LINE_Y[0]}
        spans={[["GS", C.white, 28], sp, [String(gs), C.green, 39], sp, ["TAS", C.white, 28], sp, [String(Math.round(data.tasKt)), C.green, 39]]}
      />
      <Label k={k} x={EDGE_L} y={LINE_Y[1]} spans={[[`${windDir}/${windKt}`, C.green, 39]]} />
      {windKt >= 2 && (
        <Animated.View
          pointerEvents="none"
          style={[{ position: "absolute", left: (EDGE_L + 30 - L) * k, top: (LINE_Y[2] + 22 - L) * k, width: 2 * L * k, height: 2 * L * k }, arrowStyle]}
        >
          <WindArrowStrokes k={k} />
        </Animated.View>
      )}
      {mode === "LS" ? (
        <>
          <Label k={k} x={w - EDGE_R} y={LINE_Y[0]} align="right" spans={[["ILS1", C.white, 30], sp, [ILS_FREQ, C.magenta, 39]]} />
          <Label
            k={k}
            x={w - EDGE_R}
            y={LINE_Y[1]}
            align="right"
            spans={[["CRS", C.white, 30], sp, [String(Math.round(courseDeg) % 360 || 360).padStart(3, "0"), C.magenta, 39], ["°", C.magenta, 30]]}
          />
          <Label k={k} x={w - EDGE_R} y={LINE_Y[2]} align="right" spans={[[ILS_IDENT, C.magenta, 39]]} />
          <Label
            k={k}
            x={EDGE_L}
            y={h - 40}
            spans={[[data.dmeNm < 20 ? data.dmeNm.toFixed(1) : String(Math.round(data.dmeNm)), C.magenta, 39], [" ", C.white, 10], ["NM", C.cyan, 28]]}
          />
        </>
      ) : (
        to && (
          <>
            <Label k={k} x={w - EDGE_R - 150} y={LINE_Y[0]} align="right" spans={[[to.id, C.white, 44]]} />
            <Label
              k={k}
              x={w - EDGE_R}
              y={LINE_Y[0]}
              align="right"
              spans={[[String(Math.round(to.brgDeg) % 360 || 360).padStart(3, "0"), C.green, 39], ["°", C.cyan, 30]]}
            />
            <Label
              k={k}
              x={w - EDGE_R}
              y={LINE_Y[1]}
              align="right"
              spans={[[to.distNm < 20 ? to.distNm.toFixed(1) : String(Math.round(to.distNm)), C.green, 39], [" ", C.white, 10], ["NM", C.cyan, 28]]}
            />
            {gs > 30 && (
              <Label k={k} x={w - EDGE_R} y={LINE_Y[2]} align="right" spans={[[hhmm(now + (to.distNm / gs) * 3_600_000), C.green, 39]]} />
            )}
          </>
        )
      )}
    </>
  );
}

// The glideslope scale on the right of ROSE LS: two dots up and down, the
// yellow centre mark, and the magenta diamond (up: the glideslope is above).
function GlideslopeScale({ k, cy, R, gsNorm, gsValid }: { k: number; cy: number; R: number; gsNorm: number; gsValid: boolean }) {
  const dot = GS_DOT * R;
  return (
    <>
      {[-2, -1, 1, 2].map((i) => (
        <Circle key={i} k={k} x={GS_X} y={cy + i * dot} r={9} w={3.5} color={C.white} />
      ))}
      <Seg k={k} x1={GS_X - 22} y1={cy} x2={GS_X + 22} y2={cy} w={6} color={C.yellow} />
      {gsValid && <Diamond k={k} x={GS_X} y={cy - clamp(gsNorm, -1.1, 1.1) * 2 * dot} r={17} w={4.5} color={C.magenta} />}
    </>
  );
}

export default function GameNavDisplay({ width, height, mode, rangeNm, live, data, route }: Props) {
  if (width <= 0 || height <= 0) return null;
  const L = layoutFor(width, height, mode);
  const { k, w, h, cx, cy, R } = L;
  const rose = mode !== "ARC";
  const S = R + 80; // the compass's half square
  // Design units a metre: the range to the arc, or across the rose.
  const s = R / ((rose ? rangeNm / 2 : rangeNm) * 1852);
  const compass = (
    <Turning k={k} cx={cx} cy={cy} half={S} live={live} by="heading">
      <Compass k={k} R={R} rose={rose} selTrackDeg={data.selTrackDeg} />
    </Turning>
  );
  // ARC: the compass only where it is the arc, above the arc's ends.
  const arcEndY = cy - R * Math.cos(ARC_HALF * D2R);

  const pws = data.pws;
  const pwsIcon = pws !== undefined && rangeNm <= PWS_MAX_RANGE_NM;
  const traffic = data.traffic;

  return (
    <View pointerEvents="none" style={{ width, height, backgroundColor: "#000", overflow: "hidden" }}>
      <View style={{ position: "absolute", left: L.left * k, top: 0, width: w * k, height: h * k }}>
        {(mode !== "LS" || pwsIcon || traffic) && (
          <View style={{ position: "absolute", left: 0, top: MAP_TOP * k, width: w * k, height: (h - MAP_TOP) * k, overflow: "hidden" }}>
            <View style={{ position: "absolute", left: 0, top: -MAP_TOP * k, width: w * k, height: h * k }}>
              {mode !== "LS" && <Rings k={k} cx={cx} cy={cy} R={R} rangeNm={rangeNm} rose={rose} />}
              {/* Inside the compass circle only: at a short range the route
                  beyond it would cross the compass's numbers. */}
              <View
                style={{ position: "absolute", left: (cx - R) * k, top: (cy - R) * k, width: 2 * R * k, height: 2 * R * k, borderRadius: R * k, overflow: "hidden" }}
              >
                {mode !== "LS" && (
                  <MapSlide k={k} cx={R} cy={R} s={s} origin={route.threshold} live={live}>
                    <MapLayer k={k} route={route} s={s} toId={data.to?.id} live={live} />
                  </MapSlide>
                )}
                {pwsIcon && (
                  <Turning k={k} cx={R} cy={R} half={S} live={live} by="heading">
                    <PwsIcon k={k} R={R} s={s} brgDeg={pws.brgDeg} distNm={pws.distNm} radiusNm={pws.radiusNm} />
                  </Turning>
                )}
                {traffic && <TrafficSymbol k={k} ax={R} ay={R} s={s} t={traffic} />}
              </View>
            </View>
          </View>
        )}
        {rose ? (
          compass
        ) : (
          <View style={{ position: "absolute", left: 0, top: 0, width: w * k, height: arcEndY * k, overflow: "hidden" }}>{compass}</View>
        )}
        {mode === "LS" && (
          <>
            <Turning k={k} cx={cx} cy={cy} half={S} live={live} by={((route.courseDeg % 360) + 360) % 360}>
              <CoursePointer k={k} R={R} locNorm={data.locNorm} locValid={data.locValid} />
            </Turning>
            <GlideslopeScale k={k} cy={cy} R={R} gsNorm={data.gsNorm} gsValid={data.gsValid} />
          </>
        )}
        {/* The track, off the heading by the drift; the yellow heading
            reference over it. */}
        <Turning k={k} cx={cx} cy={cy} half={S} live={live} by="drift">
          <Diamond k={k} x={S} y={S - R + 15} r={12} w={3.5} color={C.green} />
        </Turning>
        <Seg k={k} x1={cx} y1={cy - R - 32} x2={cx} y2={cy - R + 28} w={6} color={C.yellow} />
        <Aircraft k={k} x={cx} y={cy} scale={rose ? ROSE_AC : 1} />
        <TopLines k={k} w={w} h={h} mode={mode} courseDeg={route.courseDeg} data={data} live={live} />
        {/* Bottom right, clear of the aircraft symbol, the rose and the
            DME distance. */}
        {pws !== undefined && !pwsIcon && (
          <Label
            k={k}
            x={w - EDGE_R}
            y={h - 38}
            align="right"
            spans={[["W/S SET RNG 10 NM", pws.level === "RED" ? COLORS.red : COLORS.amber, 32]]}
          />
        )}
      </View>
    </View>
  );
}

// The map slid to the aircraft at (cx, cy) and turned heading up, every
// frame: a point p of the map shows at R(-heading)·(p - aircraft).
function MapSlide({
  k,
  cx,
  cy,
  s,
  origin,
  live,
  children,
}: {
  k: number;
  cx: number;
  cy: number;
  s: number;
  origin: GroundPt;
  live: PfdLiveValue;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const v = live.get();
    return {
      transform: [
        { rotate: `${-v.headingDeg}deg` },
        { translateX: -(v.eastM - origin.e) * s * k },
        { translateY: (v.northM - origin.n) * s * k },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[MOVING, { position: "absolute", left: cx * k, top: cy * k, width: 0, height: 0 }, style]}>
      {children}
    </Animated.View>
  );
}
