// Signing in, on iPhone and iPad (decided 18 Nov 2026, the user): Apple's
// own button and sheet, or Google in an in-app browser; Apple and Google
// only, the email code gone, the text shorter (21 Nov 2026, the user).
// Never required: the skip button carries on without an account (App
// Review 5.1.1, no login wall). It fills the space it is given: the text at
// the top, the buttons and the skip at the foot, in reach of the thumb (8
// Dec 2026, the user: they were about the middle of the screen); the name
// step's field and buttons too, riding up with the keyboard (KeyboardRoom).
//
// Signed in, it reports the account's name, read fresh (28 Nov 2026, the
// user: the name should be right at once). Still "Pilot", to an account
// with no name (Apple shares one only the first time an Apple ID signs in
// to the app), it asks for the name the ranking shows and keeps it on the
// account, for the pilot's other devices (the user's choice of that day).
import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedKeyboard, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import * as AppleAuthentication from "expo-apple-authentication";
import { isClerkAPIResponseError, useAuth, useClerk, useSSO } from "@clerk/expo";
import { useSignInWithApple } from "@clerk/expo/apple";

import { HOME, SPACING } from "@/components/flightgame/theme";
import {
  ACCOUNT_NAME_KEY,
  accountUsername,
  asksForName,
  DEFAULT_USERNAME,
  keptAccountName,
  USERNAME_MAX,
  USERNAME_MIN,
  usernameProblem,
} from "@/components/tester/profile";

import type { AccountSheetProps } from "./AccountSheet.types";
import { linkAccount } from "./api";

const messageOf = (e: unknown) =>
  isClerkAPIResponseError(e) ? (e.errors[0]?.longMessage ?? e.errors[0]?.message ?? "Something went wrong") : (e as Error)?.message ?? "Something went wrong";
const cancelled = (e: unknown) => (e as { code?: string })?.code === "ERR_REQUEST_CANCELED";

export default function AccountSheet({ onDone, skipLabel, currentName }: AccountSheetProps) {
  const { getToken } = useAuth();
  const clerk = useClerk();
  const { startAppleAuthenticationFlow } = useSignInWithApple();
  const { startSSOFlow } = useSSO();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false); // the name step
  const [name, setName] = useState("");
  const current = currentName ?? DEFAULT_USERNAME;

  // A username kept on the account; best effort (offline, the root's
  // AccountNameSync tries again with the next change).
  const keepOnAccount = async (n: string) => {
    const u = clerk.user;
    if (!u || keptAccountName(u.unsafeMetadata) === n) return;
    await u.update({ unsafeMetadata: { ...u.unsafeMetadata, [ACCOUNT_NAME_KEY]: n } }).catch(() => {});
  };

  // Signed in: the account linked to this device's results, and its name
  // passed on, read fresh (a new session's user can lag behind); asked for
  // when there is none and the pilot is still "Pilot".
  const finish = async () => {
    await linkAccount(getToken);
    await clerk.user?.reload().catch(() => {});
    const u = clerk.user;
    const accountName = accountUsername(u?.unsafeMetadata, u?.firstName);
    if (asksForName(current, accountName)) {
      setAsking(true);
      return;
    }
    // A name chosen on this device, for an account with none kept yet.
    if (current !== DEFAULT_USERNAME && keptAccountName(u?.unsafeMetadata) === null) await keepOnAccount(current);
    onDone({ name: accountName });
  };
  const run = (f: () => Promise<void>) => async () => {
    setBusy(true);
    setError(null);
    try {
      await f();
    } catch (e) {
      if (!cancelled(e)) setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const apple = run(async () => {
    const { createdSessionId, setActive } = await startAppleAuthenticationFlow();
    if (createdSessionId && setActive) {
      await setActive({ session: createdSessionId });
      await finish();
    }
  });
  const google = run(async () => {
    const { createdSessionId, setActive } = await startSSOFlow({ strategy: "oauth_google" });
    if (createdSessionId && setActive) {
      await setActive({ session: createdSessionId });
      await finish();
    }
  });

  // The name step: the one typed, kept on the account, becomes the username.
  const problem = usernameProblem(name);
  const confirmName = run(async () => {
    const n = name.trim();
    if (usernameProblem(n) !== null) return;
    await keepOnAccount(n);
    onDone({ name: n });
  });
  if (asking) {
    const showProblem = problem !== null && name.trim().length >= USERNAME_MIN;
    return (
      <KeyboardRoom>
        <Text style={styles.big}>Your name on the ranking</Text>
        <Text style={styles.lead}>Your account has no name the app can use. Choose the one other pilots see; you can change it in Profile.</Text>
        <View style={styles.space} />
        <View style={styles.buttons}>
          <TextInput
            value={name}
            onChangeText={setName}
            onSubmitEditing={() => void confirmName()}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username-new"
            textContentType="username"
            maxLength={USERNAME_MAX}
            returnKeyType="done"
            placeholder="Your name"
            placeholderTextColor={HOME.text3}
            style={styles.field}
            accessibilityLabel="Your name on the ranking"
          />
          <Text style={[styles.rule, showProblem && styles.error]} accessibilityLiveRegion="polite">
            {showProblem ? problem : `${USERNAME_MIN} to ${USERNAME_MAX} letters, numbers, dots, dashes or underscores`}
          </Text>
          <Button title="Continue" onPress={() => void confirmName()} disabled={busy || problem !== null} />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button title="Not now" plain onPress={() => onDone({ name: null })} disabled={busy} />
        </View>
      </KeyboardRoom>
    );
  }

  return (
    <View style={styles.root}>
      {/* The ranking is the reason to sign in (28 Nov 2026, the user: the Challenge first). */}
      <Text style={styles.big}>Join the ranking</Text>
      <Text style={styles.lead}>Put your softest Challenge on the board, and keep your results on any iPhone or iPad.</Text>

      <View style={styles.space} />
      <View style={styles.buttons}>
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
          cornerRadius={14}
          style={styles.appleButton}
          onPress={busy ? () => {} : apple}
        />
        <Button title="Continue with Google" onPress={google} disabled={busy} />
        {busy ? <ActivityIndicator color={HOME.text2} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title={skipLabel} plain onPress={() => onDone(null)} disabled={busy} />
      </View>
    </View>
  );
}

// The name step's page: as the keyboard comes up, room under the buttons
// as tall as the part of the keyboard over this page, taken from the space
// above them, so the field and the buttons ride up over the keyboard and
// the page keeps its height (in the onboarding's sheet and in Profile's
// scrolling one alike; React Native's KeyboardAvoidingView measures from
// its parent, wrong in a sheet). `gap`: from this page's foot to the
// screen's, measured.
function KeyboardRoom({ children }: { children: React.ReactNode }) {
  const keyboard = useAnimatedKeyboard();
  const { height } = useWindowDimensions();
  const gap = useSharedValue(0);
  const ref = React.useRef<React.ComponentRef<typeof View>>(null);
  const room = useAnimatedStyle(() => ({ height: Math.max(0, keyboard.height.get() - gap.get()) }));
  return (
    <View
      ref={ref}
      style={styles.root}
      onLayout={() => ref.current?.measureInWindow((_x, y, _w, h) => gap.set(Math.max(0, height - (y + h))))}
    >
      {children}
      <Animated.View style={[styles.room, room]} />
    </View>
  );
}

function Button({ title, onPress, disabled, plain }: { title: string; onPress: () => void; disabled?: boolean; plain?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        plain ? styles.plain : { backgroundColor: pressed ? HOME.cardPressed : HOME.card },
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.buttonText, plain && { color: HOME.accent }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: SPACING.md },
  big: { color: HOME.text, fontSize: 28, fontWeight: "700" },
  lead: { color: HOME.text2, fontSize: 16, lineHeight: 22 },
  space: { flex: 1 },
  buttons: { gap: SPACING.md },
  appleButton: { height: 52, width: "100%" },
  button: { minHeight: 52, borderRadius: 14, borderCurve: "continuous", alignItems: "center", justifyContent: "center", paddingHorizontal: SPACING.md },
  plain: { backgroundColor: "transparent" },
  disabled: { opacity: 0.4 },
  buttonText: { color: HOME.text, fontSize: 17, fontWeight: "600" },
  error: { color: HOME.red, fontSize: 15, lineHeight: 20 },
  field: {
    minHeight: 52,
    paddingHorizontal: SPACING.lg,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: HOME.field,
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
  rule: { color: HOME.text2, fontSize: 14, lineHeight: 19, paddingHorizontal: SPACING.xs },
  room: { marginTop: -SPACING.md }, // no gap of its own under the buttons
});
