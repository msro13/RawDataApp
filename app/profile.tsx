import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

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
// Nov 2026, the user: Profile behind the avatar): who they are and what
// they fly (editable), the PIN kept for the account to come, and a reset
// back to the onboarding. The sidestick's sensitivity and the app's pages
// moved to the Settings tab (16 Nov 2026). Before there is a profile (the
// onboarding skipped): what a profile is for, and the way to make one.
export default function ProfileScreen() {
  const router = useRouter();
  const profile = useTesterProfile();
  const done = (
    <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" style={styles.done}>
      <Text style={styles.doneText}>Done</Text>
    </Pressable>
  );
  if (profile === undefined) return <Sheet title="Profile" modal right={done}>{null}</Sheet>;
  if (profile === null) {
    return (
      <Sheet title="Profile" modal right={done}>
        <View style={styles.who}>
          <CircleButton icon="person" label="No profile yet" size={84} onPress={() => {}} />
          <Text style={styles.name}>No profile yet</Text>
          <Text style={styles.since}>You skipped the questions. Everything in the app works without them.</Text>
        </View>
        <Card>
          <Row
            first
            icon="person-add"
            title="Create your tester profile"
            detail="A username, a PIN, your aircraft and seat: one minute. Your name then goes on the feedback you send."
            onPress={() => router.replace("/onboarding")}
          />
        </Card>
      </Sheet>
    );
  }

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

      <SectionLabel>Account</SectionLabel>
      <Card>
        <Row
          first
          icon="lock"
          tint={HOME.green}
          title="PIN set"
          detail="With your username, it will restore your profile once accounts arrive. Kept on this iPhone as a hash."
        />
      </Card>
      <Text style={styles.note}>The difficulty, the sidestick sensitivity, privacy and support are in the Settings tab.</Text>

      <Card style={{ marginTop: SPACING.md }}>
        <Row
          first
          destructive
          icon="logout"
          title="Reset tester profile"
          onPress={() =>
            confirmAction(
              "Reset your tester profile?",
              "Your username, PIN, aircraft and seat are removed from this iPhone and the onboarding starts again. Your procedures and practice history stay.",
              "Reset",
              () => {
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
    textAlign: "center",
  },
  note: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
    marginLeft: SPACING.xs,
  },
});
