// The beta tester's onboarding (decided 12 Nov 2026, the user): a thank
// you, then only what is needed, one question a screen: the username they
// want, and the aircraft they fly now with their seat. It ends on the
// dashboard, which slides up as a sheet. Dark, like the dashboard;
// everything stays on the iPhone for now (profile.ts).
// Skip, at the top right of every screen, goes straight to the dashboard
// with what is answered so far, the rest left for Profile; the 4-digit PIN
// it asked for between the two questions is gone (decided 20 Nov 2026, the
// user).
// The aircraft and the seat start unanswered (decided 14 Nov 2026, from
// the design critique: with A320 and FO preselected, a tester tapping
// straight through was recorded as that).
import React, { useEffect, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeInRight, FadeOutLeft } from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";

import { HOME, SPACING } from "@/components/flightgame/theme";

import { Dropdown, Segmented } from "./Choice";
import { AIRCRAFT, newProfile, ROLE_NAME, ROLES, skippedProfile, USERNAME_MIN, usernameProblem, type Aircraft, type Role, type TesterProfile } from "./profile";

type Step = "welcome" | "username" | "flying";
const ORDER: Step[] = ["welcome", "username", "flying"];
const QUESTIONS = 2; // the dots: username, flying

const AIRCRAFT_LABEL = (a: Aircraft) => (a === "None" ? "None right now" : a === "Others" ? "Other aircraft" : `Airbus ${a}`);

export default function Onboarding({ onDone }: { onDone: (p: TesterProfile) => void }) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardShown();
  const [step, setStep] = useState<Step>("welcome");
  const [username, setUsername] = useState("");
  const [aircraft, setAircraft] = useState<Aircraft | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [tried, setTried] = useState(false); // to go on with a username that cannot be used

  const index = ORDER.indexOf(step);
  const back = () => setStep(ORDER[Math.max(0, index - 1)]);
  const problem = usernameProblem(username);
  // While it is only too short, the tester is still typing: the rule stays
  // a hint until they try to go on. Anything else wrong shows at once.
  const tooShort = username.trim().length < USERNAME_MIN;
  const showProblem = problem !== null && username.length > 0 && (!tooShort || tried);

  const finish = () => {
    if (aircraft && role) onDone(newProfile({ username, aircraft, role }));
  };
  // Straight to the dashboard with what is answered.
  const skip = () => {
    Keyboard.dismiss();
    onDone(skippedProfile({ username, aircraft, role }));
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
          <Text style={styles.small}>Two quick questions and you are in, or skip them. Everything stays on this iPhone.</Text>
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
      action = { title: "Finish", enabled: !problem && aircraft !== null && role !== null, onPress: finish };
      break;
  }

  const question = index - 1; // the welcome: none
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
          {step !== "welcome" ? (
            <Pressable onPress={back} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
              <MaterialIcons name="chevron-left" size={32} color={HOME.text} />
            </Pressable>
          ) : (
            <View style={styles.back} />
          )}
          {question >= 0 && (
            <View style={styles.dots} accessibilityLabel={`Question ${question + 1} of ${QUESTIONS}`}>
              {Array.from({ length: QUESTIONS }, (_, i) => (
                <View key={i} style={[styles.dot, i <= question && styles.dotOn]} />
              ))}
            </View>
          )}
          <Pressable
            onPress={skip}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityHint="Goes straight to Home. You can answer in Profile later."
            style={styles.skip}
          >
            {({ pressed }) => <Text style={[styles.skipText, pressed && styles.skipPressed]}>Skip</Text>}
          </Pressable>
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
  buttonText: {
    color: HOME.onAccent,
    fontSize: 17,
    fontWeight: "700",
  },
});
