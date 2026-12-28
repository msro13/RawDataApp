// A card with two faces, turned over in depth on a spring: the front turns
// away as the back comes round. Each face shows only on its own half of
// the turn (the backface rule is not kept by every platform's views). With
// Reduce Motion on, the faces cross-fade.
import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

const TURN = { damping: 17, stiffness: 140, mass: 1 };

export default function FlipCard({
  flipped,
  front,
  back,
}: {
  flipped: boolean;
  front: React.ReactNode;
  back: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const turn = useSharedValue(flipped ? 1 : 0);
  useEffect(() => {
    turn.set(reduce ? withTiming(flipped ? 1 : 0, { duration: 200 }) : withSpring(flipped ? 1 : 0, TURN));
  }, [flipped, reduce, turn]);

  const frontStyle = useAnimatedStyle(() => {
    const t = turn.get();
    return {
      opacity: reduce ? 1 - t : t < 0.5 ? 1 : 0,
      transform: [{ perspective: 1400 }, { rotateY: `${reduce ? 0 : t * 180}deg` }, { scale: reduce ? 1 : interpolate(t, [0, 0.5, 1], [1, 0.94, 1]) }],
    };
  });
  const backStyle = useAnimatedStyle(() => {
    const t = turn.get();
    return {
      opacity: reduce ? t : t >= 0.5 ? 1 : 0,
      transform: [
        { perspective: 1400 },
        { rotateY: `${reduce ? 0 : t * 180 - 180}deg` },
        { scale: reduce ? 1 : interpolate(t, [0, 0.5, 1], [1, 0.94, 1]) },
      ],
    };
  });

  return (
    <View style={styles.fill}>
      <Animated.View style={[styles.face, frontStyle]} pointerEvents={flipped ? "none" : "auto"}
        aria-hidden={flipped} importantForAccessibility={flipped ? "no-hide-descendants" : "auto"}>
        {front}
      </Animated.View>
      <Animated.View style={[styles.face, backStyle]} pointerEvents={flipped ? "auto" : "none"}
        aria-hidden={!flipped} importantForAccessibility={flipped ? "auto" : "no-hide-descendants"}>
        {back}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  face: {
    ...StyleSheet.absoluteFill,
    backfaceVisibility: "hidden",
  },
});
