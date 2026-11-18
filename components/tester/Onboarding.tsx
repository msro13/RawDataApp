// The beta tester's onboarding (decided 12 Nov 2026, the user): a thank
// you, then only what is needed, one question a screen: the username they
// want, and the aircraft they fly now with their seat. It ends on the
// dashboard, which slides up as a sheet. Dark, like the dashboard; the
// profile stays on the device (profile.ts).
// On iOS (decided 18 Nov 2026, the user), a last, optional step offers an
// account (components/account) to keep the profile, its "Continue without
// account" as large as the sign-in (no login wall, App Review 5.1.1); the
// welcome offers a sign-in to a tester who already has one. The 4-digit
// PIN of the first onboardings is gone.
// The aircraft and the seat start unanswered (decided 14 Nov 2026, from
// the design critique: with A320 and FO preselected, a tester tapping
// straight through was recorded as that).
import React, { useEffect, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeInRight, FadeOutLeft } from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";

import { HOME, SPACING } from "@/components/flightgame/theme";

import { Dropdown, Segmented } from "./Choice";
import { AIRCRAFT, newProfile, ROLE_NAME, ROLES, USERNAME_MIN, usernameProblem, type Aircraft, type Role, type TesterProfile } from "./profile";

type Step = "welcome" | "username" | "flying" | "save";
const ORDER: Step[] = ["welcome", "username", "flying", "save"];

const AIRCRAFT_LABEL = (a: Aircraft) => (a === "None" ? "None right now" : a === "Others" ? "Other aircraft" : `Airbus ${a}`);

// `onAnswers`: the profile, once the questions are answered (saved at
// once, so an account signed in to at the last step keeps it); `onDone`:
// on to the dashboard.
export default function Onboarding({ onAnswers, onDone }: { onAnswers: (p: TesterProfile) => void; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardShown();
  const router = useRouter();
  const account = useAccount();
  const [step, setStep] = useState<Step>("welcome");
  const [username, setUsername] = useState("");
  const [aircraft, setAircraft] = useState<Aircraft | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [tried, setTried] = useState(false); // to go on with a username that cannot be used
  // The account step, on iOS for a tester not signed in yet.
  const offerAccount = account.available && !account.signedIn;
  const questions = offerAccount ? 3 : 2; // the dots

  // Signed in at the last step: on to the dashboard.
  useEffect(() => {
    if (step === "save" && account.signedIn) onDone();
  }, [step, account.signedIn, onDone]);

  const index = ORDER.indexOf(step);
  const back = () => setStep(ORDER[Math.max(0, index - 1)]);
  const problem = usernameProblem(username);
  // While it is only too short, the tester is still typing: the rule stays
  // a hint until they try to go on. Anything else wrong shows at once.
  const tooShort = username.trim().length < USERNAME_MIN;
  const showProblem = problem !== null && username.length > 0 && (!tooShort || tried);

  const finish = () => {
    if (!aircraft || !role) return;
    onAnswers(newProfile({ username, aircraft, role }));
    if (offerAccount) setStep("save");
    else onDone();
  };

  let body: React.ReactNode;
  let action: { title: string; enabled: boolean; onPress: () => void } | null = null;
  switch (step) {
    case "welcome":
      body = (
        <View style={styles.welcome}>
          <View style={styles.badge}>
            <MaterialIcons name="flight-takeoff" size={44} color={HOME.text} />
          </View>
          <Text style={styles.big}>Thank you for testing Raw Data Flight</Text>
          <Text style={styles.lead}>
            You are one of the first pilots to fly it. Your flights and feedback shape what it becomes.
          </Text>
          <Text style={styles.small}>Two quick questions and you are in. Everything stays on this iPhone.</Text>
          {account.available && !account.signedIn ? (
            <Pressable onPress={() => router.push("/sign-in")} accessibilityRole="button" hitSlop={8} style={styles.link}>
              <Text style={styles.linkText}>Already have an account? Sign in</Text>
            </Pressable>
          ) : null}
        </View>
      );
      action = { title: "Get started", enabled: true, onPress: () => setStep("username") };
      break;
    case "username":
      body = (
        <View style={styles.question}>
          <Text style={styles.big}>Choose a username</Text>
          <Text style={styles.lead}>Your name in the app. It goes on the feedback you send.</Text>
          <TextInput
            value={username}
            onChangeText={(v) => {
              setUsername(v);
              setTried(false);
            }}
            placeholder="e.g. ana.pilot"
            placeholderTextColor={HOME.text3}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username-new"
            textContentType="username"
            maxLength={20}
            autoFocus
            returnKeyType="next"
            onSubmitEditing={() => (problem ? setTried(true) : setStep("flying"))}
            style={styles.input}
            accessibilityLabel="Username"
          />
          <Text style={[styles.small, showProblem ? styles.error : null]} accessibilityLiveRegion="polite">
            {showProblem ? problem : "3 to 20 letters, numbers, dots, dashes or underscores"}
          </Text>
        </View>
      );
      action = { title: "Continue", enabled: !problem, onPress: () => setStep("flying") };
      break;
    case "flying":
      body = (
        <View style={styles.question}>
          <Text style={styles.big}>What do you fly?</Text>
          <Text style={styles.lead}>So we know who is testing. You can change it later in Profile.</Text>
          <Text style={styles.label}>CURRENT AIRCRAFT</Text>
          <Dropdown
            value={aircraft}
            options={AIRCRAFT}
            label="Current aircraft"
            onChange={setAircraft}
            labelOf={AIRCRAFT_LABEL}
            placeholder="Choose your aircraft"
          />
          <Text style={styles.label}>SEAT</Text>
          <Segmented value={role} options={ROLES} label="Seat" onChange={setRole} labelOf={(r) => (r === "FO" ? "FO" : ROLE_NAME[r])} />
        </View>
      );
      action = { title: offerAccount ? "Continue" : "Finish", enabled: !problem && aircraft !== null && role !== null, onPress: finish };
      break;
    case "save":
      // Two choices of the same size: an account is never required.
      body = (
        <View style={styles.question}>
          <View style={styles.badge}>
            <MaterialIcons name="cloud-done" size={44} color={HOME.text} />
          </View>
          <Text style={styles.big}>Save your progress?</Text>
          <Text style={styles.lead}>
            Sign in with Apple, Google or your email to keep your profile: it comes back on another iPhone or after a reinstall.
          </Text>
          <Text style={styles.small}>Optional. You can sign in later in Profile.</Text>
          <View style={styles.choices}>
            <Pressable
              onPress={() => router.push("/sign-in")}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
            >
              <Text style={styles.buttonText}>Sign in</Text>
            </Pressable>
            <Pressable
              onPress={onDone}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, styles.buttonPlain, pressed && styles.buttonPlainPressed]}
            >
              <Text style={styles.buttonText}>Continue without account</Text>
            </Pressable>
          </View>
        </View>
      );
      break;
  }

  // Back from the account step would ask the questions again for a
  // profile already saved: the step has no back button.
  const question = step === "welcome" ? -1 : step === "username" ? 0 : step === "flying" ? 1 : 2;
  return (
    // The bottom padding is the inner view's: on iOS the keyboard-avoiding
    // view sets its own to the keyboard's height, 0 without a keyboard, so
    // the button sat on the home indicator (TestFlight 1.8.0, 18 Nov 2026).
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.root}>
      <View
        style={[
          styles.inner,
          { paddingTop: insets.top + SPACING.sm, paddingBottom: keyboard ? SPACING.md : Math.max(insets.bottom, SPACING.lg) + SPACING.sm },
        ]}
      >
        <View style={styles.top}>
          {step !== "welcome" && step !== "save" ? (
            <Pressable onPress={back} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
              <MaterialIcons name="chevron-left" size={32} color={HOME.text} />
            </Pressable>
          ) : (
            <View style={styles.back} />
          )}
          {question >= 0 && (
            <View style={styles.dots} accessibilityLabel={`Step ${question + 1} of ${questions}`}>
              {Array.from({ length: questions }, (_, i) => (
                <View key={i} style={[styles.dot, i <= question && styles.dotOn]} />
              ))}
            </View>
          )}
          <View style={styles.back} />
        </View>
        <Animated.View key={step} entering={step === "welcome" ? FadeIn.duration(400) : FadeInRight.duration(260)} exiting={FadeOutLeft.duration(160)} style={styles.body}>
          {body}
        </Animated.View>
        {action && (
          <Pressable
            onPress={action.onPress}
            disabled={!action.enabled}
            accessibilityRole="button"
            accessibilityState={{ disabled: !action.enabled }}
            style={({ pressed }) => [styles.button, !action.enabled && styles.buttonOff, pressed && styles.buttonPressed]}
          >
            <Text style={styles.buttonText}>{action.title}</Text>
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

// Whether the keyboard is up: the button then sits just above it.
function useKeyboardShown(): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setShown(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return shown;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HOME.backdrop,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 24,
  },
  top: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: {
    width: 44,
    height: 44,
    justifyContent: "center",
  },
  dots: {
    flexDirection: "row",
    gap: 6,
  },
  dot: {
    width: 28,
    height: 4,
    borderRadius: 2,
    backgroundColor: HOME.field,
  },
  dotOn: {
    backgroundColor: HOME.accent,
  },
  body: {
    flex: 1,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  welcome: {
    flex: 1,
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
  question: {
    paddingTop: 36,
    gap: SPACING.md,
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
  small: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 19,
  },
  error: {
    color: HOME.red,
  },
  label: {
    color: HOME.text2,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.6,
    marginTop: SPACING.md,
  },
  input: {
    marginTop: SPACING.md,
    minHeight: 56,
    paddingHorizontal: SPACING.lg,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: HOME.field,
    color: HOME.text,
    fontSize: 20,
    fontWeight: "600",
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
  buttonOff: {
    opacity: 0.35,
  },
  buttonPressed: {
    backgroundColor: HOME.accentPressed,
  },
  buttonPlain: {
    backgroundColor: HOME.card,
  },
  buttonPlainPressed: {
    backgroundColor: HOME.cardPressed,
  },
  choices: {
    gap: SPACING.md,
    marginTop: SPACING.xl,
  },
  link: {
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
  },
  linkText: {
    color: HOME.accent,
    fontSize: 17,
    fontWeight: "600",
  },
  buttonText: {
    color: HOME.onAccent,
    fontSize: 17,
    fontWeight: "700",
  },
});
