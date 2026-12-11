// The beta tester's first launch (decided 12 Nov 2026, the user; made short
// on 21 Nov 2026, the user): a thank you, then, on iPhone and iPad, the
// optional sign-in sheet (Apple, Google or Not now: components/account),
// worded as joining the ranking, then the Challenge over the dashboard
// (28 Nov 2026, the user: the Challenge first, the game that brings pilots
// in). No questions: the username is the account's name (profile.ts,
// accountUsername), or the one the sheet asks for when the account has
// none (28 Nov 2026), else "Pilot"; the aircraft and the seat are set in
// Profile. Skip, at the top right, goes straight to the dashboard
// (20 Nov 2026, the user). In the app's black and white, laid out as the
// interview's first page (11 Dec 2026): the airport's picture under glass
// labels, the headline, the white pill at the foot.
import React, { useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { Image } from "expo-image";

import AccountSheet from "@/components/account/AccountSheet";
import type { SignedIn } from "@/components/account/AccountSheet.types";
import { useAccount } from "@/components/account/useAccount";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { GlassLabel, PillButton } from "@/components/ui/Ink";

import { DEFAULT_USERNAME, newProfile, type TesterProfile } from "./profile";

// The game's airport, as Home and the interview show it; left out on a
// short window (a phone turned).
const PICTURE = require("@/assets/images/home-backdrop.jpg");
const PICTURE_FROM = 600;
const SHEET_GONE_MS = 800; // longer than the sheet's slide down

// `challenge`: Get started was pressed, so the Challenge opens next; Skip
// stops at the dashboard.
export default function Onboarding({ onDone }: { onDone: (p: TesterProfile, challenge: boolean) => void }) {
  const insets = useSafeAreaInsets();
  const account = useAccount();
  const { height } = useWindowDimensions();
  const [signIn, setSignIn] = useState(false);
  // What the sheet ended with, acted on once it has slid away.
  const ended = useRef<SignedIn | null | undefined>(undefined);

  const finish = (signedIn: SignedIn | null, challenge = true) =>
    onDone(newProfile({ username: signedIn?.name ?? DEFAULT_USERNAME, aircraft: null, role: null }), challenge);
  const fromSheet = (signedIn: SignedIn | null) => {
    ended.current = signedIn;
    setSignIn(false);
    // Should the sheet not report itself gone, on all the same once its
    // slide is over (afterSheet acts once).
    setTimeout(afterSheet, SHEET_GONE_MS);
  };
  const afterSheet = () => {
    const signedIn = ended.current;
    ended.current = undefined;
    if (signedIn !== undefined) finish(signedIn);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + SPACING.sm, paddingBottom: Math.max(insets.bottom, SPACING.lg) + SPACING.sm }]}>
      <View style={styles.top}>
        <Pressable
          onPress={() => finish(null, false)}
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
            <Image source={PICTURE} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" accessibilityIgnoresInvertColors />
            <GlassLabel icon="flight" text="Fly the Bus" />
            <View style={styles.space} />
            <GlassLabel icon="science" text="Beta" style={styles.labelRight} />
          </View>
        ) : null}
        <Text style={styles.big}>Thank you</Text>
        <Text style={styles.lead}>for testing Fly the Bus. Your feedback shapes what it becomes.</Text>
      </Animated.View>
      <PillButton title="Get started" onPress={() => (account.available ? setSignIn(true) : finish(null))} style={styles.button} />

      {/* The sign-in sheet, iPhone and iPad only; swiped away, back here. */}
      {account.available ? (
        <Modal
          visible={signIn}
          presentationStyle="pageSheet"
          animationType="slide"
          onRequestClose={() => setSignIn(false)}
          onDismiss={afterSheet}
        >
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, SPACING.lg) }]}>
            <AccountSheet onDone={fromSheet} skipLabel="Not now" />
          </View>
        </Modal>
      ) : null}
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
  button: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  // The sheet's own page: the system draws its rounded top.
  sheet: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: SPACING.xl + SPACING.sm,
    backgroundColor: HOME.sheet,
  },
});
