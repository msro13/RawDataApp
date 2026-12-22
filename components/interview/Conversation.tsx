// An interview as it was said: each answer, the coach's feedback on it,
// then what the fleet manager said next; the verdict at the end. The
// interview in writing (app/interview/chat.tsx) and a past one's review
// share it.
import React from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { SPACING } from "@/components/flightgame/theme";

import { CandidateBubble, FeedbackCard, InterviewerBubble, OverallCard, TypingBubble, VoiceButton } from "./ChatBits";
import { canSpeak, isNoAnswer, overallOf, type InterviewEntry } from "./interview";
import type { Voice } from "./useVoice";

// `onLatestLayout`: where the fleet manager's newest turn starts (its
// feedback card, if it has one) in the column, for the chat to scroll to.
// `verdictShown`: the screen has the verdict elsewhere.
// `voice`: the play button under each of the fleet manager's messages.
export default function Conversation({
  entry,
  voice,
  typing,
  openLatest,
  verdictShown,
  onLatestLayout,
}: {
  entry: InterviewEntry;
  voice: Voice;
  typing?: boolean;
  openLatest?: boolean;
  verdictShown?: boolean;
  onLatestLayout?: (y: number) => void;
}) {
  // The newest feedback opens with its better answer showing.
  let latest = -1;
  let last = -1;
  entry.turns.forEach((t, i) => {
    if (t.role === "interviewer" && t.feedback) latest = i;
    if (t.role === "interviewer") last = i;
  });
  const overall = overallOf(entry);
  return (
    <View style={styles.column}>
      {entry.turns.map((t, i) =>
        t.role === "candidate" ? (
          <CandidateBubble key={i} text={isNoAnswer(t.text) ? "No answer" : t.text} silent={isNoAnswer(t.text)} />
        ) : (
          <View
            key={i}
            style={styles.column}
            onLayout={i === last && onLatestLayout ? (e: LayoutChangeEvent) => onLatestLayout(e.nativeEvent.layout.y) : undefined}>
            {t.feedback ? <FeedbackCard feedback={t.feedback} open={openLatest === true && i === latest} /> : null}
            <InterviewerBubble text={t.message} named={i === 0}>
              {canSpeak(t.message) ? <VoiceButton state={voice.state?.turn === i ? voice.state : null} onPress={() => voice.toggle(i, t.message)} /> : null}
            </InterviewerBubble>
          </View>
        )
      )}
      {typing ? <TypingBubble /> : null}
      {overall && !verdictShown ? <OverallCard overall={overall} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    gap: SPACING.md,
  },
});
