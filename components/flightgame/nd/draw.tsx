// Drawing helpers shared by the navigation displays: the setup screen's map
// (setup/NavDisplay.tsx) and the game's ND (nd/GameNavDisplay.tsx). Plain
// views and B612 Mono, like the PFD (see pfd/prims.tsx). Coordinates are
// design units; `k` converts them to pixels.
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { Box, Poly, Seg, tightenDots } from "@/components/flightgame/pfd/prims";
import { COLORS, LINE_EM, PFD_FONT } from "@/components/flightgame/theme";
import { D2R, R2D } from "@/sim/units";

export const ND_COLORS = {
  white: COLORS.white,
  green: COLORS.green,
  cyan: COLORS.cyan,
  magenta: COLORS.magenta,
  yellow: COLORS.yellow,
  vd: "#38424c", // the vertical display's background
};
const C = ND_COLORS;

export type Pt = { x: number; y: number };
export type Span = [text: string, color: string, size: number];

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const wrap360 = (d: number) => ((d % 360) + 360) % 360;
// 10, 2.5, 1.25: up to two decimals, no trailing zeros.
export const fmtNm = (v: number) => String(Number(v.toFixed(2)));
export const hhmm = (t: number) => {
  const d = new Date(t);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

// A point r from (cx, cy), a degrees clockwise from straight up.
export function polar(cx: number, cy: number, r: number, a: number): Pt {
  return { x: cx + r * Math.sin(a * D2R), y: cy - r * Math.cos(a * D2R) };
}

export function useNow(everyMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}

// The part of the line a–b inside the box (Liang–Barsky), if any.
export function clipLine(a: Pt, b: Pt, x0: number, y0: number, x1: number, y1: number): [Pt, Pt] | undefined {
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

// One line of text in the cockpit font, vertically centred on y, in spans
// of their own colour and size on a common baseline; turned by `rotate`
// degrees about its centre.
export function Label({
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
// up (180: the whole circle): solid, or dashed symmetrically about the top.
export function Arc({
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

export function DashedLine({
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

export function Diamond({ k, x, y, r, w = 3.5, color }: { k: number; x: number; y: number; r: number; w?: number; color: string }) {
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

export function Circle({ k, x, y, r, w, color }: { k: number; x: number; y: number; r: number; w: number; color: string }) {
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

// The wind arrow's three strokes, pointing up, in a 2L-wide square: the
// caller turns it to where the wind blows.
export const WIND_ARROW_L = 30;
export function WindArrowStrokes({ k }: { k: number }) {
  const L = WIND_ARROW_L;
  return (
    <>
      <Seg k={k} x1={L} y1={2 * L - 2} x2={L} y2={4} w={4} color={C.green} />
      <Seg k={k} x1={L} y1={2} x2={L - 11} y2={17} w={4} color={C.green} />
      <Seg k={k} x1={L} y1={2} x2={L + 11} y2={17} w={4} color={C.green} />
    </>
  );
}

// The wind arrow, pointing where the wind blows, `a` degrees clockwise from
// straight up (the heading).
export function WindArrow({ k, x, y, a }: { k: number; x: number; y: number; a: number }) {
  const L = WIND_ARROW_L;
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
      <WindArrowStrokes k={k} />
    </View>
  );
}

// The own-aircraft symbol, yellow, its reference where the wings cross the
// fuselage; `scale` for the smaller one at the centre of a rose.
export function Aircraft({ k, x, y, scale = 1 }: { k: number; x: number; y: number; scale?: number }) {
  const s = scale;
  return (
    <>
      <Box k={k} x={x - 48 * s} y={y - 4 * s} w={96 * s} h={8 * s} fill={C.yellow} />
      <Box k={k} x={x - 4 * s} y={y - 34 * s} w={8 * s} h={96 * s} fill={C.yellow} />
      <Box k={k} x={x - 19 * s} y={y + 44 * s} w={38 * s} h={7.5 * s} fill={C.yellow} />
    </>
  );
}
