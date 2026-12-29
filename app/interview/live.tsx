import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";
import { SPACING } from "@/components/flightgame/theme";
import { lookStyles } from "@/components/ui/scheme";
import { FINAL_ERRORS } from "@/components/interview/api";
import { interviewById } from "@/components/interview/historyStore";
import { questionLine, type InterviewEntry } from "@/components/interview/interview";
import LiveStage from "@/components/interview/LiveStage";
import { useLive } from "@/components/interview/useLive";
import { Footer, InkScreen, PillButton, RoundButton, TextLink } from "@/components/ui/Ink";

// The live interview (22 Dec 2026, the user: "voice to voice … so there is
// no time to think much about the answers", the coaching at the end; from
// app/interview/index.tsx, by its id): the fleet manager asks aloud, the
// microphone opens as they stop, the pilot answers aloud (live.ts has the
// timing). Nothing to read or type: who it is, whose turn, which question,
// and Done. It ends on the review, with the verdict and the coach on every
// answer. Left half-way, it is carried on from the same question.
export default function LiveInterviewScreen() {
  const styles = useStyles();
  const router = useRouter();
  const { id, demo } = useLocalSearchParams<{ id?: string; demo?: string }>();
  const [entry] = useState(() => interviewById(id));
  if (entry) return <Room entry={entry} demo={__DEV__ && demo === "1"} />;
  return (
    <InkScreen left={<RoundButton glass size={44} icon="chevron-left" label="Back to your interviews" onPress={() => router.back()} />}>
      <View style={styles.missing}>
        <Text style={styles.line}>This interview is no longer on this device.</Text>
      </View>
    </InkScreen>
  );
}

function Room({ entry, demo }: { entry: InterviewEntry; demo: boolean }) {
  const styles = useStyles();
  const router = useRouter();
  const account = useAccount();
  const { state, level, done, resume, retry, toWritten } = useLive(entry, { getToken: account.getToken, ready: demo || account.loaded, demo });
  const { phase, problem } = state;
  const id = entry.id;
  const params = { id, ...(demo ? { demo: "1" } : {}) };

  const over = phase === "over";
  useEffect(() => {
    if (over) router.replace({ pathname: "/interview/review", params: { id, ...(demo ? { demo: "1" } : {}) } });
  }, [over, router, id, demo]);

  const write = () => {
    toWritten();
    router.replace({ pathname: "/interview/chat", params });
  };
  const leaving = phase === "judging" || over;

  return (
    <InkScreen
      left={<RoundButton glass size={44} icon="chevron-left" label="Leave the interview" onPress={() => router.back()} />}
      center={
        <Text style={styles.question} accessibilityRole="header">
          {leaving ? "Interview over" : questionLine(state.entry)}
        </Text>
      }>
      <LiveStage state={state} level={level} />
      <Footer>
        {phase === "paused" ? (
          <PillButton title="Carry on" onPress={resume} />
        ) : phase === "failed" ? (
          problem?.code === "no_consent" ? (
            <PillButton title="Review and agree" onPress={() => router.replace({ pathname: "/interview/consent", params })} />
          ) : FINAL_ERRORS.has(problem?.code ?? "") ? (
            <PillButton title="Back to your interviews" onPress={() => router.back()} />
          ) : (
            <PillButton title="Try again" onPress={retry} />
          )
        ) : leaving ? null : (
          <PillButton title="Done" accessibilityLabel="Done, end my answer" disabled={phase !== "listening" || !state.heard} onPress={done} />
        )}
        {phase === "failed" && problem?.code === "microphone" ? (
          <TextLink title="Carry on in writing" onPress={write} />
        ) : phase === "failed" || phase === "paused" ? null : (
          <Text style={styles.note}>{leaving ? "The coach is going through your answers" : "A short silence also ends your answer"}</Text>
        )}
      </Footer>
    </InkScreen>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  question: {
    color: INK.text,
    fontSize: 16,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  note: {
    color: INK.text2,
    fontSize: 15,
    textAlign: "center",
  },
  missing: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: SPACING.xl,
  },
  line: {
    color: INK.text2,
    fontSize: 17,
    textAlign: "center",
  },
}));
