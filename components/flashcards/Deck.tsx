// A deck of cards: the current one on top, the next ones stacked behind it,
// each a little lower and smaller and in shade; a swipe left throws the top
// card off to the left with a tilt and brings the next forward, a swipe
// right brings the last one back. One position drives it all (`pos`, the
// card on top as a number, fractional while it moves), so a drag, a fling
// and a button's step all move the same stack. Taps reach the card: the
// pan starts only past a short horizontal move, and a vertical one is left
// to the card's own scroll. The cards are black and white by turns (face.ts).
import React, { useCallback, useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { lookStyles, useColorScheme } from "@/components/ui/scheme";

import { FaceContext, faceOf } from "./face";
import { CARD } from "./look";

const SPRING = { damping: 22, stiffness: 190, mass: 0.9 };
// The cards drawn around the top one: one gone, three behind.
const BEFORE = 1;
const AFTER = 3;

export default function Deck({
  count,
  index,
  onIndex,
  width,
  height,
  renderCard,
}: {
  count: number;
  index: number;
  onIndex: (i: number) => void;
  width: number;
  height: number;
  renderCard: (i: number, top: boolean) => React.ReactNode;
}) {
  const styles = useStyles();
  const scheme = useColorScheme();
  const reduce = useReducedMotion();
  const pos = useSharedValue(index);
  const start = useSharedValue(index);
  const w = useSharedValue(width);
  const last = count - 1;

  useEffect(() => {
    w.set(width);
  }, [w, width]);

  // A step from outside (the buttons, the dots): the stack follows.
  useEffect(() => {
    if (Math.abs(pos.get() - index) < 0.01) return;
    pos.set(reduce ? withTiming(index, { duration: 180 }) : withSpring(index, SPRING));
  }, [index, pos, reduce]);

  const settle = useCallback((i: number) => onIndex(i), [onIndex]);

  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-16, 16],
    onBegin: () => {
      "worklet";
      start.set(pos.get());
    },
    onUpdate: (e: { translationX: number }) => {
      "worklet";
      let p = start.get() - e.translationX / Math.max(1, w.get());
      // Past either end, a third of the drag: it gives, and comes back.
      if (p < 0) p = p / 3;
      if (p > last) p = last + (p - last) / 3;
      pos.set(p);
    },
    onDeactivate: (e: { velocityX: number }) => {
      "worklet";
      const ww = Math.max(1, w.get());
      // Where the fling would carry it, one card at most.
      const projected = pos.get() - (e.velocityX / ww) * 0.18;
      const from = Math.round(start.get());
      let t = Math.round(projected);
      t = Math.min(from + 1, Math.max(from - 1, t));
      t = Math.min(last, Math.max(0, t));
      pos.set(withSpring(t, { ...SPRING, velocity: -e.velocityX / ww }));
      if (t !== from) scheduleOnRN(settle, t);
    },
  });

  const lo = Math.max(0, index - BEFORE - 1);
  const hi = Math.min(last, index + AFTER + 1);
  const shown: number[] = [];
  for (let i = hi; i >= lo; i--) shown.push(i); // the last drawn first: under

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.deck, { width, height }]} accessibilityRole="adjustable">
        {shown.map((i) => (
          <DeckCard key={i} i={i} pos={pos} width={width} height={height} top={i === index}>
            <FaceContext.Provider value={faceOf(i, scheme)}>{renderCard(i, i === index)}</FaceContext.Provider>
          </DeckCard>
        ))}
      </View>
    </GestureDetector>
  );
}

function DeckCard({
  i,
  pos,
  width,
  height,
  top,
  children,
}: {
  i: number;
  pos: SharedValue<number>;
  width: number;
  height: number;
  top: boolean;
  children: React.ReactNode;
}) {
  const styles = useStyles();
  const style = useAnimatedStyle(() => {
    const d = i - pos.get();
    if (d < 0) {
      // Thrown off to the left, turning as it goes.
      return {
        opacity: interpolate(d, [-1, -0.6, 0], [0, 1, 1], Extrapolation.CLAMP),
        zIndex: 200,
        transform: [{ translateX: d * width * 1.1 }, { translateY: -d * 18 }, { rotate: `${d * 11}deg` }, { scale: 1 }],
      };
    }
    // In the stack: each one behind lower, smaller and fainter.
    const k = Math.min(d, AFTER);
    return {
      opacity: interpolate(d, [0, AFTER - 0.6, AFTER], [1, 1, 0], Extrapolation.CLAMP),
      zIndex: 100 - Math.round(d * 10),
      transform: [{ translateX: 0 }, { translateY: k * CARD.stackDropY }, { rotate: "0deg" }, { scale: 1 - k * CARD.stackScale }],
    };
  });
  // The shade over the cards behind.
  const shade = useAnimatedStyle(() => ({
    opacity: interpolate(i - pos.get(), [0, 1, 2], [0, 0.32, 0.5], Extrapolation.CLAMP),
  }));
  return (
    <Animated.View
      style={[styles.card, { width, height }, style]}
      pointerEvents={top ? "box-none" : "none"}
      accessibilityElementsHidden={!top}
      importantForAccessibility={top ? "auto" : "no-hide-descendants"}
    >
      {children}
      <Animated.View pointerEvents="none" style={[styles.shade, shade]} />
    </Animated.View>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  deck: {
    alignSelf: "center",
  },
  card: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  shade: {
    ...StyleSheet.absoluteFill,
    borderRadius: CARD.radius,
    borderCurve: "continuous",
    backgroundColor: INK.bg,
  },
}));
