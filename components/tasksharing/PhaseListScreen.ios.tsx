// The Task Sharing home on iOS: the same content as PhaseListScreen.tsx,
// with Practice and Quiz as Liquid Glass cards and each stage of flight as a
// glass list. On the iPad (a window 760 pt wide or more) the list is a
// sidebar and the chosen phase's duties sit beside it.
import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";

// The iOS screen itself (the import without .ios types as the shared one).
import BrowseScreen from "@/components/tasksharing/BrowseScreen.ios";
import { Glass, GlassButton, HoverPressable, backdrop, usePalette, type Palette } from "@/components/ios/Glass";
import { phaseStages, totalItems, type PhaseSummary } from "@/components/tasksharing/phaseStages";
import { flightPhases } from "@/data/tasksharing";

const SPLIT_MIN = 760;
const SIDEBAR_W = 360;

// Who does the phase's items, dotted in the duty tables' colours:
// "● CM1 6  ● CM2 5  ● Both 8".
function Roles({ entry, p }: { entry: PhaseSummary; p: Palette }) {
  const color = { left: p.blue, right: p.orange, both: p.green };
  return (
    <View style={styles.roles}>
      {entry.roles
        .filter((r) => r.count > 0)
        .map((r) => (
          <View key={r.side} style={styles.role}>
            <View style={[styles.dot, { backgroundColor: color[r.side] }]} />
            <Text style={[styles.meta, { color: p.secondary }]}>
              {r.label} {r.count}
            </Text>
          </View>
        ))}
    </View>
  );
}

export default function PhaseListScreen() {
  const router = useRouter();
  const p = usePalette();
  const { width } = useWindowDimensions();
  const split = width >= SPLIT_MIN;
  const [selected, setSelected] = useState(flightPhases[0].id);

  const openPhase = (phaseId: string) => {
    if (split) {
      Haptics.selectionAsync().catch(() => {});
      setSelected(phaseId);
    } else {
      router.push({ pathname: "/tasksharing/browse", params: { phaseId } });
    }
  };

  const mode = (symbol: SFSymbol, color: string, title: string, sub: string, pathname: "/tasksharing/practice" | "/tasksharing/quiz") => (
    <GlassButton
      onPress={() => router.push({ pathname })}
      accessibilityLabel={`${title}: ${sub}`}
      radius={24}
      containerStyle={styles.modeBox}
      style={styles.mode}
    >
      <View style={[styles.modeIcon, { backgroundColor: color }]}>
        <SymbolView name={symbol} size={22} tintColor="#fff" weight="semibold" />
      </View>
      <Text style={[styles.modeTitle, { color: p.text }]}>{title}</Text>
      <Text style={[styles.modeSub, { color: p.secondary }]} numberOfLines={2}>
        {sub}
      </Text>
    </GlassButton>
  );

  const list = (
    <ScrollView
      style={split ? [styles.sidebar, { borderRightColor: p.separator }] : backdrop(p)}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.intro, { color: p.secondary }]}>A350 FCOM crew duties by flight phase</Text>

      <View style={styles.modes}>
        {mode("hand.tap.fill", p.blue, "Practice", "Phase by phase, tap to reveal", "/tasksharing/practice")}
        {mode("questionmark.bubble.fill", p.indigo, "Quiz", "All phases, pick who does it", "/tasksharing/quiz")}
      </View>

      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: p.text }]} accessibilityRole="header">
          Flight phases
        </Text>
        <Text style={[styles.titleNote, { color: p.secondary }]}>{totalItems} items</Text>
      </View>

      {phaseStages.map((stage) => (
        <View key={stage.title}>
          <Text style={[styles.stage, { color: p.secondary }]} accessibilityRole="header">
            {stage.title.toUpperCase()}
          </Text>
          <Glass radius={24} style={styles.list}>
            {stage.phases.map((entry, index) => {
              const on = split && entry.phase.id === selected;
              return (
                <HoverPressable
                  key={entry.phase.id}
                  onPress={() => openPhase(entry.phase.id)}
                  accessibilityRole="button"
                  accessibilityLabel={entry.accessibilityLabel}
                  accessibilityState={{ selected: on }}
                  style={({ pressed, hovered }) => [
                    styles.row,
                    on ? { backgroundColor: p.blueFill } : pressed || hovered ? { backgroundColor: p.fill } : null,
                  ]}
                >
                  <View style={[styles.icon, { backgroundColor: on ? p.blue : p.blueFill }]}>
                    <SymbolView
                      name={entry.phase.icon as SFSymbol}
                      size={18}
                      tintColor={on ? "#fff" : p.blue}
                      weight="semibold"
                    />
                  </View>
                  <View style={styles.info}>
                    <Text style={[styles.name, { color: p.text }]} numberOfLines={2}>
                      {entry.phase.name}
                    </Text>
                    <Roles entry={entry} p={p} />
                  </View>
                  <Text style={[styles.count, { color: p.secondary }]}>{entry.total}</Text>
                  {!split && <SymbolView name="chevron.right" size={14} tintColor={p.secondary} weight="semibold" />}
                  {index < stage.phases.length - 1 && !on && (
                    <View style={[styles.separator, { backgroundColor: p.separator }]} />
                  )}
                </HoverPressable>
              );
            })}
          </Glass>
        </View>
      ))}
    </ScrollView>
  );

  if (!split) return list;
  return (
    <View style={[styles.splitView, backdrop(p)]}>
      {list}
      <View style={styles.detail}>
        <BrowseScreen phaseId={selected} embedded />
      </View>
    </View>
  );
}

const ICON = 36;

const styles = StyleSheet.create({
  splitView: {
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
    paddingTop: 4,
    paddingBottom: 40,
  },
  intro: {
    fontSize: 17,
    marginBottom: 16,
  },
  modes: {
    flexDirection: "row",
    gap: 12,
  },
  modeBox: {
    flex: 1,
  },
  mode: {
    padding: 16,
    gap: 4,
  },
  modeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  modeTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  modeSub: {
    fontSize: 13,
    lineHeight: 18,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    marginTop: 30,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
  },
  titleNote: {
    fontSize: 15,
  },
  stage: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
  },
  list: {
    paddingVertical: 4,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 64,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  icon: {
    width: ICON,
    height: ICON,
    borderRadius: 10,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
  },
  roles: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 10,
    rowGap: 2,
    marginTop: 3,
  },
  role: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  meta: {
    fontSize: 13,
  },
  count: {
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
  separator: {
    position: "absolute",
    left: 16 + ICON + 12,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});
