// The interview's conversation on black (the INK look, theme.ts): the
// fleet manager's bubbles on the left in dark grey with their initials,
// the pilot's on the right in white with black text, the coach's feedback
// under each answer (a card of its own, its rim fine, the rating its only
// colour), the closing verdict, and the fleet manager writing.
import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { PillButton, TextLink } from "@/components/ui/Ink";

import { INTERVIEWER, RATING_INFO, VERDICT_INFO, type Feedback, type Overall, type Rating, type Verdict } from "./interview";
import type { VoiceState } from "./useVoice";

export const useRatingTint = lookStyles<Record<Rating, string>>(({ INK }) => ({
  strong: INK.strong,
  good: INK.good,
  fair: INK.fair,
  weak: INK.weak,
}));
export const useVerdictTint = lookStyles<Record<Verdict, string>>(({ INK }) => ({ recommend: INK.strong, borderline: INK.fair, not_yet: INK.weak }));

export function InterviewerAvatar({ size = 32 }: { size?: number }) {
  const styles = useStyles();
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text allowFontScaling={false} style={[styles.avatarText, { fontSize: size * 0.36 }]}>
        {INTERVIEWER.initials}
      </Text>
    </View>
  );
}

// `children`: what goes under the bubble (its play button), read apart from
// the words by VoiceOver.
export function InterviewerBubble({ text, named, children }: { text: string; named?: boolean; children?: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.leftColumn}>
      <View style={styles.left} accessible accessibilityLabel={`${INTERVIEWER.name}: ${text}`}>
        <InterviewerAvatar />
        <View style={styles.words}>
          {named ? (
            <Text style={styles.who}>
              {INTERVIEWER.name} · {INTERVIEWER.role}
            </Text>
          ) : null}
          <View style={[styles.bubble, styles.theirs]}>
            <Text style={styles.theirText} selectable>
              {text}
            </Text>
          </View>
        </View>
      </View>
      {children}
    </View>
  );
}

// The fleet manager's message spoken (ElevenLabs): Listen, then Stop while
// it loads or plays; why not, if it could not be.
export function VoiceButton({ state, onPress }: { state: VoiceState; onPress: () => void }) {
  const styles = useStyles();
  const phase = state?.phase;
  const on = phase === "loading" || phase === "speaking";
  return (
    <View style={styles.voice}>
      <PillButton
        small
        dark
        text="subheadline"
        icon={on ? "stop" : "play-arrow"}
        busy={phase === "loading"}
        title={on ? "Stop" : "Listen"}
        accessibilityLabel={on ? "Stop the voice" : "Listen to this message"}
        onPress={onPress}
        style={styles.voiceButton}
      />
      {state?.phase === "failed" ? (
        <Text style={styles.voiceError} accessibilityLiveRegion="polite">
          {state.message}
        </Text>
      ) : null}
    </View>
  );
}

// `silent`: a question let pass in a live interview, said as such.
export function CandidateBubble({ text, silent }: { text: string; silent?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.right} accessible accessibilityLabel={`You: ${text}`}>
      <View style={[styles.bubble, styles.mine, silent && styles.silent]}>
        <Text style={[styles.myText, silent && styles.silentText]} selectable={!silent}>
          {text}
        </Text>
      </View>
    </View>
  );
}

// A rating: its colour in a dot, its name in white, on a dark pill.
export function RatingPill({ rating }: { rating: Rating }) {
  const styles = useStyles();
  const ratingTint = useRatingTint();
  return (
    <View style={styles.pill}>
      <View style={[styles.pillDot, { backgroundColor: ratingTint[rating] }]} />
      <Text style={styles.pillText}>{RATING_INFO[rating].label}</Text>
    </View>
  );
}

// The coach's word on one answer: the rating and why, then the better
// answer (open on the newest card, a tap away on the others) and the
// English put right, if it needed it.
export function FeedbackCard({ feedback, open: startOpen = false }: { feedback: Feedback; open?: boolean }) {
  const { INK } = useLook();
  const styles = useStyles();
  const [open, setOpen] = useState(startOpen);
  // The newest opens; the one before closes as the next comes in.
  const [was, setWas] = useState(startOpen);
  if (was !== startOpen) {
    setWas(startOpen);
    setOpen(startOpen);
  }
  return (
    <View style={styles.feedback}>
      <View style={styles.feedbackTop}>
        <MaterialIcons name="school" size={18} color={INK.text2} />
        <Text style={styles.feedbackTitle}>Coach</Text>
        <View style={styles.flex} />
        <RatingPill rating={feedback.rating} />
      </View>
      <Text style={styles.feedbackText} selectable>
        {feedback.assessment}
      </Text>
      {feedback.english ? (
        <View style={styles.english}>
          <MaterialIcons name="translate" size={16} color={INK.text2} />
          <Text style={styles.englishText} selectable>
            {feedback.english}
          </Text>
        </View>
      ) : null}
      <TextLink
        title="A better answer"
        accessibilityLabel={open ? "Hide a better answer" : "Show a better answer"}
        icon={open ? "expand-less" : "expand-more"}
        tint={INK.text}
        text="subheadline"
        strong
        onPress={() => setOpen((o) => !o)}
        style={styles.betterToggle}
      />
      {open ? (
        <Text style={styles.betterText} selectable>
          {feedback.betterAnswer}
        </Text>
      ) : null}
    </View>
  );
}

// The fleet manager's closing word on the whole interview: the verdict as
// the headline, then why, what went well and what to work on.
export function OverallCard({ overall }: { overall: Overall }) {
  const verdictTint = useVerdictTint();
  const styles = useStyles();
  const tint = verdictTint[overall.verdict];
  return (
    <View style={styles.overall}>
      <Text style={styles.overallLabel}>The panel&apos;s verdict</Text>
      <View style={styles.verdictRow}>
        <View style={[styles.verdictDot, { backgroundColor: tint }]} />
        <Text style={styles.verdict}>{VERDICT_INFO[overall.verdict].label}</Text>
      </View>
      <Text style={styles.overallText}>{overall.summary}</Text>
      {overall.strengths.length ? <ListBlock title="Strengths" icon="thumb-up" items={overall.strengths} /> : null}
      {overall.workOn.length ? <ListBlock title="Work on" icon="flag" items={overall.workOn} /> : null}
    </View>
  );
}

function ListBlock({ title, icon, items }: { title: string; icon: "thumb-up" | "flag"; items: string[] }) {
  const { INK } = useLook();
  const styles = useStyles();
  return (
    <View style={styles.list}>
      <View style={styles.listTitleRow}>
        <MaterialIcons name={icon} size={16} color={INK.text2} />
        <Text style={styles.listTitle}>{title}</Text>
      </View>
      {items.map((s, i) => (
        <Text key={i} style={styles.listItem}>
          {"•  "}
          {s}
        </Text>
      ))}
    </View>
  );
}

// The fleet manager writing: three dots breathing in turn (React Native's
// Animated on the native driver: nothing runs on the JS thread).
export function TypingBubble() {
  const styles = useStyles();
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [t]);
  const dot = (i: number) => ({
    opacity: t.interpolate({ inputRange: [0, (i + 0.5) / 4, (i + 1.5) / 4, 1], outputRange: [0.3, 1, 0.3, 0.3], extrapolate: "clamp" }),
  });
  return (
    <View style={styles.left} accessible accessibilityLabel={`${INTERVIEWER.name} is writing`}>
      <InterviewerAvatar />
      <View style={[styles.bubble, styles.theirs, styles.typing]}>
        {[0, 1, 2].map((i) => (
          <Animated.View key={i} style={[styles.dot, dot(i)]} />
        ))}
      </View>
    </View>
  );
}

const useStyles = lookStyles(({ INK }) => StyleSheet.create({
  flex: {
    flex: 1,
  },
  avatar: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: INK.raised,
  },
  avatarText: {
    color: INK.text,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  left: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: SPACING.sm,
    maxWidth: "88%",
  },
  leftColumn: {
    gap: SPACING.sm,
  },
  words: {
    flexShrink: 1,
    gap: 4,
  },
  voice: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    marginLeft: 32 + SPACING.sm, // under the bubble, past the avatar
  },
  voiceButton: {
    height: 36,
    paddingHorizontal: SPACING.md,
  },
  voiceError: {
    flex: 1,
    color: INK.text2,
    fontSize: 14,
    lineHeight: 19,
  },
  who: {
    color: INK.text2,
    fontSize: 12,
    fontWeight: "600",
    marginLeft: SPACING.sm,
  },
  right: {
    alignSelf: "flex-end",
    maxWidth: "85%",
  },
  bubble: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 22,
    borderCurve: "continuous",
  },
  theirs: {
    backgroundColor: INK.card,
    borderBottomLeftRadius: 6,
  },
  mine: {
    backgroundColor: INK.button,
    borderBottomRightRadius: 6,
  },
  silent: {
    backgroundColor: INK.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK.edge,
  },
  silentText: {
    color: INK.text2,
  },
  theirText: {
    color: INK.text,
    fontSize: 17,
    lineHeight: 23,
  },
  myText: {
    color: INK.onButton,
    fontSize: 17,
    lineHeight: 23,
  },
  typing: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 17,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: INK.text2,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: INK.raised,
  },
  pillDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  pillText: {
    color: INK.text,
    fontSize: 13,
    fontWeight: "600",
  },
  feedback: {
    marginLeft: SPACING.xl + SPACING.sm,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderRadius: 22,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: INK.edge,
    backgroundColor: INK.bg,
  },
  feedbackTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  feedbackTitle: {
    color: INK.text2,
    fontSize: 15,
    fontWeight: "600",
  },
  feedbackText: {
    color: INK.text,
    fontSize: 16,
    lineHeight: 22,
  },
  english: {
    flexDirection: "row",
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: INK.card,
  },
  englishText: {
    flex: 1,
    color: INK.text2,
    fontSize: 15,
    lineHeight: 20,
    fontStyle: "italic",
  },
  betterToggle: {
    alignSelf: "flex-start",
  },
  betterText: {
    color: INK.text2,
    fontSize: 16,
    lineHeight: 22,
  },
  overall: {
    padding: SPACING.xl,
    gap: SPACING.md,
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    backgroundColor: INK.card,
  },
  overallLabel: {
    color: INK.text2,
    fontSize: 15,
    fontWeight: "500",
  },
  verdictRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  verdictDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  verdict: {
    flexShrink: 1,
    color: INK.text,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  overallText: {
    color: INK.text2,
    fontSize: 17,
    lineHeight: 23,
  },
  list: {
    gap: 6,
    marginTop: SPACING.sm,
  },
  listTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  listTitle: {
    color: INK.text,
    fontSize: 15,
    fontWeight: "600",
  },
  listItem: {
    color: INK.text2,
    fontSize: 16,
    lineHeight: 22,
  },
}));
