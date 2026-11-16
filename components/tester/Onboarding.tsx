// The beta tester's onboarding (decided 12 Nov 2026, the user): a thank
// you, then only what is needed, one question a screen: the username they
// want, a 4-digit PIN (twice), and the aircraft they fly now with their
// seat. It ends on the dashboard, which slides up as a sheet. Dark, like
// the dashboard; everything stays on the iPhone for now (profile.ts).
// The aircraft and the seat start unanswered (decided 14 Nov 2026, from
// the design critique: with A320 and FO preselected, a tester tapping
// straight through was recorded as that).
// It can be skipped (decided 16 Nov 2026, the user): "Skip for now" under
// the welcome's button and "Skip" at the top of each question; the
// dashboard then opens without a profile, which can be made later.
import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeIn, FadeInRight, FadeOutLeft } from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";

import { HOME, SPACING } from "@/components/flightgame/theme";

import { Dropdown, Segmented } from "./Choice";
import { AIRCRAFT, isPin, newProfile, ROLE_NAME, ROLES, USERNAME_MIN, usernameProblem, type Aircraft, type Role } from "./profile";

type Step = "welcome" | "username" | "pin" | "confirm" | "flying";
const ORDER: Step[] = ["welcome", "username", "pin", "confirm", "flying"];
const QUESTIONS = 3; // the dots: username, PIN, flying

const AIRCRAFT_LABEL = (a: Aircraft) => (a === "None" ? "None right now" : a === "Others" ? "Other aircraft" : `Airbus ${a}`);

export default function Onboarding({ onDone, onSkip }: { onDone: (p: ReturnType<typeof newProfile>) => void; onSkip: () => void }) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>("welcome");
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const [aircraft, setAircraft] = useState<Aircraft | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [tried, setTried] = useState(false); // to go on with a username that cannot be used
  const pinInput = useRef<React.ComponentRef<typeof TextInput>>(null);

  const index = ORDER.indexOf(step);
  const back = () => {
    if (step === "confirm") setAgain("");
    setStep(ORDER[Math.max(0, index - 1)]);
  };
  const problem = usernameProblem(username);
  // While it is only too short, the tester is still typing: the rule stays
  // a hint until they try to go on. Anything else wrong shows at once.
  const tooShort = username.trim().length < USERNAME_MIN;
  const showProblem = problem !== null && username.length > 0 && (!tooShort || tried);

  const onPin = (v: string) => {
    const digits = v.replace(/\D/g, "").slice(0, 4);
    setPin(digits);
    setMismatch(false);
    if (digits.length === 4) setTimeout(() => setStep("confirm"), 150);
  };
  const onAgain = (v: string) => {
    const digits = v.replace(/\D/g, "").slice(0, 4);
    setAgain(digits);
    if (digits.length < 4) return;
    if (digits === pin) {
      setTimeout(() => setStep("flying"), 150);
    } else {
      // Start the PIN over.
      setMismatch(true);
      setPin("");
      setAgain("");
      setTimeout(() => setStep("pin"), 350);
    }
  };
  const finish = () => {
    if (aircraft && role) onDone(newProfile({ username, pin, aircraft, role }));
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
          <Text style={styles.small}>
            Three quick questions and you are in. Everything stays on this iPhone. In a hurry? Skip them and answer later in Settings.
          </Text>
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
            onSubmitEditing={() => (problem ? setTried(true) : setStep("pin"))}
            style={styles.input}
            accessibilityLabel="Username"
          />
          <Text style={[styles.small, showProblem ? styles.error : null]} accessibilityLiveRegion="polite">
            {showProblem ? problem : "3 to 20 letters, numbers, dots, dashes or underscores"}
          </Text>
        </View>
      );
      action = { title: "Continue", enabled: !problem, onPress: () => setStep("pin") };
      break;
    case "pin":
    case "confirm": {
      const value = step === "pin" ? pin : again;
      body = (
        <View style={styles.question}>
          <Text style={styles.big}>{step === "pin" ? "Create a 4-digit PIN" : "Enter it again"}</Text>
          <Text style={[styles.lead, mismatch && step === "pin" ? styles.error : null]}>
            {mismatch && step === "pin"
              ? "The PINs did not match. Choose one again."
              : "With your username, it will bring your profile back on another iPhone once accounts arrive."}
          </Text>
          <Pressable onPress={() => pinInput.current?.focus()} style={styles.pinRow} accessibilityLabel={`PIN, ${value.length} of 4 digits`}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={[styles.pinBox, i === value.length && styles.pinBoxNext]}>
                {i < value.length ? <View style={styles.pinDot} /> : null}
              </View>
            ))}
          </Pressable>
          <TextInput
            key={step} // a fresh, focused field for each entry
            ref={pinInput}
            value={value}
            onChangeText={step === "pin" ? onPin : onAgain}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            maxLength={4}
            autoFocus
            caretHidden
            style={styles.hiddenInput}
          />
        </View>
      );
      break;
    }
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
      action = { title: "Finish", enabled: isPin(pin) && !problem && aircraft !== null && role !== null, onPress: finish };
      break;
  }

  const question = step === "welcome" ? -1 : step === "username" ? 0 : step === "flying" ? 2 : 1;
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.root, { paddingTop: insets.top + SPACING.sm, paddingBottom: Math.max(insets.bottom, SPACING.lg) }]}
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
        {step !== "welcome" ? (
          <Pressable onPress={onSkip} hitSlop={12} accessibilityRole="button" accessibilityLabel="Skip the questions" style={styles.skip}>
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        ) : (
          <View style={styles.back} />
        )}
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
      {step === "welcome" && (
        <Pressable onPress={onSkip} accessibilityRole="button" style={({ pressed }) => [styles.later, pressed && styles.laterPressed]}>
          <Text style={styles.laterText}>Skip for now</Text>
        </Pressable>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HOME.backdrop,
    paddingHorizontal: 24,
  },
  top: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  // Both ends as wide as each other, so the dots stay in the middle.
  back: {
    width: 52,
    height: 44,
    justifyContent: "center",
  },
  skip: {
    width: 52,
    height: 44,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  skipText: {
    color: HOME.accent,
    fontSize: 17,
    fontWeight: "600",
  },
  later: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    minHeight: 48,
    marginTop: SPACING.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  laterPressed: {
    opacity: 0.6,
  },
  laterText: {
    color: HOME.accent,
    fontSize: 17,
    fontWeight: "600",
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
  pinRow: {
    flexDirection: "row",
    gap: 14,
    marginTop: SPACING.xl,
    alignSelf: "center",
  },
  pinBox: {
    width: 58,
    height: 66,
    borderRadius: 16,
    borderCurve: "continuous",
    backgroundColor: HOME.field,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  pinBoxNext: {
    borderColor: HOME.accent,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: HOME.text,
  },
  hiddenInput: {
    position: "absolute",
    opacity: 0,
    width: 1,
    height: 1,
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
