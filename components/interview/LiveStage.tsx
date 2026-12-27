// The live interview's middle: the fleet manager across the table, with
// whose turn it is in a word and a ring: white and breathing as they speak,
// the app's blue moving with the pilot's voice as it listens. The question
// is not written out, as at a real panel, unless the voice could not say it.
// React Native's Animated: the breathing on the native driver, the voice's
// level set about ten times a second.
import React, { useEffect, useState } from "react";
import { Animated, Easing, ScrollView, StyleSheet, Text, View, type ViewStyle } from "react-native";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";

import { InterviewerAvatar } from "./ChatBits";
import { INTERVIEWER } from "./interview";
import type { LiveState } from "./live";

const RING = 220;
// Smaller over the question's words, where they are shown.
const RING_SMALL = 120;
const AVATAR_OF_RING = 0.6;

function signOf({ phase, entry, problem }: LiveState): string {
  switch (phase) {
    case "thinking":
      return entry.turns.length === 0 ? "Joining the room" : "One moment";
    case "speaking":
      return "Speaking";
    case "listening":
      return "Listening to you";
    case "paused":
      return "Paused. The question will be asked again.";
    case "failed":
      return problem?.message ?? "";
    case "judging":
    case "over":
      return "The panel is deliberating";
  }
}

export default function LiveStage({ state, level }: { state: LiveState; level: Animated.Value }) {
  const styles = useStyles();
  const speaking = state.phase === "speaking";
  const listening = state.phase === "listening";
  const size = state.shown ? RING_SMALL : RING;
  const ring = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={styles.stage}>
      <View style={[styles.rings, ring]}>
        {speaking ? <Breathing ring={ring} /> : null}
        {listening ? (
          <Animated.View
            style={[
              styles.pilots,
              ring,
              { transform: [{ scale: level.interpolate({ inputRange: [0, 1], outputRange: [AVATAR_OF_RING + 0.08, 1], extrapolate: "clamp" }) }] },
            ]}
          />
        ) : null}
        <InterviewerAvatar size={size * AVATAR_OF_RING} />
      </View>
      <Text style={styles.name} accessibilityRole="header">
        {INTERVIEWER.name}
      </Text>
      <Text style={[styles.sign, listening && styles.signOn]}>{signOf(state)}</Text>
      {state.shown ? (
        <ScrollView style={styles.shown} contentContainerStyle={styles.shownContent}>
          <Text style={styles.shownText}>{state.shown}</Text>
        </ScrollView>
      ) : null}
    </View>
  );
}

function Breathing({ ring }: { ring: ViewStyle }) {
  const styles = useStyles();
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const half = (toValue: number) => Animated.timing(t, { toValue, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([half(1), half(0)]));
    loop.start();
    return () => loop.stop();
  }, [t]);
  return <Animated.View style={[styles.theirs, ring, { transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.72, 0.9] }) }] }]} />;
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  stage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },
  rings: {
    alignItems: "center",
    justifyContent: "center",
  },
  theirs: {
    position: "absolute",
    backgroundColor: INK.raisedPressed,
  },
  pilots: {
    position: "absolute",
    backgroundColor: INK.voice,
  },
  name: {
    color: INK.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  sign: {
    color: INK.text2,
    fontSize: 17,
    lineHeight: 23,
    textAlign: "center",
  },
  signOn: {
    color: INK.text,
  },
  shown: {
    flexGrow: 0,
    flexShrink: 1,
    alignSelf: "stretch",
    marginVertical: SPACING.md,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: INK.card,
  },
  shownContent: {
    padding: SPACING.xl - 4,
  },
  shownText: {
    color: INK.text,
    fontSize: 19,
    lineHeight: 26,
  },
}));
