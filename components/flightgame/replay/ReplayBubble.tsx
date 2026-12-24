// The bubble on a debrief that opens the landing's replay (ReplayOverlay).
import React from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { SPACING } from "@/components/flightgame/theme";
import { PillButton } from "@/components/ui/Ink";

export default function ReplayBubble({ onPress, style }: { onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return <PillButton small dark icon="play-arrow" text="callout" title="Replay" accessibilityLabel="Replay the landing" onPress={onPress} style={[styles.bubble, style]} />;
}

const styles = StyleSheet.create({
  bubble: {
    height: 38,
    paddingHorizontal: SPACING.md,
  },
});
