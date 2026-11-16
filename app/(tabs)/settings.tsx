import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { useRouter } from "expo-router";

import { STICK_SENSITIVITIES } from "@/components/flightgame/controls/sensitivity";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { DEFAULT_SETTINGS, DIFFICULTIES, SENSITIVITY_NOTE } from "@/components/settings/settings";
import { saveSettings, useSettings } from "@/components/settings/store";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import { Segmented } from "@/components/tester/Choice";
import { seatLine } from "@/components/tester/profile";
import Sheet from "@/components/tester/Sheet";
import { useTesterProfile } from "@/components/tester/store";

// The Settings tab (decided 16 Nov 2026, the user: a settings tab where the
// difficulty can be changed). What applies to every flight lives here: the
// difficulty, Easy or Realistic, and the sidestick's sensitivity (it was in
// Profile); then the tester's profile and the app's pages.
export default function SettingsTab() {
  const router = useRouter();
  const profile = useTesterProfile();
  const settings = useSettings() ?? DEFAULT_SETTINGS;
  const difficulty = DIFFICULTIES.find((d) => d.value === settings.difficulty) ?? DIFFICULTIES[1];

  return (
    <Sheet title="Settings">
      <SectionLabel>Difficulty</SectionLabel>
      <Segmented
        value={settings.difficulty}
        options={DIFFICULTIES.map((d) => d.value)}
        label="Difficulty"
        onChange={(v) => saveSettings({ difficulty: v })}
        labelOf={(v) => DIFFICULTIES.find((d) => d.value === v)?.label ?? v}
      />
      <Card style={styles.pad}>
        <Text style={styles.summary}>{difficulty.summary}</Text>
        {difficulty.points.map((p) => (
          <View key={p} style={styles.point}>
            <View style={styles.bullet} />
            <Text style={styles.pointText}>{p}</Text>
          </View>
        ))}
      </Card>
      <Text style={styles.note}>For every flight: Customize approach, Low visibility and the Landing challenge.</Text>

      <SectionLabel>Sidestick sensitivity</SectionLabel>
      <Segmented
        value={settings.sens}
        options={STICK_SENSITIVITIES.map((s) => s.value)}
        label="Sidestick sensitivity"
        onChange={(v) => saveSettings({ sens: v })}
        labelOf={(v) => STICK_SENSITIVITIES.find((s) => s.value === v)?.label ?? v}
      />
      <Text style={styles.note}>{SENSITIVITY_NOTE[settings.sens]}</Text>

      <SectionLabel>You</SectionLabel>
      <Card>
        <Row
          first
          icon="person"
          title={profile ? profile.username : "Create your tester profile"}
          detail={profile ? seatLine(profile) : "A username, your aircraft and seat: one minute"}
          onPress={() => router.push(profile ? "/profile" : "/onboarding")}
        />
      </Card>

      <SectionLabel>About</SectionLabel>
      <Card>
        <Row first icon="privacy-tip" tint="#8E8E93" title="Privacy policy" onPress={() => router.push("/privacy")} />
        <Row icon="help" tint="#8E8E93" title="Support" onPress={() => router.push("/support")} />
        <Row icon="info" tint="#8E8E93" title="Version" value={Constants.expoConfig?.version ?? "–"} />
      </Card>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  pad: {
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  summary: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
    lineHeight: 22,
  },
  point: {
    flexDirection: "row",
    gap: SPACING.md,
    alignItems: "flex-start",
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
    backgroundColor: HOME.accent,
  },
  pointText: {
    flex: 1,
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  note: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
    marginLeft: SPACING.xs,
    marginTop: -SPACING.xs,
  },
});
