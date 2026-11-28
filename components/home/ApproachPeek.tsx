// The next approach while Home's sheet is low (28 Nov 2026, the user: the
// space under the greeting stood empty over the tab bar): the approach
// card's in one line, in its colours, with its Fly button, so the approach
// is flown without raising the sheet. DetentSheet shows it in the body's
// place as the body fades.
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { DEFAULT_CHOICES, type SetupChoices } from "@/components/flightgame/setup/choices";
import { whereShort } from "@/components/flightgame/setup/describe";
import { ceilingName } from "@/components/flightgame/setup/weather";
import { HOME, HOME_CARD, SPACING } from "@/components/flightgame/theme";
import { gradientOf } from "@/components/tester/Cards";
import { windText } from "@/sim/world/wind";

export const PEEK_H = 60;

export default function ApproachPeek({ saved, onFly }: { saved: SetupChoices | null; onFly: () => void }) {
  const c = saved ?? DEFAULT_CHOICES;
  const where = whereShort(c);
  const wind = c.wind.speedKt > 0 ? `Wind ${windText(c.wind)}` : "Calm";
  const weather = `${wind} · ${ceilingName(c.ceilingFt)}`;
  const label = saved ? "Fly it again" : "Fly now";
  return (
    <View style={[styles.row, gradientOf(HOME_CARD.approach)]}>
      <View style={styles.words} accessible accessibilityLabel={`${saved ? "Last approach" : "Approach"}: ${where}. ${weather}`}>
        <Text style={styles.where} numberOfLines={1}>
          {where}
        </Text>
        <Text style={styles.weather} numberOfLines={1}>
          {weather}
        </Text>
      </View>
      <Pressable
        onPress={onFly}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [styles.fly, pressed && styles.flyPressed]}
      >
        <MaterialIcons name={saved ? "flight-land" : "flight-takeoff"} size={18} color={HOME.onAccent} />
        <Text style={styles.flyText} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: PEEK_H,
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
  where: {
    color: HOME_CARD.approach.text,
    fontSize: 16,
    fontWeight: "700",
  },
  weather: {
    color: HOME_CARD.approach.text2,
    fontSize: 13,
  },
  fly: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: SPACING.md + 2,
    borderRadius: 20,
    backgroundColor: HOME.accent,
  },
  flyPressed: {
    backgroundColor: HOME.accentPressed,
  },
  flyText: {
    color: HOME.onAccent,
    fontSize: 15,
    fontWeight: "700",
  },
});
