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
import { alpha, HOME, MONO } from "@/components/flightgame/theme";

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
        <Text style={[styles.finishedScore, { color: colors.accent }]}>
          {score.correct} / {score.correct + score.incorrect}
        </Text>
        <Text style={[styles.finishedPct, { color: colors.secondaryText }]}>
          {pct}% correct
          {sofar && sofar.count > 1 ? ` · best ${sofar.bestPct}% over ${sofar.count} quizzes` : " · saved to your progress"}
          {withdrawn > 0 ? ` · ${withdrawn} flagged, not counted` : ""}
        </Text>
        <View style={styles.finishedBar}>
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
            <Text style={[styles.missedTitle, { color: colors.secondaryText }]}>
              {missed.length === 1 ? "THE ONE YOU MISSED COMES BACK NEXT QUIZ" : `THE ${missed.length} YOU MISSED COME BACK NEXT QUIZ`}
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
                <Text style={[styles.missedRole, { color: colors.correctBtn }]} accessibilityLabel={`The answer is ${item.role}`}>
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
          <TouchableOpacity
            style={[styles.restartBtn, styles.endButton, { backgroundColor: colors.card }]}
            onPress={() => router.dismissTo("/home")}
            accessibilityRole="button"
            accessibilityLabel="Exit to Home"
          >
            <Text style={[styles.restartBtnText, { color: colors.text }]}>Exit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.restartBtn, styles.endButton, { backgroundColor: colors.accent }]}
            onPress={handleRestart}
            accessibilityRole="button"
          >
            <Text style={styles.restartBtnText}>Next quiz</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }
  const isReview = quiz.review.includes(currentItem.id);

  const options = getOptions(currentItem.roleLabeling);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Progress */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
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
                backgroundColor: colors.accent,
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
                <Text style={[styles.reviewBadge, { color: colors.accent, backgroundColor: colors.reviewBg }]}>
                  Missed before
                </Text>
              )}
              <TouchableOpacity
                onPress={() => setFlagStep((v) => (v ? null : "menu"))}
                disabled={flag !== null}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={flag ? "Flagged" : "Flag this question: possibly incorrect, or different in my airline"}
                style={[styles.flagButton, { backgroundColor: flagStep ? colors.reviewBg : colors.optionBg }]}
              >
                <MaterialIcons name={flag ? "flag" : "outlined-flag"} size={18} color={flag ? colors.conditionText : flagStep ? colors.accent : colors.secondaryText} />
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
              let textColor = colors.text;

              if (showResult) {
                if (isCorrect) {
                  btnBg = colors.correctBg;
                  btnBorder = colors.correctBtn;
                  textColor = colors.correctBtn;
                } else if (isSelected && !isCorrect) {
                  btnBg = colors.incorrectBg;
                  btnBorder = colors.incorrectBtn;
                  textColor = colors.incorrectBtn;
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
                  <Text style={[styles.optionText, { color: textColor }]}>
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
                </TouchableOpacity>
              );
            })}
          </View>

          {/* The flag's choices */}
          {flagStep && !flag && (
            <View style={[styles.flagPanel, { borderColor: colors.optionBorder }]}>
              {flagStep === "menu" && (
                <>
                  <Text style={[styles.flagTitle, { color: colors.text }]}>Flag this question</Text>
                  <Text style={[styles.flagLead, { color: colors.secondaryText }]}>It won&apos;t count in this quiz.</Text>
                  <View style={styles.flagChoices}>
                    <FlagChoice label="Possibly incorrect" colors={colors} onPress={() => setFlagStep("note")} />
                    <FlagChoice label="Different in my airline" colors={colors} onPress={() => setFlagStep("role")} />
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
                    style={[styles.flagNote, { color: colors.text, backgroundColor: colors.optionBg, borderColor: colors.optionBorder }]}
                    accessibilityLabel="What looks wrong"
                  />
                  <View style={styles.flagChoices}>
                    <FlagChoice
                      label="Flag it"
                      strong
                      colors={colors}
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
                          colors={colors}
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
                <Text style={[styles.flagCancelText, { color: colors.accent }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Result feedback */}
          {(showResult || flag) && (
            <View style={styles.resultContainer}>
              <Text
                style={[
                  styles.resultText,
                  {
                    color: flag
                      ? colors.secondaryText
                      : selectedAnswer === currentItem.role
                        ? colors.correctBtn
                        : colors.incorrectBtn,
                  },
                ]}
              >
                {flag
                  ? flagStatus(flag)
                  : selectedAnswer === currentItem.role
                    ? "Correct!"
                    : `Incorrect — the answer is ${currentItem.role}`}
              </Text>
              <TouchableOpacity
                style={[styles.nextBtn, { backgroundColor: colors.accent }]}
                onPress={handleNext}
              >
                <Text style={styles.nextBtnText}>{currentIdx === allItems.length - 1 ? "Finish Quiz" : "Next Question"}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// One of the flag's choices: a full-width button, the last step's in the
// accent colour.
function FlagChoice({
  label,
  strong,
  colors,
  onPress,
}: {
  label: string;
  strong?: boolean;
  colors: typeof darkColors;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      activeOpacity={0.7}
      style={[
        styles.flagChoice,
        strong ? { backgroundColor: colors.accent, borderColor: colors.accent } : { backgroundColor: colors.optionBg, borderColor: colors.optionBorder },
      ]}
    >
      <Text style={[styles.flagChoiceText, { color: strong ? HOME.onAccent : colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const lightColors = {
  bg: "#f2f2f7",
  card: "#ffffff",
  text: "#000000",
  secondaryText: "#8e8e93",
  accent: "#007AFF",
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
  reviewBg: "rgba(0, 122, 255, 0.12)",
};

const darkColors: typeof lightColors = {
  bg: HOME.backdrop,
  card: HOME.sheet,
  text: HOME.text,
  secondaryText: HOME.text2,
  accent: HOME.accent,
  valueText: HOME.accent,
  correctBg: alpha(HOME.green, 0.2),
  incorrectBg: alpha(HOME.red, 0.2),
  correctBtn: HOME.green,
  incorrectBtn: HOME.red,
  optionBg: HOME.card,
  optionBorder: HOME.fieldEdge,
  progressBg: HOME.field,
  conditionBg: alpha(HOME.orange, 0.16),
  conditionText: HOME.orange,
  reviewBg: alpha(HOME.accent, 0.2),
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  questionCounter: {
    fontSize: 13,
    fontWeight: "500",
  },
  scoreText: {
    fontSize: 13,
    fontWeight: "600",
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },
  cardContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  questionCard: {
    borderRadius: 16,
    padding: 24,
  },
  phaseRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  phaseLabel: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  phaseEnd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  flagButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  flagPanel: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  flagTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  flagLead: {
    fontSize: 14,
    lineHeight: 19,
  },
  flagChoices: {
    gap: 8,
    marginTop: 4,
  },
  flagChoice: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  flagChoiceText: {
    fontSize: 16,
    fontWeight: "600",
  },
  flagNote: {
    minHeight: 72,
    marginTop: 4,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    textAlignVertical: "top",
  },
  flagCancel: {
    alignSelf: "center",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  flagCancelText: {
    fontSize: 16,
    fontWeight: "600",
  },
  reviewBadge: {
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: "hidden",
  },
  questionAction: {
    fontSize: 22,
    fontWeight: "700",
    fontFamily: MONO,
    marginBottom: 4,
  },
  questionValue: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  conditionBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  conditionText: {
    fontSize: 12,
    fontWeight: "600",
  },
  questionPrompt: {
    fontSize: 15,
    marginTop: 16,
    marginBottom: 16,
  },
  answerButtons: {
    gap: 12,
  },
  optionBtn: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    gap: 12,
  },
  optionText: {
    fontSize: 20,
    fontWeight: "700",
    width: 44,
  },
  optionDesc: {
    fontSize: 15,
    flex: 1,
  },
  resultContainer: {
    marginTop: 20,
    alignItems: "center",
  },
  resultText: {
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 16,
  },
  nextBtn: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 10,
  },
  nextBtnText: {
    color: HOME.onAccent,
    fontSize: 16,
    fontWeight: "600",
  },
  finishedTitle: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
  },
  finishedScore: {
    fontSize: 48,
    fontWeight: "800",
    marginBottom: 4,
  },
  finishedPct: {
    fontSize: 18,
    marginBottom: 24,
  },
  finishedBar: {
    width: "100%",
    height: 8,
    borderRadius: 4,
    backgroundColor: "#e0e0e0",
    overflow: "hidden",
    marginBottom: 32,
  },
  finishedBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  finishedScroll: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },
  missedList: {
    alignSelf: "stretch",
    gap: 8,
    marginBottom: 28,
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
    borderRadius: 12,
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
  allRight: {
    fontSize: 15,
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
    alignItems: "center",
  },
  restartBtn: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  restartBtnText: {
    color: HOME.onAccent,
    fontSize: 17,
    fontWeight: "600",
  },
});
