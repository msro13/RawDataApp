// Practice on iOS: the same exercise as PracticeScreen.tsx (reveal who does
// each item, grade yourself, phase by phase), with a progress card, a
// card a section and a floating glass toolbar for the phases.
// The phases are the user's procedures (stores.ts); a session is saved to
// the history as in PracticeScreen.tsx.
import React, { useCallback, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassContainer } from "expo-glass-effect";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";

import { Glass, GlassButton, HoverPressable, InkButton, InkPanel, backdrop, usePalette } from "@/components/ios/Glass";

import { recordPractice, useProcedures } from "./stores";
import { alpha, HOME, INK } from "@/components/flightgame/theme";
import { PillButton } from "@/components/ui/Ink";

type Grade = "correct" | "incorrect";

export default function PracticeScreen({ initialPhaseId }: { initialPhaseId?: string }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const graded = { correct: alpha(p.green, 0.15), incorrect: alpha(p.red, 0.15) };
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
          <InkPanel style={styles.progress}>
            <View style={styles.progressTop}>
              <View style={styles.fill}>
                <Text style={[styles.phaseTitle, { color: p.text }]}>{phase.name}</Text>
                <Text style={[styles.progressText, { color: p.secondary }]}>
                  {totalRevealed}/{allItems.length} revealed
                  {totalGraded > 0 && ` · ${totalCorrect}/${totalGraded} correct`}
                  {saved && " · saved"}
                </Text>
              </View>
              <InkButton onPress={handleReset} radius={20} style={styles.reset} accessibilityLabel="Reset">
                <SymbolView name="arrow.counterclockwise" size={15} tintColor={p.text} weight="semibold" />
                <Text style={[styles.resetText, { color: p.text }]}>Reset</Text>
              </InkButton>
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
                        : HOME.fieldEdge;
                return <View key={item.id} style={[styles.dot, { backgroundColor: bg }]} />;
              })}
            </View>
          </InkPanel>
        </View>

        {phase.sections.map((section) => (
          <View key={section.id} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <InkPanel clip>
              {section.items.map((item, idx) => {
                const revealed = revealedItems.has(item.id);
                const grade = selfGrades[item.id];
                const roleColor =
                  item.role === "BOTH" ? p.both : item.role === "CM1" || item.role === "PF" ? p.left : p.right;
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
                          ? { backgroundColor: HOME.cardPressed }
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
                          {item.value ? <Text style={[styles.value, { color: p.value }]}>{item.value}</Text> : null}
                        </View>
                        {!grade && (
                          <View style={styles.gradeRow}>
                            <PillButton small title="Knew it" onPress={() => handleGrade(item.id, "correct")} style={styles.fill} />
                            <PillButton small dark title="Missed it" onPress={() => handleGrade(item.id, "incorrect")} style={styles.fill} />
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
            </InkPanel>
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
    paddingHorizontal: INK.margin,
    paddingTop: 12,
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
  reset: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    height: 40,
  },
  resetText: {
    fontSize: 16,
    fontWeight: "500",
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
  section: {
    paddingHorizontal: INK.margin,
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
  item: {
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  condition: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  conditionText: {
    fontSize: 13,
    fontWeight: "600",
  },
  action: {
    fontSize: 16,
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
    fontSize: 15,
  },
  revealed: {
    marginTop: 10,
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
    fontSize: 14,
    fontWeight: "700",
  },
  value: {
    flex: 1,
    fontSize: 16,
  },
  gradeRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  separator: {
    position: "absolute",
    left: 20,
    right: 0,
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
    fontSize: 17,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
});
