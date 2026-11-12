import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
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

// The tester's profile: what they fly (editable), the PIN kept for the
// account to come, the app's pages, and a reset back to the onboarding.
export default function ProfileTab() {
  const router = useRouter();
  const profile = useTesterProfile();
  if (!profile) return <Sheet title="Profile">{null}</Sheet>;

  const since = new Date(profile.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  return (
    <Sheet title="Profile">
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
