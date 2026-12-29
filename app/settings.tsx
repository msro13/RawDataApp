import React, { useState } from "react";
import { Alert, Linking, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";

import Reminder, { stopReminder } from "@/components/community/Reminder";
import { useAccount } from "@/components/account/useAccount";
import { gamepadsHere, pairedHere } from "@/components/flightgame/controls/gamepads";
import { STICK_SENSITIVITIES, type StickSensitivity } from "@/components/flightgame/controls/sensitivity";
import { DEFAULT_CHOICES } from "@/components/flightgame/setup/choices";
import { savedChoices, saveChoices } from "@/components/flightgame/setup/saved";
import { SPACING } from "@/components/flightgame/theme";
import { ACTIVITIES } from "@/components/ui/activities";
import { lookStyles } from "@/components/ui/scheme";
import { askVoiceConsent } from "@/components/interview/askVoiceConsent";
import { AI_PROVIDERS, interviewAllowed, voiceAllowed } from "@/components/interview/consent";
import { consentStore, setInterviewConsent, setVoiceConsent } from "@/components/interview/consentStore";
import { confirmAction } from "@/components/tasksharing/confirm";
import { Card, Field, Footnote, Row, SectionLabel } from "@/components/tester/Cards";
import { Dropdown, Segmented } from "@/components/tester/Choice";
import { AIRCRAFT, AIRCRAFT_LABEL, ROLE_NAME, ROLES, USERNAME_MAX, USERNAME_MIN, usernameProblem, type TesterProfile } from "@/components/tester/profile";
import Sheet from "@/components/tester/Sheet";
import { resetPilotPhoto } from "@/components/tester/photoStore";
import { resetProfile, saveProfile, useTesterProfile } from "@/components/tester/store";

// Profile's settings, a modal sheet from the gear on the Profile tab (14
// Dec 2026, the user: Profile a tab of its own, with the pilot and their
// flights; what is changed once, here): the username and what they fly, all
// editable, as the onboarding can be skipped (20 Nov 2026), the sidestick's
// sensitivity, the account, the command interview's permissions, and a
// reset back to the onboarding.
export default function SettingsScreen() {
  const router = useRouter();
  const profile = useTesterProfile();
  const account = useAccount();
  const consent = consentStore.use();
  const [sens, setSens] = useState<StickSensitivity>(() => (savedChoices() ?? DEFAULT_CHOICES).sens);
  const close = () => router.back();
  if (!profile) return <Sheet title="Settings" modal onClose={close}>{null}</Sheet>;

  return (
    <Sheet title="Settings" modal onClose={close}>
      <SectionLabel>You</SectionLabel>
      <Card>
        <Field first label="Username">
          <UsernameField profile={profile} />
        </Field>
        <Field label="Aircraft you fly at work">
          <Dropdown
            inset
            value={profile.aircraft}
            options={AIRCRAFT}
            label="Aircraft you fly at work"
            onChange={(aircraft) => saveProfile({ ...profile, aircraft })}
            labelOf={AIRCRAFT_LABEL}
            placeholder="Choose your aircraft"
          />
        </Field>
        <Field label="Seat">
          <Segmented
            value={profile.role}
            options={ROLES}
            label="Seat"
            onChange={(role) => saveProfile({ ...profile, role })}
            labelOf={(r) => (r === "FO" ? "FO" : ROLE_NAME[r])}
          />
        </Field>
      </Card>
      <Footnote>Train puts your aircraft first. The one you fly in the app, and its livery, is chosen on Home.</Footnote>

      <SectionLabel>Controls</SectionLabel>
      <Card>
        <Field first label="Sidestick sensitivity">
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
        </Field>
        {/* A computer's joystick (23 Dec 2026, the user), or a controller paired
            with the iPhone or iPad (25 Dec 2026, the user). */}
        {gamepadsHere && (
          <Row icon="sports-esports" hue="grey" title={pairedHere ? "Game controller" : "Joystick or controller"}
            detail={pairedHere ? "A PS4, PS5, Xbox or other controller paired by Bluetooth" : "A joystick, throttle, pedals or a game controller on this computer"}
            onPress={() => router.push("/joystick")} />
        )}
      </Card>

      <Reminder />
      {account.available && <SectionLabel>Account</SectionLabel>}
      {account.available && account.signedIn ? (
        <Card>
          <Row first icon="account-circle" hue="blue" title={account.name ?? "Signed in"} detail={account.email ?? undefined} />
          <Row icon="logout" hue="grey" title="Sign out" onPress={() => void account.signOut()} />
          <Row
            destructive
            icon="delete"
            title="Delete account"
            onPress={() =>
              confirmAction(
                "Delete your account?",
                "Your account and the results saved with it are deleted for good. What is on this device stays, except the copies of your account’s replays.",
                "Delete",
                () => void account.deleteAccount().catch((e: Error) => Alert.alert("Not deleted", e.message))
              )
            }
          />
        </Card>
      ) : account.available ? (
        <Card>
          <Row
            first
            icon="account-circle"
            hue="blue"
            title="Sign in"
            detail="Join the rankings and save replays to your account. Your logbook and quizzes stay on this device."
            onPress={() => router.push("/account")}
          />
        </Card>
      ) : null}

      {/* The interview's outside AI (13 Dec 2026, guideline 5.1.2(i);
          components/interview/consent.ts): each permission withdrawn here
          at any time, the interview's given again on its consent screen,
          the voice's here or at the next Listen. */}
      <SectionLabel>Command interview</SectionLabel>
      <Card>
        <Row
          first
          icon="smart-toy"
          hue={ACTIVITIES.interview.hue}
          title={`Share answers with ${AI_PROVIDERS.interview.name}`}
          detail={`${AI_PROVIDERS.interview.product} writes the fleet manager and the coach from your answers.`}
          value={interviewAllowed(consent) ? "On" : "Off"}
          onPress={() =>
            interviewAllowed(consent)
              ? confirmAction(
                  `Stop sharing with ${AI_PROVIDERS.interview.name}?`,
                  "The interview stops until you agree again. Your interviews stay on this device.",
                  "Stop sharing",
                  () => setInterviewConsent(false)
                )
              : router.push("/interview/consent")
          }
        />
        <Row
          icon="record-voice-over"
          hue={ACTIVITIES.interview.hue}
          title={`Fleet manager's voice by ${AI_PROVIDERS.voice.name}`}
          detail="Their messages, never your answers, when you tap Listen and in a live interview."
          value={voiceAllowed(consent) ? "On" : "Off"}
          onPress={() => (voiceAllowed(consent) ? setVoiceConsent(false) : askVoiceConsent(() => {}))}
        />
      </Card>

      <SectionLabel>Credits</SectionLabel>
      <Card>
        <Row
          first
          title="Lufthansa A320"
          detail="A320 Cockpit 2 by davidmarton1987. Exterior adapted and animated for replay."
          onPress={() => void Linking.openURL("https://sketchfab.com/3d-models/a320-cockpit-2-5fb0c671a91042c1a9d8f2cf3e2df021")}
        />
        <Row
          title="Delta A350-900"
          detail="Model by Outpiston, textures by Dave Love SketchFab. Adapted for replay."
          onPress={() => void Linking.openURL("https://sketchfab.com/3d-models/delta-airlines-airbus-a350-900-b108d460122f4113960e000fc6f2ad44")}
        />
        <Row
          title="A320 cockpit"
          detail="A320 Part Cockpit by CloudHub. Its panels fitted with instruments, displays and controls for the 3D cockpit."
          onPress={() => void Linking.openURL("https://sketchfab.com/3d-models/a320-part-cockpit-a31a149df8f344ca9a688dbc07b9f4df")}
        />
        <Row
          title="Game controller"
          detail="ps5 controller by Fred Drabble. Its buttons made separate and marked, to move as you press them."
          onPress={() => void Linking.openURL("https://sketchfab.com/3d-models/ps5-controller-f75caead1dc1474195eb32a7f4c71117")}
        />
        <Row title="CC BY 4.0" detail="The licence of the 3D models above" onPress={() => void Linking.openURL("https://creativecommons.org/licenses/by/4.0/")} />
      </Card>

      <Card style={{ marginTop: SPACING.md }}>
        <Row
          first
          destructive
          icon="logout"
          title="Reset local profile"
          onPress={() =>
            confirmAction(
              "Reset your local profile?",
              "Your username, photo, aircraft and seat are removed from this device and the daily reminder stops. Your account, procedures and practice history stay.",
              "Reset",
              () => {
                void stopReminder().catch(() => {});
                resetProfile();
                resetPilotPhoto();
                router.replace("/onboarding");
              }
            )
          }
        />
      </Card>
    </Sheet>
  );
}

// The username, changed in place: saved as it is typed, whenever it can be
// used, so Home, the avatar and the ranking have it at once (28 Nov 2026,
// the user: saved only on leaving the field, a name typed then left with
// Done was lost, and it stayed "Pilot"); on leaving the field, one that
// cannot be used goes back to the saved one. While typing, the rule; what
// is wrong once it is more than too short (as in the onboarding).
function UsernameField({ profile }: { profile: TesterProfile }) {
  const styles = useStyles();
  const [name, setName] = useState(profile.username);
  const [editing, setEditing] = useState(false);
  const problem = usernameProblem(name);
  const showProblem = problem !== null && name.trim().length >= USERNAME_MIN;
  const change = (text: string) => {
    setName(text);
    const n = text.trim();
    if (usernameProblem(n) === null && n !== profile.username) saveProfile({ ...profile, username: n });
  };
  const leave = () => {
    setEditing(false);
    setName(problem === null ? name.trim() : profile.username);
  };
  return (
    <View style={styles.usernameBox}>
      <TextInput
        value={name}
        onChangeText={change}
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

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  usernameBox: {
    gap: SPACING.sm,
  },
  username: {
    minHeight: 48,
    paddingHorizontal: SPACING.lg,
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.field,
    color: HOME.text,
    fontSize: 17,
    fontWeight: "500",
  },
  rule: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
  },
  problem: {
    color: HOME.red,
  },
}));
