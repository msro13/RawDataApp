// Confetti over a card (13 Dec 2026, the plan's "Fun and progression" row):
// a fixed set of pieces (confetti.ts), each flying and turning once on the
// UI thread (Reanimated), nothing made as they fly. A rain from the top
// (a Smooth landing's new best), or a burst out from behind the figure
// (a Butter, 15 Dec 2026: flightgame/landing/celebration.ts). Not drawn
// with Reduce Motion on.
import React, { useEffect, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { useColorScheme } from "@/components/ui/scheme";

import { BURST_S, burstAt, burstPieces, confettiPieces, type BurstPiece, type Piece } from "./confetti";

const FALL_MS = 2400;

function Bit({ piece, width, height }: { piece: Piece; width: number; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(piece.delay * 1000, withTiming(1, { duration: FALL_MS, easing: Easing.out(Easing.quad) }));
  }, [t, piece.delay]);
  const style = useAnimatedStyle(() => {
    const p = t.value;
    return {
      opacity: p === 0 ? 0 : 1 - p * p,
      transform: [
        { translateX: piece.x * width + Math.sin(p * 6.3) * piece.sway },
        { translateY: -20 + p * piece.fall * height },
        { rotate: `${p * piece.turns * 360}deg` },
      ],
    };
  });
  return <Animated.View style={[styles.bit, { width: piece.w, height: piece.h, backgroundColor: piece.color }, style]} />;
}

function BurstBit({ piece, x0, y0, height }: { piece: BurstPiece; x0: number; y0: number; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(piece.delay * 1000, withTiming(BURST_S, { duration: BURST_S * 1000, easing: Easing.linear }));
  }, [t, piece.delay]);
  const style = useAnimatedStyle(() => {
    const s = t.value;
    const at = burstAt(piece, s);
    const fade = s / BURST_S;
    return {
      opacity: s === 0 ? 0 : 1 - fade * fade * fade,
      transform: [
        { translateX: x0 + at.x * height + Math.sin(s * 5) * piece.sway },
        { translateY: y0 + at.y * height },
        { rotate: `${(s / BURST_S) * piece.turns * 360}deg` },
      ],
    };
  });
  return <Animated.View style={[styles.bit, { width: piece.w, height: piece.h, backgroundColor: piece.color }, style]} />;
}

export default function Confetti({
  width,
  height,
  count = 30,
  burst,
}: {
  width: number;
  height: number;
  count?: number;
  // A burst from this point of the card (px), in place of the rain.
  burst?: { x: number; y: number };
}) {
  const reduced = useReducedMotion();
  const scheme = useColorScheme();
  const pieces = useMemo(() => confettiPieces(count, scheme), [count, scheme]);
  const bursting = useMemo(() => burstPieces(count, scheme), [count, scheme]);
  if (reduced || width <= 0) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {burst
        ? bursting.map((p, k) => <BurstBit key={k} piece={p} x0={burst.x} y0={burst.y} height={height} />)
        : pieces.map((p, k) => <Bit key={k} piece={p} width={width} height={height} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  bit: {
    position: "absolute",
    left: 0,
    top: 0,
    borderRadius: 2,
  },
});
