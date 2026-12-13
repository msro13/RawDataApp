// The beta tester's first launch (decided 12 Nov 2026, the user; made short
// on 21 Nov 2026, the user). No questions: the username is the account's
// name (profile.ts, accountUsername), or the one the sign-in sheet asks for
// when the account has none (28 Nov 2026), else "Pilot"; the aircraft and
// the seat are set in Profile. Skip, at the top right, goes straight to the
// dashboard (20 Nov 2026, the user). In the app's black and white, laid out
// as the interview's first page (11 Dec 2026): a picture under glass
// labels, the headline, the white pill at the foot.
// Since 13 Dec 2026 (the plan's "Fun and progression" row, Phase 2): one
// question, "Can you grease an A320?", over the cockpit at sunset, the
// thanks in a line; Fly goes straight into the Career's first level, the
// flare cued, and the sign-in (iPhone and iPad) follows the landing, its
// figure on it (components/tester/firstFlight.ts, opened by Home).
import React from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { Image } from "expo-image";

import { useAccount } from "@/components/account/useAccount";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { GlassLabel, PillButton } from "@/components/ui/Ink";

import { setSignInOffer } from "./firstFlight";
import { DEFAULT_USERNAME, newProfile, type TesterProfile } from "./profile";

// Home's cockpit on short final at sunset; left out on a short window (a
// phone turned).
const PICTURE = require("@/assets/images/home-cockpit.jpg");
const PICTURE_FROM = 600;

// `fly`: Fly was pressed, so the first level opens next; Skip stops at the
// dashboard.
export default function Onboarding({ onDone }: { onDone: (p: TesterProfile, fly: boolean) => void }) {
  const insets = useSafeAreaInsets();
  const account = useAccount();
  const { height } = useWindowDimensions();

  const finish = (fly: boolean) => {
    if (fly && account.available && !account.signedIn) setSignInOffer((landingHistoryStore.get() ?? []).length);
    onDone(newProfile({ username: DEFAULT_USERNAME, aircraft: null, role: null }), fly);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + SPACING.sm, paddingBottom: Math.max(insets.bottom, SPACING.lg) + SPACING.sm }]}>
      <View style={styles.top}>
        <Pressable
          onPress={() => finish(false)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityHint="Goes straight to Home"
          style={styles.skip}
        >
          {({ pressed }) => <Text style={[styles.skipText, pressed && styles.skipPressed]}>Skip</Text>}
        </Pressable>
      </View>
      <Animated.View entering={FadeIn.duration(400)} style={styles.body}>
        {height >= PICTURE_FROM ? (
          <View style={styles.picture}>
            <Image source={PICTURE} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="center" accessibilityIgnoresInvertColors />
            <GlassLabel icon="flight" text="Fly the Bus" />
            <View style={styles.space} />
            <GlassLabel icon="science" text="Beta" style={styles.labelRight} />
          </View>
        ) : null}
        <Text style={styles.big}>Can you grease an A320?</Text>
        <Text style={styles.lead}>Land it from 400 feet. Thirty-five seconds.</Text>
        <Text style={styles.thanks}>Thank you for testing Fly the Bus.</Text>
      </Animated.View>
      <PillButton title="Fly" onPress={() => finish(true)} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 24,
    backgroundColor: HOME.backdrop,
  },
  top: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  skip: {
    minWidth: 44,
    height: 44,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  skipText: {
    color: HOME.text2,
    fontSize: 17,
  },
  skipPressed: {
    opacity: 0.5,
  },
  body: {
    flex: 1,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    justifyContent: "center",
    gap: SPACING.lg,
  },
  picture: {
    flexShrink: 1,
    aspectRatio: 1.15,
    width: "100%",
    alignSelf: "center",
    borderRadius: 34,
    borderCurve: "continuous",
    overflow: "hidden",
    padding: SPACING.lg,
    marginBottom: SPACING.sm,
    backgroundColor: HOME.card,
  },
  space: {
    flex: 1,
  },
  labelRight: {
    alignSelf: "flex-end",
  },
  big: {
    color: HOME.text,
    fontSize: 34,
    fontWeight: "700",
    lineHeight: 40,
    letterSpacing: -0.6,
    textAlign: "center",
  },
  lead: {
    color: HOME.text2,
    fontSize: 18,
    lineHeight: 25,
    textAlign: "center",
  },
  thanks: {
    color: HOME.text3,
    fontSize: 15,
    textAlign: "center",
  },
  button: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
});
