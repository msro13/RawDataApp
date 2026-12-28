// Task Sharing's front: Practice, Quiz and Progress, then the flight phases
// of the user's procedures (stores.ts), each with its item count, the role
// labels, a mark when it differs from the Airbus default, and the best
// practice result so far. Deleted phases are listed to be restored, and
// everything can go back to the default. The iOS twin is
// PhaseListScreen.ios.tsx.
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useColorScheme } from "@/components/ui/scheme";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { getPhaseStats } from "@/data/tasksharing";

import { confirmAction } from "./confirm";
import { summarize } from "./history";
import { changeCount, EMPTY_OVERRIDES, isDefault, PRACTICE_NOTE, withPhaseRestored } from "./procedures";
import { useHistory, useProcedures } from "./stores";
import { HOME, INK } from "@/components/flightgame/theme";
import { Card } from "@/components/tester/Cards";
import { Dot } from "@/components/ui/Ink";

export default function PhaseListScreen() {
  const router = useRouter();
  const theme = useColorScheme() === "dark" ? "dark" : "light";
  const colors = theme === "dark" ? darkColors : lightColors;
  const { phases, deleted, overrides, update } = useProcedures();
  const runs = useHistory();

  const resetAll = () =>
    confirmAction("Reset all procedures?", "Every role change, deleted action, added action and deleted phase goes back to the Airbus default.", "Reset all", () =>
      update(EMPTY_OVERRIDES)
    );

  const tile = (
    icon: keyof typeof MaterialIcons.glyphMap,
    title: string,
    sub: string,
    pathname: "/tasksharing/practice" | "/tasksharing/quiz" | "/tasksharing/progress"
  ) => (
    <Pressable
      onPress={() => router.push({ pathname })}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.tile, { backgroundColor: pressed ? colors.pressed : colors.card }]}
    >
      <View style={[styles.number, { backgroundColor: colors.iconBg }]}>
        <MaterialIcons name={icon} size={20} color={HOME.sky} />
      </View>
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileSub}>{sub}</Text>
    </Pressable>
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.bg }]} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <View style={styles.modes}>
        {tile("touch-app", "Practice", "Tap to reveal", "/tasksharing/practice")}
        {tile("quiz", "Quiz", "Test yourself", "/tasksharing/quiz")}
        {tile("insights", "Progress", "Your results", "/tasksharing/progress")}
      </View>

      <Text style={[styles.meta, { color: colors.secondaryText, marginTop: 16 }]}>
        {PRACTICE_NOTE}
      </Text>
      <Text style={styles.sectionHeader}>Flight phases</Text>

      <Card>
        {phases.map((phase, index) => {
          const stats = getPhaseStats(phase);
          const roleLabel = phase.sections[0]?.roleLabeling === "CM1_CM2" ? "CM1 / CM2" : "PF / PM";
          const edited = changeCount(overrides, phase) > 0;
          const best = summarize(runs, "practice", phase.id)?.bestPct;
          return (
            <Pressable
              key={phase.id}
              style={({ pressed }) => [
                styles.row,
                index > 0 && [styles.separator, { borderTopColor: colors.separator }],
                pressed && { backgroundColor: colors.pressed },
              ]}
              onPress={() => router.push({ pathname: "/tasksharing/browse", params: { phaseId: phase.id } })}
              accessibilityRole="button"
            >
              <View style={[styles.number, { backgroundColor: colors.iconBg }]}>
                <Text style={[styles.numberText, { color: colors.text }]}>{index + 1}</Text>
              </View>
              <View style={styles.info}>
                <Text style={[styles.name, { color: colors.text }]}>{phase.name}</Text>
                <Text style={[styles.meta, { color: colors.secondaryText }]}>
                  {stats.total} items · {roleLabel}
                  {edited ? " · edited" : ""}
                </Text>
              </View>
              {best !== undefined && (
                <View style={styles.best}>
                  <Dot color={best >= 90 ? colors.good : best >= 70 ? colors.fair : colors.poor} size={8} />
                  <Text style={[styles.bestText, { color: colors.text }]}>{best}%</Text>
                </View>
              )}
              <MaterialIcons name="chevron-right" size={24} color={HOME.text3} />
            </Pressable>
          );
        })}
      </Card>

      {deleted.length > 0 && (
        <>
          <Text style={styles.sectionHeader}>Deleted phases</Text>
          <Card>
            {deleted.map((phase, index) => (
              <View key={phase.id} style={[styles.row, index > 0 && [styles.separator, { borderTopColor: colors.separator }]]}>
                <View style={styles.info}>
                  <Text style={[styles.name, styles.struck, { color: colors.secondaryText }]}>{phase.name}</Text>
                </View>
                <Pressable
                  onPress={() => update(withPhaseRestored(overrides, phase.id))}
                  accessibilityRole="button"
                  hitSlop={8}
                  style={({ pressed }) => [styles.restore, { backgroundColor: pressed ? INK.raisedPressed : colors.iconBg }]}
                >
                  <MaterialIcons name="undo" size={18} color={colors.text} />
                  <Text style={[styles.restoreText, { color: colors.text }]}>Restore</Text>
                </Pressable>
              </View>
            ))}
          </Card>
        </>
      )}

      {!isDefault(overrides) && (
        <Pressable onPress={resetAll} accessibilityRole="button" style={styles.resetAll}>
          <Text style={[styles.resetAllText, { color: colors.secondaryText }]}>Reset all procedures to the Airbus default</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const lightColors = {
  bg: "#f2f2f7",
  card: "#ffffff",
  text: "#000000",
  secondaryText: "#8e8e93",
  separator: "#c6c6c8",
  pressed: "#e5e5ea",
  iconBg: "#e8e8ed",
  good: "#34C759",
  fair: "#FF9500",
  poor: "#FF3B30",
};

const darkColors: typeof lightColors = {
  bg: HOME.backdrop,
  card: HOME.card,
  text: HOME.text,
  secondaryText: HOME.text2,
  separator: HOME.edge,
  pressed: HOME.cardPressed,
  iconBg: HOME.field,
  good: HOME.green,
  fair: HOME.orange,
  poor: HOME.red,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionHeader: {
    color: HOME.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    paddingHorizontal: 4,
    paddingTop: 28,
    paddingBottom: 12,
  },
  struck: {
    textDecorationLine: "line-through",
  },
  best: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  bestText: {
    fontSize: 17,
    fontVariant: ["tabular-nums"],
  },
  restore: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  restoreText: {
    fontSize: 16,
    fontWeight: "500",
  },
  resetAll: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    marginTop: 20,
  },
  resetAllText: {
    fontSize: 17,
  },
  content: {
    width: "100%",
    maxWidth: 860,
    alignSelf: "center",
    paddingHorizontal: INK.margin,
    paddingTop: 12,
    paddingBottom: 40,
  },
  modes: {
    flexDirection: "row",
    gap: 10,
  },
  tile: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    paddingVertical: 12,
    paddingLeft: 16,
    paddingRight: 12,
  },
  info: {
    flex: 1,
  },
  separator: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  number: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  numberText: {
    fontSize: 16,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  name: {
    fontSize: 17,
    fontWeight: "500",
  },
  meta: {
    fontSize: 15,
    lineHeight: 20,
    marginTop: 2,
  },
  tileTitle: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
    marginTop: 10,
  },
  tileSub: {
    color: HOME.text2,
    fontSize: 13,
    textAlign: "center",
  },
});
