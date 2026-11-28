// Practice on iOS: the same exercise as PracticeScreen.tsx (reveal who does
// each item, grade yourself, phase by phase), with a glass progress card,
// glass section cards and a floating glass toolbar for the phases.
// The phases are the user's procedures (stores.ts); a session is saved to
// the history as in PracticeScreen.tsx.
import React, { useCallback, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassContainer } from "expo-glass-effect";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";

import { Glass, GlassButton, HoverPressable, backdrop, usePalette } from "@/components/ios/Glass";

import { recordPractice, useProcedures } from "./stores";
import { HOME } from "@/components/flightgame/theme";

type Grade = "correct" | "incorrect";

export default function PracticeScreen({ initialPhaseId }: { initialPhaseId?: string }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const graded = {
    correct: p.dark ? "rgba(48, 209, 88, 0.16)" : "rgba(52, 199, 89, 0.12)",
    incorrect: p.dark ? "rgba(255, 69, 58, 0.16)" : "rgba(255, 59, 48, 0.1)",
  };
  const { phases } = useProcedures();

  // As in PracticeScreen.tsx.
  const [currentPhaseIdx, setCurrentPhaseIdx] = useState(() => Math.max(0, phases.findIndex((f) => f.id === initialPhaseId)));
  const [revealedItems, setRevealedItems] = useState<Set<string>>(new Set());
  const [selfGrades, setSelfGrades] = useState<Record<string, Grade>>({});
  const [saved, setSaved] = useState(false);
  const startedAt = useRef(0); // the first reveal starts the clock

  const phase = phases[Math.min(currentPhaseIdx, phases.length - 1)];
  const allItems = useMemo(() => phase?.sections.flatMap((s) => s.items) ?? [], [phase]);
  const totalRevealed = revealedItems.size;
  const totalCorrect = Object.values(selfGrades).filter((g) => g === "correct").length;
  const totalGraded = Object.keys(selfGrades).length;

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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setRevealedItems((prev) => new Set(prev).add(itemId));
  }, []);
  const handleGrade = (itemId: string, grade: Grade) => {
    const next = { ...selfGrades, [itemId]: grade };
    setSelfGrades(next);
    if (Object.keys(next).length >= allItems.length) save(next);
  };
  const goToPhase = (idx: number) => startOver(idx);
  const handleReset = () => startOver(currentPhaseIdx);

  const first = currentPhaseIdx === 0;
  const last = currentPhaseIdx >= phases.length - 1;

  if (!phase) {
    return (
      <View style={[styles.fill, backdrop(p)]}>
        <Text style={{ color: p.secondary, padding: 20, paddingTop: 120 }}>No phases to practise: restore one from the phase list.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.fill, backdrop(p)]}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]}
      >
        <View style={styles.top}>
          <Glass radius={22} style={styles.progress}>
            <View style={styles.progressTop}>
              <View style={styles.fill}>
                <Text style={[styles.phaseTitle, { color: p.text }]}>{phase.name}</Text>
                <Text style={[styles.progressText, { color: p.secondary }]}>
                  {totalRevealed}/{allItems.length} revealed
                  {totalGraded > 0 && ` · ${totalCorrect}/${totalGraded} correct`}
                  {saved && " · saved"}
                </Text>
              </View>
              <GlassButton onPress={handleReset} radius={17} style={styles.reset} accessibilityLabel="Reset">
                <SymbolView name="arrow.counterclockwise" size={13} tintColor={p.blue} weight="semibold" />
                <Text style={[styles.resetText, { color: p.blue }]}>Reset</Text>
              </GlassButton>
            </View>
            <View style={styles.dots}>
              {allItems.map((item) => {
                const grade = selfGrades[item.id];
                const bg =
                  grade === "correct"
                    ? p.green
                    : grade === "incorrect"
                      ? p.red
                      : revealedItems.has(item.id)
                        ? p.secondary
                        : p.fill;
                return <View key={item.id} style={[styles.dot, { backgroundColor: bg }]} />;
              })}
            </View>
          </Glass>
        </View>

        {phase.sections.map((section) => (
          <View key={section.id} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: p.secondary }]}>{section.title.toUpperCase()}</Text>
            <Glass radius={22} clip>
              {section.items.map((item, idx) => {
                const revealed = revealedItems.has(item.id);
                const grade = selfGrades[item.id];
                const roleColor =
                  item.role === "BOTH" ? p.green : item.role === "CM1" || item.role === "PF" ? p.blue : p.orange;
                return (
                  <HoverPressable
                    key={item.id}
                    onPress={() => handleReveal(item.id)}
                    disabled={revealed}
                    style={({ pressed, hovered }) => [
                      styles.item,
                      grade
                        ? { backgroundColor: graded[grade] }
                        : pressed || (hovered && !revealed)
                          ? { backgroundColor: p.fill }
                          : null,
                    ]}
                  >
                    {item.condition && (
                      <View style={[styles.condition, { backgroundColor: p.yellowFill }]}>
                        <Text style={[styles.conditionText, { color: p.yellow }]}>{item.condition}</Text>
                      </View>
                    )}
                    <Text style={[styles.action, { color: p.text }]}>{item.action}</Text>
                    {revealed ? (
                      <View style={styles.revealed}>
                        <View style={styles.revealedRow}>
                          <View style={[styles.role, { backgroundColor: roleColor }]}>
                            <Text style={styles.roleText}>{item.role}</Text>
                          </View>
                          {item.value ? <Text style={[styles.value, { color: p.blue }]}>{item.value}</Text> : null}
                        </View>
                        {!grade && (
                          <View style={styles.gradeRow}>
                            <GlassButton
                              onPress={() => handleGrade(item.id, "correct")}
                              tint={p.green}
                              radius={14}
                              containerStyle={styles.fill}
                              style={styles.gradeButton}
                              accessibilityLabel="Knew it"
                            >
                              <SymbolView name="checkmark" size={14} tintColor={HOME.onAccent} weight="bold" />
                              <Text style={styles.gradeText}>Knew it</Text>
                            </GlassButton>
                            <GlassButton
                              onPress={() => handleGrade(item.id, "incorrect")}
                              tint={p.red}
                              radius={14}
                              containerStyle={styles.fill}
                              style={styles.gradeButton}
                              accessibilityLabel="Missed it"
                            >
                              <SymbolView name="xmark" size={14} tintColor={HOME.onAccent} weight="bold" />
                              <Text style={styles.gradeText}>Missed it</Text>
                            </GlassButton>
                          </View>
                        )}
                      </View>
                    ) : (
                      <View style={styles.hint}>
                        <SymbolView name="hand.tap" size={13} tintColor={p.secondary} />
                        <Text style={[styles.hintText, { color: p.secondary }]}>Tap to reveal who does this</Text>
                      </View>
                    )}
                    {idx < section.items.length - 1 && (
                      <View style={[styles.separator, { backgroundColor: p.separator }]} />
                    )}
                  </HoverPressable>
                );
              })}
            </Glass>
          </View>
        ))}
      </ScrollView>

      <GlassContainer spacing={8} style={[styles.toolbar, { bottom: insets.bottom + 8 }]}>
        <GlassButton
          onPress={() => goToPhase(currentPhaseIdx - 1)}
          disabled={first}
          radius={24}
          style={styles.navButton}
          accessibilityLabel="Previous phase"
        >
          <SymbolView name="chevron.left" size={18} tintColor={p.text} weight="semibold" />
        </GlassButton>
        <Glass radius={24} style={styles.counter}>
          <Text style={[styles.counterText, { color: p.text }]}>
            {currentPhaseIdx + 1} / {phases.length}
          </Text>
        </Glass>
        <GlassButton
          onPress={() => goToPhase(currentPhaseIdx + 1)}
          disabled={last}
          radius={24}
          style={styles.navButton}
          accessibilityLabel="Next phase"
        >
          <SymbolView name="chevron.right" size={18} tintColor={p.text} weight="semibold" />
        </GlassButton>
      </GlassContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  content: {
    width: "100%",
    maxWidth: 760, // a readable width on the iPad
    alignSelf: "center",
  },
  top: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 4,
  },
  progress: {
    padding: 14,
    gap: 10,
  },
  progressTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  phaseTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  progressText: {
    fontSize: 13,
    marginTop: 2,
  },
  reset: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    height: 34,
  },
  resetText: {
    fontSize: 15,
    fontWeight: "600",
  },
  dots: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 3,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  section: {
    paddingHorizontal: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
    paddingHorizontal: 8,
    paddingTop: 18,
    paddingBottom: 8,
  },
  item: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  condition: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 6,
  },
  conditionText: {
    fontSize: 12,
    fontWeight: "600",
    fontStyle: "italic",
  },
  action: {
    fontSize: 15,
    fontWeight: "500",
    fontFamily: "Menlo",
  },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 5,
  },
  hintText: {
    fontSize: 13,
  },
  revealed: {
    marginTop: 8,
  },
  revealedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  role: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  roleText: {
    color: HOME.onAccent,
    fontSize: 13,
    fontWeight: "700",
  },
  value: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  gradeRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  gradeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 38,
  },
  gradeText: {
    color: HOME.onAccent,
    fontSize: 14,
    fontWeight: "600",
  },
  separator: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  toolbar: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  navButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  counter: {
    height: 48,
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  counterText: {
    fontSize: 15,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
});
