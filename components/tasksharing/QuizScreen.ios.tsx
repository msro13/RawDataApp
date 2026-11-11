// The quiz on iOS: the same questions as QuizScreen.tsx (who performs each
// item, shuffled), in Liquid Glass cards, with answers as glass buttons that
// turn green or red, and haptic feedback.
// The questions come from the user's procedures (stores.ts), over every
// phase or one; a finished quiz is saved to the history, as in QuizScreen.tsx.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";

import { Glass, GlassButton, backdrop, usePalette } from "@/components/ios/Glass";
import type { CrewRole, RoleLabeling } from "@/data/tasksharing";

import { summarize } from "./history";
import { quizItems } from "./procedures";
import { recordQuiz, useHistory, useProcedures } from "./stores";

type QuizItem = ReturnType<typeof quizItems>[number];

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

const optionsFor = (labeling: RoleLabeling): CrewRole[] => (labeling === "CM1_CM2" ? ["CM1", "CM2"] : ["PF", "PM"]);
const ROLE_NAME: Record<string, string> = {
  CM1: "Commander",
  CM2: "Co-pilot",
  PF: "Pilot Flying",
  PM: "Pilot Monitoring",
};

export default function QuizScreen({ phaseId }: { phaseId?: string }) {
  const p = usePalette();
  const { phases } = useProcedures();
  const history = useHistory();

  // As in QuizScreen.tsx.
  const pool = useMemo(() => quizItems(phaseId ? phases.filter((f) => f.id === phaseId) : phases), [phases, phaseId]);
  // Shuffled as the quiz starts (and on Restart); a change to the
  // procedures meanwhile leaves it be.
  const [allItems, setAllItems] = useState(() => shuffleArray(pool));
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<CrewRole | null>(null);
  const [score, setScore] = useState({ correct: 0, incorrect: 0 });
  const [showResult, setShowResult] = useState(false);
  const startedAt = useRef(0); // the first answer starts the clock
  const savedRef = useRef(false);

  const count = allItems.length;
  const currentItem: QuizItem | undefined = allItems[currentIdx];
  const isFinished = currentIdx >= count;

  useEffect(() => {
    if (isFinished && !savedRef.current && count > 0) {
      savedRef.current = true;
      recordQuiz(phaseId ?? null, score.correct, count, startedAt.current);
    }
  }, [isFinished, count, phaseId, score.correct]);

  const handleAnswer = useCallback(
    (answer: CrewRole) => {
      if (showResult || !currentItem) return;
      if (!startedAt.current) startedAt.current = Date.now();
      const right = answer === currentItem.role;
      Haptics.notificationAsync(
        right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error
      ).catch(() => {});
      setSelectedAnswer(answer);
      setShowResult(true);
      setScore((prev) => (right ? { ...prev, correct: prev.correct + 1 } : { ...prev, incorrect: prev.incorrect + 1 }));
    },
    [showResult, currentItem]
  );

  const handleNext = useCallback(() => {
    setCurrentIdx((i) => i + 1);
    setSelectedAnswer(null);
    setShowResult(false);
  }, []);

  const handleRestart = useCallback(() => {
    setAllItems(shuffleArray(pool));
    setCurrentIdx(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setScore({ correct: 0, incorrect: 0 });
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
          </Text>
          <View style={[styles.track, styles.finishedTrack, { backgroundColor: p.fill }]}>
            <View style={[styles.trackFill, { backgroundColor: p.green, width: `${pct}%` }]} />
          </View>
          <GlassButton onPress={handleRestart} tint={p.blue} radius={24} style={styles.prominent} accessibilityLabel="Restart quiz">
            <SymbolView name="arrow.counterclockwise" size={16} tintColor="#fff" weight="semibold" />
            <Text style={styles.prominentText}>Restart Quiz</Text>
          </GlassButton>
        </Glass>
      </ScrollView>
    );
  }

  const options = optionsFor(currentItem.roleLabeling);
  const right = selectedAnswer === currentItem.role;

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
        <Text style={[styles.phase, { color: p.secondary }]}>{currentItem.phaseName}</Text>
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
                disabled={showResult && !onTint}
                tint={tint}
                radius={18}
                style={styles.option}
                accessibilityLabel={`${option}, ${ROLE_NAME[option]}`}
              >
                <Text style={[styles.optionRole, { color: onTint ? "#fff" : p.text }]}>{option}</Text>
                <Text style={[styles.optionName, { color: onTint ? "rgba(255,255,255,0.85)" : p.secondary }]}>
                  {ROLE_NAME[option]}
                </Text>
                {showResult && (isCorrect || wrongPick) && (
                  <SymbolView name={isCorrect ? "checkmark.circle.fill" : "xmark.circle.fill"} size={22} tintColor="#fff" />
                )}
              </GlassButton>
            );
          })}
        </View>

        {showResult && (
          <View style={styles.result}>
            <Text style={[styles.resultText, { color: right ? p.green : p.red }]}>
              {right ? "Correct!" : `Incorrect — the answer is ${currentItem.role}`}
            </Text>
            <GlassButton onPress={handleNext} tint={p.blue} radius={24} style={styles.prominent} accessibilityLabel="Next question">
              <Text style={styles.prominentText}>Next Question</Text>
              <SymbolView name="arrow.right" size={16} tintColor="#fff" weight="semibold" />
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
  phase: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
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
    color: "#fff",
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
});
