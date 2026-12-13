import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, TextInput, View } from "react-native";
import Constants from "expo-constants";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";
import { BADGES } from "@/data/badges";

import { STICK_SENSITIVITIES, type StickSensitivity } from "@/components/flightgame/controls/sensitivity";
import { DEFAULT_CHOICES } from "@/components/flightgame/setup/choices";
import { savedChoices, saveChoices } from "@/components/flightgame/setup/saved";
import { HOME, INK, SPACING } from "@/components/flightgame/theme";
import { askVoiceConsent } from "@/components/interview/askVoiceConsent";
import { AI_PROVIDERS, interviewAllowed, voiceAllowed } from "@/components/interview/consent";
import { consentStore, setInterviewConsent, setVoiceConsent } from "@/components/interview/consentStore";
import { confirmAction } from "@/components/tasksharing/confirm";
import { Card, FieldLabel, Row, SectionLabel } from "@/components/tester/Cards";
import { Dropdown, Segmented } from "@/components/tester/Choice";
import CircleButton from "@/components/tester/CircleButton";
import { initialsOf } from "@/components/tester/CircleButton.types";
import { AIRCRAFT, ROLE_NAME, ROLES, USERNAME_MAX, USERNAME_MIN, usernameProblem, type Aircraft, type TesterProfile } from "@/components/tester/profile";
import Sheet from "@/components/tester/Sheet";
import { photoMenu, photoPicking } from "@/components/tester/pickPhoto";
import { removePilotPhoto, resetPilotPhoto, setPilotPhoto, usePilotPhoto } from "@/components/tester/photoStore";
import { resetProfile, saveProfile, useTesterProfile } from "@/components/tester/store";
import BadgeGrid from "@/components/progress/BadgeGrid";
import RankBar from "@/components/progress/RankBar";
import { markSeen, seenBadgesStore, unseen } from "@/components/progress/seenStore";
import { currencyLine } from "@/components/progress/streak";
import { useProgress } from "@/components/progress/useProgress";

const BADGE_COUNT = BADGES.length;

const AIRCRAFT_LABEL = (a: Aircraft) => (a === "None" ? "None right now" : a === "Others" ? "Other aircraft" : `Airbus ${a}`);

// The tester's profile, a modal sheet from the avatar on Home (decided 13
// Nov 2026, the user: four tabs, Profile behind the avatar): their
// username and what they fly, all editable, as the onboarding can be
// skipped (20 Nov 2026), the sidestick's sensitivity, the app's pages, and
// a reset back to the onboarding. The avatar takes the pilot's photo (8 Dec
// 2026, the user): tapped, a menu to take one or choose one (pickPhoto.ts),
// a camera badge saying so.
export default function ProfileScreen() {
  const router = useRouter();
  const profile = useTesterProfile();
  const account = useAccount();
  const photo = usePilotPhoto();
  const consent = consentStore.use();
  const [sens, setSens] = useState<StickSensitivity>(() => (savedChoices() ?? DEFAULT_CHOICES).sens);
  // The rank, currency and badges (components/progress, 13 Dec 2026): the
  // badges new since Profile last showed them keep their dot while it is
  // open, and are seen from then on.
  const progress = useProgress();
  const [fresh] = useState(() => unseen(progress.badges, seenBadgesStore.get()));
  useEffect(() => {
    markSeen(progress.badges);
  }, [progress.badges]);
  const close = () => router.back();
  if (!profile) return <Sheet title="Profile" modal onClose={close}>{null}</Sheet>;

  const since = new Date(profile.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  return (
    <Sheet title="Profile" modal onClose={close}>
      <View style={styles.who}>
        <View>
          <CircleButton
            initials={initialsOf(profile.username)}
            photo={photo}
            label={photoPicking ? (photo ? "Change your photo" : "Add your photo") : profile.username}
            size={84}
            onPress={() => photoPicking && photoMenu({ hasPhoto: !!photo, onPhoto: setPilotPhoto, onRemove: removePilotPhoto })}
          />
          {photoPicking ? (
            <View style={styles.badge} pointerEvents="none">
              <MaterialIcons name="photo-camera" size={15} color={HOME.sky} />
            </View>
          ) : null}
        </View>
        <Text style={styles.name}>{profile.username}</Text>
        <Text style={styles.since}>Beta tester since {since}</Text>
      </View>

      <Card style={styles.rank}>
        <RankBar rank={progress.rank} xp={progress.xp} />
        <Text style={styles.currency}>
          {`Current: ${currencyLine(progress.currency)} · ${progress.currency.recent} ${progress.currency.recent === 1 ? "landing" : "landings"} in 90 days`}
        </Text>
      </Card>
      <SectionLabel>{`Badges · ${progress.badges.size} of ${BADGE_COUNT}`}</SectionLabel>
      <BadgeGrid earned={progress.badges} fresh={fresh} />

      <FieldLabel>Username</FieldLabel>
      <UsernameField profile={profile} />
      <FieldLabel>Current aircraft</FieldLabel>
      <Dropdown
        value={profile.aircraft}
        options={AIRCRAFT}
        label="Current aircraft"
        onChange={(aircraft) => saveProfile({ ...profile, aircraft })}
        labelOf={AIRCRAFT_LABEL}
        placeholder="Choose your aircraft"
      />
      <FieldLabel>Seat</FieldLabel>
      <Segmented
        value={profile.role}
        options={ROLES}
        label="Seat"
        onChange={(role) => saveProfile({ ...profile, role })}
        labelOf={(r) => (r === "FO" ? "FO" : ROLE_NAME[r])}
      />

      <FieldLabel>Sidestick sensitivity</FieldLabel>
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

      {account.available && <SectionLabel>Account</SectionLabel>}
      {account.available && account.signedIn ? (
        <Card>
          <Row first icon="account-circle" tint={HOME.green} title={account.name ?? "Signed in"} detail={account.email ?? undefined} />
          <Row icon="logout" title="Sign out" onPress={() => void account.signOut()} />
          <Row
            destructive
            icon="delete"
            title="Delete account"
            onPress={() =>
              confirmAction(
                "Delete your account?",
                "Your account and the results saved with it are deleted for good. What is on this iPhone stays.",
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
            title="Sign in"
            detail="Optional: keeps your progress across reinstalls and devices. Apple or Google."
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
          title={`Share answers with ${AI_PROVIDERS.interview.name}`}
          detail={`${AI_PROVIDERS.interview.product} writes the fleet manager and the coach from what you type.`}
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
          title={`Fleet manager's voice by ${AI_PROVIDERS.voice.name}`}
          detail="Their messages, never your answers, when you tap Listen."
          value={voiceAllowed(consent) ? "On" : "Off"}
          onPress={() => (voiceAllowed(consent) ? setVoiceConsent(false) : askVoiceConsent(() => {}))}
        />
      </Card>

      <SectionLabel>About</SectionLabel>
      <Card>
        <Row first icon="privacy-tip" title="Privacy policy" onPress={() => router.push("/privacy")} />
        <Row icon="help" title="Support" onPress={() => router.push("/support")} />
        <Row icon="description" title="Terms of use" onPress={() => router.push("/terms")} />
        <Row icon="info" title="Version" value={Constants.expoConfig?.version ?? "–"} />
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
              "Your username, photo, aircraft and seat are removed from this iPhone and the onboarding starts again. Your procedures and practice history stay.",
              "Reset",
              () => {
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

const styles = StyleSheet.create({
  usernameBox: {
    gap: SPACING.sm,
  },
  username: {
    minHeight: INK.fieldHeight,
    paddingHorizontal: 20,
    borderRadius: INK.fieldHeight / 2,
    backgroundColor: HOME.card,
    color: HOME.text,
    fontSize: 17,
    fontWeight: "500",
  },
  rule: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 19,
    paddingHorizontal: 20,
  },
  problem: {
    color: HOME.red,
  },
  who: {
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: -SPACING.sm,
    marginBottom: SPACING.sm,
  },
  // The avatar's camera badge, at its foot on the right.
  badge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HOME.field,
    borderWidth: 3,
    borderColor: HOME.sheet,
  },
  name: {
    color: HOME.text,
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.4,
    marginTop: SPACING.xs,
  },
  since: {
    color: HOME.text2,
    fontSize: 15,
  },
  rank: {
    padding: INK.margin,
    gap: SPACING.md,
  },
  currency: {
    color: HOME.text2,
    fontSize: 14,
  },
});
