// The sign-in offer, a dark sheet in the HOME palette (the modal route
// app/sign-in.tsx, opened from the onboarding and Profile). Three ways in,
// all Clerk's, and a way out as plain as any of them, so it is never a
// login wall (App Review 5.1.1):
//   - Apple: the system's own sheet (expo-apple-authentication), its token
//     handed to Clerk; no browser.
//   - Google: Clerk's browser flow in an in-app browser, back through
//     flighttrain://sso-callback.
//   - Email: a 6-digit code, no password. An address Clerk does not know
//     becomes a new account; one it knows signs in.
import { isClerkAPIResponseError, useSignIn, useSignUp, useSSO } from "@clerk/expo";
import { useSignInWithApple } from "@clerk/expo/apple";
import { FontAwesome } from "@expo/vector-icons";
import * as AppleAuthentication from "expo-apple-authentication";
import { makeRedirectUri } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { HOME, SPACING } from "@/components/flightgame/theme";
import Sheet from "@/components/tester/Sheet";

const PRIVACY_URL = "https://raw-data.expo.app/privacy";
const BUTTON_HEIGHT = 52;

type Busy = null | "apple" | "google" | "email";

// The reason Clerk gives, in a sentence for the tester.
function reason(e: unknown): string {
  if (isClerkAPIResponseError(e)) return e.errors[0]?.longMessage || e.errors[0]?.message || e.message;
  if (e && typeof e === "object" && "longMessage" in e && typeof e.longMessage === "string") return e.longMessage;
  return e instanceof Error ? e.message : "Something went wrong. Try again.";
}
function codeOf(e: unknown): string | undefined {
  if (isClerkAPIResponseError(e)) return e.errors[0]?.code;
  return e && typeof e === "object" && "code" in e && typeof e.code === "string" ? e.code : undefined;
}

export default function SignInSheet({ onClose }: { onClose: () => void }) {
  const { startAppleAuthenticationFlow } = useSignInWithApple();
  const { startSSOFlow } = useSSO();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  // Where the code was sent from: a sign-in (Clerk knows the address) or a
  // sign-up (a new account).
  const [sent, setSent] = useState<null | "signIn" | "signUp">(null);

  // The in-app browser opens faster when it is warmed up.
  useEffect(() => {
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  const run = async (which: Exclude<Busy, null>, work: () => Promise<boolean>) => {
    setBusy(which);
    setError(null);
    try {
      if (await work()) onClose();
    } catch (e) {
      setError(reason(e));
    } finally {
      setBusy(null);
    }
  };

  const apple = () =>
    run("apple", async () => {
      const { createdSessionId, setActive } = await startAppleAuthenticationFlow();
      if (!createdSessionId || !setActive) return false; // cancelled
      await setActive({ session: createdSessionId });
      return true;
    });

  const google = () =>
    run("google", async () => {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: "oauth_google",
        redirectUrl: makeRedirectUri({ scheme: "flighttrain", path: "sso-callback" }),
      });
      if (!createdSessionId || !setActive) return false; // cancelled
      await setActive({ session: createdSessionId });
      return true;
    });

  const address = email.trim();
  const sendCode = () =>
    run("email", async () => {
      if (!signIn || !signUp) throw new Error("Clerk is still starting. Try again in a moment.");
      const { error: inError } = await signIn.emailCode.sendCode({ emailAddress: address });
      if (!inError) {
        setSent("signIn");
        return false;
      }
      if (codeOf(inError) !== "form_identifier_not_found") throw inError;
      // A new tester: an account for this address.
      const created = await signUp.create({ emailAddress: address });
      if (created.error) throw created.error;
      const { error: upError } = await signUp.verifications.sendEmailCode();
      if (upError) throw upError;
      setSent("signUp");
      return false;
    });

  const verify = () =>
    run("email", async () => {
      if (!signIn || !signUp) throw new Error("Clerk is still starting. Try again in a moment.");
      if (sent === "signIn") {
        const { error: e } = await signIn.emailCode.verifyCode({ code });
        if (e) throw e;
        if (signIn.status !== "complete") throw new Error("This sign-in needs a step the app does not offer. Try Apple or Google.");
        const done = await signIn.finalize();
        if (done.error) throw done.error;
      } else {
        const { error: e } = await signUp.verifications.verifyEmailCode({ code });
        if (e) throw e;
        if (signUp.status !== "complete") throw new Error("This account needs a detail the app does not ask for. Try Apple or Google.");
        const done = await signUp.finalize();
        if (done.error) throw done.error;
      }
      return true;
    });

  const anotherEmail = () => {
    setSent(null);
    setCode("");
    setError(null);
  };

  const cancel = (
    <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" style={styles.cancel}>
      <Text style={styles.cancelText}>Cancel</Text>
    </Pressable>
  );
  const disabled = busy !== null;

  return (
    <Sheet title="Account" modal right={cancel}>
      <Text style={styles.lead}>
        Keep your profile on an account: it comes back on another iPhone or after a reinstall. Optional: the app works the same without
        one.
      </Text>

      <View style={[styles.apple, disabled && styles.off]} pointerEvents={disabled ? "none" : "auto"}>
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
          cornerRadius={BUTTON_HEIGHT / 2}
          style={styles.appleButton}
          onPress={apple}
        />
      </View>

      <Pressable
        onPress={google}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Continue with Google"
        style={({ pressed }) => [styles.button, styles.light, pressed && styles.lightPressed, disabled && styles.off]}
      >
        {busy === "google" ? (
          <ActivityIndicator color={HOME.backdrop} />
        ) : (
          <>
            <FontAwesome name="google" size={18} color={HOME.backdrop} />
            <Text style={styles.lightText}>Continue with Google</Text>
          </>
        )}
      </Pressable>

      <View style={styles.or}>
        <View style={styles.rule} />
        <Text style={styles.orText}>or with your email</Text>
        <View style={styles.rule} />
      </View>

      {sent === null ? (
        <>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            placeholderTextColor={HOME.text3}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={() => address.includes("@") && !disabled && sendCode()}
            editable={!disabled}
            style={styles.input}
            accessibilityLabel="Email address"
          />
          <Pressable
            onPress={sendCode}
            disabled={disabled || !address.includes("@")}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.accent, pressed && styles.accentPressed, (disabled || !address.includes("@")) && styles.off]}
          >
            {busy === "email" ? <ActivityIndicator color={HOME.onAccent} /> : <Text style={styles.accentText}>Email me a code</Text>}
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.small}>Enter the 6-digit code sent to {address}.</Text>
          <TextInput
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            placeholderTextColor={HOME.text3}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            editable={!disabled}
            style={[styles.input, styles.code]}
            accessibilityLabel="Code from the email"
          />
          <Pressable
            onPress={verify}
            disabled={disabled || code.length !== 6}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.accent, pressed && styles.accentPressed, (disabled || code.length !== 6) && styles.off]}
          >
            {busy === "email" ? <ActivityIndicator color={HOME.onAccent} /> : <Text style={styles.accentText}>Sign in</Text>}
          </Pressable>
          <Pressable onPress={anotherEmail} disabled={disabled} accessibilityRole="button" hitSlop={8} style={styles.link}>
            <Text style={styles.linkText}>Use another email</Text>
          </Pressable>
        </>
      )}

      {error ? (
        <Text style={[styles.small, styles.error]} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      {/* As plain and as large as the ways in: no login wall. */}
      <Pressable
        onPress={onClose}
        disabled={disabled}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, styles.plain, pressed && styles.plainPressed, { marginTop: SPACING.lg }]}
      >
        <Text style={styles.plainText}>Continue without account</Text>
      </Pressable>

      <Text style={styles.small}>
        Your account holds your email, your name if Apple or Google gives it, and your tester profile. You can delete it in Profile.{" "}
        <Text style={styles.inlineLink} onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_URL)} accessibilityRole="link">
          Privacy policy
        </Text>
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  cancel: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: SPACING.sm,
  },
  cancelText: {
    color: HOME.accent,
    fontSize: 17,
  },
  lead: {
    color: HOME.text2,
    fontSize: 17,
    lineHeight: 23,
    marginBottom: SPACING.sm,
  },
  small: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 19,
  },
  error: {
    color: HOME.red,
  },
  apple: {
    height: BUTTON_HEIGHT,
  },
  appleButton: {
    width: "100%",
    height: BUTTON_HEIGHT,
  },
  button: {
    minHeight: BUTTON_HEIGHT,
    borderRadius: BUTTON_HEIGHT / 2,
    borderCurve: "continuous",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
  },
  light: {
    backgroundColor: HOME.text,
  },
  lightPressed: {
    opacity: 0.8,
  },
  lightText: {
    color: HOME.backdrop,
    fontSize: 17,
    fontWeight: "600",
  },
  accent: {
    backgroundColor: HOME.accent,
  },
  accentPressed: {
    backgroundColor: HOME.accentPressed,
  },
  accentText: {
    color: HOME.onAccent,
    fontSize: 17,
    fontWeight: "600",
  },
  plain: {
    backgroundColor: HOME.card,
  },
  plainPressed: {
    backgroundColor: HOME.cardPressed,
  },
  plainText: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
  off: {
    opacity: 0.4,
  },
  or: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    marginVertical: SPACING.sm,
  },
  rule: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: HOME.edge,
  },
  orText: {
    color: HOME.text2,
    fontSize: 14,
  },
  input: {
    minHeight: BUTTON_HEIGHT,
    paddingHorizontal: SPACING.lg,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: HOME.field,
    color: HOME.text,
    fontSize: 17,
  },
  code: {
    fontSize: 24,
    fontWeight: "600",
    letterSpacing: 8,
    textAlign: "center",
  },
  link: {
    alignSelf: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  linkText: {
    color: HOME.accent,
    fontSize: 16,
  },
  inlineLink: {
    color: HOME.accent,
  },
});
