// What the report's celebration draws (15 Dec 2026, the user: a different
// animation for each landing; celebration.ts says which): the halo and
// the glints behind and round the figure, the screen's edges flashing for a
// hard landing or a crash, and the card's way in (useCardMotion). With
// Reduce Motion on, only the halo shows, still; nothing moves.
import React, { useEffect, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { alpha, INK } from "@/components/flightgame/theme";
import { gradient } from "@/components/ui/gradient";
import { glintPieces, type Glint } from "@/components/ui/confetti";

import type { Celebration } from "./celebration";

// The halo: the sunset's light behind a Butter's figure on the Challenge's
// card, white on a Career level's plain one (theme.ts: the sunset's light
// on the Challenge only); a Smooth landing's fainter.
const HALO = {
  warm: { sunset: INK.sunlit, plain: INK.text, alpha: 0.42 },
  soft: { sunset: INK.sky, plain: INK.text, alpha: 0.22 },
} as const;

export function Halo({ kind, sunset, size }: { kind: NonNullable<Celebration["halo"]>; sunset: boolean; size: number }) {
  const reduced = useReducedMotion();
  const h = HALO[kind];
  const hex = sunset ? h.sunset : h.plain;
  const grow = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) return;
    grow.value = withSequence(
      withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }),
      withRepeat(withSequence(withTiming(0.86, { duration: 1300, easing: Easing.inOut(Easing.sin) }), withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) })), kind === "warm" ? 3 : 1, false),
    );
  }, [grow, reduced, kind]);
  const style = useAnimatedStyle(() => ({ opacity: grow.value, transform: [{ scale: 0.55 + 0.45 * grow.value }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.halo,
        { width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 },
        gradient(`radial-gradient(circle, ${alpha(hex, h.alpha)} 0%, ${alpha(hex, h.alpha * 0.4)} 38%, ${alpha(hex, 0)} 70%)`),
        style,
      ]}
    />
  );
}

function Sparkle({ glint, w, h }: { glint: Glint; w: number; h: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(glint.delay * 1000, withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }));
  }, [t, glint.delay]);
  const style = useAnimatedStyle(() => {
    const p = t.value;
    const swell = p < 0.35 ? p / 0.35 : 1 - (p - 0.35) / 0.65;
    return {
      opacity: p === 0 ? 0 : swell,
      transform: [
        { translateX: glint.dx * w - glint.size / 2 },
        { translateY: glint.dy * h - glint.size / 2 - p * glint.rise },
        { rotate: "45deg" },
        { scale: 0.3 + 0.7 * swell },
      ],
    };
  });
  return <Animated.View style={[styles.glint, { width: glint.size, height: glint.size, backgroundColor: glint.color }, style]} />;
}

// Sparkles rising round the point (x, y) of the card, over a w × h figure.
export function Glints({ count, x, y, w, h }: { count: number; x: number; y: number; w: number; h: number }) {
  const reduced = useReducedMotion();
  const glints = useMemo(() => glintPieces(count), [count]);
  if (reduced || count <= 0 || w <= 0) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ translateX: x }, { translateY: y }] }]}>
      {glints.map((g, k) => (
        <Sparkle key={k} glint={g} w={w} h={h} />
      ))}
    </View>
  );
}

// The screen's edges flashing: amber once for a hard landing, red twice
// for a crash (the verdict's colours, INK.fair and INK.weak).
const FLASH = { caution: INK.fair, warning: INK.weak } as const;

export function EdgeFlash({ kind }: { kind: NonNullable<Celebration["flash"]> }) {
  const reduced = useReducedMotion();
  const o = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    const once = withSequence(withTiming(1, { duration: 110 }), withTiming(0, { duration: 1000, easing: Easing.out(Easing.quad) }));
    o.value = kind === "warning" ? withSequence(once, withTiming(1, { duration: 90 }), withTiming(0, { duration: 900, easing: Easing.out(Easing.quad) })) : once;
  }, [o, reduced, kind]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  if (reduced) return null;
  const hex = FLASH[kind];
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, gradient(`radial-gradient(ellipse at center, ${alpha(hex, 0)} 45%, ${alpha(hex, 0.55)} 100%)`), style]}
    />
  );
}

// The card's way in: a Butter pops, a Smooth landing settles, a Firm one
// lands with a thud, a bounce hops twice, a hard landing jolts down and
// shakes a little, a crash shakes hard.
export function useCardMotion(motion: Celebration["motion"]) {
  const reduced = useReducedMotion();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const s = useSharedValue(1);
  useEffect(() => {
    if (reduced || !motion) return;
    const quick = (v: number, ms: number) => withTiming(v, { duration: ms, easing: Easing.out(Easing.quad) });
    const fall = (v: number, ms: number) => withTiming(v, { duration: ms, easing: Easing.in(Easing.quad) });
    switch (motion) {
      case "pop":
        s.value = 0.86;
        s.value = withSpring(1, { damping: 9, stiffness: 180 });
        break;
      case "settle":
        s.value = 0.94;
        y.value = 10;
        s.value = withSpring(1, { damping: 16, stiffness: 160 });
        y.value = withSpring(0, { damping: 16, stiffness: 160 });
        break;
      case "thud":
        y.value = -14;
        y.value = withSequence(fall(0, 160), quick(-3, 90), fall(0, 90));
        break;
      case "hop":
        y.value = -46;
        y.value = withSequence(fall(0, 260), quick(-26, 200), fall(0, 200), quick(-9, 130), fall(0, 130));
        break;
      case "jolt":
        y.value = withSequence(fall(16, 70), withSpring(0, { damping: 7, stiffness: 320 }));
        x.value = withDelay(40, withSequence(quick(-7, 50), quick(6, 60), quick(-4, 60), quick(2, 60), quick(0, 60)));
        break;
      case "shake":
        y.value = withSequence(fall(22, 80), withSpring(0, { damping: 8, stiffness: 260 }));
        x.value = withSequence(quick(-16, 45), quick(15, 55), quick(-13, 55), quick(11, 55), quick(-8, 55), quick(6, 55), quick(-3, 55), quick(0, 55));
        break;
    }
  }, [motion, reduced, x, y, s]);
  return useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: s.value }] }));
}

const styles = StyleSheet.create({
  halo: {
    position: "absolute",
    left: "50%",
    top: "50%",
    borderRadius: 9999,
  },
  glint: {
    position: "absolute",
    left: 0,
    top: 0,
    borderRadius: 1.5,
  },
});
