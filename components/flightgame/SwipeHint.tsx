// A first-time hint over the display: a swipe across it turns to the other
// page (the ND from the PFD, and back). A pill at the foot of the display
// with the way to swipe as chevrons drifting that way; it takes no touches,
// so the swipe goes to the display under it. Shown and hidden by the game
// screen (hints.ts keeps what was seen).
import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import type { DisplayPage } from "@/components/flightgame/PageDots";
import { COLORS, RADIUS, SPACING, UI } from "@/components/flightgame/theme";

const DRIFT = 9; // how far the chevrons drift, pt
const PERIOD_MS = 1100;
const CHEVRON = 8;

// Two chevrons pointing left (the ND) or right (the PFD), from plain views.
function Chevrons({ left }: { left: boolean }) {
  const one = (
    <View
      style={[
        styles.chevron,
        left ? styles.chevronLeft : styles.chevronRight,
        { transform: [{ rotate: "45deg" }] },
      ]}
    />
  );
  return (
    <View style={styles.chevrons}>
      {one}
      {one}
    </View>
  );
}

export default function SwipeHint({ to, bottom }: { to: DisplayPage; bottom: number }) {
  const left = to === "ND"; // the ND comes in from the right: swipe left
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration: PERIOD_MS, easing: Easing.out(Easing.cubic) }), -1, false));
  }, [t]);
  const sign = left ? -1 : 1;
  const drift = useAnimatedStyle(() => {
    const v = t.get();
    return { transform: [{ translateX: sign * DRIFT * v }], opacity: 1 - 0.8 * v };
  });
  return (
    <Animated.View
      pointerEvents="none"
      entering={FadeIn.duration(250)}
      exiting={FadeOut.duration(250)}
      style={[styles.wrap, { bottom }]}
      accessibilityRole="text"
    >
      <View style={styles.pill}>
        {left && (
          <Animated.View style={drift}>
            <Chevrons left />
          </Animated.View>
        )}
        <Text style={styles.text}>{left ? "Swipe left for the navigation display" : "Swipe right for the PFD"}</Text>
        {!left && (
          <Animated.View style={drift}>
            <Chevrons left={false} />
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 1,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: UI.glassEdge,
    backgroundColor: UI.hint,
  },
  text: {
    color: UI.text,
    fontSize: 13,
    fontWeight: "600",
  },
  chevrons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 1,
    paddingHorizontal: 3,
  },
  chevron: {
    width: CHEVRON,
    height: CHEVRON,
    borderColor: COLORS.cyan,
  },
  chevronLeft: {
    borderLeftWidth: 2,
    borderBottomWidth: 2,
  },
  chevronRight: {
    borderRightWidth: 2,
    borderTopWidth: 2,
  },
});
