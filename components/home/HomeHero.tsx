// Home's head (29 Dec 2026, the user: "menus Apple would use for its
// software", from their screenshot of Apple Games' Home): the pilot's
// aircraft against a sky in the icon's two halves, running up under the
// status bar, and on it the Challenge in the user's own words of 26 Dec
// (CHALLENGE_BRIEFING in today.ts) with its one button. It came first on a
// card of its own from 28 Nov 2026 (the user: the game that brings pilots
// in, the easiest thing to tap), and still does.
// `scrollY`: the page's; the aircraft follows it a little slower, and is not
// drawn once out of sight.
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedReaction, useAnimatedStyle, useReducedMotion, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { SPACING } from "@/components/flightgame/theme";
import { PillButton } from "@/components/ui/Buttons";
import { gradient } from "@/components/ui/gradient";
import { lookStyles, useLook } from "@/components/ui/scheme";

import AircraftSelector, { Dots } from "./AircraftSelector";
import { heroHeight } from "./columns";
import { CHALLENGE_BRIEFING, FIRST_LANDING } from "./today";

const TITLE_LINE = 56; // the page's title and avatar, over the sky

export default function HomeHero({ scrollY, window, fresh, onFly }: {
  scrollY: SharedValue<number>;
  window: { width: number; height: number };
  fresh: boolean; // no Challenge flown yet
  onFly: () => void;
}) {
  const { SKY } = useLook();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const height = heroHeight(window.width, window.height, insets.top);
  const [covered, setCovered] = useState(false);
  useAnimatedReaction(
    () => scrollY.get() > height * 0.62,
    (now, before) => {
      if (now !== before && before !== null) scheduleOnRN(setCovered, now);
    },
    [height]
  );
  const drift = useAnimatedStyle(() => ({ transform: [{ translateY: still ? 0 : Math.max(-40, scrollY.get()) * 0.28 }] }));
  return (
    <View style={[styles.hero, { height, paddingTop: insets.top + TITLE_LINE }]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, gradient(SKY.ground)]} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, gradient(SKY.glow)]} />
      <Animated.View style={[styles.aircraft, drift]}>
        <AircraftSelector covered={covered} />
      </Animated.View>
      <View style={styles.words}>
        <Text style={styles.kicker}>THE CHALLENGE</Text>
        <Text style={styles.title} accessibilityRole="header">{CHALLENGE_BRIEFING.approach}</Text>
        <Text style={styles.line}>{CHALLENGE_BRIEFING.checklist}</Text>
        <Text style={styles.line}>{CHALLENGE_BRIEFING.clearance}</Text>
        {fresh ? <Text style={styles.first}>{FIRST_LANDING}</Text> : null}
        <PillButton title="Fly Now!" accessibilityLabel="Fly the Challenge now" fill={SKY.button} tint={SKY.onButton} onPress={onFly} style={styles.fly} />
        <Dots />
      </View>
    </View>
  );
}

const useStyles = lookStyles(({ SKY }) => StyleSheet.create({
  hero: {
    overflow: "hidden",
  },
  aircraft: {
    flex: 1,
    minHeight: 0,
  },
  words: {
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.lg,
  },
  kicker: {
    color: SKY.words,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  title: {
    color: SKY.text,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: "700",
    letterSpacing: -0.4,
    textAlign: "center",
  },
  line: {
    color: SKY.words,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "500",
    textAlign: "center",
  },
  first: {
    color: SKY.text,
    fontSize: 15,
    lineHeight: 20,
    marginTop: SPACING.sm,
    textAlign: "center",
  },
  fly: {
    marginTop: SPACING.lg,
    marginBottom: SPACING.lg,
    minWidth: 212,
  },
}));
