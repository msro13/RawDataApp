// Signing in, on iPhone and iPad (decided 18 Nov 2026, the user): Apple's
// own button and sheet, or Google in an in-app browser; Apple and Google
// only, the email code gone, the text shorter and the buttons about the
// middle of the screen (21 Nov 2026, the user). Never required: the skip
// button carries on without an account (App Review 5.1.1, no login wall).
// It fills the space it is given: the text at the top, the buttons and the
// skip in the middle of the rest.
import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import * as AppleAuthentication from "expo-apple-authentication";
import { isClerkAPIResponseError, useAuth, useClerk, useSSO } from "@clerk/expo";
import { useSignInWithApple } from "@clerk/expo/apple";

import { HOME, SPACING } from "@/components/flightgame/theme";

import type { AccountSheetProps } from "./AccountSheet.types";
import { linkAccount } from "./api";

const messageOf = (e: unknown) =>
  isClerkAPIResponseError(e) ? (e.errors[0]?.longMessage ?? e.errors[0]?.message ?? "Something went wrong") : (e as Error)?.message ?? "Something went wrong";
const cancelled = (e: unknown) => (e as { code?: string })?.code === "ERR_REQUEST_CANCELED";

export default function AccountSheet({ onDone, skipLabel }: AccountSheetProps) {
  const { getToken } = useAuth();
  const clerk = useClerk();
  const { startAppleAuthenticationFlow } = useSignInWithApple();
  const { startSSOFlow } = useSSO();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Signed in: the account linked to this device's results, and its first
  // name passed on (the onboarding's username).
  const finish = async () => {
    await linkAccount(getToken);
    onDone({ firstName: clerk.user?.firstName ?? null });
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
      <View style={styles.space} />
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
});
