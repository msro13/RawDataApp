// Practice: phase by phase of the user's procedures (stores.ts), tap an
// item to reveal who does it, then grade yourself. A session is saved to
// the history once every item is graded, or with what was graded when the
// phase is left or reset. Opened from a phase, it starts there. The iOS
// twin is PracticeScreen.ios.tsx.
import React, { useCallback, useState, useMemo, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "@/components/ui/scheme";

import { recordPractice, useProcedures } from "./stores";
import { alpha, HOME, INK, MONO, ROLE_TINT } from "@/components/flightgame/theme";
import { Card } from "@/components/tester/Cards";
import { PillButton, RoundButton } from "@/components/ui/Ink";

type Grade = "correct" | "incorrect";

export default function PracticeScreen({ initialPhaseId }: { initialPhaseId?: string }) {
  const theme = useColorScheme() === "dark" ? "dark" : "light";
  const colors = theme === "dark" ? darkColors : lightColors;
  const insets = useSafeAreaInsets();
  const { phases } = useProcedures();

  const [currentPhaseIdx, setCurrentPhaseIdx] = useState(() => Math.max(0, phases.findIndex((p) => p.id === initialPhaseId)));
  const [revealedItems, setRevealedItems] = useState<Set<string>>(new Set());
  const [selfGrades, setSelfGrades] = useState<Record<string, Grade>>({});
  const [saved, setSaved] = useState(false);
  const startedAt = useRef(0); // the first reveal starts the clock

  const phase = phases[Math.min(currentPhaseIdx, phases.length - 1)];
  const allItems = useMemo(() => phase?.sections.flatMap((s) => s.items) ?? [], [phase]);
  const totalRevealed = revealedItems.size;
  const totalCorrect = Object.values(selfGrades).filter((g) => g === "correct").length;
  const totalGraded = Object.keys(selfGrades).length;

  // The session so far into the history, once per session.
  const save = (grades: Record<string, Grade>) => {
    if (!saved && phase && recordPractice(phase.id, grades, allItems.length, startedAt.current)) setSaved(true);
  };
  const startOver = (idx: number) => {
    save(selfGrades);
    setCurrentPhaseIdx(idx);
    setRevealedItems(new Set());
    setSelfGrades({});
    setSaved(false);
    startedAt.current = 0;
  };

  const handleReveal = useCallback((itemId: string) => {
    if (!startedAt.current) startedAt.current = Date.now();
    setRevealedItems((prev) => new Set(prev).add(itemId));
  }, []);
  const handleGrade = (itemId: string, grade: Grade) => {
    const next = { ...selfGrades, [itemId]: grade };
    setSelfGrades(next);
    if (Object.keys(next).length >= allItems.length) save(next);
  };
  const handleNextPhase = () => currentPhaseIdx < phases.length - 1 && startOver(currentPhaseIdx + 1);
  const handlePrevPhase = () => currentPhaseIdx > 0 && startOver(currentPhaseIdx - 1);
  const handleReset = () => startOver(currentPhaseIdx);

  if (!phase) {
    return (
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        <Text style={{ color: colors.secondaryText, padding: 20 }}>No phases to practise: restore one from the phase list.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        {/* The phase, how far through it, and a dot an item. */}
        <Card style={styles.progress}>
          <View style={styles.progressTop}>
            <View style={styles.fill}>
              <Text style={[styles.phaseTitle, { color: colors.text }]}>{phase.name}</Text>
              <Text style={[styles.progressText, { color: colors.secondaryText }]}>
                {totalRevealed}/{allItems.length} revealed
                {totalGraded > 0 && ` · ${totalCorrect}/${totalGraded} correct`}
                {saved && " · saved"}
              </Text>
            </View>
            <Pressable
              onPress={handleReset}
              accessibilityRole="button"
              style={({ pressed }) => [styles.reset, { backgroundColor: pressed ? INK.raisedPressed : INK.raised }]}
            >
              <Text style={[styles.resetText, { color: colors.text }]}>Reset</Text>
            </Pressable>
          </View>
          <View style={styles.dots}>
            {allItems.map((item) => {
              const grade = selfGrades[item.id];
              const bg =
                grade === "correct"
                  ? colors.scoreCorrect
                  : grade === "incorrect"
                    ? colors.scoreIncorrect
                    : revealedItems.has(item.id)
                      ? colors.scoreRevealed
                      : colors.scorePending;
              return <View key={item.id} style={[styles.dot, { backgroundColor: bg }]} />;
            })}
          </View>
        </Card>

        {phase.sections.map((section) => (
          <View key={section.id}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Card>
              {section.items.map((item, idx) => {
                const revealed = revealedItems.has(item.id);
                const grade = selfGrades[item.id];
                const roleColor =
                  item.role === "BOTH" ? colors.bothBadge : item.role === "CM1" || item.role === "PF" ? colors.leftBadge : colors.rightBadge;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => !revealed && handleReveal(item.id)}
                    style={({ pressed }) => [
                      styles.item,
                      idx > 0 && [styles.separator, { borderTopColor: colors.separator }],
                      grade
                        ? { backgroundColor: grade === "correct" ? colors.correctBg : colors.incorrectBg }
                        : pressed && !revealed && { backgroundColor: HOME.cardPressed },
                    ]}
                  >
                    {item.condition && (
                      <View style={[styles.condition, { backgroundColor: colors.conditionBg }]}>
                        <Text style={[styles.conditionText, { color: colors.conditionText }]}>{item.condition}</Text>
                      </View>
                    )}
                    <Text style={[styles.action, { color: colors.text }]}>{item.action}</Text>
                    {revealed ? (
                      <View style={styles.revealed}>
                        <View style={styles.revealedRow}>
                          <View style={[styles.role, { backgroundColor: roleColor }]}>
                            <Text style={styles.roleText}>{item.role}</Text>
                          </View>
                          {item.value ? <Text style={[styles.value, { color: colors.valueText }]}>{item.value}</Text> : null}
                        </View>
                        {!grade && (
                          <View style={styles.gradeRow}>
                            <PillButton small title="Knew it" onPress={() => handleGrade(item.id, "correct")} style={styles.fill} />
                            <PillButton small dark title="Missed it" onPress={() => handleGrade(item.id, "incorrect")} style={styles.fill} />
                          </View>
                        )}
                      </View>
                    ) : (
                      <Text style={[styles.hintText, { color: colors.secondaryText }]}>Tap to reveal who does this</Text>
                    )}
                  </Pressable>
                );
              })}
            </Card>
          </View>
        ))}
      </ScrollView>

      {/* From phase to phase. */}
      <View style={[styles.footer, { backgroundColor: colors.bg, borderTopColor: colors.separator, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={currentPhaseIdx === 0 && styles.off}>
          <RoundButton icon="chevron-left" label="Previous phase" onPress={handlePrevPhase} />
        </View>
        <Text style={[styles.phaseCounter, { color: colors.text }]}>
          {currentPhaseIdx + 1} / {phases.length}
        </Text>
        <View style={currentPhaseIdx === phases.length - 1 && styles.off}>
          <RoundButton icon="chevron-right" label="Next phase" onPress={handleNextPhase} />
        </View>
      </View>
    </View>
  );
}

const lightColors = {
  bg: "#f2f2f7",
  text: "#000000",
  secondaryText: "#8e8e93",
  separator: "#c6c6c8",
  leftBadge: "#007AFF",
  rightBadge: "#FF9500",
  bothBadge: "#34C759",
  valueText: "#007AFF",
  correctBg: "rgba(52, 199, 89, 0.1)",
  incorrectBg: "rgba(255, 59, 48, 0.1)",
  conditionBg: "#fff3cd",
  conditionText: "#856404",
  scorePending: "#e0e0e0",
  scoreRevealed: "#c7c7cc",
  scoreCorrect: "#34C759",
  scoreIncorrect: "#FF3B30",
};

const darkColors: typeof lightColors = {
  bg: HOME.backdrop,
  text: HOME.text,
  secondaryText: HOME.text2,
  separator: HOME.edge,
  leftBadge: ROLE_TINT.left,
  rightBadge: ROLE_TINT.right,
  bothBadge: ROLE_TINT.both,
  valueText: HOME.text2,
  correctBg: alpha(HOME.green, 0.15),
  incorrectBg: alpha(HOME.red, 0.15),
  conditionBg: alpha(HOME.orange, 0.14),
  conditionText: HOME.orange,
  scorePending: HOME.fieldEdge,
  scoreRevealed: HOME.text2,
  scoreCorrect: HOME.green,
  scoreIncorrect: HOME.red,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  phaseTitle: {
    fontSize: 19,
    fontWeight: "600",
  },
  progressText: {
    fontSize: 15,
    lineHeight: 20,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  resetText: {
    fontSize: 16,
    fontWeight: "500",
  },
  sectionTitle: {
    color: HOME.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    paddingHorizontal: 4,
    paddingTop: 28,
    paddingBottom: 12,
  },
  revealedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  phaseCounter: {
    fontSize: 17,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  conditionText: {
    fontSize: 13,
    fontWeight: "600",
  },
  revealed: {
    marginTop: 10,
  },
  gradeRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  fill: {
    flex: 1,
  },
  content: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: INK.margin,
    paddingTop: 12,
    paddingBottom: 40,
  },
  progress: {
    padding: 20,
    gap: 14,
  },
  progressTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  reset: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    justifyContent: "center",
  },
  dots: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  item: {
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  separator: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  condition: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  action: {
    fontSize: 16,
    fontWeight: "500",
    fontFamily: MONO,
  },
  hintText: {
    fontSize: 15,
    marginTop: 4,
  },
  role: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 13,
  },
  roleText: {
    color: HOME.onAccent,
    fontSize: 14,
    fontWeight: "700",
  },
  value: {
    flex: 1,
    fontSize: 16,
  },
  off: {
    opacity: 0.35,
    pointerEvents: "none",
  },
});
