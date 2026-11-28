// The beta tester's first launch (decided 12 Nov 2026, the user; made short
// on 21 Nov 2026, the user): a thank you, then, on iPhone and iPad, the
// optional sign-in sheet (Apple, Google or Not now: components/account),
// worded as joining the ranking, then the Challenge over the dashboard
// (28 Nov 2026, the user: the Challenge first, the game that brings pilots
// in). No questions: the username is the account's name (profile.ts,
// accountUsername), or the one the sheet asks for when the account has
// none (28 Nov 2026), else "Pilot"; the aircraft and the seat are set in
// Profile. Skip, at the top right, goes straight to the dashboard
// (20 Nov 2026, the user). Dark, like the dashboard.
import React, { useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";

import AccountSheet from "@/components/account/AccountSheet";
import type { SignedIn } from "@/components/account/AccountSheet.types";
import { useAccount } from "@/components/account/useAccount";
import { HOME, SPACING } from "@/components/flightgame/theme";

import { DEFAULT_USERNAME, newProfile, type TesterProfile } from "./profile";

const SHEET_GONE_MS = 800; // longer than the sheet's slide down

// `challenge`: Get started was pressed, so the Challenge opens next; Skip
// stops at the dashboard.
export default function Onboarding({ onDone }: { onDone: (p: TesterProfile, challenge: boolean) => void }) {
  const insets = useSafeAreaInsets();
  const account = useAccount();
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
        <View style={styles.badge}>
          <MaterialIcons name="flight-takeoff" size={44} color={HOME.onAccent} />
        </View>
        <Text style={styles.big}>Thank you</Text>
        <Text style={styles.lead}>for testing Raw Data Flight. Your feedback shapes what it becomes.</Text>
      </Animated.View>
      <Pressable
        onPress={() => (account.available ? setSignIn(true) : finish(null))}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
      >
        <Text style={styles.buttonText}>Get started</Text>
      </Pressable>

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
    color: HOME.accent,
    fontSize: 17,
    fontWeight: "600",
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
  badge: {
    width: 84,
    height: 84,
    borderRadius: 24,
    borderCurve: "continuous",
    backgroundColor: HOME.accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.sm,
  },
  big: {
    color: HOME.text,
    fontSize: 32,
    fontWeight: "700",
    lineHeight: 38,
  },
  lead: {
    color: HOME.text2,
    fontSize: 17,
    lineHeight: 23,
  },
  button: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    minHeight: 56,
    borderRadius: 28,
    borderCurve: "continuous",
    backgroundColor: HOME.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonPressed: {
    backgroundColor: HOME.accentPressed,
  },
  buttonText: {
    color: HOME.onAccent,
    fontSize: 17,
    fontWeight: "700",
  },
  // The sheet's own page: the system draws its rounded top.
  sheet: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: SPACING.xl + SPACING.sm,
    backgroundColor: HOME.sheet,
  },
});
