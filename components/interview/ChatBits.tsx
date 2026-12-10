// The interview's conversation on the dark sheet: the fleet manager's
// bubbles on the left with their initials, the pilot's on the right in the
// accent, the coach's feedback under each answer (a card of its own: what
// the fleet manager does not say), the closing verdict, and the fleet
// manager writing.
import React, { useEffect, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

import { alpha, HOME, HOME_CARD, SPACING } from "@/components/flightgame/theme";
import { gradientOf } from "@/components/tester/Cards";

import { INTERVIEWER, RATING_INFO, VERDICT_INFO, type Feedback, type Overall, type Rating, type Verdict } from "./interview";

export const RATING_TINT: Record<Rating, string> = {
  strong: HOME.green,
  good: HOME.accent,
  fair: HOME.orange,
  weak: HOME.red,
};
export const VERDICT_TINT: Record<Verdict, string> = { recommend: HOME.green, borderline: HOME.orange, not_yet: HOME.red };

export function InterviewerAvatar({ size = 32 }: { size?: number }) {
  return (
    <View style={[styles.avatar, gradientOf(HOME_CARD.interview), { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>{INTERVIEWER.initials}</Text>
    </View>
  );
}

export function InterviewerBubble({ text, named }: { text: string; named?: boolean }) {
  return (
    <View style={styles.left} accessible accessibilityLabel={`${INTERVIEWER.name}: ${text}`}>
      <InterviewerAvatar />
      <View style={styles.leftColumn}>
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
  );
}

export function CandidateBubble({ text }: { text: string }) {
  return (
    <View style={styles.right} accessible accessibilityLabel={`You: ${text}`}>
      <View style={[styles.bubble, styles.mine]}>
        <Text style={styles.myText} selectable>
          {text}
        </Text>
      </View>
    </View>
  );
}

export function RatingPill({ rating }: { rating: Rating }) {
  const tint = RATING_TINT[rating];
  return (
    <View style={[styles.pill, { backgroundColor: tint }]}>
      <Text style={styles.pillText}>{RATING_INFO[rating].label}</Text>
    </View>
  );
}

// The coach's word on one answer: the rating and why, then the better
// answer (open on the newest card, a tap away on the others) and the
// English put right, if it needed it.
export function FeedbackCard({ feedback, open: startOpen = false }: { feedback: Feedback; open?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  // The newest opens; the one before closes as the next comes in.
  const [was, setWas] = useState(startOpen);
  if (was !== startOpen) {
    setWas(startOpen);
    setOpen(startOpen);
  }
  const tint = RATING_TINT[feedback.rating];
  return (
    <View style={[styles.feedback, { borderColor: alpha(tint, 0.45), backgroundColor: alpha(tint, 0.08) }]}>
      <View style={styles.feedbackTop}>
        <MaterialIcons name="school" size={18} color={tint} />
        <Text style={[styles.feedbackTitle, { color: tint }]}>Coach</Text>
        <View style={{ flex: 1 }} />
        <RatingPill rating={feedback.rating} />
      </View>
      <Text style={styles.feedbackText} selectable>
        {feedback.assessment}
      </Text>
      {feedback.english ? (
        <View style={styles.english}>
          <MaterialIcons name="translate" size={16} color={HOME.text2} />
          <Text style={styles.englishText} selectable>
            {feedback.english}
          </Text>
        </View>
      ) : null}
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        hitSlop={6}
        style={styles.betterToggle}
      >
        <Text style={styles.betterLabel}>A better answer</Text>
        <MaterialIcons name={open ? "expand-less" : "expand-more"} size={22} color={HOME.text2} />
      </Pressable>
      {open ? (
        <Text style={styles.betterText} selectable>
          {feedback.betterAnswer}
        </Text>
      ) : null}
    </View>
  );
}

// The fleet manager's closing word on the whole interview.
export function OverallCard({ overall }: { overall: Overall }) {
  const tint = VERDICT_TINT[overall.verdict];
  return (
    <View style={[styles.overall, gradientOf(HOME_CARD.interview)]}>
      <Text style={styles.overallLabel}>THE PANEL&apos;S VERDICT</Text>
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
  return (
    <View style={styles.list}>
      <View style={styles.listTitleRow}>
        <MaterialIcons name={icon} size={16} color={HOME_CARD.interview.text2} />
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

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: HOME_CARD.interview.text,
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
    flexShrink: 1,
    gap: 4,
  },
  who: {
    color: HOME.text2,
    fontSize: 12,
    fontWeight: "600",
    marginLeft: SPACING.sm,
  },
  right: {
    alignSelf: "flex-end",
    maxWidth: "85%",
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderCurve: "continuous",
  },
  theirs: {
    backgroundColor: HOME.card,
    borderBottomLeftRadius: 6,
  },
  mine: {
    backgroundColor: HOME.accent,
    borderBottomRightRadius: 6,
  },
  theirText: {
    color: HOME.text,
    fontSize: 16,
    lineHeight: 22,
  },
  myText: {
    color: HOME.onAccent,
    fontSize: 16,
    lineHeight: 22,
  },
  typing: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 16,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: HOME.text2,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pillText: {
    color: HOME.onAccent,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  feedback: {
    marginLeft: SPACING.xl,
    padding: SPACING.md,
    gap: SPACING.sm,
    borderRadius: 18,
    borderCurve: "continuous",
    borderWidth: 1,
  },
  feedbackTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  feedbackTitle: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  feedbackText: {
    color: HOME.text,
    fontSize: 15,
    lineHeight: 21,
  },
  english: {
    flexDirection: "row",
    gap: SPACING.sm,
    padding: SPACING.sm,
    borderRadius: 10,
    backgroundColor: alpha("#000000", 0.18),
  },
  englishText: {
    flex: 1,
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 19,
    fontStyle: "italic",
  },
  betterToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 32,
  },
  betterLabel: {
    color: HOME.text2,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  betterText: {
    color: HOME.text,
    fontSize: 15,
    lineHeight: 21,
  },
  overall: {
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
  },
  overallLabel: {
    color: HOME_CARD.interview.text2,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  verdictRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  verdictDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  verdict: {
    color: HOME_CARD.interview.text,
    fontSize: 22,
    fontWeight: "700",
  },
  overallText: {
    color: HOME_CARD.interview.text,
    fontSize: 15,
    lineHeight: 21,
  },
  list: {
    gap: 4,
    marginTop: SPACING.xs,
  },
  listTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  listTitle: {
    color: HOME_CARD.interview.text2,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  listItem: {
    color: HOME_CARD.interview.text,
    fontSize: 15,
    lineHeight: 21,
  },
});
