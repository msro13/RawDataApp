// The Challenge while Home's sheet is low (28 Nov 2026, the user: the
// space under the greeting stood empty over the tab bar; the Challenge in
// the approach's place the same day, as the card it stands for comes
// first): the Challenge card's in one line, in its colours, with its Fly
// button, so the Challenge is flown without raising the sheet.
// DetentSheet shows it in the body's place as the body fades.
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { HOME, HOME_CARD, SPACING } from "@/components/flightgame/theme";
import { challengeLine, type Figure } from "@/components/ranking/ranking";
import { gradientOf } from "@/components/tester/Cards";

const LOOK = HOME_CARD.challenge;

export default function ChallengePeek({ figures, onFly }: { figures: [Figure, Figure]; onFly: () => void }) {
  const line = challengeLine(figures);
  return (
    <View style={[styles.row, gradientOf(LOOK)]}>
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
        <MaterialIcons name="flight-land" size={18} color={HOME.onAccent} />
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
    paddingLeft: SPACING.lg,
    paddingRight: SPACING.sm + 2,
    borderRadius: 20,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  words: {
    flex: 1,
    gap: 1,
  },
  title: {
    color: LOOK.text,
    fontSize: 16,
    fontWeight: "700",
  },
  line: {
    color: LOOK.text2,
    fontSize: 13,
  },
  fly: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: SPACING.md + 4,
    borderRadius: 20,
    backgroundColor: HOME_CARD.buttonFilled,
  },
  flyPressed: {
    backgroundColor: HOME_CARD.buttonFilledPressed,
  },
  flyText: {
    color: HOME.onAccent,
    fontSize: 15,
    fontWeight: "700",
  },
});
