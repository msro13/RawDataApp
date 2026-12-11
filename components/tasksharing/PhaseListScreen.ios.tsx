// The Task Sharing phases on iOS: the same content as PhaseListScreen.tsx
// (the user's procedures, with Practice, Quiz and Progress as
// dark tiles, the phases as a list on a card with their edits and best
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
import { HoverPressable, InkButton, InkPanel, backdrop, usePalette } from "@/components/ios/Glass";
import { getPhaseStats } from "@/data/tasksharing";

import { confirmAction } from "./confirm";
import { summarize } from "./history";
import { changeCount, EMPTY_OVERRIDES, isDefault, withPhaseRestored } from "./procedures";
import { useHistory, useProcedures } from "./stores";
import { HOME, INK } from "@/components/flightgame/theme";
import { Dot } from "@/components/ui/Ink";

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
    title: string,
    sub: string,
    pathname: "/tasksharing/practice" | "/tasksharing/quiz" | "/tasksharing/progress"
  ) => (
    <InkButton
      onPress={() => router.push({ pathname })}
      accessibilityLabel={title}
      tint={HOME.card}
      radius={INK.cardRadius}
      containerStyle={styles.tileBox}
      style={styles.tile}
    >
      <View style={[styles.number, { backgroundColor: p.fill }]}>
        <SymbolView name={symbol} size={18} tintColor={p.text} weight="semibold" />
      </View>
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileSub}>{sub}</Text>
    </InkButton>
  );

  const list = (
    <ScrollView
      style={split ? [styles.sidebar, { borderRightColor: p.separator }] : backdrop(p)}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      <View style={styles.modes}>
        {tile("hand.tap.fill", "Practice", "Tap to reveal", "/tasksharing/practice")}
        {tile("questionmark.bubble.fill", "Quiz", "Test yourself", "/tasksharing/quiz")}
        {tile("chart.bar.fill", "Progress", "Your results", "/tasksharing/progress")}
      </View>

      <Text style={styles.sectionHeader}>Flight phases</Text>

      <InkPanel clip>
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
                on ? { backgroundColor: p.blue } : pressed || hovered ? { backgroundColor: HOME.cardPressed } : null,
              ]}
            >
              <View style={[styles.number, { backgroundColor: p.fill }]}>
                <Text style={[styles.numberText, { color: p.text }]}>{index + 1}</Text>
              </View>
              <View style={styles.info}>
                <Text style={[styles.name, { color: on ? HOME.onAccent : p.text }]}>{phase.name}</Text>
                <Text style={[styles.meta, { color: on ? INK.onButton2 : p.secondary }]}>
                  {stats.total} items · {roleLabel}
                  {edited ? " · edited" : ""}
                </Text>
              </View>
              {best !== undefined && (
                <View style={styles.best}>
                  <Dot color={best >= 90 ? p.green : best >= 70 ? p.orange : p.red} size={8} />
                  <Text style={[styles.bestText, { color: on ? HOME.onAccent : p.text }]}>{best}%</Text>
                </View>
              )}
              {!split && <SymbolView name="chevron.right" size={14} tintColor={HOME.text3} weight="semibold" />}
              {index < phases.length - 1 && !on && <View style={[styles.separator, { backgroundColor: p.separator }]} />}
            </HoverPressable>
          );
        })}
      </InkPanel>

      {deleted.length > 0 && (
        <>
          <Text style={styles.sectionHeader}>Deleted phases</Text>
          <InkPanel clip>
            {deleted.map((phase, index) => (
              <View key={phase.id} style={styles.row}>
                <View style={styles.info}>
                  <Text style={[styles.name, styles.struck, { color: p.secondary }]}>{phase.name}</Text>
                </View>
                <InkButton
                  onPress={() => update(withPhaseRestored(overrides, phase.id))}
                  radius={20}
                  style={styles.restore}
                  accessibilityLabel={`Restore ${phase.name}`}
                >
                  <SymbolView name="arrow.uturn.backward" size={14} tintColor={p.text} weight="semibold" />
                  <Text style={[styles.restoreText, { color: p.text }]}>Restore</Text>
                </InkButton>
                {index < deleted.length - 1 && <View style={[styles.separator, { backgroundColor: p.separator }]} />}
              </View>
            ))}
          </InkPanel>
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
    paddingHorizontal: INK.margin,
    paddingTop: 12,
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
    gap: 2,
    paddingVertical: 16,
    paddingHorizontal: 8,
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
  sectionHeader: {
    color: HOME.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    paddingHorizontal: 4,
    paddingTop: 28,
    paddingBottom: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    paddingVertical: 12,
    paddingLeft: 16,
    paddingRight: 16,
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
  info: {
    flex: 1,
  },
  name: {
    fontSize: 17,
    fontWeight: "500",
  },
  struck: {
    textDecorationLine: "line-through",
  },
  meta: {
    fontSize: 15,
    lineHeight: 20,
    marginTop: 2,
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
  separator: {
    position: "absolute",
    left: 66,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});
