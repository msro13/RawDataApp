// The quiz on iOS: the same questions as QuizScreen.tsx (who performs each
// item; ten a quiz, the ones missed before first: deck.ts), on a dark
// card, the answers pills marked in green or red, and haptic feedback. The questions come from the user's procedures (stores.ts), over
// every phase or one; each answer is noted at once and a finished quiz is
// saved to the history, its end card listing the questions missed, as in
// QuizScreen.tsx. The flag at the card's top right marks a question as
// possibly incorrect (a note for the next feedback email) or as done
// otherwise in the tester's airline (who does it there, saved to their
// procedures), in the system's action sheets; either way it leaves the
// quiz's score (flags.ts; decided 20 Nov 2026, the user).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActionSheetIOS, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";

import { InkButton, InkPanel, backdrop, usePalette } from "@/components/ios/Glass";
import type { CrewRole, RoleLabeling } from "@/data/tasksharing";

import { pickQuiz } from "./deck";
import { summarize } from "./history";
import { airlineChoices, flagStatus, ROLE_CHOICE, type QuizFlag as Flag } from "./flags";
import { quizItems } from "./procedures";
import { flagIncorrect, quizMemoryStore, recordAnswer, recordQuiz, setAirlineRole, useHistory, useProcedures } from "./stores";
import { alpha, HOME, INK } from "@/components/flightgame/theme";
import { PillButton } from "@/components/ui/Ink";

type QuizItem = ReturnType<typeof quizItems>[number];
type Missed = { item: QuizItem; answer: CrewRole };

const optionsFor = (labeling: RoleLabeling): CrewRole[] => (labeling === "CM1_CM2" ? ["CM1", "CM2"] : ["PF", "PM"]);
const ROLE_NAME: Record<string, string> = {
  CM1: "Commander",
  CM2: "Co-pilot",
  PF: "Pilot Flying",
  PM: "Pilot Monitoring",
};


export default function QuizScreen({ phaseId }: { phaseId?: string }) {
  const p = usePalette();
  const router = useRouter();
  const { phases } = useProcedures();
  const history = useHistory();

  // As in QuizScreen.tsx.
  const pool = useMemo(() => quizItems(phaseId ? phases.filter((f) => f.id === phaseId) : phases), [phases, phaseId]);
  // Drawn as the quiz starts (and for the next one); a change to the
  // procedures meanwhile leaves it be.
  const [quiz, setQuiz] = useState(() => pickQuiz(pool, quizMemoryStore.get()));
  const allItems = quiz.items;
  const [missed, setMissed] = useState<Missed[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<CrewRole | null>(null);
  const [score, setScore] = useState({ correct: 0, incorrect: 0 });
  const [showResult, setShowResult] = useState(false);
  const [flag, setFlag] = useState<Flag | null>(null);
  const [withdrawn, setWithdrawn] = useState(0); // questions flagged: out of the score
  const startedAt = useRef(0); // the first answer starts the clock
  const savedRef = useRef(false);

  const count = allItems.length;
  const currentItem: QuizItem | undefined = allItems[currentIdx];
  const isFinished = currentIdx >= count;
  const isLast = currentIdx === count - 1;

  useEffect(() => {
    if (isFinished && !savedRef.current && count > 0) {
      savedRef.current = true;
      recordQuiz(phaseId ?? null, score.correct, count - withdrawn, startedAt.current);
    }
  }, [isFinished, count, phaseId, score.correct, withdrawn]);

  const handleAnswer = useCallback(
    (answer: CrewRole) => {
      if (showResult || flag || !currentItem) return;
      if (!startedAt.current) startedAt.current = Date.now();
      const right = answer === currentItem.role;
      Haptics.notificationAsync(
        right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error
      ).catch(() => {});
      recordAnswer(currentItem.id, right);
      setSelectedAnswer(answer);
      setShowResult(true);
      setScore((prev) => (right ? { ...prev, correct: prev.correct + 1 } : { ...prev, incorrect: prev.incorrect + 1 }));
      if (!right) setMissed((prev) => [...prev, { item: currentItem, answer }]);
    },
    [showResult, flag, currentItem]
  );

  const handleNext = useCallback(() => {
    setCurrentIdx((i) => i + 1);
    setSelectedAnswer(null);
    setShowResult(false);
    setFlag(null);
  }, []);

  // The question flagged: out of the score, its answer if it had one.
  const withdraw = useCallback(
    (f: Flag) => {
      if (!currentItem) return;
      if (showResult && selectedAnswer) {
        if (selectedAnswer === currentItem.role) {
          setScore((prev) => ({ ...prev, correct: prev.correct - 1 }));
        } else {
          setScore((prev) => ({ ...prev, incorrect: prev.incorrect - 1 }));
          setMissed((prev) => prev.filter((m) => m.item.id !== currentItem.id));
        }
      }
      setWithdrawn((n) => n + 1);
      setFlag(f);
      Haptics.selectionAsync().catch(() => {});
    },
    [currentItem, showResult, selectedAnswer]
  );

  const onFlag = useCallback(() => {
    if (!currentItem || flag) return;
    const item = currentItem;
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: "Flag this question",
        message: "It won't count in this quiz.",
        options: ["Possibly incorrect", "Different in my airline", "Cancel"],
        cancelButtonIndex: 2,
      },
      (i) => {
        if (i === 0) {
          Alert.prompt(
            "Possibly incorrect",
            "It goes to the developer with your next feedback. What looks wrong? (optional)",
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Flag",
                onPress: (note?: string) => {
                  flagIncorrect(item, note ?? "");
                  withdraw({ kind: "incorrect" });
                },
              },
            ],
            "plain-text"
          );
        } else if (i === 1) {
          const others = airlineChoices(item.roleLabeling, item.role);
          ActionSheetIOS.showActionSheetWithOptions(
            {
              title: "Who does it in your airline?",
              message: "Saved to your procedures: your quizzes ask it your way.",
              options: [...others.map((r) => ROLE_CHOICE[r]), "Cancel"],
              cancelButtonIndex: others.length,
            },
            (j) => {
              if (j >= others.length) return;
              setAirlineRole(item, others[j]);
              withdraw({ kind: "airline", role: others[j] });
            }
          );
        }
      }
    );
  }, [currentItem, flag, withdraw]);

  // The next quiz, from what is saved now: this one's misses come back.
  const handleRestart = useCallback(() => {
    setQuiz(pickQuiz(pool, quizMemoryStore.get()));
    setMissed([]);
    setCurrentIdx(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setScore({ correct: 0, incorrect: 0 });
    setFlag(null);
    setWithdrawn(0);
    startedAt.current = 0;
    savedRef.current = false;
  }, [pool]);

  if (allItems.length === 0) {
    return (
      <ScrollView style={backdrop(p)} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.centered}>
        <View style={styles.finished}>
          <Text style={[styles.finishedPct, { color: p.secondary }]}>Nothing to quiz here: this phase has no action done by one pilot.</Text>
        </View>
      </ScrollView>
    );
  }

  if (isFinished || !currentItem) {
    const total = score.correct + score.incorrect;
    const pct = total > 0 ? Math.round((score.correct / total) * 100) : 0;
    const sofar = summarize(history, "quiz", phaseId ?? null);
    return (
      <ScrollView
        style={backdrop(p)}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.centered}
      >
        <View style={styles.finished}>
          <Text style={[styles.finishedTitle, { color: p.text }]}>Quiz Complete!</Text>
          <Text style={[styles.finishedScore, { color: p.text }]}>
            {score.correct} / {total}
          </Text>
          <Text style={[styles.finishedPct, { color: p.secondary }]}>
            {pct}% correct
            {sofar && sofar.count > 1 ? ` · best ${sofar.bestPct}% over ${sofar.count} quizzes` : " · saved to your progress"}
            {withdrawn > 0 ? ` · ${withdrawn} flagged, not counted` : ""}
          </Text>
          <View style={[styles.track, styles.finishedTrack, { backgroundColor: HOME.fieldEdge }]}>
            <View style={[styles.trackFill, { backgroundColor: p.green, width: `${pct}%` }]} />
          </View>
          {missed.length > 0 ? (
            <View style={styles.missedList}>
              <Text style={[styles.missedTitle, { color: p.text }]}>
                {missed.length === 1 ? "The one you missed comes back next quiz" : `The ${missed.length} you missed come back next quiz`}
              </Text>
              {missed.map(({ item, answer }) => (
                <View key={item.id} style={[styles.missedRow, { backgroundColor: HOME.card }]}>
                  <View style={styles.missedText}>
                    <Text style={[styles.missedAction, { color: p.text }]}>
                      {item.action}
                      {item.value ? <Text style={{ color: p.value }}>{`  ${item.value}`}</Text> : null}
                    </Text>
                    <Text style={[styles.missedPhase, { color: p.secondary }]}>
                      {item.phaseName} · you said {answer}
                    </Text>
                  </View>
                  <Text style={[styles.missedRole, { color: p.text }]} accessibilityLabel={`The answer is ${item.role}`}>
                    {item.role}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.allRight, { color: p.secondary }]}>All right: your next quiz brings new questions.</Text>
          )}
          {/* The next quiz, or back to Home (the user, 18 Nov 2026). */}
          <View style={styles.endButtons}>
            <PillButton dark title="Exit" onPress={() => router.dismissTo("/home")} accessibilityLabel="Exit to Home" style={styles.endButton} />
            <PillButton title="Next quiz" onPress={handleRestart} style={styles.endButton} />
          </View>
        </View>
      </ScrollView>
    );
  }

  const options = optionsFor(currentItem.roleLabeling);
  const right = selectedAnswer === currentItem.role;
  const isReview = quiz.review.includes(currentItem.id);

  return (
    <ScrollView
      style={backdrop(p)}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <View style={styles.headerInfo}>
          <Text style={[styles.counter, { color: p.secondary }]}>
            Question {currentIdx + 1} of {allItems.length}
          </Text>
          <Text style={[styles.score, { color: p.text }]}>
            {score.correct} correct · {score.incorrect} wrong
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: HOME.fieldEdge }]}>
          <View
            style={[
              styles.trackFill,
              { backgroundColor: p.blue, width: `${((currentIdx + 1) / allItems.length) * 100}%` },
            ]}
          />
        </View>
      </View>

      <InkPanel style={styles.card}>
        <View style={styles.phaseRow}>
          <Text style={[styles.phase, { color: p.secondary }]}>{currentItem.phaseName}</Text>
          <View style={styles.phaseEnd}>
            {isReview && (
              <View style={[styles.reviewBadge, { backgroundColor: p.fill }]}>
                <SymbolView name="arrow.uturn.backward" size={12} tintColor={p.text} weight="bold" />
                <Text style={[styles.reviewText, { color: p.text }]}>Missed before</Text>
              </View>
            )}
            <Pressable
              onPress={onFlag}
              disabled={flag !== null}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={flag ? "Flagged" : "Flag this question: possibly incorrect, or different in my airline"}
              style={({ pressed }) => [styles.flagButton, { backgroundColor: p.fill }, pressed && styles.flagPressed]}
            >
              <SymbolView name={flag ? "flag.fill" : "flag"} size={18} tintColor={flag ? p.yellow : p.text} weight="semibold" />
            </Pressable>
          </View>
        </View>
        <Text style={[styles.action, { color: p.text }]}>{currentItem.action}</Text>
        {currentItem.value ? <Text style={[styles.value, { color: p.value }]}>{currentItem.value}</Text> : null}
        {currentItem.condition && (
          <View style={[styles.condition, { backgroundColor: p.yellowFill }]}>
            <Text style={[styles.conditionText, { color: p.yellow }]}>{currentItem.condition}</Text>
          </View>
        )}
        <Text style={[styles.prompt, { color: p.secondary }]}>Who performs this action?</Text>

        <View style={styles.options}>
          {options.map((option) => {
            const isCorrect = option === currentItem.role;
            const wrongPick = showResult && selectedAnswer === option && !isCorrect;
            const mark = showResult && isCorrect ? p.green : wrongPick ? p.red : undefined;
            return (
              <InkButton
                key={option}
                onPress={() => handleAnswer(option)}
                disabled={(showResult || flag !== null) && !mark}
                radius={32}
                tint={mark ? alpha(mark, 0.15) : undefined}
                style={[styles.option, { borderColor: mark ?? "transparent" }]}
                accessibilityLabel={`${option}, ${ROLE_NAME[option]}`}
              >
                <Text style={[styles.optionRole, { color: p.text }]}>{option}</Text>
                <Text style={[styles.optionName, { color: p.secondary }]}>{ROLE_NAME[option]}</Text>
                {mark && <SymbolView name={isCorrect ? "checkmark.circle.fill" : "xmark.circle.fill"} size={24} tintColor={mark} />}
              </InkButton>
            );
          })}
        </View>

        {(showResult || flag) && (
          <View style={styles.result}>
            <Text style={[styles.resultText, { color: flag ? p.secondary : p.text }]}>
              {flag ? flagStatus(flag) : right ? "Correct!" : `Incorrect — the answer is ${currentItem.role}`}
            </Text>
            <PillButton title={isLast ? "Finish quiz" : "Next question"} onPress={handleNext} />
          </View>
        )}
      </InkPanel>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    paddingHorizontal: INK.margin,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 16,
  },
  centered: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    justifyContent: "center",
    paddingHorizontal: INK.margin,
    paddingVertical: 32,
  },
  header: {
    paddingHorizontal: 4,
    paddingTop: 4,
  },
  headerInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  counter: {
    fontSize: 15,
  },
  score: {
    fontSize: 15,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  trackFill: {
    height: "100%",
    borderRadius: 3,
  },
  card: {
    padding: 24,
  },
  phaseRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 16,
  },
  phaseEnd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  flagButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  flagPressed: {
    opacity: 0.6,
  },
  phase: {
    flexShrink: 1,
    fontSize: 17,
  },
  reviewBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
  },
  reviewText: {
    fontSize: 14,
    fontWeight: "600",
  },
  action: {
    fontSize: 26,
    fontWeight: "700",
    fontFamily: "Menlo",
    marginBottom: 4,
  },
  value: {
    fontSize: 19,
    marginBottom: 8,
  },
  condition: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    marginBottom: 8,
  },
  conditionText: {
    fontSize: 14,
    fontWeight: "600",
  },
  prompt: {
    fontSize: 17,
    marginTop: 20,
    marginBottom: 16,
  },
  options: {
    gap: 12,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    height: 64,
    paddingHorizontal: 24,
    borderWidth: 2,
    gap: 12,
  },
  optionRole: {
    fontSize: 19,
    fontWeight: "700",
    width: 50,
  },
  optionName: {
    flex: 1,
    fontSize: 17,
  },
  result: {
    marginTop: 24,
    gap: 16,
  },
  resultText: {
    fontSize: 19,
    fontWeight: "600",
    textAlign: "center",
  },
  finished: {
    alignItems: "center",
  },
  finishedTitle: {
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.6,
    textAlign: "center",
  },
  finishedScore: {
    fontSize: 72,
    fontWeight: "700",
    letterSpacing: -2,
    fontVariant: ["tabular-nums"],
  },
  finishedPct: {
    fontSize: 17,
    lineHeight: 24,
    textAlign: "center",
    marginBottom: 24,
  },
  finishedTrack: {
    alignSelf: "stretch",
    marginBottom: 32,
  },
  missedList: {
    alignSelf: "stretch",
    gap: 10,
    marginBottom: 28,
  },
  missedTitle: {
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 2,
  },
  missedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: INK.insetRadius,
    borderCurve: "continuous",
  },
  missedText: {
    flex: 1,
    gap: 2,
  },
  missedAction: {
    fontSize: 17,
    fontWeight: "500",
  },
  missedPhase: {
    fontSize: 15,
    lineHeight: 20,
  },
  missedRole: {
    fontSize: 19,
    fontWeight: "700",
  },
  endButtons: {
    flexDirection: "row",
    gap: 12,
    alignSelf: "stretch",
  },
  endButton: {
    flex: 1,
  },
  allRight: {
    fontSize: 17,
    textAlign: "center",
    marginBottom: 28,
  },
});
