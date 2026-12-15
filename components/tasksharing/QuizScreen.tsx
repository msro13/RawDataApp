// Quiz: who performs each action, over every phase of the user's
// procedures (stores.ts) or, opened from a phase, that phase only. Ten
// questions a quiz, the ones missed before first (deck.ts); each answer is
// noted at once, a finished quiz is saved to the history, and the end card
// shows the score, the best so far and the questions missed, which come
// back in the next quiz. The flag at the card's top right marks a question
// as possibly incorrect (a note for the next feedback email) or as done
// otherwise in the tester's airline (who does it there, saved to their
// procedures), its choices in the card; either way it leaves the quiz's
// score (flags.ts; decided 20 Nov 2026, the user). The iOS twin is
// QuizScreen.ios.tsx.
import React, { useState, useMemo, useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import {
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";

import { useColorScheme } from "@/components/ui/scheme";
import type { CrewRole, RoleLabeling } from "@/data/tasksharing";

import { pickQuiz } from "./deck";
import { airlineChoices, flagStatus, NOTE_MAX, ROLE_CHOICE, type QuizFlag } from "./flags";
import { summarize } from "./history";
import { quizItems } from "./procedures";
import { flagIncorrect, quizMemoryStore, recordAnswer, recordQuiz, setAirlineRole, useHistory, useProcedures } from "./stores";
import { alpha, HOME, INK, MONO } from "@/components/flightgame/theme";
import { PillButton } from "@/components/ui/Ink";
import KeyboardSpacer from "@/components/ui/KeyboardSpacer";

type QuizItem = ReturnType<typeof quizItems>[number];
type Missed = { item: QuizItem; answer: CrewRole };

const noUpdates = () => () => {};

export default function QuizScreen({ phaseId }: { phaseId?: string }) {
  const theme = useColorScheme() === "dark" ? "dark" : "light";
  const colors = theme === "dark" ? darkColors : lightColors;
  const { phases } = useProcedures();
  const pool = useMemo(() => quizItems(phaseId ? phases.filter((p) => p.id === phaseId) : phases), [phases, phaseId]);
  // The questions are drawn at random from what is saved on the device, so
  // the web's static page shows none: it and the first render must agree.
  const mounted = useSyncExternalStore(noUpdates, () => true, () => false);
  if (!mounted) return <View style={[styles.container, { backgroundColor: colors.bg }]} />;
  return <QuizRun phaseId={phaseId} pool={pool} />;
}

// One quiz: drawn when it starts (and for the next one); a change to the
// procedures meanwhile leaves it be.
function QuizRun({ phaseId, pool }: { phaseId?: string; pool: QuizItem[] }) {
  const theme = useColorScheme() === "dark" ? "dark" : "light";
  const colors = theme === "dark" ? darkColors : lightColors;
  const router = useRouter();
  const history = useHistory();
  const [quiz, setQuiz] = useState(() => pickQuiz(pool, quizMemoryStore.get()));
  const allItems = quiz.items;
  const [missed, setMissed] = useState<Missed[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<CrewRole | null>(null);
  const [score, setScore] = useState({ correct: 0, incorrect: 0 });
  const [showResult, setShowResult] = useState(false);
  const [flag, setFlag] = useState<QuizFlag | null>(null);
  const [withdrawn, setWithdrawn] = useState(0); // questions flagged: out of the score
  // The flag's choices in the card: what kind, then the note or the role.
  const [flagStep, setFlagStep] = useState<null | "menu" | "note" | "role">(null);
  const [note, setNote] = useState("");
  const startedAt = useRef(0); // the first answer starts the clock
  const savedRef = useRef(false);

  const count = allItems.length;
  const currentItem: QuizItem | undefined = allItems[currentIdx];
  const isFinished = currentIdx >= count;

  // The finished quiz into the history, once.
  useEffect(() => {
    if (isFinished && !savedRef.current && count > 0) {
      savedRef.current = true;
      recordQuiz(phaseId ?? null, score.correct, count - withdrawn, startedAt.current);
    }
  }, [isFinished, count, phaseId, score.correct, withdrawn]);

  const getOptions = useCallback(
    (labeling: RoleLabeling): CrewRole[] => {
      return labeling === "CM1_CM2" ? ["CM1", "CM2"] : ["PF", "PM"];
    },
    []
  );

  const handleAnswer = useCallback(
    (answer: CrewRole) => {
      if (showResult || flag || !currentItem) return;
      if (!startedAt.current) startedAt.current = Date.now();
      const right = answer === currentItem.role;
      recordAnswer(currentItem.id, right);
      setSelectedAnswer(answer);
      setShowResult(true);
      if (right) {
        setScore((prev) => ({ ...prev, correct: prev.correct + 1 }));
      } else {
        setScore((prev) => ({ ...prev, incorrect: prev.incorrect + 1 }));
        setMissed((prev) => [...prev, { item: currentItem, answer }]);
      }
    },
    [showResult, flag, currentItem]
  );

  const handleNext = useCallback(() => {
    setCurrentIdx((i) => i + 1);
    setSelectedAnswer(null);
    setShowResult(false);
    setFlag(null);
    setFlagStep(null);
    setNote("");
  }, []);

  // The question flagged: out of the score, its answer if it had one.
  const withdraw = useCallback(
    (f: QuizFlag) => {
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
      setFlagStep(null);
    },
    [currentItem, showResult, selectedAnswer]
  );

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
    setFlagStep(null);
    setNote("");
    startedAt.current = 0;
    savedRef.current = false;
  }, [pool]);

  if (allItems.length === 0) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.bg }]}>
        <Text style={[styles.finishedPct, { color: colors.secondaryText }]}>Nothing to quiz here: this phase has no action done by one pilot.</Text>
      </View>
    );
  }

  if (isFinished || !currentItem) {
    const answered = score.correct + score.incorrect;
    const pct = answered > 0 ? Math.round((score.correct / answered) * 100) : 0;
    const sofar = summarize(history, "quiz", phaseId ?? null);
    return (
      <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[styles.centered, styles.finishedScroll]}>
        <Text style={[styles.finishedTitle, { color: colors.text }]}>
          Quiz Complete!
        </Text>
        <Text style={[styles.finishedScore, { color: colors.text }]}>
          {score.correct} / {score.correct + score.incorrect}
        </Text>
        <Text style={[styles.finishedPct, { color: colors.secondaryText }]}>
          {pct}% correct
          {sofar && sofar.count > 1 ? ` · best ${sofar.bestPct}% over ${sofar.count} quizzes` : " · saved to your progress"}
          {withdrawn > 0 ? ` · ${withdrawn} flagged, not counted` : ""}
        </Text>
        <View style={[styles.finishedBar, { backgroundColor: colors.progressBg }]}>
          <View
            style={[
              styles.finishedBarFill,
              {
                backgroundColor: colors.correctBtn,
                width: `${pct}%`,
              },
            ]}
          />
        </View>
        {missed.length > 0 ? (
          <View style={styles.missedList}>
            <Text style={[styles.missedTitle, { color: colors.text }]}>
              {missed.length === 1 ? "The one you missed comes back next quiz" : `The ${missed.length} you missed come back next quiz`}
            </Text>
            {missed.map(({ item, answer }) => (
              <View key={item.id} style={[styles.missedRow, { backgroundColor: colors.card }]}>
                <View style={styles.missedText}>
                  <Text style={[styles.missedAction, { color: colors.text }]}>
                    {item.action}
                    {item.value ? <Text style={{ color: colors.valueText }}>{`  ${item.value}`}</Text> : null}
                  </Text>
                  <Text style={[styles.missedPhase, { color: colors.secondaryText }]}>
                    {item.phaseName} · you said {answer}
                  </Text>
                </View>
                <Text style={[styles.missedRole, { color: colors.text }]} accessibilityLabel={`The answer is ${item.role}`}>
                  {item.role}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={[styles.allRight, { color: colors.secondaryText }]}>All right: your next quiz brings new questions.</Text>
        )}
        {/* The next quiz, or back to Home (the user, 18 Nov 2026). */}
        <View style={styles.endButtons}>
          <PillButton dark title="Exit" onPress={() => router.dismissTo("/home")} accessibilityLabel="Exit to Home" style={styles.endButton} />
          <PillButton title="Next quiz" onPress={handleRestart} style={styles.endButton} />
        </View>
      </ScrollView>
    );
  }
  const isReview = quiz.review.includes(currentItem.id);

  const options = getOptions(currentItem.roleLabeling);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Progress */}
      <View style={styles.header}>
        <View style={styles.headerInfo}>
          <Text style={[styles.questionCounter, { color: colors.secondaryText }]}>
            Question {currentIdx + 1} of {allItems.length}
          </Text>
          <Text style={[styles.scoreText, { color: colors.text }]}>
            {score.correct} correct · {score.incorrect} wrong
          </Text>
        </View>
        <View
          style={[styles.progressTrack, { backgroundColor: colors.progressBg }]}
        >
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.sky,
                width: `${((currentIdx + 1) / allItems.length) * 100}%`,
              },
            ]}
          />
        </View>
      </View>

      {/* Question card */}
      <ScrollView contentContainerStyle={styles.cardContainer} keyboardShouldPersistTaps="handled">
        <View style={[styles.questionCard, { backgroundColor: colors.card }]}>
          <View style={styles.phaseRow}>
            <Text style={[styles.phaseLabel, { color: colors.secondaryText }]}>
              {currentItem.phaseName}
            </Text>
            <View style={styles.phaseEnd}>
              {isReview && (
                <Text style={[styles.reviewBadge, { color: colors.text, backgroundColor: colors.optionBg }]}>
                  Missed before
                </Text>
              )}
              <TouchableOpacity
                onPress={() => setFlagStep((v) => (v ? null : "menu"))}
                disabled={flag !== null}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={flag ? "Flagged" : "Flag this question: possibly incorrect, or different in my airline"}
                style={[styles.flagButton, { backgroundColor: flagStep ? colors.accent : colors.optionBg }]}
              >
                <MaterialIcons name={flag ? "flag" : "outlined-flag"} size={22} color={flag ? colors.conditionText : flagStep ? HOME.onAccent : colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={[styles.questionAction, { color: colors.text }]}>
            {currentItem.action}
          </Text>
          {currentItem.value ? (
            <Text style={[styles.questionValue, { color: colors.valueText }]}>
              {currentItem.value}
            </Text>
          ) : null}

          {currentItem.condition && (
            <View
              style={[
                styles.conditionBadge,
                { backgroundColor: colors.conditionBg },
              ]}
            >
              <Text
                style={[
                  styles.conditionText,
                  { color: colors.conditionText },
                ]}
              >
                {currentItem.condition}
              </Text>
            </View>
          )}

          <Text
            style={[styles.questionPrompt, { color: colors.secondaryText }]}
          >
            Who performs this action?
          </Text>

          {/* Answer buttons */}
          <View style={styles.answerButtons}>
            {options.map((option) => {
              const isSelected = selectedAnswer === option;
              const isCorrect = option === currentItem.role;

              let btnBg = colors.optionBg;
              let btnBorder = colors.optionBorder;

              if (showResult) {
                if (isCorrect) {
                  btnBg = colors.correctBg;
                  btnBorder = colors.correctBtn;
                } else if (isSelected && !isCorrect) {
                  btnBg = colors.incorrectBg;
                  btnBorder = colors.incorrectBtn;
                }
              }

              return (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.optionBtn,
                    {
                      backgroundColor: btnBg,
                      borderColor: btnBorder,
                    },
                  ]}
                  onPress={() => handleAnswer(option)}
                  disabled={showResult || flag !== null}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.optionText, { color: colors.text }]}>
                    {option}
                  </Text>
                  <Text
                    style={[styles.optionDesc, { color: colors.secondaryText }]}
                  >
                    {option === "CM1"
                      ? "Commander"
                      : option === "CM2"
                        ? "Co-pilot"
                        : option === "PF"
                          ? "Pilot Flying"
                          : "Pilot Monitoring"}
                  </Text>
                  {showResult && (isCorrect || isSelected) && (
                    <MaterialIcons name={isCorrect ? "check-circle" : "cancel"} size={26} color={isCorrect ? colors.correctBtn : colors.incorrectBtn} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* The flag's choices */}
          {flagStep && !flag && (
            <View style={[styles.flagPanel, { borderColor: HOME.edge }]}>
              {flagStep === "menu" && (
                <>
                  <Text style={[styles.flagTitle, { color: colors.text }]}>Flag this question</Text>
                  <Text style={[styles.flagLead, { color: colors.secondaryText }]}>It won&apos;t count in this quiz.</Text>
                  <View style={styles.flagChoices}>
                    <FlagChoice label="Possibly incorrect" onPress={() => setFlagStep("note")} />
                    <FlagChoice label="Different in my airline" onPress={() => setFlagStep("role")} />
                  </View>
                </>
              )}
              {flagStep === "note" && (
                <>
                  <Text style={[styles.flagTitle, { color: colors.text }]}>Possibly incorrect</Text>
                  <Text style={[styles.flagLead, { color: colors.secondaryText }]}>
                    It goes to the developer with your next feedback.
                  </Text>
                  <TextInput
                    value={note}
                    onChangeText={setNote}
                    placeholder="What looks wrong? (optional)"
                    placeholderTextColor={colors.secondaryText}
                    multiline
                    maxLength={NOTE_MAX}
                    style={[styles.flagNote, { color: colors.text, backgroundColor: colors.optionBg }]}
                    accessibilityLabel="What looks wrong"
                  />
                  <View style={styles.flagChoices}>
                    <FlagChoice
                      label="Flag it"
                      strong
                      onPress={() => {
                        flagIncorrect(currentItem, note);
                        withdraw({ kind: "incorrect" });
                      }}
                    />
                  </View>
                </>
              )}
              {flagStep === "role" && (
                <>
                  <Text style={[styles.flagTitle, { color: colors.text }]}>Who does it in your airline?</Text>
                  <Text style={[styles.flagLead, { color: colors.secondaryText }]}>
                    Saved to your procedures: your quizzes ask it your way.
                  </Text>
                  <View style={styles.flagChoices}>
                    {airlineChoices(currentItem.roleLabeling, currentItem.role).map((r) => (
                        <FlagChoice
                          key={r}
                          label={ROLE_CHOICE[r]}
                          onPress={() => {
                            setAirlineRole(currentItem, r);
                            withdraw({ kind: "airline", role: r });
                          }}
                        />
                    ))}
                  </View>
                </>
              )}
              <TouchableOpacity onPress={() => setFlagStep(null)} accessibilityRole="button" style={styles.flagCancel}>
                <Text style={[styles.flagCancelText, { color: colors.secondaryText }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Result feedback */}
          {(showResult || flag) && (
            <View style={styles.resultContainer}>
              <Text style={[styles.resultText, { color: flag ? colors.secondaryText : colors.text }]}>
                {flag
                  ? flagStatus(flag)
                  : selectedAnswer === currentItem.role
                    ? "Correct!"
                    : `Incorrect — the answer is ${currentItem.role}`}
              </Text>
              <PillButton title={currentIdx === allItems.length - 1 ? "Finish quiz" : "Next question"} onPress={handleNext} />
            </View>
          )}
        </View>
      </ScrollView>
      <KeyboardSpacer />
    </View>
  );
}

// One of the flag's choices: a full-width pill, the last step's in white.
function FlagChoice({ label, strong, onPress }: { label: string; strong?: boolean; onPress: () => void }) {
  return <PillButton small dark={!strong} title={label} onPress={onPress} />;
}

const lightColors = {
  bg: "#f2f2f7",
  card: "#ffffff",
  text: "#000000",
  secondaryText: "#8e8e93",
  accent: "#007AFF",
  sky: "#007AFF",
  valueText: "#007AFF",
  correctBg: "rgba(52, 199, 89, 0.15)",
  incorrectBg: "rgba(255, 59, 48, 0.15)",
  correctBtn: "#34C759",
  incorrectBtn: "#FF3B30",
  optionBg: "#f2f2f7",
  optionBorder: "#c6c6c8",
  progressBg: "#e0e0e0",
  conditionBg: "#fff3cd",
  conditionText: "#856404",
};

const darkColors: typeof lightColors = {
  bg: HOME.backdrop,
  card: HOME.card,
  text: HOME.text,
  secondaryText: HOME.text2,
  accent: HOME.accent,
  sky: HOME.sky,
  valueText: HOME.text2,
  correctBg: alpha(HOME.green, 0.15),
  incorrectBg: alpha(HOME.red, 0.15),
  correctBtn: HOME.green,
  incorrectBtn: HOME.red,
  optionBg: HOME.field,
  optionBorder: "transparent",
  progressBg: HOME.fieldEdge,
  conditionBg: alpha(HOME.orange, 0.14),
  conditionText: HOME.orange,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: INK.margin,
    paddingVertical: 32,
  },
  header: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  questionCounter: {
    fontSize: 15,
  },
  scoreText: {
    fontSize: 15,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  cardContainer: {
    flexGrow: 1,
    justifyContent: "center",
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    paddingHorizontal: INK.margin,
    paddingTop: 8,
    paddingBottom: 40,
  },
  questionCard: {
    borderRadius: INK.cardRadius,
    borderCurve: "continuous",
    padding: 24,
  },
  phaseRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 16,
  },
  phaseLabel: {
    flexShrink: 1,
    fontSize: 17,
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
  flagPanel: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  flagTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  flagLead: {
    fontSize: 15,
    lineHeight: 20,
  },
  flagChoices: {
    gap: 10,
    marginTop: 8,
  },
  flagNote: {
    minHeight: 96,
    marginTop: 4,
    padding: 16,
    borderRadius: INK.insetRadius,
    fontSize: 17,
    textAlignVertical: "top",
  },
  flagCancel: {
    alignSelf: "center",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  flagCancelText: {
    fontSize: 17,
  },
  reviewBadge: {
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    overflow: "hidden",
  },
  questionAction: {
    fontSize: 26,
    fontWeight: "700",
    fontFamily: MONO,
    marginBottom: 4,
  },
  questionValue: {
    fontSize: 19,
    marginBottom: 8,
  },
  conditionBadge: {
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
  questionPrompt: {
    fontSize: 17,
    marginTop: 20,
    marginBottom: 16,
  },
  answerButtons: {
    gap: 12,
  },
  optionBtn: {
    flexDirection: "row",
    alignItems: "center",
    height: 64,
    paddingHorizontal: 24,
    borderRadius: 32,
    borderWidth: 2,
    gap: 12,
  },
  optionText: {
    fontSize: 19,
    fontWeight: "700",
    width: 48,
  },
  optionDesc: {
    fontSize: 17,
    flex: 1,
  },
  resultContainer: {
    marginTop: 24,
    gap: 16,
  },
  resultText: {
    fontSize: 19,
    fontWeight: "600",
    textAlign: "center",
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
  finishedBar: {
    width: "100%",
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 32,
  },
  finishedBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  finishedScroll: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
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
  allRight: {
    fontSize: 17,
    textAlign: "center",
    marginBottom: 28,
  },
  endButtons: {
    flexDirection: "row",
    gap: 12,
    alignSelf: "stretch",
  },
  endButton: {
    flex: 1,
  },
});
