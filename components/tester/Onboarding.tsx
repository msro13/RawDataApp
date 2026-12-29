// The welcome sheet, the first time the app opens (29 Dec 2026, the user:
// "menus Apple would use", with Apple Games' own welcome among the
// screenshots): the icon, the name, what the app is for in three lines, how
// data is handled, and one wide button into the first landing. No questions
// and no sign-in: the username, the aircraft and the seat are Settings'.
// Skip goes straight to Home, the link under the button to Train.
import React from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { Image } from "expo-image";

import { useAccount } from "@/components/account/useAccount";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { SPACING, type Hue } from "@/components/flightgame/theme";
import Glyph, { type GlyphName } from "@/components/ui/Glyph";
import { PillButton, TextLink } from "@/components/ui/Ink";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { useHydrated } from "@/components/ui/useHydrated";
import { LANDING_START_RA_FT } from "@/sim/game/landing";

import { setSignInOffer } from "./firstFlight";
import { DEFAULT_USERNAME, newProfile, type TesterProfile } from "./profile";

const ICON = require("@/assets/images/icon-small.png");

const FEATURES: readonly { icon: GlyphName; hue: Hue; title: string; text: string }[] = [
  { icon: "flight-land", hue: "orange", title: "Land it by hand", text: `Take over at ${LANDING_START_RA_FT} feet and see your touchdown scored.` },
  { icon: "checklist", hue: "red", title: "Keep your procedures sharp", text: "Memory items, an engine failure after take\u2011off and quizzes, on the A320 and the A350." },
  { icon: "groups", hue: "green", title: "Fly against your colleagues", text: "A world ranking, a daily challenge and crews of your own." },
];

type Destination = "first" | "/train" | "/home";

export default function Onboarding({ onDone }: { onDone: (p: TesterProfile, destination: Destination) => void }) {
  const { HOME, HUE } = useLook();
  const styles = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const account = useAccount();
  const still = useReducedMotion();
  const hydrated = useHydrated(); // the features have icons
  const { height } = useWindowDimensions();
  // A small phone's page. Not before the page is live: the web's static one
  // knows no window, and keeps the sizes it was given.
  const compact = hydrated && height < 720;

  const finish = (destination: Destination) => {
    if (destination === "first" && account.available && !account.signedIn) setSignInOffer((landingHistoryStore.get() ?? []).length);
    onDone(newProfile({ username: DEFAULT_USERNAME, aircraft: null, role: null }), destination);
  };
  const arriving = (n: number) => (still ? undefined : FadeInDown.duration(380).delay(80 * n));

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top + (compact ? 20 : 72) }]} bounces={false}>
        <Animated.View entering={arriving(0)} style={[styles.head, compact && styles.headCompact]}>
          <Image source={ICON} style={[styles.icon, compact && styles.iconCompact]} accessibilityIgnoresInvertColors />
          <Text accessibilityRole="header" style={[styles.title, compact && styles.titleCompact]}>
            Welcome to{"\n"}Runway 35
          </Text>
        </Animated.View>
        <View style={[styles.features, compact && styles.featuresCompact]}>
          {FEATURES.map((f, i) => (
            <Animated.View key={f.title} entering={arriving(i + 1)} style={styles.feature} accessible>
              <View style={styles.featureIcon}>{hydrated ? <Glyph name={f.icon} size={34} color={HUE[f.hue].glyph} /> : null}</View>
              <View style={styles.words}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={[styles.featureText, compact && styles.featureTextCompact]}>{f.text}</Text>
              </View>
            </Animated.View>
          ))}
        </View>
      </ScrollView>
      <View style={[styles.foot, { paddingBottom: Math.max(insets.bottom, compact ? SPACING.sm : SPACING.xl) }]}>
        <Text style={styles.small}>
          You don’t need an account.{"\n"}
          <Text accessibilityRole="link" style={styles.link} onPress={() => router.push("/privacy")}>
            See how your data is handled…
          </Text>
        </Text>
        <PillButton title="Start your first landing" onPress={() => finish("first")} />
        <TextLink title="Practise systems and procedures" tint={HOME.sky} onPress={() => finish("/train")} style={styles.train} />
      </View>
      <TextLink title="Skip" accessibilityLabel="Skip, straight to Home" tint={HOME.sky} onPress={() => finish("/home")} style={[styles.skip, { top: insets.top + SPACING.xs }]} />
    </View>
  );
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HOME.backdrop,
  },
  page: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 32,
    paddingBottom: SPACING.xl,
  },
  skip: {
    position: "absolute",
    right: SPACING.lg,
    minWidth: 56,
    minHeight: 44,
  },
  head: {
    alignItems: "center",
    gap: SPACING.xl,
  },
  headCompact: {
    gap: SPACING.md,
  },
  iconCompact: {
    width: 64,
    height: 64,
    borderRadius: 64 * 0.235,
  },
  icon: {
    width: 88,
    height: 88,
    borderRadius: 88 * 0.235,
    borderCurve: "continuous",
  },
  title: {
    color: HOME.text,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "700",
    letterSpacing: -0.6,
    textAlign: "center",
  },
  titleCompact: {
    fontSize: 30,
    lineHeight: 35,
  },
  features: {
    width: "100%",
    maxWidth: 460,
    marginTop: 44,
    gap: 28,
  },
  featuresCompact: {
    marginTop: SPACING.xl,
    gap: SPACING.lg,
  },
  featureTextCompact: {
    fontSize: 15,
    lineHeight: 20,
  },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.lg,
  },
  featureIcon: {
    width: 44,
    alignItems: "center",
  },
  words: {
    flex: 1,
    gap: 2,
  },
  featureTitle: {
    color: HOME.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "600",
  },
  featureText: {
    color: HOME.text2,
    fontSize: 17,
    lineHeight: 22,
  },
  foot: {
    width: "100%",
    maxWidth: 460 + 64,
    alignSelf: "center",
    paddingHorizontal: 32,
    gap: SPACING.md,
  },
  small: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
  link: {
    color: HOME.sky,
  },
  train: {
    minHeight: 44,
    alignSelf: "center",
  },
}));
