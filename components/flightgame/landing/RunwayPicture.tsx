// The landing report's picture (23 Dec 2026, the user chose the design): the
// flare as flown, from the threshold to the wheels, over the runway seen
// from above with where they touched, the earlier touchdowns and the zone
// to aim for. Heights are drawn larger than lengths. Its one colour is the
// light at the touchdown, by the landing (glowOf). Plain views, as Home's
// approach card: no drawing library in the app. The path draws itself, then
// the light comes on; with Reduce Motion on, all of it is there at once.
// The geometry and the labels' places: runwayTrace.ts.
import React, { memo, useEffect, useMemo } from "react";
import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";

import { alpha, LIGHT } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { gradient } from "@/components/ui/gradient";
import { TOUCHDOWN_ZONE_M, type Touchdown } from "@/sim/game/landing";
import type { ReplayTrack } from "@/sim/game/replay";
import { FT_TO_M } from "@/sim/units";

import {
  dashesOf,
  GROUND_Y,
  onPicture,
  PICTURE_H,
  pictureLabel,
  placeLabel,
  scaleOf,
  SIDE,
  sideOf,
  STRIP_HALF,
  STRIP_Y,
  traceOf,
  type Glow,
  type Label,
  type Point,
  type Scale,
} from "./runwayTrace";

const DRAW_MS = 1300;
const LIGHT_MS = 350;
const GLOW_R = 58;
const DOT_R = 5.5;
const EARLIER_R = 3;
const PATH_W = 3;
const NUMBER = { w: 64, h: 18 }; // a figure's label
const NAME = { w: 72, h: 16 }; // the earlier best's
const DISTANCE_W = 60;
const AIM_W = 124;
const EARLIER_W = 98;

type Props = {
  width: number;
  touchdown: Touchdown;
  track: ReplayTrack | null;
  flareFt: number; // where the flare begins, drawn across
  ghost: ReplayTrack | null; // the best score's before this landing
  earlier: readonly { distM: number; centreM: number }[];
  glow: Glow;
  sunset: boolean; // the light in the sunset's colour, else white
  breathe: boolean; // the light swells a few times: a Butter
};

export default memo(function RunwayPicture({ width, touchdown: td, track, flareFt, ghost, earlier, glow, sunset, breathe }: Props) {
  const { INK } = useLook();
  const styles = useStyles();
  const dash = useDash();
  const path = useMemo(() => traceOf(track), [track]);
  const before = useMemo(() => traceOf(ghost), [ghost]);
  const scale = useMemo(() => scaleOf(width, td.distM, [path, before], flareFt), [width, td.distM, path, before, flareFt]);
  const line = useMemo(() => path.map((p) => ({ x: scale.x(p.d), y: scale.y(p.h) })), [path, scale]);
  const ghostLine = useMemo(() => before.map((p) => ({ x: scale.x(p.d), y: scale.y(p.h) })).filter((p) => p.x < width), [before, scale, width]);
  if (!onPicture(td)) return null;

  const x = scale.x(td.distM);
  const y = scale.across(td.centreM);
  const flareY = scale.y(flareFt * FT_TO_M);
  const tint = glow === "poor" ? INK.weak : glow === "fair" ? INK.fair : sunset ? LIGHT.touchdown : INK.text;
  const flareLabel: Label = { x: width - SIDE.right - 34, y: flareY - 8, w: 34, h: 16, align: "right" };
  // The earlier best's name by its line: where it touched, else higher up.
  const name = ghostLine.length
    ? [1, 0.85, 0.7, 0.5].reduce<Label | null>(
        (l, at) => l ?? placeLabel(ghostLine[Math.round((ghostLine.length - 1) * at)], NAME, width, [line, ghostLine], [flareLabel]),
        null
      )
    : null;
  const sink = placeLabel({ x, y: GROUND_Y }, NUMBER, width, [line, ghostLine], [flareLabel, ...(name ? [name] : [])]);
  const shownBefore = earlier.filter((e) => e.distM > scale.from && e.distM < scale.to - 10);
  const aimSide = sideOf(x, DISTANCE_W / 2 - 4, width, AIM_W);
  const earlierSide = sideOf(x, 10, width, EARLIER_W);
  return (
    <View style={{ width, height: PICTURE_H }} accessible accessibilityRole="image" accessibilityLabel={pictureLabel(td)}>
      <Runway scale={scale} width={width} />
      {shownBefore.map((e, k) => (
        <View key={k} style={[styles.earlier, { left: Math.round(scale.x(e.distM)) - EARLIER_R, top: Math.round(scale.across(e.centreM)) - EARLIER_R }]} />
      ))}
      <View style={[styles.ground, { left: scale.x(0), top: GROUND_Y }]} />
      <Dots from={scale.x(0)} to={flareLabel.x - 8} y={flareY} />
      <Words at={flareLabel} text={`${flareFt} ft`} quiet />
      {dashesOf(ghostLine, 3, 4).map(([a, b], k) => (
        <Stroke key={k} a={a} b={b} w={1.4} color={dash} />
      ))}
      {name && <Words at={name} text="earlier best" quiet />}
      <Lit tint={tint} x={x} y={y} width={width} line={line} breathe={breathe} />
      {sink && <Words at={sink} text={`${Math.round(td.sinkFpm)} fpm`} />}
      <Words at={{ x: x - DISTANCE_W / 2, y: UNDER_Y, w: DISTANCE_W, h: 18, align: "center" }} text={td.distM < 0 ? `${Math.round(-td.distM)} m short` : `${Math.round(td.distM)} m`} />
      <Words at={{ x: aimSide === "left" ? SIDE.left : width - SIDE.right - AIM_W, y: UNDER_Y, w: AIM_W, h: 18, align: aimSide }} text={`aim for ${TOUCHDOWN_ZONE_M[0]} to ${TOUCHDOWN_ZONE_M[1]} m`} quiet />
      {shownBefore.length > 0 && (
        <View style={[styles.legend, earlierSide === "left" ? { left: SIDE.left } : { right: SIDE.right }]}>
          <View style={[styles.earlier, styles.legendDot]} />
          <Text style={styles.quiet} allowFontScaling={false}>
            earlier landings
          </Text>
        </View>
      )}
    </View>
  );
});

const UNDER_Y = STRIP_Y + STRIP_HALF + 9;
const useDash = lookStyles(({ INK }) => alpha(INK.text, 0.45));

// The path, drawn from the left, then the light at the touchdown.
function Lit({ tint, x, y, width, line, breathe }: { tint: string; x: number; y: number; width: number; line: readonly Point[]; breathe: boolean }) {
  const { INK } = useLook();
  const styles = useStyles();
  const reduced = useReducedMotion();
  const drawn = useSharedValue(reduced ? 1 : 0);
  const lit = useSharedValue(reduced ? 1 : 0);
  const swell = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    const ease = Easing.inOut(Easing.sin);
    drawn.value = withTiming(1, { duration: DRAW_MS, easing: Easing.bezier(0.3, 0, 0.6, 1) });
    lit.value = withDelay(DRAW_MS - 100, withTiming(1, { duration: LIGHT_MS, easing: Easing.out(Easing.quad) }));
    if (breathe) {
      swell.value = withDelay(
        DRAW_MS + LIGHT_MS,
        withRepeat(withSequence(withTiming(1.3, { duration: 1100, easing: ease }), withTiming(1, { duration: 1100, easing: ease })), 3, false)
      );
    }
  }, [reduced, breathe, drawn, lit, swell]);
  // A window sliding in from the left over a line that stays where it is:
  // transforms alone, no layout while it runs.
  const start = line.length ? line[0].x : 0;
  const end = Math.max(x, ...line.map((p) => p.x)) + PATH_W; // past the touchdown after a bounce
  const reach = end - start;
  const windowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: (drawn.value - 1) * reach }] }));
  const lineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - drawn.value) * reach }] }));
  const lightStyle = useAnimatedStyle(() => ({ opacity: lit.value, transform: [{ scale: swell.value }] }));
  const dotStyle = useAnimatedStyle(() => ({ opacity: lit.value }));
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          styles.glow,
          { left: x - GLOW_R, top: (GROUND_Y + y) / 2 - GLOW_R },
          gradient(`radial-gradient(circle, ${alpha(tint, 0.75)} 0%, ${alpha(tint, 0.26)} 25%, ${alpha(tint, 0)} 70%)`),
          lightStyle,
        ]}
      />
      <Animated.View style={[styles.drop, { left: x - 0.5, top: GROUND_Y, height: Math.max(0, y - GROUND_Y), backgroundColor: alpha(tint, 0.8) }, dotStyle]} />
      <Animated.View style={[styles.window, { width: end }, windowStyle]}>
        <Animated.View style={[{ width, height: PICTURE_H }, lineStyle]}>
          {line.slice(1).map((b, k) => (
            <Stroke key={k} a={line[k]} b={b} w={PATH_W} color={INK.text} />
          ))}
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.dot, { left: x - DOT_R - 1, top: y - DOT_R - 1, backgroundColor: tint }, dotStyle]} />
    </View>
  );
}

// A straight stroke with round ends: a thin view turned about its middle,
// put there by its transform, which no pixel grid rounds (by left and top,
// the path came out jagged).
export function Stroke({ a, b, w, color }: { a: Point; b: Point; w: number; color: string }) {
  const length = Math.hypot(b.x - a.x, b.y - a.y) + (w > 2 ? w : 0);
  return (
    <View
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: length,
        height: w,
        borderRadius: w / 2,
        backgroundColor: color,
        transform: [
          { translateX: (a.x + b.x) / 2 - length / 2 },
          { translateY: (a.y + b.y) / 2 - w / 2 },
          { rotate: `${Math.atan2(b.y - a.y, b.x - a.x)}rad` },
        ],
      }}
    />
  );
}

function Dots({ from, to, y }: { from: number; to: number; y: number }) {
  return (
    <>
      {Array.from({ length: Math.max(0, Math.floor((to - from) / 7)) }, (_, k) => (
        <Mark key={k} x={from + k * 7} y={y - 0.5} w={2} h={1} on={0.3} />
      ))}
    </>
  );
}

function Words({ at, text, quiet }: { at: Label; text: string; quiet?: boolean }) {
  const styles = useStyles();
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      allowFontScaling={false}
      style={[quiet ? styles.quiet : styles.figure, { position: "absolute", left: at.x, top: at.y, width: at.w, lineHeight: at.h, textAlign: at.align }]}
    >
      {text}
    </Text>
  );
}

function Mark({ x, y, w, h, on }: { x: number; y: number; w: number; h: number; on: number }) {
  const { INK } = useLook();
  return <View style={{ position: "absolute", left: x, top: y, width: w, height: h, backgroundColor: alpha(INK.text, on) }} />;
}

// The runway from above: the threshold's stripes and lights, the
// centreline, the touchdown zone's bars, the aiming point and the edge
// lights, the zone to aim for a little lighter.
const BARS: readonly [number, number][] = [[150, 3], [450, 2], [600, 1]];
const AIMING_M = 300;

const Runway = memo(function Runway({ scale, width }: { scale: Scale; width: number }) {
  const { INK } = useLook();
  const styles = useStyles();
  const { x, k, to } = scale;
  const left = x(0);
  const [zone0, zone1] = TOUCHDOWN_ZONE_M;
  const marks: ViewStyle[] = [];
  const both = (d: number, off: number, w: number, h: number, on: number) => {
    for (const side of [-1, 1]) marks.push({ left: x(d), top: STRIP_Y + side * off - h / 2, width: w * k, height: h, backgroundColor: alpha(INK.text, on) });
  };
  for (let a = 0; a < 6; a++) both(8, 4 + a * 3.6, 32, 1.8, 0.5);
  for (let d = 70; d < to; d += 50) marks.push({ left: x(d), top: STRIP_Y - 0.6, width: 30 * k, height: 1.2, backgroundColor: alpha(INK.text, 0.42) });
  for (const [d, n] of BARS) for (let a = 0; a < n; a++) both(d, 9 + a * 3.4, 23, 1.6, 0.4);
  both(AIMING_M, 11, 50, 7, 0.5);
  const lights: ViewStyle[] = [];
  for (let d = 0; d < to; d += 60) for (const side of [-1, 1]) lights.push({ left: x(d) - 1.1, top: STRIP_Y + side * (STRIP_HALF + 4) - 1.1 });
  const threshold: ViewStyle[] = Array.from({ length: 9 }, (_, a) => ({ left: left - 5.4, top: STRIP_Y - STRIP_HALF + a * 6.5 - 1.4 }));
  return (
    <View style={styles.runway}>
      <View style={[styles.strip, { left, width: width - left }]} />
      <View style={[styles.zone, { left: x(zone0), width: (zone1 - zone0) * k }]} />
      {marks.map((s, i) => (
        <View key={i} style={[styles.mark, s]} />
      ))}
      {lights.map((s, i) => (
        <View key={i} style={[styles.edgeLight, s]} />
      ))}
      {threshold.map((s, i) => (
        <View key={i} style={[styles.greenLight, s]} />
      ))}
    </View>
  );
});

const strip = { position: "absolute", top: STRIP_Y - STRIP_HALF, height: 2 * STRIP_HALF } as const;

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  runway: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
  },
  strip: {
    ...strip,
    backgroundColor: alpha(INK.text, 0.055),
  },
  zone: {
    ...strip,
    backgroundColor: alpha(INK.text, 0.07),
  },
  mark: {
    position: "absolute",
  },
  edgeLight: {
    position: "absolute",
    width: 2.2,
    height: 2.2,
    borderRadius: 1.1,
    backgroundColor: alpha(INK.text, 0.75),
  },
  greenLight: {
    position: "absolute",
    width: 2.8,
    height: 2.8,
    borderRadius: 1.4,
    backgroundColor: INK.strong,
  },
  ground: {
    position: "absolute",
    right: 0,
    height: 1,
    backgroundColor: alpha(INK.text, 0.28),
  },
  earlier: {
    position: "absolute",
    width: 2 * EARLIER_R,
    height: 2 * EARLIER_R,
    borderRadius: EARLIER_R,
    borderWidth: 1.2,
    borderColor: alpha(INK.text, 0.6),
  },
  legend: {
    position: "absolute",
    top: (GROUND_Y + STRIP_Y - STRIP_HALF - 6) / 2 - 8,
    height: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    position: "relative",
  },
  glow: {
    position: "absolute",
    width: 2 * GLOW_R,
    height: 2 * GLOW_R,
    borderRadius: GLOW_R,
  },
  drop: {
    position: "absolute",
    width: 1,
  },
  window: {
    position: "absolute",
    left: 0,
    top: 0,
    height: PICTURE_H,
    overflow: "hidden",
  },
  dot: {
    position: "absolute",
    width: 2 * DOT_R + 2,
    height: 2 * DOT_R + 2,
    borderRadius: DOT_R + 1,
    borderWidth: 2,
    borderColor: INK.bg,
  },
  figure: {
    color: INK.text,
    fontSize: 14,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  quiet: {
    color: INK.text2,
    fontSize: 12,
  },
}));
