// Home on iOS: the same modules as app/index.tsx, under a native large
// title, as Liquid Glass cards with SF Symbols.
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { GlassButton, backdrop, liquidGlass, usePalette } from "@/components/ios/Glass";

type Card = {
  href: "/tasksharing" | "/flightgame";
  title: string;
  desc: string;
  symbol: SFSymbol;
  color: "blue" | "green";
};

const CARDS: Card[] = [
  {
    href: "/tasksharing",
    title: "Task Sharing",
    desc: "FCOM crew duties by flight phase — Browse, Practice, Quiz",
    symbol: "person.2.fill",
    color: "blue",
  },
  {
    href: "/flightgame",
    title: "Flight Game",
    desc: "Hand-fly the A320 ILS — thrust, flaps, gear, speedbrake, sidestick",
    symbol: "airplane",
    color: "green",
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const p = usePalette();

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "A350 Procedures",
          headerLargeTitle: true,
          headerTransparent: true,
          headerShadowVisible: false,
          headerLargeTitleShadowVisible: false,
          headerLargeStyle: { backgroundColor: "transparent" },
          // Before iOS 26 a blur stands in for the system's scroll edge effect.
          headerBlurEffect: liquidGlass ? undefined : p.dark ? "systemChromeMaterialDark" : "systemChromeMaterialLight",
        }}
      />
      <ScrollView
        style={backdrop(p)}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
      >
        <Text style={[styles.subtitle, { color: p.secondary }]}>Training & Flow Practice</Text>
        {CARDS.map((c) => (
          <GlassButton
            key={c.href}
            onPress={() => router.push(c.href)}
            accessibilityLabel={c.title}
            radius={26}
            style={styles.card}
          >
            <View style={[styles.icon, { backgroundColor: p[c.color] }]}>
              <SymbolView name={c.symbol} size={24} tintColor="#fff" weight="semibold" />
            </View>
            <View style={styles.info}>
              <Text style={[styles.title, { color: p.text }]}>{c.title}</Text>
              <Text style={[styles.desc, { color: p.secondary }]}>{c.desc}</Text>
            </View>
            <SymbolView name="chevron.right" size={15} tintColor={p.secondary} weight="semibold" />
          </GlassButton>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 40,
    gap: 14,
  },
  subtitle: {
    fontSize: 17,
    marginBottom: 10,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 13,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 3,
  },
  desc: {
    fontSize: 14,
    lineHeight: 19,
  },
});
