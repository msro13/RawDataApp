// Task Sharing's front: Practice, Quiz and Progress, then the flight phases
// of the user's procedures (stores.ts), each with its item count, the role
// labels, a mark when it differs from the Airbus default, and the best
// practice result so far. Deleted phases are listed to be restored, and
// everything can go back to the default. The iOS twin is
// PhaseListScreen.ios.tsx.
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColorScheme } from "@/components/ui/scheme";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { getPhaseStats } from "@/data/tasksharing";

import { confirmAction } from "./confirm";
import { summarize } from "./history";
import { changeCount, EMPTY_OVERRIDES, isDefault, withPhaseRestored } from "./procedures";
import { useHistory, useProcedures } from "./stores";
import { alpha, HOME } from "@/components/flightgame/theme";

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

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.bg }]} contentInsetAdjustmentBehavior="automatic">
      <View style={styles.modeSelector}>
        <TouchableOpacity
          style={[styles.modeButton, { backgroundColor: colors.accent }]}
          onPress={() => router.push({ pathname: "/tasksharing/practice" })}
        >
          <MaterialIcons name="touch-app" size={22} color={HOME.onAccent} />
          <Text style={[styles.modeButtonText, { color: HOME.onAccent }]}>Practice</Text>
          <Text style={[styles.modeButtonSub, { color: alpha(HOME.onAccent, 0.7) }]}>Tap to reveal</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.modeButton, { backgroundColor: colors.quiz }]} onPress={() => router.push({ pathname: "/tasksharing/quiz" })}>
          <MaterialIcons name="quiz" size={22} color={HOME.onAccent} />
          <Text style={[styles.modeButtonText, { color: HOME.onAccent }]}>Quiz</Text>
          <Text style={[styles.modeButtonSub, { color: alpha(HOME.onAccent, 0.7) }]}>Test yourself</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeButton, { backgroundColor: colors.progress }]}
          onPress={() => router.push({ pathname: "/tasksharing/progress" })}
        >
          <MaterialIcons name="insights" size={22} color={HOME.onAccent} />
          <Text style={[styles.modeButtonText, { color: HOME.onAccent }]}>Progress</Text>
          <Text style={[styles.modeButtonSub, { color: alpha(HOME.onAccent, 0.7) }]}>Your results</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>FLIGHT PHASES</Text>

      {phases.map((phase, index) => {
        const stats = getPhaseStats(phase);
        const roleLabel = phase.sections[0]?.roleLabeling === "CM1_CM2" ? "CM1 / CM2" : "PF / PM";
        const edited = changeCount(overrides, phase) > 0;
        const best = summarize(runs, "practice", phase.id)?.bestPct;
        return (
          <TouchableOpacity
            key={phase.id}
            style={[
              styles.phaseRow,
              {
                backgroundColor: colors.card,
                borderBottomColor: colors.separator,
                borderBottomWidth: index < phases.length - 1 ? StyleSheet.hairlineWidth : 0,
              },
            ]}
            onPress={() => router.push({ pathname: "/tasksharing/browse", params: { phaseId: phase.id } })}
            activeOpacity={0.6}
          >
            <View style={[styles.phaseIcon, { backgroundColor: colors.iconBg }]}>
              <Text style={styles.phaseNumber}>{index + 1}</Text>
            </View>
            <View style={styles.phaseInfo}>
              <Text style={[styles.phaseName, { color: colors.text }]}>{phase.name}</Text>
              <Text style={[styles.phaseMeta, { color: colors.secondaryText }]}>
                {stats.total} items · {roleLabel}
                {edited ? " · edited" : ""}
              </Text>
            </View>
            {best !== undefined && (
              <View style={[styles.best, { backgroundColor: best >= 90 ? colors.good : best >= 70 ? colors.fair : colors.poor }]}>
                <Text style={styles.bestText}>{best}%</Text>
              </View>
            )}
            <Text style={[styles.chevron, { color: colors.secondaryText }]}>›</Text>
          </TouchableOpacity>
        );
      })}

      {deleted.length > 0 && (
        <>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>DELETED PHASES</Text>
          {deleted.map((phase, index) => (
            <View
              key={phase.id}
              style={[
                styles.phaseRow,
                {
                  backgroundColor: colors.card,
                  borderBottomColor: colors.separator,
                  borderBottomWidth: index < deleted.length - 1 ? StyleSheet.hairlineWidth : 0,
                },
              ]}
            >
              <View style={styles.phaseInfo}>
                <Text style={[styles.phaseName, styles.struck, { color: colors.secondaryText }]}>{phase.name}</Text>
              </View>
              <Pressable onPress={() => update(withPhaseRestored(overrides, phase.id))} accessibilityRole="button" hitSlop={8} style={styles.restore}>
                <MaterialIcons name="undo" size={18} color={colors.accent} />
                <Text style={[styles.restoreText, { color: colors.accent }]}>Restore</Text>
              </Pressable>
            </View>
          ))}
        </>
      )}

      {!isDefault(overrides) && (
        <Pressable onPress={resetAll} accessibilityRole="button" style={styles.resetAll}>
          <Text style={[styles.resetAllText, { color: colors.secondaryText }]}>Reset all procedures to the Airbus default</Text>
        </Pressable>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const lightColors = {
  bg: "#f2f2f7",
  card: "#ffffff",
  text: "#000000",
  secondaryText: "#8e8e93",
  separator: "#c6c6c8",
  accent: "#007AFF",
  quiz: "#FF9500",
  progress: "#34C759",
  iconBg: "#e8e8ed",
  good: "#34C759",
  fair: "#FF9500",
  poor: "#FF3B30",
};

const darkColors: typeof lightColors = {
  bg: HOME.backdrop,
  card: HOME.sheet,
  text: HOME.text,
  secondaryText: HOME.text2,
  separator: HOME.field,
  accent: HOME.accent,
  quiz: HOME.orange,
  progress: HOME.green,
  iconBg: HOME.card,
  good: HOME.green,
  fair: HOME.orange,
  poor: HOME.red,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  modeSelector: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 10,
  },
  modeButton: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: "center",
    gap: 2,
  },
  modeButtonText: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 2,
  },
  modeButtonSub: {
    fontSize: 11,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "600",
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 8,
    letterSpacing: 0.5,
  },
  phaseRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  phaseIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  phaseNumber: {
    fontSize: 15,
    fontWeight: "700",
    // The lagoon's azure: 4.7:1 or better on a card (iOS's blue was 2.8:1).
    color: HOME.accent,
  },
  phaseInfo: {
    flex: 1,
  },
  phaseName: {
    fontSize: 16,
    fontWeight: "500",
  },
  struck: {
    textDecorationLine: "line-through",
  },
  phaseMeta: {
    fontSize: 13,
    marginTop: 2,
  },
  best: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginLeft: 8,
  },
  bestText: {
    color: HOME.onAccent,
    fontSize: 12,
    fontWeight: "700",
  },
  chevron: {
    fontSize: 22,
    fontWeight: "300",
    marginLeft: 8,
  },
  restore: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 6,
    paddingLeft: 8,
  },
  restoreText: {
    fontSize: 15,
    fontWeight: "600",
  },
  resetAll: {
    alignItems: "center",
    paddingVertical: 20,
  },
  resetAllText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
