import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Constants from "expo-constants";
import { useRouter } from "expo-router";

import { STICK_SENSITIVITIES, type StickSensitivity } from "@/components/flightgame/controls/sensitivity";
import { sceneryStore, type Scenery } from "@/components/flightgame/outside/scenery";
import { DEFAULT_CHOICES } from "@/components/flightgame/setup/choices";
import { savedChoices, saveChoices } from "@/components/flightgame/setup/saved";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { confirmAction } from "@/components/tasksharing/confirm";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import { Dropdown, Segmented } from "@/components/tester/Choice";
import CircleButton from "@/components/tester/CircleButton";
import { initialsOf } from "@/components/tester/CircleButton.types";
import { AIRCRAFT, ROLE_NAME, ROLES, USERNAME_MAX, USERNAME_MIN, usernameProblem, type Aircraft, type TesterProfile } from "@/components/tester/profile";
import Sheet from "@/components/tester/Sheet";
import { resetProfile, saveProfile, useTesterProfile } from "@/components/tester/store";
import { flyoverAvailable } from "@/modules/apple-flyover";

const SCENERIES: readonly Scenery[] = ["game", "appleMaps"];
const AIRCRAFT_LABEL = (a: Aircraft) => (a === "None" ? "None right now" : a === "Others" ? "Other aircraft" : `Airbus ${a}`);

// The tester's profile, a modal sheet from the avatar on Home (decided 13
// Nov 2026, the user: four tabs, Profile behind the avatar): their
// username and what they fly, all editable, as the onboarding can be
// skipped (20 Nov 2026), the sidestick's sensitivity, the app's pages, and
// a reset back to the onboarding.
export default function ProfileScreen() {
  const router = useRouter();
  const profile = useTesterProfile();
  const [sens, setSens] = useState<StickSensitivity>(() => (savedChoices() ?? DEFAULT_CHOICES).sens);
  const scenery = sceneryStore.use() ?? "appleMaps";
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

      <SectionLabel>Username</SectionLabel>
      <UsernameField profile={profile} />
      <SectionLabel>Current aircraft</SectionLabel>
      <Dropdown
        value={profile.aircraft}
        options={AIRCRAFT}
        label="Current aircraft"
        onChange={(aircraft) => saveProfile({ ...profile, aircraft })}
        labelOf={AIRCRAFT_LABEL}
        placeholder="Choose your aircraft"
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

      {/* Apple Maps in the windshield, a test (outside/scenery.ts): on the
          iOS builds that have it. */}
      {flyoverAvailable ? (
        <>
          <SectionLabel>Windshield</SectionLabel>
          <Segmented<Scenery>
            value={scenery}
            options={SCENERIES}
            label="Windshield"
            onChange={sceneryStore.set}
            labelOf={(v) => (v === "appleMaps" ? "Apple Maps" : "The game's")}
          />
          <Text style={styles.note}>Apple Maps: satellite 3D at London Heathrow 27L, a test.</Text>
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
              "Your username, aircraft and seat are removed from this iPhone and the onboarding starts again. Your procedures and practice history stay.",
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

// The username, changed in place: saved on leaving the field with one that
// can be used, else back to the saved one. While typing, the rule; what is
// wrong once it is more than too short (as in the onboarding).
function UsernameField({ profile }: { profile: TesterProfile }) {
  const [name, setName] = useState(profile.username);
  const [editing, setEditing] = useState(false);
  const problem = usernameProblem(name);
  const showProblem = problem !== null && name.trim().length >= USERNAME_MIN;
  const leave = () => {
    setEditing(false);
    const n = name.trim();
    if (problem === null && n !== profile.username) saveProfile({ ...profile, username: n });
    setName(problem === null ? n : profile.username);
  };
  return (
    <View style={styles.usernameBox}>
      <TextInput
        value={name}
        onChangeText={setName}
        onFocus={() => setEditing(true)}
        onBlur={leave}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
        maxLength={USERNAME_MAX}
        returnKeyType="done"
        style={styles.username}
        accessibilityLabel="Username"
      />
      {editing ? (
        <Text style={[styles.rule, showProblem && styles.problem]} accessibilityLiveRegion="polite">
          {showProblem ? problem : `${USERNAME_MIN} to ${USERNAME_MAX} letters, numbers, dots, dashes or underscores`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  usernameBox: {
    gap: SPACING.sm,
  },
  username: {
    minHeight: 52,
    paddingHorizontal: SPACING.lg,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: HOME.field,
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
  rule: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 19,
    paddingHorizontal: SPACING.xs,
  },
  problem: {
    color: HOME.red,
  },
  note: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
    marginTop: -SPACING.xs,
    paddingHorizontal: SPACING.xs,
  },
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
