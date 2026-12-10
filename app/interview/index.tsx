import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { InterviewerAvatar, VERDICT_TINT } from "@/components/interview/ChatBits";
import { interviewAvailable } from "@/components/interview/api";
import { interviewStore, saveInterview } from "@/components/interview/historyStore";
import {
  DEFAULT_CHOICE,
  FOCUS_INFO,
  FOCUSES,
  INTERVIEW_AIRCRAFT,
  INTERVIEWER,
  interviewAircraftOf,
  LENGTH_INFO,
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
} from "@/components/interview/interview";
import { ActionCard, Card, Row, SectionLabel } from "@/components/tester/Cards";
import { Dropdown, Segmented } from "@/components/tester/Choice";
import Sheet, { DoneButton } from "@/components/tester/Sheet";
import { useTesterProfile } from "@/components/tester/store";

const LENGTHS_ORDER: readonly Length[] = ["short", "full"];
const dateOf = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

// The command upgrade interview, a modal sheet from Home (10 Dec 2026, the
// user: an AI fleet manager interviewing first officers for command, to
// practise the answers; text only, in English, feedback after every
// answer, a generic airline): what it is, the interview's focus, length and
// aircraft, Start (signed in: the server spends the API key on testers
// only), one left half-way to carry on, and the interviews kept.
// `demo=1` in a development build plays a scripted interview (demo.ts).
export default function InterviewHome() {
  const router = useRouter();
  const account = useAccount();
  const profile = useTesterProfile();
  const kept = interviewStore.use() ?? [];
  const { demo: demoParam } = useLocalSearchParams<{ demo?: string }>();
  const demo = __DEV__ && demoParam === "1";
  const [focus, setFocus] = useState<Focus>(DEFAULT_CHOICE.focus);
  const [length, setLength] = useState<Length>(DEFAULT_CHOICE.length);
  const [aircraft, setAircraft] = useState<InterviewAircraft>(() => interviewAircraftOf(profile?.aircraft));

  const open = (e: InterviewEntry) =>
    router.push({ pathname: nextStep(e) === "over" ? "/interview/review" : "/interview/chat", params: { id: e.id, ...(demo ? { demo: "1" } : {}) } });
  const start = () => {
    const entry = newEntry(newSetup({ focus, length, aircraft }, profile?.username ?? null));
    saveInterview(entry);
    open(entry);
  };
  const unfinished = [...kept].reverse().find((e) => nextStep(e) !== "over" && e.turns.length > 0) ?? null;
  const past = [...kept].reverse().filter((e) => e !== unfinished && e.turns.length > 0);
  const canStart = demo || (account.signedIn && interviewAvailable());

  return (
    <Sheet title="Interview" modal right={<DoneButton onPress={() => router.back()} />}>
      <View style={styles.who}>
        <InterviewerAvatar size={48} />
        <View style={styles.whoText}>
          <Text style={styles.name}>{INTERVIEWER.name}</Text>
          <Text style={styles.role}>{INTERVIEWER.role} · your upgrade panel</Text>
        </View>
      </View>
      <Text style={styles.intro}>
        Practise your command upgrade interview. The fleet manager asks the questions a panel asks, one at a time, and probes when an answer is thin. After each
        answer a coach tells you how it landed and gives you a better way to say it. In English, for a generic EASA airline.
      </Text>

      {unfinished ? (
        <ActionCard
          icon="play-arrow"
          title="Carry on"
          detail={`${FOCUS_INFO[unfinished.setup.focus].label} · ${unfinished.setup.aircraft} · started ${dateOf(unfinished.at)}`}
          onPress={() => open(unfinished)}
        />
      ) : null}

      <SectionLabel>New interview</SectionLabel>
      <Card style={styles.setup}>
        <Text style={styles.fieldLabel}>Focus</Text>
        <Segmented value={focus} options={FOCUSES} label="Focus" onChange={setFocus} labelOf={(f) => FOCUS_INFO[f].short} />
        <Text style={styles.fieldDetail}>{FOCUS_INFO[focus].detail}</Text>
        <Text style={styles.fieldLabel}>Length</Text>
        <Segmented value={length} options={LENGTHS_ORDER} label="Length" onChange={setLength} labelOf={(l) => LENGTH_INFO[l].label} />
        <Text style={styles.fieldDetail}>{LENGTH_INFO[length].detail}</Text>
        <Text style={styles.fieldLabel}>Aircraft</Text>
        <Dropdown value={aircraft} options={INTERVIEW_AIRCRAFT} label="Aircraft" onChange={setAircraft} labelOf={(a) => `Airbus ${a}`} />
      </Card>

      {canStart ? (
        <ActionCard icon="record-voice-over" title="Start the interview" detail={`${FOCUS_INFO[focus].label}, ${LENGTH_INFO[length].detail}`} onPress={start} />
      ) : account.available ? (
        <ActionCard icon="login" title="Sign in to start" detail="The fleet manager interviews signed-in pilots" onPress={() => router.push("/account")} />
      ) : (
        <Text style={styles.note}>The fleet manager interviews signed-in pilots, on iPhone and iPad.</Text>
      )}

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
                  icon={nextStep(e) === "over" ? "assignment-turned-in" : "pending"}
                  tint={overall ? VERDICT_TINT[overall.verdict] : HOME.neutral}
                  title={`${FOCUS_INFO[e.setup.focus].label} · ${e.setup.aircraft}`}
                  detail={`${dateOf(e.at)} · ${ratingsLine(e)}`}
                  value={overall ? VERDICT_INFO[overall.verdict].short : undefined}
                  onPress={() => open(e)}
                />
              );
            })}
          </Card>
        </>
      ) : null}

      <Text style={styles.note}>
        The fleet manager and the coach are Claude, an AI by Anthropic, and can be wrong: check what matters against your OM-A and FCOM. Your answers go through our
        server to Anthropic to write each reply; the interviews are kept on this device only, and our server keeps only how many turns you used each day.
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  who: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    marginHorizontal: SPACING.xs,
  },
  whoText: {
    gap: 2,
  },
  name: {
    color: HOME.text,
    fontSize: 17,
    fontWeight: "600",
  },
  role: {
    color: HOME.text2,
    fontSize: 14,
  },
  intro: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
    marginHorizontal: SPACING.xs,
  },
  setup: {
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  fieldLabel: {
    color: HOME.text,
    fontSize: 15,
    fontWeight: "600",
    marginTop: SPACING.xs,
  },
  fieldDetail: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
  },
  note: {
    color: HOME.text3,
    fontSize: 13,
    lineHeight: 18,
    marginHorizontal: SPACING.xs,
    marginTop: SPACING.sm,
  },
});
