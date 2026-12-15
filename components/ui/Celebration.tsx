// Confetti over a card for a new best (13 Dec 2026, the plan's "Fun and
// progression" row): a fixed set of pieces (confetti.ts), each falling and
// turning once on the UI thread (Reanimated), nothing made as they fall.
// Not drawn with Reduce Motion on.
import React, { useEffect, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { confettiPieces, type Piece } from "./confetti";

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

export default function Confetti({ width, height, count = 30 }: { width: number; height: number; count?: number }) {
  const reduced = useReducedMotion();
  const pieces = useMemo(() => confettiPieces(count), [count]);
  if (reduced || width <= 0) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, k) => (
        <Bit key={k} piece={p} width={width} height={height} />
      ))}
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
