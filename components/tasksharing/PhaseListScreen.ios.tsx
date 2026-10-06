// The Task Sharing phases on iOS: the same content as PhaseListScreen.tsx,
// with Practice and Quiz as tinted Liquid Glass tiles and the phases as a
// glass list.
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { Glass, GlassButton, backdrop, usePalette } from "@/components/ios/Glass";
import { flightPhases, getPhaseStats } from "@/data/tasksharing";

export default function PhaseListScreen() {
  const router = useRouter();
  const p = usePalette();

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

  return (
    <ScrollView
      style={backdrop(p)}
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
          return (
            <Pressable
              key={phase.id}
              onPress={() => router.push({ pathname: "/tasksharing/browse", params: { phaseId: phase.id } })}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: p.fill }]}
            >
              <View style={[styles.number, { backgroundColor: p.fill }]}>
                <Text style={[styles.numberText, { color: p.blue }]}>{index + 1}</Text>
              </View>
              <View style={styles.info}>
                <Text style={[styles.name, { color: p.text }]}>{phase.name}</Text>
                <Text style={[styles.meta, { color: p.secondary }]}>
                  {stats.total} items · {roleLabel}
                </Text>
              </View>
              <SymbolView name="chevron.right" size={14} tintColor={p.secondary} weight="semibold" />
              {index < flightPhases.length - 1 && (
                <View style={[styles.separator, { backgroundColor: p.separator }]} />
              )}
            </Pressable>
          );
        })}
      </Glass>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
