// The Challenge while Home's sheet is low (28 Nov 2026, the user: the
// space under the greeting stood empty over the tab bar; the Challenge in
// the approach's place the same day, as the card it stands for comes
// first): the Challenge card's in one line, with its Fly
// button, so the Challenge is flown without raising the sheet.
// DetentSheet shows it in the body's place as the body fades.
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { INK, LIGHT, SPACING } from "@/components/flightgame/theme";
import { challengeLine, type Figure } from "@/components/ranking/ranking";
import { gradient } from "@/components/ui/gradient";

export default function ChallengePeek({ figures, onFly }: { figures: [Figure, Figure]; onFly: () => void }) {
  const line = challengeLine(figures);
  return (
    <View style={[styles.row, gradient(LIGHT.sunset)]}>
      <View style={styles.words} accessible accessibilityLabel={`The Challenge: ${line}`}>
        <Text style={styles.title} numberOfLines={1}>
          The Challenge
        </Text>
        <Text style={styles.line} numberOfLines={1}>
          {line}
        </Text>
      </View>
      <Pressable
        onPress={onFly}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Fly the Challenge"
        style={({ pressed }) => [styles.fly, pressed && styles.flyPressed]}
      >
        <Text style={styles.flyText} numberOfLines={1}>
          Fly
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    paddingLeft: SPACING.xl,
    paddingRight: SPACING.sm + 2,
    borderRadius: 30,
    backgroundColor: INK.card,
  },
  words: {
    flex: 1,
    gap: 1,
  },
  title: {
    color: INK.text,
    fontSize: 16,
    fontWeight: "700",
  },
  line: {
    color: INK.text2,
    fontSize: 13,
  },
  fly: {
    alignItems: "center",
    justifyContent: "center",
    height: 40,
    paddingHorizontal: SPACING.xl,
    borderRadius: 20,
    backgroundColor: INK.button,
  },
  flyPressed: {
    backgroundColor: INK.buttonPressed,
  },
  flyText: {
    color: INK.onButton,
    fontSize: 16,
    fontWeight: "600",
  },
});
