// The Task Sharing phases on iOS: the same content as PhaseListScreen.tsx
// (the user's procedures, with Practice, Quiz and Progress as tinted
// Liquid Glass tiles, the phases as a glass list with their edits and best
// practice result, the deleted phases to restore, and a reset of
// everything). On the iPad (a window 760 pt wide or more) the list is a
// sidebar and the chosen phase's duties sit beside it.
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";

// The iOS screen itself (the import without .ios types as the shared one).
import BrowseScreen from "@/components/tasksharing/BrowseScreen.ios";
import { Glass, GlassButton, HoverPressable, backdrop, usePalette } from "@/components/ios/Glass";
import { getPhaseStats } from "@/data/tasksharing";

import { confirmAction } from "./confirm";
import { summarize } from "./history";
import { changeCount, EMPTY_OVERRIDES, isDefault, withPhaseRestored } from "./procedures";
import { useHistory, useProcedures } from "./stores";
import { alpha, HOME } from "@/components/flightgame/theme";

const SPLIT_MIN = 760;
const SIDEBAR_W = 360;

export default function PhaseListScreen() {
  const router = useRouter();
  const p = usePalette();
  const { width } = useWindowDimensions();
  const split = width >= SPLIT_MIN;
  const { phases, deleted, overrides, update } = useProcedures();
  const runs = useHistory();
  const [picked, setPicked] = useState<string | null>(null);
  // The phase shown beside the list: the picked one while it exists.
  const selected = phases.find((f) => f.id === picked)?.id ?? phases[0]?.id;

  const openPhase = (phaseId: string) => {
    if (split) {
      Haptics.selectionAsync().catch(() => {});
      setPicked(phaseId);
    } else {
      router.push({ pathname: "/tasksharing/browse", params: { phaseId } });
    }
  };
  const resetAll = () =>
    confirmAction("Reset all procedures?", "Every role change, deleted action, added action and deleted phase goes back to the Airbus default.", "Reset all", () =>
      update(EMPTY_OVERRIDES)
    );

  const tile = (
    symbol: SFSymbol,
    color: string,
    title: string,
    sub: string,
    pathname: "/tasksharing/practice" | "/tasksharing/quiz" | "/tasksharing/progress"
  ) => (
    <GlassButton
      onPress={() => router.push({ pathname })}
      accessibilityLabel={title}
      tint={color}
      radius={24}
      containerStyle={styles.tileBox}
      style={styles.tile}
    >
      <SymbolView name={symbol} size={24} tintColor={HOME.onAccent} weight="semibold" />
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileSub}>{sub}</Text>
    </GlassButton>
  );

  const list = (
    <ScrollView
      style={split ? [styles.sidebar, { borderRightColor: p.separator }] : backdrop(p)}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      <View style={styles.modes}>
        {tile("hand.tap.fill", p.blue, "Practice", "Tap to reveal", "/tasksharing/practice")}
        {tile("questionmark.bubble.fill", p.orange, "Quiz", "Test yourself", "/tasksharing/quiz")}
        {tile("chart.bar.fill", p.green, "Progress", "Your results", "/tasksharing/progress")}
      </View>

      <Text style={[styles.sectionHeader, { color: p.secondary }]}>FLIGHT PHASES</Text>

      <Glass radius={24} clip style={styles.list}>
        {phases.map((phase, index) => {
          const stats = getPhaseStats(phase);
          const roleLabel = phase.sections[0]?.roleLabeling === "CM1_CM2" ? "CM1 / CM2" : "PF / PM";
          const edited = changeCount(overrides, phase) > 0;
          const best = summarize(runs, "practice", phase.id)?.bestPct;
          const on = split && phase.id === selected;
          return (
            <HoverPressable
              key={phase.id}
              onPress={() => openPhase(phase.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={({ pressed, hovered }) => [
                styles.row,
                on ? { backgroundColor: p.blue } : pressed || hovered ? { backgroundColor: p.fill } : null,
              ]}
            >
              <View style={[styles.number, { backgroundColor: on ? HOME.onAccent : p.fill }]}>
                <Text style={[styles.numberText, { color: p.blue }]}>{index + 1}</Text>
              </View>
              <View style={styles.info}>
                <Text style={[styles.name, { color: on ? HOME.onAccent : p.text }]}>{phase.name}</Text>
                <Text style={[styles.meta, { color: on ? alpha(HOME.onAccent, 0.8) : p.secondary }]}>
                  {stats.total} items · {roleLabel}
                  {edited ? " · edited" : ""}
                </Text>
              </View>
              {best !== undefined && (
                <View style={[styles.best, { backgroundColor: on ? alpha(HOME.onAccent, 0.25) : best >= 90 ? p.green : best >= 70 ? p.orange : p.red }]}>
                  <Text style={styles.bestText}>{best}%</Text>
                </View>
              )}
              {!split && <SymbolView name="chevron.right" size={14} tintColor={p.secondary} weight="semibold" />}
              {index < phases.length - 1 && !on && <View style={[styles.separator, { backgroundColor: p.separator }]} />}
            </HoverPressable>
          );
        })}
      </Glass>

      {deleted.length > 0 && (
        <>
          <Text style={[styles.sectionHeader, { color: p.secondary }]}>DELETED PHASES</Text>
          <Glass radius={24} clip style={styles.list}>
            {deleted.map((phase, index) => (
              <View key={phase.id} style={styles.row}>
                <View style={styles.info}>
                  <Text style={[styles.name, styles.struck, { color: p.secondary }]}>{phase.name}</Text>
                </View>
                <GlassButton
                  onPress={() => update(withPhaseRestored(overrides, phase.id))}
                  radius={16}
                  style={styles.restore}
                  accessibilityLabel={`Restore ${phase.name}`}
                >
                  <SymbolView name="arrow.uturn.backward" size={13} tintColor={p.blue} weight="semibold" />
                  <Text style={[styles.restoreText, { color: p.blue }]}>Restore</Text>
                </GlassButton>
                {index < deleted.length - 1 && <View style={[styles.separator, { backgroundColor: p.separator }]} />}
              </View>
            ))}
          </Glass>
        </>
      )}

      {!isDefault(overrides) && (
        <Pressable onPress={resetAll} accessibilityRole="button" style={styles.resetAll}>
          <Text style={[styles.resetAllText, { color: p.secondary }]}>Reset all procedures to the Airbus default</Text>
        </Pressable>
      )}
    </ScrollView>
  );

  if (!split) return list;
  return (
    <View style={[styles.split, backdrop(p)]}>
      {list}
      <View style={styles.detail}>
        {selected ? (
          <BrowseScreen phaseId={selected} embedded onDeleted={() => setPicked(null)} />
        ) : (
          <Text style={{ color: p.secondary, padding: 20, paddingTop: 120 }}>No phases: restore one from the list.</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  split: {
    flex: 1,
    flexDirection: "row",
  },
  sidebar: {
    width: SIDEBAR_W,
    flexGrow: 0,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  detail: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  modes: {
    flexDirection: "row",
    gap: 10,
  },
  tileBox: {
    flex: 1,
  },
  tile: {
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 8,
    gap: 3,
  },
  tileTitle: {
    color: HOME.onAccent,
    fontSize: 16,
    fontWeight: "700",
    marginTop: 4,
  },
  tileSub: {
    color: alpha(HOME.onAccent, 0.78),
    fontSize: 11,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
    paddingHorizontal: 4,
    paddingTop: 26,
    paddingBottom: 8,
  },
  list: {
    paddingVertical: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  number: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  numberText: {
    fontSize: 15,
    fontWeight: "700",
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "500",
  },
  struck: {
    textDecorationLine: "line-through",
  },
  meta: {
    fontSize: 13,
    marginTop: 2,
  },
  best: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  bestText: {
    color: HOME.onAccent,
    fontSize: 12,
    fontWeight: "700",
  },
  restore: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    height: 32,
  },
  restoreText: {
    fontSize: 14,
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
  separator: {
    position: "absolute",
    left: 64,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});
