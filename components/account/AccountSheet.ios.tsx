// Signing in, on iPhone and iPad (decided 18 Nov 2026, the user): Apple's
// own button and sheet, Google in an in-app browser, or an email and the
// 6-digit code Clerk sends. Never required: "Continue without account"
// carries on exactly as before (App Review 5.1.1, no login wall).
import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as AppleAuthentication from "expo-apple-authentication";
import { isClerkAPIResponseError, useAuth, useSSO } from "@clerk/expo";
import { useSignInWithApple } from "@clerk/expo/apple";
import { useSignIn, useSignUp } from "@clerk/expo/legacy";

import { HOME, SPACING } from "@/components/flightgame/theme";

import { linkAccount } from "./api";

type Props = { onDone: () => void; skipLabel: string };

const messageOf = (e: unknown) =>
  isClerkAPIResponseError(e) ? (e.errors[0]?.longMessage ?? e.errors[0]?.message ?? "Something went wrong") : (e as Error)?.message ?? "Something went wrong";
const cancelled = (e: unknown) => (e as { code?: string })?.code === "ERR_REQUEST_CANCELED";

export default function AccountSheet({ onDone, skipLabel }: Props) {
  const { getToken } = useAuth();
  const { startAppleAuthenticationFlow } = useSignInWithApple();
  const { startSSOFlow } = useSSO();
  const signInState = useSignIn();
  const signUpState = useSignUp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  // Where the code was sent: an existing account signs in, a new one signs up.
  const [codeFor, setCodeFor] = useState<"signIn" | "signUp" | null>(null);

  const finish = async () => {
    await linkAccount(getToken);
    onDone();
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

  const sendCode = run(async () => {
    if (!signInState.isLoaded || !signUpState.isLoaded) return;
    const address = email.trim();
    try {
      const attempt = await signInState.signIn.create({ identifier: address });
      const factor = attempt.supportedFirstFactors?.find((f) => f.strategy === "email_code");
      if (!factor || !("emailAddressId" in factor)) throw new Error("This account cannot sign in with an email code.");
      await signInState.signIn.prepareFirstFactor({ strategy: "email_code", emailAddressId: factor.emailAddressId });
      setCodeFor("signIn");
    } catch (e) {
      if (!(isClerkAPIResponseError(e) && e.errors[0]?.code === "form_identifier_not_found")) throw e;
      // No account with this address yet: make one.
      await signUpState.signUp.create({ emailAddress: address });
      await signUpState.signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setCodeFor("signUp");
    }
  });
  const verifyCode = run(async () => {
    if (!signInState.isLoaded || !signUpState.isLoaded) return;
    const result =
      codeFor === "signIn"
        ? await signInState.signIn.attemptFirstFactor({ strategy: "email_code", code: code.trim() })
        : await signUpState.signUp.attemptEmailAddressVerification({ code: code.trim() });
    if (result.status !== "complete" || !result.createdSessionId) throw new Error("That code did not finish the sign-in. Try again.");
    await (codeFor === "signIn" ? signInState.setActive : signUpState.setActive)({ session: result.createdSessionId });
    await finish();
  });

  return (
    <View style={styles.root}>
      <Text style={styles.big}>Save your progress</Text>
      <Text style={styles.lead}>
        With an account, your results stay with you when you reinstall the app or use another iPhone or iPad. It is optional.
      </Text>

      {codeFor === null ? (
        <>
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={14}
            style={styles.appleButton}
            onPress={busy ? () => {} : apple}
          />
          <Button title="Continue with Google" onPress={google} disabled={busy} />

          <Text style={styles.or}>or with your email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            placeholderTextColor={HOME.text3}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={sendCode}
            style={styles.field}
            accessibilityLabel="Email"
          />
          <Button title="Email me a code" onPress={sendCode} disabled={busy || !/^\S+@\S+\.\S+$/.test(email.trim())} />
        </>
      ) : (
        <>
          <Text style={styles.lead}>Enter the 6-digit code sent to {email.trim()}.</Text>
          <TextInput
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            placeholderTextColor={HOME.text3}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            autoFocus
            style={[styles.field, styles.code]}
            accessibilityLabel="Code"
          />
          <Button title="Continue" onPress={verifyCode} disabled={busy || code.length !== 6} />
          <Button
            title="Use another email"
            plain
            onPress={() => {
              setCodeFor(null);
              setCode("");
              setError(null);
            }}
            disabled={busy}
          />
        </>
      )}

      {busy ? <ActivityIndicator color={HOME.text2} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button title={skipLabel} plain onPress={onDone} disabled={busy} />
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
  root: { gap: SPACING.md },
  big: { color: HOME.text, fontSize: 28, fontWeight: "700" },
  lead: { color: HOME.text2, fontSize: 16, lineHeight: 22 },
  appleButton: { height: 52, width: "100%" },
  button: { minHeight: 52, borderRadius: 14, borderCurve: "continuous", alignItems: "center", justifyContent: "center", paddingHorizontal: SPACING.md },
  plain: { backgroundColor: "transparent" },
  disabled: { opacity: 0.4 },
  buttonText: { color: HOME.text, fontSize: 17, fontWeight: "600" },
  or: { color: HOME.text2, fontSize: 13, textAlign: "center", marginTop: SPACING.sm, textTransform: "uppercase", letterSpacing: 0.6 },
  field: {
    minHeight: 52,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: HOME.field,
    color: HOME.text,
    fontSize: 17,
    paddingHorizontal: SPACING.md,
  },
  code: { fontSize: 28, letterSpacing: 8, textAlign: "center", fontVariant: ["tabular-nums"] },
  error: { color: HOME.red, fontSize: 15, lineHeight: 20 },
});
