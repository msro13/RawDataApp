// The modules menu on iOS: the same modules as app/menu.tsx, under a native large
// title, as Liquid Glass cards with SF Symbols on paper (theme.ts PAPER);
// two columns on the iPad.
import React from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Stack, useRouter } from "expo-router";
import { SymbolView, type SFSymbol } from "expo-symbols";

import { PAPER, RADIUS, SERIF_FONT } from "@/components/flightgame/theme";
import { GlassButton, liquidGlass } from "@/components/ios/Glass";

type Card = {
  href: "/tasksharing" | "/flightgame";
  title: string;
  desc: string;
  symbol: SFSymbol;
};

const CARDS: Card[] = [
  {
    href: "/tasksharing",
    title: "Task Sharing",
    desc: "FCOM crew duties by flight phase — Browse, Practice, Quiz",
    symbol: "person.2.fill",
  },
  {
    href: "/flightgame",
    title: "Flight Game",
    desc: "Hand-fly the A320 ILS — thrust, flaps, gear, speedbrake, sidestick",
    symbol: "airplane",
  },
];

export default function HomeScreen() {
  const router = useRouter();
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
          title: "Raw Data Flight",
          headerLargeTitle: true,
          headerTransparent: true,
          headerShadowVisible: false,
          headerLargeTitleShadowVisible: false,
          headerLargeStyle: { backgroundColor: "transparent" },
          headerTintColor: PAPER.ink,
          headerTitleStyle: { color: PAPER.ink, fontFamily: SERIF_FONT },
          headerLargeTitleStyle: { color: PAPER.ink, fontFamily: SERIF_FONT, fontWeight: "400" },
          statusBarStyle: "dark",
          // Before iOS 26 a blur stands in for the system's scroll edge effect.
          headerBlurEffect: liquidGlass ? undefined : "systemChromeMaterialLight",
        }}
      />
      <ScrollView style={styles.backdrop} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>Hand-flown approaches and procedures</Text>
        <View style={wide ? styles.grid : styles.list}>
          {CARDS.map((c) => (
            <GlassButton
              key={c.href}
              scheme="light"
              onPress={() => (c.href === "/flightgame" ? openGame() : router.push(c.href))}
              accessibilityLabel={c.title}
              radius={26}
              containerStyle={wide ? { width: cardW } : undefined}
              style={[styles.card, wide && styles.cardWide]}
            >
              <View style={styles.icon}>
                <SymbolView name={c.symbol} size={24} tintColor={PAPER.ink} weight="semibold" />
              </View>
              <View style={styles.info}>
                <Text style={styles.title}>{c.title}</Text>
                <Text style={styles.desc}>{c.desc}</Text>
              </View>
              <SymbolView name="chevron.right" size={15} tintColor={PAPER.ink2} weight="semibold" />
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
  backdrop: {
    backgroundColor: PAPER.bg,
    experimental_backgroundImage: PAPER.backdrop,
  },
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
    color: PAPER.ink2,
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
    borderRadius: RADIUS.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: PAPER.edge,
    backgroundColor: PAPER.field,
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
    color: PAPER.ink,
  },
  desc: {
    fontSize: 14,
    lineHeight: 19,
    color: PAPER.ink2,
  },
});
