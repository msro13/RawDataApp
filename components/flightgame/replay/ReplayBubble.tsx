// The bubble on a debrief that opens the landing's replay (ReplayOverlay).
import React from "react";
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { INK } from "@/components/flightgame/theme";

export default function ReplayBubble({ onPress, style }: { onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Replay the landing"
      hitSlop={8}
      style={({ pressed }) => [styles.bubble, pressed && styles.bubblePressed, style]}>
      <MaterialIcons name="play-arrow" size={20} color={INK.text} />
      <Text style={styles.bubbleText}>Replay</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 38,
    paddingLeft: 10,
    paddingRight: 15,
    borderRadius: 19,
    backgroundColor: INK.raised,
  },
  bubblePressed: {
    backgroundColor: INK.raisedPressed,
  },
  bubbleText: {
    color: INK.text,
    fontSize: 16,
    fontWeight: "600",
  },
});
