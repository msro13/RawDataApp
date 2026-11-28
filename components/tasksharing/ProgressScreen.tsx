// What the user has done in Task Sharing (history.ts): the quizzes over
// every phase as a run of bars, then each phase of their procedures with
// its best and last practice and quiz results, the phases not yet
// practised, and a way to clear it all. The iOS twin is
// ProgressScreen.ios.tsx.
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useColorScheme } from "@/components/ui/scheme";

import { confirmAction } from "./confirm";
import { pct, summarize, untouched, whenText, type Run, type Summary } from "./history";
import { clearHistory, useHistory, useProcedures } from "./stores";
import { HOME } from "@/components/flightgame/theme";

const CHART_RUNS = 20; // the latest quizzes over every phase

export default function ProgressScreen() {
  const theme = useColorScheme() === "dark" ? "dark" : "light";
  const colors = theme === "dark" ? darkColors : lightColors;
  const runs = useHistory();
  const { phases } = useProcedures();
  const allQuiz = runs.filter((r) => r.kind === "quiz" && r.phaseId === null).slice(-CHART_RUNS);
  const overall = summarize(runs, "quiz", null);
  const notYet = untouched(runs, phases);
  const level = (p: number) => (p >= 90 ? colors.good : p >= 70 ? colors.fair : colors.poor);

  const result = (s: Summary | null) =>
    s ? (
      <View style={styles.result}>
        <Text style={[styles.resultMain, { color: level(s.lastPct) }]}>{s.lastPct}%</Text>
        <Text style={[styles.resultSub, { color: colors.secondaryText }]} numberOfLines={1}>
          best {s.bestPct}% · {s.count}×
        </Text>
        <Text style={[styles.resultSub, { color: colors.secondaryText }]} numberOfLines={1}>
          {whenText(s.lastAt)}
        </Text>
      </View>
    ) : (
      <View style={styles.result}>
        <Text style={[styles.resultMain, { color: colors.secondaryText }]}>—</Text>
      </View>
    );

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.bg }]} contentInsetAdjustmentBehavior="automatic">
      <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>QUIZ, ALL PHASES</Text>
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        {overall ? (
          <>
            <View style={styles.headline}>
              <Text style={[styles.big, { color: level(overall.lastPct) }]}>{overall.lastPct}%</Text>
              <View style={styles.headlineText}>
                <Text style={[styles.headlineMain, { color: colors.text }]}>last quiz, {whenText(overall.lastAt)}</Text>
                <Text style={[styles.headlineSub, { color: colors.secondaryText }]}>
                  best {overall.bestPct}% · {overall.count} quiz{overall.count === 1 ? "" : "zes"}
                </Text>
              </View>
            </View>
            <Chart runs={allQuiz} colors={colors} level={level} />
          </>
        ) : (
          <Text style={[styles.empty, { color: colors.secondaryText }]}>No quiz over every phase yet. Finish one and its score appears here.</Text>
        )}
      </View>

      <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>BY PHASE</Text>
      <View style={[styles.card, styles.table, { backgroundColor: colors.card }]}>
        <View style={[styles.row, styles.tableHeader, { borderBottomColor: colors.separator }]}>
          <Text style={[styles.phaseName, styles.colHead, { color: colors.secondaryText }]}>PHASE</Text>
          <Text style={[styles.colHead, styles.result, { color: colors.secondaryText }]}>PRACTICE</Text>
          <Text style={[styles.colHead, styles.result, { color: colors.secondaryText }]}>QUIZ</Text>
        </View>
        {phases.map((phase, i) => (
          <View
            key={phase.id}
            style={[styles.row, { borderBottomColor: colors.separator, borderBottomWidth: i < phases.length - 1 ? StyleSheet.hairlineWidth : 0 }]}
          >
            <Text style={[styles.phaseName, { color: colors.text }]} numberOfLines={2}>
              {phase.name}
            </Text>
            {result(summarize(runs, "practice", phase.id))}
            {result(summarize(runs, "quiz", phase.id))}
          </View>
        ))}
      </View>

      {notYet.length > 0 && (
        <Text style={[styles.note, { color: colors.secondaryText }]}>
          Not yet practised: {notYet.map((p) => p.name).join(", ")}.
        </Text>
      )}

      {runs.length > 0 && (
        <Pressable
          onPress={() => confirmAction("Clear your history?", "Every practice session and quiz result is removed from this device, with the questions waiting for review.", "Clear", clearHistory)}
          accessibilityRole="button"
          style={styles.clear}
        >
          <Text style={[styles.clearText, { color: colors.destructive }]}>Clear history</Text>
        </Pressable>
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// The latest quizzes as bars, oldest left; the last one labelled.
function Chart({ runs, colors, level }: { runs: Run[]; colors: typeof lightColors; level: (p: number) => string }) {
  if (runs.length < 2) return null;
  return (
    <View style={styles.chart}>
      <View style={[styles.chartLine, { backgroundColor: colors.separator, bottom: CHART_H }]} />
      <View style={[styles.chartLine, { backgroundColor: colors.separator, bottom: CHART_H / 2 }]} />
      {runs.map((r) => {
        const p = pct(r);
        return (
          <View key={r.id} style={styles.barSlot}>
            <View style={[styles.bar, { height: Math.max(3, (CHART_H * p) / 100), backgroundColor: level(p) }]} />
          </View>
        );
      })}
      <Text style={[styles.chartLabel, { color: colors.secondaryText }]}>last {runs.length}</Text>
    </View>
  );
}

const CHART_H = 72;

const lightColors = {
  bg: "#f2f2f7",
  card: "#ffffff",
  text: "#000000",
  secondaryText: "#8e8e93",
  separator: "#c6c6c8",
  good: "#34C759",
  fair: "#FF9500",
  poor: "#FF3B30",
  destructive: "#FF3B30",
};

const darkColors: typeof lightColors = {
  bg: HOME.backdrop,
  card: HOME.sheet,
  text: HOME.text,
  secondaryText: HOME.text2,
  separator: HOME.field,
  good: HOME.green,
  fair: HOME.orange,
  poor: HOME.red,
  destructive: HOME.red,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "600",
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 8,
    letterSpacing: 0.5,
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 16,
  },
  table: {
    paddingVertical: 4,
    paddingHorizontal: 0,
  },
  headline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  big: {
    fontSize: 40,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  headlineText: {
    flex: 1,
  },
  headlineMain: {
    fontSize: 15,
    fontWeight: "600",
  },
  headlineSub: {
    fontSize: 13,
    marginTop: 2,
  },
  empty: {
    fontSize: 14,
    lineHeight: 20,
  },
  chart: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    height: CHART_H + 18,
    marginTop: 16,
    paddingBottom: 18,
  },
  chartLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  barSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    height: CHART_H,
  },
  bar: {
    width: "70%",
    maxWidth: 14,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  chartLabel: {
    position: "absolute",
    right: 0,
    bottom: 0,
    fontSize: 11,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  tableHeader: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 6,
  },
  colHead: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  phaseName: {
    flex: 1.3,
    fontSize: 14,
    fontWeight: "500",
    paddingRight: 8,
  },
  result: {
    flex: 1,
  },
  resultMain: {
    fontSize: 16,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  resultSub: {
    fontSize: 11,
    marginTop: 1,
  },
  note: {
    marginHorizontal: 16,
    marginTop: 12,
    fontSize: 13,
    lineHeight: 18,
  },
  clear: {
    alignItems: "center",
    paddingVertical: 24,
  },
  clearText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
