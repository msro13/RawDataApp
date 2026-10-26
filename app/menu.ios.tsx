// The modules menu on iOS: the same modules as app/menu.tsx, under a native large
// title, as Liquid Glass cards with SF Symbols; two columns on the iPad.
import React from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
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
  // The menu is opened from the approach setup, so the game is back there.
  const openGame = () => (router.canGoBack() ? router.back() : router.replace("/flightgame"));
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_MIN;
  const cardW = (Math.min(width, MAX_W) - 2 * PAD - GAP) / 2;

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
        <View style={wide ? styles.grid : styles.list}>
          {CARDS.map((c) => (
            <GlassButton
              key={c.href}
              onPress={() => (c.href === "/flightgame" ? openGame() : router.push(c.href))}
              accessibilityLabel={c.title}
              radius={26}
              containerStyle={wide ? { width: cardW } : undefined}
              style={[styles.card, wide && styles.cardWide]}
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
        </View>
      </ScrollView>
    </>
  );
}

const WIDE_MIN = 700; // two columns from here (iPad)
const MAX_W = 960;
const PAD = 16;
const GAP = 14;

const styles = StyleSheet.create({
  content: {
    width: "100%",
    maxWidth: MAX_W,
    alignSelf: "center",
    paddingHorizontal: PAD,
    paddingTop: 4,
    paddingBottom: 40,
  },
  list: {
    gap: GAP,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP,
  },
  cardWide: {
    minHeight: 104,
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
