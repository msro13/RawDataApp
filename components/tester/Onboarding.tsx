import React from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { Image } from "expo-image";

import { useAccount } from "@/components/account/useAccount";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { gradient } from "@/components/ui/gradient";
import { PillButton, TextLink } from "@/components/ui/Ink";
import { LANDING_START_RA_FT } from "@/sim/game/landing";

import { setSignInOffer } from "./firstFlight";
import { DEFAULT_USERNAME, newProfile, type TesterProfile } from "./profile";

const PICTURE = require("@/assets/images/home-night.jpg");

type Destination = "first" | "/train" | "/home";

export default function Onboarding({ onDone }: { onDone: (p: TesterProfile, destination: Destination) => void }) {
  const insets = useSafeAreaInsets();
  const account = useAccount();
  const { height, width } = useWindowDimensions();

  const finish = (destination: Destination) => {
    if (destination === "first" && account.available && !account.signedIn) setSignInOffer((landingHistoryStore.get() ?? []).length);
    onDone(newProfile({ username: DEFAULT_USERNAME, aircraft: null, role: null }), destination);
  };

  const compact = height < 540;
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.page} bounces={false}>
      {!compact && (
        <View pointerEvents="none" style={[styles.hero, { height: height * (height < 680 ? 0.52 : 0.63), maxWidth: height * 0.85 }]}>
          <Image source={PICTURE} style={styles.picture} contentFit="cover" contentPosition="top center" accessibilityIgnoresInvertColors />
          <View style={[StyleSheet.absoluteFill, styles.shade]} />
        </View>
      )}
      <View style={[styles.top, { marginTop: insets.top + SPACING.sm }]}>
        <Text style={styles.brand}>RUNWAY 35</Text>
        <TextLink title="Skip" accessibilityLabel="Skip, straight to Home" tint={HOME.text2} text="callout" onPress={() => finish("/home")} style={styles.skip} />
      </View>
      <View style={{ flexGrow: 1, minHeight: compact ? 16 : height * 0.32 }} />
      <Animated.View entering={FadeIn.duration(400)} style={[styles.body, { paddingBottom: Math.max(insets.bottom, 28) }]}>
        <Text accessibilityRole="header" style={[styles.title, { fontSize: width < 380 ? 34 : 40 }]}>Your first landing</Text>
        <Text style={styles.lead}>
          You’re lined up at {LANDING_START_RA_FT} feet. Keep the runway centred and follow the cues to touch down.
        </Text>
        <PillButton title="Start landing" onPress={() => finish("first")} style={{ marginTop: compact ? 16 : 28 }} />
        <TextLink title="Practise systems and procedures" text="callout" tint={HOME.sky} onPress={() => finish("/train")} style={styles.train} />
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOME.backdrop },
  page: { flexGrow: 1, alignItems: "center", paddingHorizontal: 24 },
  hero: { position: "absolute", top: 0, width: "100%", overflow: "hidden" },
  picture: { width: "100%", height: "170%" },
  shade: gradient("linear-gradient(180deg, rgba(0,0,0,0.65) 0%, transparent 32%, transparent 58%, #000000 100%)"),
  top: {
    width: "100%",
    maxWidth: 520,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: { color: HOME.text, fontSize: 14, fontWeight: "700", letterSpacing: 2.4 },
  skip: { minWidth: 44, minHeight: 44, justifyContent: "flex-end" },
  body: { width: "100%", maxWidth: 520 },
  train: { minHeight: 44, marginTop: 6, alignSelf: "center" },
  title: { color: HOME.text, fontWeight: "700", letterSpacing: -1.3 },
  lead: { marginTop: 14, color: "#BCBCC4", fontSize: 18, lineHeight: 26 },
});
