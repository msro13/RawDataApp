// The modules menu, opened from the approach setup's menu button: a card
// per module. On paper (components/flightgame/theme.ts PAPER), like the
// setup screens it sits between. iOS has its own twin (menu.ios.tsx).
import React from "react";
import { Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { useThemeColor } from "@/components/flightgame/setup/useThemeColor";
import { PAPER, RADIUS, SPACING, TYPE } from "@/components/flightgame/theme";

type Card = {
  title: string;
  desc: string;
  icon: React.ComponentProps<typeof MaterialIcons>["name"];
  onPress: () => void;
};

export default function HomeScreen() {
  const router = useRouter();
  useThemeColor(PAPER.bg);
  // The menu is opened from the approach setup, so the game is back there.
  const openGame = () => (router.canGoBack() ? router.back() : router.replace("/flightgame"));

  const cards: Card[] = [
    {
      title: "Task Sharing",
      desc: "FCOM crew duties by flight phase — Browse, Practice, Quiz",
      icon: "groups",
      onPress: () => router.push("/tasksharing"),
    },
    {
      title: "Flight Game",
      desc: "Hand-fly the A320 ILS — thrust, flaps, gear, speedbrake, sidestick",
      icon: "flight-land",
      onPress: openGame,
    },
  ];
  // The A320 session is built for desktop browsers.
  if (Platform.OS === "web") {
    cards.push({
      title: "A320 Sim Session",
      desc: "Gatwick → Stansted training session (in development)",
      icon: "flight-takeoff",
      onPress: () => router.push("/session"),
    });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Raw Data Flight</Text>
          <Text style={styles.subtitle}>Hand-flown approaches and procedures</Text>
        </View>

        {cards.map((c) => (
          <Pressable
            key={c.title}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            onPress={c.onPress}
            accessibilityRole="button"
            accessibilityLabel={c.title}
          >
            <View style={styles.cardIcon}>
              <MaterialIcons name={c.icon} size={24} color={PAPER.ink} />
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle}>{c.title}</Text>
              <Text style={styles.cardDesc}>{c.desc}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={22} color={PAPER.ink2} />
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const MAX_W = 640; // a readable column on a tablet or a desktop browser

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PAPER.bg,
  },
  content: {
    width: "100%",
    maxWidth: MAX_W,
    alignSelf: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: 40,
    gap: SPACING.md,
  },
  header: {
    marginBottom: SPACING.lg,
    gap: SPACING.xs,
  },
  title: {
    ...TYPE.serifTitle,
    fontSize: 32,
    letterSpacing: -0.4,
    color: PAPER.ink,
  },
  subtitle: {
    ...TYPE.detail,
    fontSize: 15,
    color: PAPER.ink2,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: PAPER.edge,
    backgroundColor: PAPER.card,
  },
  cardPressed: {
    backgroundColor: PAPER.pressed,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: PAPER.edge,
    backgroundColor: PAPER.field,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    ...TYPE.body,
    fontSize: 17,
    color: PAPER.ink,
  },
  cardDesc: {
    ...TYPE.detail,
    lineHeight: 18,
    color: PAPER.ink2,
  },
});
