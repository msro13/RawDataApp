import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { afterReview, quizRound, resultOf, reviewQuestions, scorePct, summarizeResults, SYSTEMS_QUIZ_LENGTH, type SystemsAnswer } from "@/components/systemsquiz/quiz";
import { recordSystemsResult, systemsResultsStore } from "@/components/systemsquiz/store";
import { Card, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { ACTIVITIES } from "@/components/ui/activities";
import { Dot, PillButton } from "@/components/ui/Ink";
import { A320_SYSTEMS_QUESTIONS, SYSTEMS_LETTERS, type SystemsLetter, type SystemsQuestion } from "@/data/a320Systems";

const DIFFICULTY: Record<SystemsQuestion["difficulty"], string> = { easy: "Easy", normal: "Normal", hard: "Hard" };

// The A320 Systems Quiz, a modal sheet from Train (15 Dec 2026, the user):
// ten questions drawn at random from the FCOM question bank
// (data/a320Systems.ts), four options each. An answer shows at once whether
// it was right, why, and the FCOM reference; the end card the score, the
// best so far and the questions missed. Each finished quiz is saved to the
// pilot's record (components/systemsquiz/store.ts), shown in Profile.
export default function SystemsQuizScreen() {
  const router = useRouter();
  const { review } = useLocalSearchParams<{ review?: string }>();
  const reduce = useReducedMotion();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const toTop = useCallback(() => scroll.current?.scrollTo({ y: 0, animated: false }), []);
  const showAnswer = useCallback(() => scroll.current?.scrollToEnd({ animated: !reduce }), [reduce]);
  const close = () => router.canGoBack() ? router.back() : router.replace("/train");
  return (
    <Sheet title={ACTIVITIES.systems.title} modal onClose={close} scrollRef={scroll}>
      {/* Drawn at random, so only once the page is live (Sheet holds its
          children until then): the web's static page and its first render
          agree. */}
      <QuizRun review={review === "1"} onExit={close} toTop={toTop} showAnswer={showAnswer} />
    </Sheet>
  );
}

function round(review: boolean) {
  return quizRound(review, systemsResultsStore.get(), A320_SYSTEMS_QUESTIONS);
}

function QuizRun({ review, onExit, toTop, showAnswer }: { review: boolean; onExit: () => void; toTop: () => void; showAnswer: () => void }) {
  const { HOME } = useLook();
  const styles = useStyles();
  const [{ questions, practice }, setRound] = useState(() => round(review));
  const [answers, setAnswers] = useState<SystemsAnswer[]>([]);
  const [index, setIndex] = useState(0);
  const startedAt = useRef(0); // the first answer starts the clock
  const answered = useRef(-1);

  const question = questions[index] as SystemsQuestion | undefined;
  const answer = answers[index] as SystemsAnswer | undefined;

  const choose = useCallback(
    (letter: SystemsLetter) => {
      if (!question || answered.current === index) return;
      answered.current = index;
      if (!startedAt.current) startedAt.current = Date.now();
      const next = [...answers, { questionId: question.id, chosen: letter, right: letter === question.answer }];
      setAnswers(next);
      // The final answer completes the round, even if the pilot closes
      // the sheet while reading its explanation.
      if (next.length === questions.length) {
        if (practice) systemsResultsStore.set(afterReview(systemsResultsStore.get(), next));
        else recordSystemsResult(resultOf(next, startedAt.current));
      }
    },
    [question, answers, index, questions.length, practice],
  );

  const restart = (review: boolean) => {
    setRound(round(review));
    setAnswers([]);
    setIndex(0);
    answered.current = -1;
    startedAt.current = 0;
  };
  // A new question, or the score: from the top, once it is drawn.
  useEffect(toTop, [index, questions, toTop]);

  // A saved review link can be opened after the last miss was cleared.
  if (practice && !questions.length) {
    return (
      <View style={styles.gap}>
        <Text style={styles.endPct}>No missed questions to review on this device.</Text>
        <PillButton title="Start a scored quiz" onPress={() => restart(false)} />
        <PillButton dark title="Done" onPress={onExit} />
      </View>
    );
  }
  if (!question) {
    const correct = answers.filter((a) => a.right).length;
    const pct = scorePct({ correct, total: answers.length });
    const results = systemsResultsStore.get();
    const sofar = summarizeResults(results);
    const pending = reviewQuestions(results, A320_SYSTEMS_QUESTIONS).length;
    const missed = answers
      .map((a, i) => ({ a, q: questions[i] }))
      .filter(({ a }) => !a.right);
    return (
      <View style={styles.gap}>
        <Card style={styles.endCard}>
          <Text style={styles.endScore} accessibilityLabel={`${correct} of ${answers.length} correct`}>
            {correct} / {answers.length}
          </Text>
          <Text style={styles.endPct}>{practice ? "Practice · quiz scores unchanged" : `${pct}% correct`}</Text>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${pct}%` }]} />
          </View>
          <Text style={styles.endLine}>
            {practice
              ? pending ? `${pending} still to review` : "You’ve cleared every missed question."
              : sofar && sofar.count > 1 ? `Saved on this device · best ${sofar.bestPct}% over ${sofar.count} quizzes` : "Saved to Profile on this device"}
          </Text>
        </Card>
        {pending > 0 && (
          <PillButton title={`Review missed (${Math.min(pending, SYSTEMS_QUIZ_LENGTH)})`} onPress={() => restart(true)} />
        )}
        <View style={styles.buttons}>
          <PillButton dark title="Done" onPress={onExit} style={styles.flex} />
          <PillButton dark={pending > 0} title="New quiz" onPress={() => restart(false)} style={styles.flex} />
        </View>
        {missed.length > 0 ? (
          <>
            <SectionLabel>{missed.length === 1 ? "The one you missed" : `The ${missed.length} you missed`}</SectionLabel>
            <Card style={styles.missedCard}>
              {missed.map(({ a, q }, i) => (
                <View key={q.id} style={[styles.missed, i > 0 && styles.separator]}>
                  <Text style={styles.missedSystem}>{`${q.system} · ${q.reference}`}</Text>
                  <Text style={styles.missedQuestion}>{q.question}</Text>
                  <Text style={styles.missedYou}>{`You said ${a.chosen}: ${q.options[a.chosen]}`}</Text>
                  <View style={styles.missedRight}>
                    <MaterialIcons name="check-circle" size={18} color={HOME.green} />
                    <Text style={styles.missedAnswer}>{`${q.answer}: ${q.options[q.answer]}`}</Text>
                  </View>
                </View>
              ))}
            </Card>
          </>
        ) : !practice && <Text style={styles.allRight}>All ten right. Well flown.</Text>}
      </View>
    );
  }

  const correctSoFar = answers.filter((a) => a.right).length;
  return (
    <View style={styles.gap}>
      <View style={styles.progressHead}>
        <Text style={styles.counter} accessibilityLiveRegion="polite">{`${practice ? "Review" : "Question"} ${index + 1} of ${questions.length}`}</Text>
        <Text style={styles.counter}>{`${correctSoFar} correct`}</Text>
      </View>
      <View style={styles.bar}>
        <View style={[styles.barFill, { width: `${((index + (answer ? 1 : 0)) / questions.length) * 100}%` }]} />
      </View>

      <Card style={styles.questionCard}>
        <View style={styles.tags}>
          <Text style={styles.tag}>{question.system}</Text>
          <Text style={styles.tag}>{DIFFICULTY[question.difficulty]}</Text>
        </View>
        <Text style={styles.question} accessibilityRole="header">
          {question.question}
        </Text>
        <View style={styles.options}>
          {SYSTEMS_LETTERS.map((letter) => {
            const isAnswer = letter === question.answer;
            const isChosen = answer?.chosen === letter;
            const state = !answer ? "open" : isAnswer ? "right" : isChosen ? "wrong" : "other";
            return (
              <Pressable
                key={letter}
                onPress={() => choose(letter)}
                disabled={!!answer}
                accessibilityRole="button"
                accessibilityLabel={`${letter}: ${question.options[letter]}${state === "right" ? ". Correct answer" : state === "wrong" ? ". Incorrect answer" : ""}`}
                accessibilityState={{ disabled: !!answer, selected: isChosen }}
                style={({ pressed }) => [
                  styles.option,
                  pressed && styles.optionPressed,
                  state === "right" && styles.optionRight,
                  state === "wrong" && styles.optionWrong,
                  state === "other" && styles.optionOther,
                ]}
              >
                <View style={styles.letter}>
                  <Text style={styles.letterText}>{letter}</Text>
                </View>
                <Text style={styles.optionText}>{question.options[letter]}</Text>
                {state === "right" ? <MaterialIcons name="check-circle" size={24} color={HOME.green} /> : null}
                {state === "wrong" ? <MaterialIcons name="cancel" size={24} color={HOME.red} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Card>

      {answer ? (
        <View style={styles.gap} onLayout={showAnswer}>
          <Card style={styles.explain}>
            <View style={styles.verdict}>
              <Dot color={answer.right ? HOME.green : HOME.red} />
              <Text accessibilityRole="alert" style={styles.verdictText}>{answer.right ? "Correct" : `Incorrect · ${question.answer} is correct`}</Text>
            </View>
            <Text style={styles.explanation}>{question.explanation}</Text>
            <Text style={styles.reference}>{`FCOM ${question.reference}`}</Text>
          </Card>
          <PillButton title={index + 1 < questions.length ? "Next question" : "See results"} onPress={() => setIndex(index + 1)} />
        </View>
      ) : (
        <Text style={styles.hint}>{practice ? "Missed questions · Practice won’t change your quiz scores." : `${SYSTEMS_QUIZ_LENGTH} questions drawn at random from ${A320_SYSTEMS_QUESTIONS.length}. Tap an answer.`}</Text>
      )}
    </View>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  gap: { gap: SPACING.md },
  flex: { flex: 1 },
  progressHead: { flexDirection: "row", justifyContent: "space-between" },
  counter: { color: HOME.text2, fontSize: 15, fontVariant: ["tabular-nums"] },
  bar: { height: 6, borderRadius: 3, backgroundColor: HOME.field, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 3, backgroundColor: HOME.sky },
  questionCard: { padding: INK.margin, gap: SPACING.md },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs },
  tag: {
    color: HOME.text2,
    fontSize: 13,
    fontWeight: "600",
    backgroundColor: HOME.field,
    borderRadius: 10,
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  question: { color: HOME.text, fontSize: 20, fontWeight: "600", lineHeight: 27 },
  options: { gap: SPACING.sm },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    minHeight: 56,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: INK.insetRadius,
    backgroundColor: HOME.field,
    borderWidth: 2,
    borderColor: "transparent",
  },
  optionPressed: { backgroundColor: INK.raisedPressed },
  optionRight: { borderColor: HOME.green },
  optionWrong: { borderColor: HOME.red },
  optionOther: { opacity: 0.5 },
  letter: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HOME.card,
  },
  letterText: { color: HOME.text, fontSize: 15, fontWeight: "700" },
  optionText: { flex: 1, color: HOME.text, fontSize: 16, lineHeight: 22 },
  explain: { padding: INK.margin, gap: SPACING.sm },
  verdict: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  verdictText: { color: HOME.text, fontSize: 17, fontWeight: "700", flexShrink: 1 },
  explanation: { color: HOME.text, fontSize: 16, lineHeight: 22 },
  reference: { color: HOME.text2, fontSize: 13 },
  hint: { color: HOME.text2, fontSize: 14, textAlign: "center" },
  endCard: { padding: INK.margin, gap: SPACING.sm, alignItems: "stretch" },
  endScore: { color: HOME.text, fontSize: 48, fontWeight: "700", textAlign: "center", fontVariant: ["tabular-nums"] },
  endPct: { color: HOME.text2, fontSize: 17, textAlign: "center", marginBottom: SPACING.xs },
  endLine: { color: HOME.text2, fontSize: 14, textAlign: "center", marginTop: SPACING.xs },
  missedCard: { paddingHorizontal: INK.margin },
  missed: { paddingVertical: SPACING.md, gap: 4 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: HOME.edge },
  missedSystem: { color: HOME.text2, fontSize: 13 },
  missedQuestion: { color: HOME.text, fontSize: 16, fontWeight: "600", lineHeight: 22 },
  missedYou: { color: HOME.text2, fontSize: 14, lineHeight: 20 },
  missedRight: { flexDirection: "row", alignItems: "flex-start", gap: SPACING.xs },
  missedAnswer: { flex: 1, color: HOME.text, fontSize: 14, lineHeight: 20 },
  allRight: { color: HOME.text2, fontSize: 16, textAlign: "center" },
  buttons: { flexDirection: "row", gap: SPACING.sm, marginTop: SPACING.sm },
}));
