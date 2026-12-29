import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAccount } from "@/components/account/useAccount";
import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { askFeedback, askVerdict, InterviewError } from "@/components/interview/api";
import { OverallCard } from "@/components/interview/ChatBits";
import Conversation from "@/components/interview/Conversation";
import { interviewById, removeInterview, saveInterview } from "@/components/interview/historyStore";
import { askOwed } from "@/components/interview/live";
import { useVoice } from "@/components/interview/useVoice";
import { InkScreen, PillButton, RoundButton, TextLink } from "@/components/ui/Ink";
import { coachOwes, FOCUS_INFO, isLive, overallOf, ratingsLine, type InterviewEntry } from "@/components/interview/interview";

const dateOf = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

// A past interview, read back (from app/interview/index.tsx), in the
// black-and-white look (INK): what was asked and answered, the coach's
// feedback on each answer (a tap opens its better answer) and the verdict;
// Delete asks for a second tap. A live one ends here, its verdict first, as
// the coach was silent until now; what the coach still owes (no connection,
// the day's turns spent) is asked for again with a tap.
export default function InterviewReview() {
  const { INK } = useLook();
  const styles = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id, demo } = useLocalSearchParams<{ id?: string; demo?: string }>();
  const [entry, setEntry] = useState(() => interviewById(id));
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const { getToken } = useAccount();
  const scripted = __DEV__ && demo === "1";
  const voice = useVoice(getToken, scripted);
  const verdict = entry && isLive(entry) ? overallOf(entry) : null;

  const askCoach = async (e: InterviewEntry) => {
    setAsking(true);
    setProblem(null);
    try {
      await askOwed(
        e,
        { feedback: (x, answer) => askFeedback(x, answer, getToken, scripted), verdict: (x) => askVerdict(x, getToken, scripted) },
        (next) => {
          // Deleted meanwhile: not brought back.
          if (!interviewById(next.id)) return;
          saveInterview(next);
          setEntry(next);
        }
      );
    } catch (err) {
      setProblem(err instanceof InterviewError ? err.message : "Something went wrong. Try again.");
    } finally {
      setAsking(false);
    }
  };

  return (
    <InkScreen left={<RoundButton glass size={44} icon="chevron-left" label="Back to your interviews" onPress={() => router.back()} />}>
      <ScrollView style={styles.flex} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.xl }]}>
        {entry ? (
          <>
            <Text style={styles.headline} accessibilityRole="header">
              {`${FOCUS_INFO[entry.setup.focus].label} · ${entry.setup.aircraft}`}
            </Text>
            <Text style={styles.meta}>{`${dateOf(entry.at)} · ${entry.questions} questions`}</Text>
            <Text style={styles.meta}>{ratingsLine(entry)}</Text>
            {coachOwes(entry) ? (
              <View style={styles.owed}>
                <Text style={styles.owedText}>{problem ?? "The coach has not finished with this interview."}</Text>
                <PillButton small title="Ask the coach" busy={asking} disabled={asking} onPress={() => void askCoach(entry)} />
              </View>
            ) : null}
            {verdict ? (
              <View style={styles.verdict}>
                <OverallCard overall={verdict} />
              </View>
            ) : null}
            <View style={styles.conversation}>
              <Conversation entry={entry} voice={voice} verdictShown={verdict !== null} />
            </View>
            <TextLink
              title={confirm ? "Tap again to delete it from this device" : "Delete this interview"}
              tint={INK.weak}
              onPress={() => {
                if (!confirm) return setConfirm(true);
                voice.stop();
                removeInterview(entry.id);
                router.back();
              }}
            />
          </>
        ) : (
          <Text style={styles.meta}>This interview is no longer on this device.</Text>
        )}
      </ScrollView>
    </InkScreen>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    gap: SPACING.xs,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  headline: {
    color: INK.text,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginHorizontal: SPACING.xs,
  },
  meta: {
    color: INK.text2,
    fontSize: 16,
    marginHorizontal: SPACING.xs,
  },
  owed: {
    marginTop: SPACING.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: INK.card,
  },
  owedText: {
    color: INK.text,
    fontSize: 16,
    lineHeight: 22,
  },
  verdict: {
    marginTop: SPACING.lg,
  },
  conversation: {
    marginTop: SPACING.xl,
    marginBottom: SPACING.lg,
  },
}));
