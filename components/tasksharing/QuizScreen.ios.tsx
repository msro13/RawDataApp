// The quiz on iOS: the same questions as QuizScreen.tsx (who performs each
// item; ten a quiz, the ones missed before first: deck.ts), in Liquid Glass
// cards, with answers as glass buttons that turn green or red, and haptic
// feedback. The questions come from the user's procedures (stores.ts), over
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

import { Glass, GlassButton, backdrop, usePalette } from "@/components/ios/Glass";
import type { CrewRole, RoleLabeling } from "@/data/tasksharing";

import { pickQuiz } from "./deck";
import { summarize } from "./history";
import { airlineChoices, flagStatus, ROLE_CHOICE, type QuizFlag as Flag } from "./flags";
import { quizItems } from "./procedures";
import { flagIncorrect, quizMemoryStore, recordAnswer, recordQuiz, setAirlineRole, useHistory, useProcedures } from "./stores";
import { alpha, HOME } from "@/components/flightgame/theme";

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
        <Glass radius={30} style={styles.finished}>
          <Text style={[styles.finishedPct, { color: p.secondary }]}>Nothing to quiz here: this phase has no action done by one pilot.</Text>
        </Glass>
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
        <Glass radius={30} style={styles.finished}>
          <SymbolView name="checkmark.seal.fill" size={44} tintColor={p.green} />
          <Text style={[styles.finishedTitle, { color: p.text }]}>Quiz Complete!</Text>
          <Text style={[styles.finishedScore, { color: p.blue }]}>
            {score.correct} / {total}
          </Text>
          <Text style={[styles.finishedPct, { color: p.secondary }]}>
            {pct}% correct
            {sofar && sofar.count > 1 ? ` · best ${sofar.bestPct}% over ${sofar.count} quizzes` : " · saved to your progress"}
            {withdrawn > 0 ? ` · ${withdrawn} flagged, not counted` : ""}
          </Text>
          <View style={[styles.track, styles.finishedTrack, { backgroundColor: p.fill }]}>
            <View style={[styles.trackFill, { backgroundColor: p.green, width: `${pct}%` }]} />
          </View>
          {missed.length > 0 ? (
            <View style={styles.missedList}>
              <Text style={[styles.missedTitle, { color: p.secondary }]}>
                {missed.length === 1 ? "THE ONE YOU MISSED COMES BACK NEXT QUIZ" : `THE ${missed.length} YOU MISSED COME BACK NEXT QUIZ`}
              </Text>
              {missed.map(({ item, answer }) => (
                <View key={item.id} style={[styles.missedRow, { backgroundColor: p.fill }]}>
                  <View style={styles.missedText}>
                    <Text style={[styles.missedAction, { color: p.text }]}>
                      {item.action}
                      {item.value ? <Text style={{ color: p.blue }}>{`  ${item.value}`}</Text> : null}
                    </Text>
                    <Text style={[styles.missedPhase, { color: p.secondary }]}>
                      {item.phaseName} · you said {answer}
                    </Text>
                  </View>
                  <Text style={[styles.missedRole, { color: p.green }]} accessibilityLabel={`The answer is ${item.role}`}>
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
            <GlassButton
              onPress={() => router.dismissTo("/home")}
              radius={24}
              style={styles.prominent}
              containerStyle={styles.endButton}
              accessibilityLabel="Exit to Home"
            >
              <Text style={[styles.prominentText, { color: p.text }]}>Exit</Text>
            </GlassButton>
            <GlassButton
              onPress={handleRestart}
              tint={p.blue}
              radius={24}
              style={styles.prominent}
              containerStyle={styles.endButton}
              accessibilityLabel="Next quiz"
            >
              <SymbolView name="arrow.counterclockwise" size={16} tintColor={HOME.onAccent} weight="semibold" />
              <Text style={styles.prominentText}>Next quiz</Text>
            </GlassButton>
          </View>
        </Glass>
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
      <Glass radius={22} style={styles.header}>
        <View style={styles.headerInfo}>
          <Text style={[styles.counter, { color: p.secondary }]}>
            Question {currentIdx + 1} of {allItems.length}
          </Text>
          <Text style={[styles.score, { color: p.text }]}>
            {score.correct} correct · {score.incorrect} wrong
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: p.fill }]}>
          <View
            style={[
              styles.trackFill,
              { backgroundColor: p.blue, width: `${((currentIdx + 1) / allItems.length) * 100}%` },
            ]}
          />
        </View>
      </Glass>

      <Glass radius={30} style={styles.card}>
        <View style={styles.phaseRow}>
          <Text style={[styles.phase, { color: p.secondary }]}>{currentItem.phaseName}</Text>
          <View style={styles.phaseEnd}>
            {isReview && (
              <View style={[styles.reviewBadge, { backgroundColor: p.fill }]}>
                <SymbolView name="arrow.uturn.backward" size={11} tintColor={p.blue} weight="bold" />
                <Text style={[styles.reviewText, { color: p.blue }]}>Missed before</Text>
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
              <SymbolView name={flag ? "flag.fill" : "flag"} size={15} tintColor={flag ? p.yellow : p.secondary} weight="semibold" />
            </Pressable>
          </View>
        </View>
        <Text style={[styles.action, { color: p.text }]}>{currentItem.action}</Text>
        {currentItem.value ? <Text style={[styles.value, { color: p.blue }]}>{currentItem.value}</Text> : null}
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
            const tint = showResult && isCorrect ? p.green : wrongPick ? p.red : undefined;
            const onTint = tint !== undefined;
            return (
              <GlassButton
                key={option}
                onPress={() => handleAnswer(option)}
                disabled={(showResult || flag !== null) && !onTint}
                tint={tint}
                radius={18}
                style={styles.option}
                accessibilityLabel={`${option}, ${ROLE_NAME[option]}`}
              >
                <Text style={[styles.optionRole, { color: onTint ? HOME.onAccent : p.text }]}>{option}</Text>
                <Text style={[styles.optionName, { color: onTint ? alpha(HOME.onAccent, 0.85) : p.secondary }]}>
                  {ROLE_NAME[option]}
                </Text>
                {showResult && (isCorrect || wrongPick) && (
                  <SymbolView name={isCorrect ? "checkmark.circle.fill" : "xmark.circle.fill"} size={22} tintColor={HOME.onAccent} />
                )}
              </GlassButton>
            );
          })}
        </View>

        {(showResult || flag) && (
          <View style={styles.result}>
            <Text style={[styles.resultText, { color: flag ? p.secondary : right ? p.green : p.red }]}>
              {flag ? flagStatus(flag) : right ? "Correct!" : `Incorrect — the answer is ${currentItem.role}`}
            </Text>
            <GlassButton
              onPress={handleNext}
              tint={p.blue}
              radius={24}
              style={styles.prominent}
              accessibilityLabel={isLast ? "Finish quiz" : "Next question"}
            >
              <Text style={styles.prominentText}>{isLast ? "Finish Quiz" : "Next Question"}</Text>
              <SymbolView name={isLast ? "checkmark" : "arrow.right"} size={16} tintColor={HOME.onAccent} weight="semibold" />
            </GlassButton>
          </View>
        )}
      </Glass>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    maxWidth: 680, // a readable width on the iPad
    alignSelf: "center",
    padding: 12,
    paddingBottom: 40,
    gap: 14,
  },
  centered: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    justifyContent: "center",
    padding: 16,
  },
  header: {
    padding: 14,
  },
  headerInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  counter: {
    fontSize: 13,
    fontWeight: "500",
  },
  score: {
    fontSize: 13,
    fontWeight: "600",
  },
  track: {
    height: 5,
    borderRadius: 3,
    overflow: "hidden",
  },
  trackFill: {
    height: "100%",
    borderRadius: 3,
  },
  card: {
    padding: 22,
  },
  phaseRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  phaseEnd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  flagButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  flagPressed: {
    opacity: 0.6,
  },
  phase: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  reviewBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  reviewText: {
    fontSize: 12,
    fontWeight: "700",
  },
  action: {
    fontSize: 22,
    fontWeight: "700",
    fontFamily: "Menlo",
    marginBottom: 4,
  },
  value: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  condition: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  conditionText: {
    fontSize: 12,
    fontWeight: "600",
  },
  prompt: {
    fontSize: 15,
    marginTop: 14,
    marginBottom: 14,
  },
  options: {
    gap: 12,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    height: 60,
    gap: 12,
  },
  optionRole: {
    fontSize: 20,
    fontWeight: "700",
    width: 48,
  },
  optionName: {
    flex: 1,
    fontSize: 15,
  },
  result: {
    marginTop: 20,
    alignItems: "center",
    gap: 14,
  },
  resultText: {
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
  },
  prominent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    paddingHorizontal: 28,
  },
  prominentText: {
    color: HOME.onAccent,
    fontSize: 17,
    fontWeight: "600",
  },
  finished: {
    alignItems: "center",
    padding: 28,
    gap: 6,
  },
  finishedTitle: {
    fontSize: 28,
    fontWeight: "700",
    marginTop: 6,
  },
  finishedScore: {
    fontSize: 48,
    fontWeight: "800",
  },
  finishedPct: {
    fontSize: 18,
    marginBottom: 14,
  },
  finishedTrack: {
    alignSelf: "stretch",
    height: 8,
    marginBottom: 22,
  },
  missedList: {
    alignSelf: "stretch",
    gap: 8,
    marginBottom: 22,
  },
  missedTitle: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  missedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderCurve: "continuous",
  },
  missedText: {
    flex: 1,
    gap: 2,
  },
  missedAction: {
    fontSize: 15,
    fontWeight: "700",
  },
  missedPhase: {
    fontSize: 13,
  },
  missedRole: {
    fontSize: 17,
    fontWeight: "800",
  },
  endButtons: {
    alignSelf: "stretch",
    flexDirection: "row",
    gap: 12,
  },
  endButton: {
    flex: 1,
  },
  allRight: {
    fontSize: 15,
    textAlign: "center",
    marginBottom: 22,
  },
});
