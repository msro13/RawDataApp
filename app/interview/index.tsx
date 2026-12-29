import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { useVerdictTint } from "@/components/interview/ChatBits";
import { guestsAllowed, interviewAvailable } from "@/components/interview/api";
import { askVoiceConsent } from "@/components/interview/askVoiceConsent";
import { AI_PROVIDERS, interviewAllowed, voiceAllowed } from "@/components/interview/consent";
import { consentStore } from "@/components/interview/consentStore";
import { interviewStore, saveInterview } from "@/components/interview/historyStore";
import { speech } from "@/components/interview/speech";
import { Card, Field, Footnote, Row, SectionLabel } from "@/components/tester/Cards";
import { Segmented } from "@/components/tester/Segmented";
import Sheet from "@/components/tester/Sheet";
import { ACTIVITIES } from "@/components/ui/activities";
import { Chips, Dot, Footer, PillButton, TextLink } from "@/components/ui/Ink";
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

// The command upgrade interview, a modal from Home (10 Dec 2026, the user:
// an AI fleet manager interviewing first officers for command, to practise
// the answers; in English, a generic airline), a sheet as the others are: the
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
    <View style={styles.flex}>
      <Sheet title={ACTIVITIES.interview.title} intro={MODE_INFO[mode].lead} modal onClose={() => router.back()}>
        <Card>
          {canLive ? (
            <Field first label="Format">
              <Segmented value={mode} options={MODES_ORDER} label="Format" onChange={setMode} labelOf={(m) => MODE_INFO[m].label} />
              <Text style={styles.detail}>{`${MODE_INFO[mode].coach}. ${MODE_INFO[mode].detail}`}</Text>
            </Field>
          ) : null}
          <Field first={!canLive} label="Focus">
            <Chips value={focus} options={FOCUSES} label="Focus" onChange={setFocus} labelOf={(f) => FOCUS_INFO[f].short} />
            <Text style={styles.detail}>{FOCUS_INFO[focus].detail}</Text>
          </Field>
          <Field label="Length">
            <Segmented value={length} options={LENGTHS_ORDER} label="Length" onChange={setLength} labelOf={(l) => LENGTH_INFO[l].label} />
            <Text style={styles.detail}>{LENGTH_INFO[length].detail}</Text>
          </Field>
          <Field label="Aircraft">
            <Segmented value={aircraft} options={INTERVIEW_AIRCRAFT} label="Aircraft" onChange={setAircraft} labelOf={(a) => a} />
          </Field>
        </Card>

        {past.length ? (
          <>
            <SectionLabel>Your interviews</SectionLabel>
            <Card>
              {past.map((e, i) => {
                const overall = overallOf(e);
                return (
                  <Row
                    key={e.id}
                    first={i === 0}
                    lead={<Dot color={overall ? verdictTint[overall.verdict] : INK.text3} size={12} />}
                    title={`${FOCUS_INFO[e.setup.focus].label} · ${e.setup.aircraft}${isLive(e) ? ` · ${MODE_INFO.live.label}` : ""}`}
                    detail={`${overall ? `${VERDICT_INFO[overall.verdict].short} · ` : ""}${dateOf(e.at)}\n${ratingsLine(e)}`}
                    onPress={() => open(e)}
                  />
                );
              })}
            </Card>
          </>
        ) : null}

        <Footnote>
          {`${INTERVIEWER.name}, the fleet manager, and the coach are Claude, an AI by ${AI_PROVIDERS.interview.name}, and can be wrong: check what matters against your OM-A and FCOM. ` +
            (interviewAllowed(consent)
              ? `You agreed to share your answers with ${AI_PROVIDERS.interview.name}` +
                (consent?.voice ? ` and the fleet manager's messages with ${AI_PROVIDERS.voice.name} for the voice` : "") +
                ". Change it in Profile's Settings."
              : `Before the first question, the app asks your permission to share your answers with ${AI_PROVIDERS.interview.name}.`)}
        </Footnote>
      </Sheet>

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
    </View>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  flex: {
    flex: 1,
  },
  detail: {
    color: INK.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  footNote: {
    color: INK.text2,
    fontSize: 15,
    textAlign: "center",
  },
}));
