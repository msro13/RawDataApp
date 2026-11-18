import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";
import { STICK_SENSITIVITIES, type StickSensitivity } from "@/components/flightgame/controls/sensitivity";
import { DEFAULT_CHOICES } from "@/components/flightgame/setup/choices";
import { savedChoices, saveChoices } from "@/components/flightgame/setup/saved";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { confirmAction } from "@/components/tasksharing/confirm";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import { Dropdown, Segmented } from "@/components/tester/Choice";
import CircleButton from "@/components/tester/CircleButton";
import { initialsOf } from "@/components/tester/CircleButton.types";
import { AIRCRAFT, ROLE_NAME, ROLES, type Aircraft } from "@/components/tester/profile";
import Sheet from "@/components/tester/Sheet";
import { resetProfile, saveProfile, useTesterProfile } from "@/components/tester/store";

const AIRCRAFT_LABEL = (a: Aircraft) => (a === "None" ? "None right now" : a === "Others" ? "Other aircraft" : `Airbus ${a}`);

// The tester's profile, a modal sheet from the avatar on Home (decided 13
// Nov 2026, the user: four tabs, Profile behind the avatar): what they fly
// (editable), the sidestick's sensitivity, the account on iOS (Clerk,
// optional: sign in, sign out, delete it, App Review 5.1.1(v); the PIN row
// went with the PIN, 18 Nov 2026), the app's pages, and a reset back to
// the onboarding.
export default function ProfileScreen() {
  const router = useRouter();
  const profile = useTesterProfile();
  const account = useAccount();
  const [sens, setSens] = useState<StickSensitivity>(() => (savedChoices() ?? DEFAULT_CHOICES).sens);
  const done = (
    <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" style={styles.done}>
      <Text style={styles.doneText}>Done</Text>
    </Pressable>
  );
  if (!profile) return <Sheet title="Profile" modal right={done}>{null}</Sheet>;

  const since = new Date(profile.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  return (
    <Sheet title="Profile" modal right={done}>
      <View style={styles.who}>
        <CircleButton initials={initialsOf(profile.username)} label={profile.username} size={84} onPress={() => {}} />
        <Text style={styles.name}>{profile.username}</Text>
        <Text style={styles.since}>Beta tester since {since}</Text>
      </View>

      <SectionLabel>Current aircraft</SectionLabel>
      <Dropdown
        value={profile.aircraft}
        options={AIRCRAFT}
        label="Current aircraft"
        onChange={(aircraft) => saveProfile({ ...profile, aircraft })}
        labelOf={AIRCRAFT_LABEL}
      />
      <SectionLabel>Seat</SectionLabel>
      <Segmented
        value={profile.role}
        options={ROLES}
        label="Seat"
        onChange={(role) => saveProfile({ ...profile, role })}
        labelOf={(r) => (r === "FO" ? "FO" : ROLE_NAME[r])}
      />

      <SectionLabel>Sidestick sensitivity</SectionLabel>
      <Segmented
        value={sens}
        options={STICK_SENSITIVITIES.map((s) => s.value)}
        label="Sidestick sensitivity"
        onChange={(v) => {
          setSens(v);
          saveChoices({ ...(savedChoices() ?? DEFAULT_CHOICES), sens: v });
        }}
        labelOf={(v) => STICK_SENSITIVITIES.find((s) => s.value === v)?.label ?? v}
      />

      {account.available ? (
        <>
          <SectionLabel>Account</SectionLabel>
          {account.signedIn ? (
            <Card>
              <Row first icon="account-circle" tint={HOME.green} title={account.email ?? account.name ?? "Signed in"} detail="Your profile is kept on this account." />
              <Row icon="logout" tint="#8E8E93" title="Sign out" onPress={() => void account.signOut()} />
              <Row
                destructive
                icon="delete"
                title="Delete account"
                onPress={() =>
                  confirmAction(
                    "Delete your account?",
                    "Your account and the profile kept on it are deleted for good. This iPhone keeps its own profile and history, without an account.",
                    "Delete",
                    () =>
                      account.deleteAccount().catch((e: Error) =>
                        Alert.alert("The account was not deleted", e.message || "Try again in a moment.")
                      )
                  )
                }
              />
            </Card>
          ) : (
            <Card>
              <Row
                first
                icon="cloud-upload"
                title="Sign in"
                detail="Optional. Keeps your profile on an account, so it comes back on another iPhone or after a reinstall."
                onPress={() => router.push("/sign-in")}
              />
            </Card>
          )}
        </>
      ) : null}

      <SectionLabel>About</SectionLabel>
      <Card>
        <Row first icon="privacy-tip" tint="#8E8E93" title="Privacy policy" onPress={() => router.push("/privacy")} />
        <Row icon="help" tint="#8E8E93" title="Support" onPress={() => router.push("/support")} />
        <Row icon="info" tint="#8E8E93" title="Version" value={Constants.expoConfig?.version ?? "–"} />
      </Card>

      <Card style={{ marginTop: SPACING.md }}>
        <Row
          first
          destructive
          icon="logout"
          title="Reset tester profile"
          onPress={() =>
            confirmAction(
              "Reset your tester profile?",
              account.signedIn
                ? "You are signed out, your username, aircraft and seat are removed from this iPhone and the onboarding starts again. Your account, your procedures and your practice history stay."
                : "Your username, aircraft and seat are removed from this iPhone and the onboarding starts again. Your procedures and practice history stay.",
              "Reset",
              async () => {
                // Signed out first: the account's copy would bring the profile straight back.
                if (account.signedIn) await account.signOut().catch(() => {});
                resetProfile();
                router.replace("/onboarding");
              }
            )
          }
        />
      </Card>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  done: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: SPACING.sm,
  },
  doneText: {
    color: HOME.accent,
    fontSize: 17,
    fontWeight: "600",
  },
  who: {
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: -SPACING.sm,
    marginBottom: SPACING.sm,
  },
  name: {
    color: HOME.text,
    fontSize: 24,
    fontWeight: "700",
    marginTop: SPACING.xs,
  },
  since: {
    color: HOME.text2,
    fontSize: 15,
  },
});
