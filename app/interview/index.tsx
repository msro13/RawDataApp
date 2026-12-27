import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";

import { useAccount } from "@/components/account/useAccount";
import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { useVerdictTint } from "@/components/interview/ChatBits";
import { guestsAllowed, interviewAvailable } from "@/components/interview/api";
import { askVoiceConsent } from "@/components/interview/askVoiceConsent";
import { AI_PROVIDERS, interviewAllowed, voiceAllowed } from "@/components/interview/consent";
import { consentStore } from "@/components/interview/consentStore";
import { interviewStore, saveInterview } from "@/components/interview/historyStore";
import { speech } from "@/components/interview/speech";
import { Chips, Footer, GlassLabel, InkScreen, PillButton, RoundButton, TextLink } from "@/components/ui/Ink";
import {
  asWritten,
  DEFAULT_CHOICE,
  FOCUS_INFO,
  FOCUSES,
  INTERVIEW_AIRCRAFT,
  INTERVIEWER,
  interviewAircraftOf,
  isLive,
  LENGTH_INFO,
  MODE_INFO,
  newEntry,
  newSetup,
  nextStep,
  overallOf,
  ratingsLine,
  VERDICT_INFO,
  type Focus,
  type InterviewAircraft,
  type InterviewEntry,
  type Length,
  type Mode,
} from "@/components/interview/interview";
import { useTesterProfile } from "@/components/tester/store";

const LENGTHS_ORDER: readonly Length[] = ["short", "full"];
const MODES_ORDER: readonly Mode[] = ["written", "live"];
const dateOf = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
// The game's airport, as Home shows it, for the picture at the top.
const PICTURE = require("@/assets/images/home-backdrop.jpg");

// The command upgrade interview, a modal from Home (10 Dec 2026, the user:
// an AI fleet manager interviewing first officers for command, to practise
// the answers; in English, a generic airline), in the black-and-white look of the user's reference
// screenshots (INK): a picture with glass labels, the headline, the
// interview's format (written, or live where the phone can turn speech into
// text, 22 Dec 2026), focus, length and aircraft, the interviews kept, and
// Start at the foot (signed in, the server spending the API key on testers
// only, or a development build with the guest key, api.ts), with one left
// half-way to carry on under it. `demo=1` in a development
// build plays a scripted interview (demo.ts). Until the pilot has agreed to
// share their answers with the outside AI (consent.ts), Start and Carry on
// go through the consent screen first (13 Dec 2026, guideline 5.1.2(i)).
export default function InterviewHome() {
  const { INK } = useLook();
  const styles = useStyles();
  const verdictTint = useVerdictTint();
  const router = useRouter();
  const account = useAccount();
  const profile = useTesterProfile();
  const kept = interviewStore.use() ?? [];
  const consent = consentStore.use();
  const { demo: demoParam } = useLocalSearchParams<{ demo?: string }>();
  const demo = __DEV__ && demoParam === "1";
  const canLive = demo || speech !== null;
  const [mode, setMode] = useState<Mode>(DEFAULT_CHOICE.mode);
  const [focus, setFocus] = useState<Focus>(DEFAULT_CHOICE.focus);
  const [length, setLength] = useState<Length>(DEFAULT_CHOICE.length);
  const [aircraft, setAircraft] = useState<InterviewAircraft>(() => interviewAircraftOf(profile?.aircraft));

  const open = (e: InterviewEntry) => {
    const params = { id: e.id, ...(demo ? { demo: "1" } : {}) };
    if (nextStep(e) === "over") return router.push({ pathname: "/interview/review", params });
    // A live one opened where nothing can listen goes on in writing.
    const live = isLive(e) && canLive;
    if (isLive(e) && !live) saveInterview(asWritten(e));
    if (!demo && !interviewAllowed(consent)) return router.push({ pathname: "/interview/consent", params });
    const go = () => router.push({ pathname: live ? "/interview/live" : "/interview/chat", params });
    if (live && !demo && !voiceAllowed(consent)) askVoiceConsent(go, go);
    else go();
  };
  const start = () => {
    const entry = newEntry(newSetup({ mode, focus, length, aircraft }, profile?.username ?? null));
    saveInterview(entry);
    open(entry);
  };
  const unfinished = [...kept].reverse().find((e) => nextStep(e) !== "over" && e.turns.length > 0) ?? null;
  const past = [...kept].reverse().filter((e) => e !== unfinished && e.turns.length > 0);
  const canStart = demo || ((account.signedIn || guestsAllowed) && interviewAvailable());

  return (
    <InkScreen left={<RoundButton icon="close" label="Close" onPress={() => router.back()} />}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
        <View style={styles.picture}>
          <Image source={PICTURE} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" accessibilityIgnoresInvertColors />
          <GlassLabel icon="person" text={INTERVIEWER.name} />
          <View style={styles.flex} />
          <GlassLabel icon="school" text={MODE_INFO[mode].coach} style={styles.labelRight} />
        </View>

        <Text style={styles.headline} accessibilityRole="header">
          Your command interview
        </Text>
        <Text style={styles.lead}>{MODE_INFO[mode].lead}</Text>

        <View style={styles.card}>
          {canLive ? (
            <>
              <Text style={styles.fieldLabel}>Format</Text>
              <Chips value={mode} options={MODES_ORDER} label="Format" onChange={setMode} labelOf={(m) => MODE_INFO[m].label} />
              <Text style={styles.fieldDetail}>{MODE_INFO[mode].detail}</Text>
              <View style={styles.rule} />
            </>
          ) : null}
          <Text style={styles.fieldLabel}>Focus</Text>
          <Chips value={focus} options={FOCUSES} label="Focus" onChange={setFocus} labelOf={(f) => FOCUS_INFO[f].short} />
          <Text style={styles.fieldDetail}>{FOCUS_INFO[focus].detail}</Text>
          <View style={styles.rule} />
          <Text style={styles.fieldLabel}>Length</Text>
          <Chips value={length} options={LENGTHS_ORDER} label="Length" onChange={setLength} labelOf={(l) => LENGTH_INFO[l].label} />
          <Text style={styles.fieldDetail}>{LENGTH_INFO[length].detail}</Text>
          <View style={styles.rule} />
          <Text style={styles.fieldLabel}>Aircraft</Text>
          <Chips value={aircraft} options={INTERVIEW_AIRCRAFT} label="Aircraft" onChange={setAircraft} labelOf={(a) => a} />
        </View>

        {past.length ? (
          <>
            <Text style={styles.section}>Your interviews</Text>
            <View style={[styles.card, styles.list]}>
              {past.map((e, i) => {
                const overall = overallOf(e);
                return (
                  <Pressable
                    key={e.id}
                    onPress={() => open(e)}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.row, i > 0 && styles.rowRule, pressed && styles.rowPressed]}>
                    <View style={styles.flex}>
                      <Text style={styles.rowTitle}>{`${FOCUS_INFO[e.setup.focus].label} · ${e.setup.aircraft}${isLive(e) ? ` · ${MODE_INFO.live.label}` : ""}`}</Text>
                      <View style={styles.verdict}>
                        {overall ? <View style={[styles.verdictDot, { backgroundColor: verdictTint[overall.verdict] }]} /> : null}
                        <Text style={styles.verdictText}>{overall ? `${VERDICT_INFO[overall.verdict].short} · ${dateOf(e.at)}` : dateOf(e.at)}</Text>
                      </View>
                      <Text style={styles.rowDetail}>{ratingsLine(e)}</Text>
                    </View>
                    <MaterialIcons name="chevron-right" size={24} color={INK.text3} />
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        <Text style={styles.note}>
          {`The fleet manager and the coach are Claude, an AI by ${AI_PROVIDERS.interview.name}, and can be wrong: check what matters against your OM-A and FCOM. ` +
            (interviewAllowed(consent)
              ? `You agreed to share your answers with ${AI_PROVIDERS.interview.name}` +
                (consent?.voice ? ` and the fleet manager's messages with ${AI_PROVIDERS.voice.name} for the voice` : "") +
                ". Change it in Profile's Settings."
              : `Before the first question, the app asks your permission to share your answers with ${AI_PROVIDERS.interview.name}.`)}
        </Text>
      </ScrollView>

      <Footer>
        {canStart ? (
          <PillButton title={mode === "live" ? "Start the live interview" : "Start the interview"} onPress={start} />
        ) : account.available ? (
          <PillButton title="Sign in to start" onPress={() => router.push("/account")} />
        ) : (
          <PillButton title="On iPhone and iPad" onPress={() => {}} disabled />
        )}
        {unfinished ? (
          <TextLink title={`Carry on your ${FOCUS_INFO[unfinished.setup.focus].short.toLowerCase()} interview`} onPress={() => open(unfinished)} />
        ) : !canStart && account.available ? (
          <Text style={styles.footNote}>The fleet manager interviews signed-in pilots</Text>
        ) : null}
      </Footer>
    </InkScreen>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    gap: SPACING.lg,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  picture: {
    aspectRatio: 1.15,
    borderRadius: 34,
    borderCurve: "continuous",
    overflow: "hidden",
    padding: SPACING.lg,
    backgroundColor: INK.card,
  },
  labelRight: {
    alignSelf: "flex-end",
  },
  headline: {
    color: INK.text,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "700",
    letterSpacing: -0.6,
    textAlign: "center",
    marginTop: SPACING.md,
  },
  lead: {
    color: INK.text2,
    fontSize: 18,
    lineHeight: 25,
    textAlign: "center",
    marginBottom: SPACING.sm,
  },
  card: {
    padding: SPACING.xl - 4,
    gap: SPACING.md,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: INK.card,
  },
  fieldLabel: {
    color: INK.text,
    fontSize: 17,
    fontWeight: "600",
  },
  fieldDetail: {
    color: INK.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: INK.edge,
    marginVertical: SPACING.xs,
  },
  section: {
    color: INK.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    marginTop: SPACING.md,
  },
  list: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: 0,
    gap: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    minHeight: 64,
    paddingHorizontal: SPACING.xl - 4,
    paddingVertical: SPACING.md,
  },
  rowRule: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: INK.edge,
  },
  rowPressed: {
    backgroundColor: INK.cardPressed,
  },
  rowTitle: {
    color: INK.text,
    fontSize: 17,
    fontWeight: "500",
  },
  rowDetail: {
    color: INK.text2,
    fontSize: 15,
    marginTop: 2,
  },
  verdict: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  verdictDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  verdictText: {
    color: INK.text2,
    fontSize: 15,
  },
  note: {
    color: INK.text3,
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
    marginTop: SPACING.md,
  },
  footNote: {
    color: INK.text2,
    fontSize: 15,
    textAlign: "center",
  },
}));
