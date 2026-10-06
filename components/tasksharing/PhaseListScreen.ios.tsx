// The Task Sharing phases on iOS: the same content as PhaseListScreen.tsx,
// with Practice and Quiz as tinted Liquid Glass tiles and the phases as a
// glass list. On the iPad (a window 760 pt wide or more) the list is a
// sidebar and the chosen phase's duties sit beside it.
import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";

// The iOS screen itself (the import without .ios types as the shared one).
import BrowseScreen from "@/components/tasksharing/BrowseScreen.ios";
import { Glass, GlassButton, HoverPressable, backdrop, usePalette } from "@/components/ios/Glass";
import { flightPhases, getPhaseStats } from "@/data/tasksharing";

const SPLIT_MIN = 760;
const SIDEBAR_W = 360;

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

  const tile = (symbol: SFSymbol, color: string, title: string, sub: string, pathname: "/tasksharing/practice" | "/tasksharing/quiz") => (
    <GlassButton
      onPress={() => router.push({ pathname })}
      accessibilityLabel={title}
      tint={color}
      radius={24}
      containerStyle={styles.tileBox}
      style={styles.tile}
    >
      <SymbolView name={symbol} size={26} tintColor="#fff" weight="semibold" />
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
        {tile("questionmark.bubble.fill", p.orange, "Quiz", "Test your knowledge", "/tasksharing/quiz")}
      </View>

      <Text style={[styles.sectionHeader, { color: p.secondary }]}>FLIGHT PHASES</Text>

      <Glass radius={24} style={styles.list}>
        {flightPhases.map((phase, index) => {
          const stats = getPhaseStats(phase);
          const roleLabel = phase.sections[0]?.roleLabeling === "CM1_CM2" ? "CM1 / CM2" : "PF / PM";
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
              <View style={[styles.number, { backgroundColor: on ? "#fff" : p.fill }]}>
                <Text style={[styles.numberText, { color: p.blue }]}>{index + 1}</Text>
              </View>
              <View style={styles.info}>
                <Text style={[styles.name, { color: on ? "#fff" : p.text }]}>{phase.name}</Text>
                <Text style={[styles.meta, { color: on ? "rgba(255,255,255,0.8)" : p.secondary }]}>
                  {stats.total} items · {roleLabel}
                </Text>
              </View>
              {!split && <SymbolView name="chevron.right" size={14} tintColor={p.secondary} weight="semibold" />}
              {index < flightPhases.length - 1 && !on && (
                <View style={[styles.separator, { backgroundColor: p.separator }]} />
              )}
            </HoverPressable>
          );
        })}
      </Glass>
    </ScrollView>
  );

  if (!split) return list;
  return (
    <View style={[styles.split, backdrop(p)]}>
      {list}
      <View style={styles.detail}>
        <BrowseScreen phaseId={selected} embedded />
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
    gap: 12,
  },
  tileBox: {
    flex: 1,
  },
  tile: {
    alignItems: "center",
    paddingVertical: 18,
    paddingHorizontal: 12,
    gap: 4,
  },
  tileTitle: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
    marginTop: 4,
  },
  tileSub: {
    color: "rgba(255, 255, 255, 0.78)",
    fontSize: 12,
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
    overflow: "hidden",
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
  meta: {
    fontSize: 13,
    marginTop: 2,
  },
  separator: {
    position: "absolute",
    left: 64,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});
