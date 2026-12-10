import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAccount } from "@/components/account/useAccount";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { askTurn, InterviewError } from "@/components/interview/api";
import { InterviewerAvatar } from "@/components/interview/ChatBits";
import Conversation from "@/components/interview/Conversation";
import { interviewById, saveInterview } from "@/components/interview/historyStore";
import { answerProblem, currentQuestion, INTERVIEWER, MAX_ANSWER, nextStep, type InterviewEntry } from "@/components/interview/interview";
import KeyboardScreen from "@/components/interview/KeyboardScreen";
import { ActionCard } from "@/components/tester/Cards";
import { useHydrated } from "@/components/ui/useHydrated";

// Where trying again cannot help: the day's turns spent, the server without
// its key, the sign-in refused.
const FINAL = new Set(["daily_limit", "not_configured", "no_session", "invalid_session"]);
// Shown under the field once the answer comes near the limit.
const COUNT_FROM = MAX_ANSWER - 300;
// Shown once the day's turns run low.
const FEW_LEFT = 10;
// The web's text area starts two rows high; the app's field one.
const WEB_ONE_ROW = Platform.OS === "web" ? ({ rows: 1 } as object) : {};

// The interview itself (from app/interview/index.tsx, by its id): the fleet
// manager's questions and the pilot's answers as a chat, the coach's
// feedback on each answer, the verdict at the end. Each turn is saved as it
// comes, so the pilot can leave and carry on later; a turn that failed is
// tried again from here (or the answer taken back to change it).
export default function InterviewChat() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const hydrated = useHydrated(); // the bubbles have icons: see useHydrated
  const account = useAccount();
  const { id, demo: demoParam } = useLocalSearchParams<{ id?: string; demo?: string }>();
  const demo = __DEV__ && demoParam === "1";
  const [entry, setEntry] = useState<InterviewEntry | null>(() => interviewById(id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<InterviewError | null>(null);
  const [draft, setDraft] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);

  // Scrolling: to the end after an answer (the answer and the fleet manager
  // writing), to the top of the new turn after a reply (the feedback first).
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const columnY = useRef(0);
  const pending = useRef<"end" | "latest" | null>("end");

  const ask = useCallback(
    async (e: InterviewEntry) => {
      setBusy(true);
      setError(null);
      try {
        const reply = await askTurn(e, account.getToken, demo);
        const next: InterviewEntry = { ...e, questions: reply.questions || e.questions, turns: [...e.turns, reply.turn] };
        saveInterview(next);
        pending.current = "latest";
        setEntry(next);
        setRemaining(reply.remainingToday);
      } catch (err) {
        setError(err instanceof InterviewError ? err : new InterviewError("Something went wrong. Try again.", "unknown"));
        pending.current = "end";
      } finally {
        setBusy(false);
      }
    },
    [account.getToken, demo]
  );

  // The fleet manager speaks first, and again where the app was left
  // waiting for them (an answer sent, the reply never come).
  const started = useRef(false);
  useEffect(() => {
    if (!entry || started.current || (!demo && !account.loaded)) return;
    const timer = setTimeout(() => {
      started.current = true;
      if (nextStep(entry) === "ask") void ask(entry);
    }, 0);
    return () => clearTimeout(timer);
  }, [entry, ask, demo, account.loaded]);

  if (!entry) {
    return (
      <Frame insetTop={insets.top} onBack={() => router.back()} title="Command interview" subtitle="">
        <View style={styles.missing}>
          <Text style={styles.missingText}>This interview is no longer on this device.</Text>
        </View>
      </Frame>
    );
  }

  const step = nextStep(entry);
  const problem = answerProblem(draft);
  const canSend = step === "answer" && !busy && problem === null;
  const send = () => {
    if (!canSend) return;
    const next: InterviewEntry = { ...entry, turns: [...entry.turns, { role: "candidate", text: draft.trim() }] };
    saveInterview(next);
    pending.current = "end";
    setEntry(next);
    setDraft("");
    void ask(next);
  };
  // The answer back in the field, to change it before trying again.
  const takeBack = () => {
    const last = entry.turns[entry.turns.length - 1];
    if (last?.role !== "candidate") return;
    const next: InterviewEntry = { ...entry, turns: entry.turns.slice(0, -1) };
    saveInterview(next);
    setEntry(next);
    setDraft(last.text);
    setError(null);
  };

  const n = currentQuestion(entry);
  const subtitle =
    step === "over" ? "Interview over" : n > 0 ? `Question ${Math.min(n, entry.questions)} of ${entry.questions} · ${entry.setup.aircraft}` : "Joining the room";
  const answerPending = entry.turns[entry.turns.length - 1]?.role === "candidate";

  return (
    <Frame insetTop={insets.top} onBack={() => router.back()} title={INTERVIEWER.name} subtitle={subtitle}>
      <KeyboardScreen rest={step === "over" ? 0 : insets.bottom}>
        <ScrollView
          ref={scroll}
          style={styles.scroll}
          contentContainerStyle={[styles.content, step === "over" && { paddingBottom: insets.bottom + SPACING.xl }]}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            if (pending.current !== "end") return;
            pending.current = null;
            scroll.current?.scrollToEnd({ animated: entry.turns.length > 1 });
          }}>
          {hydrated ? (
            <View onLayout={(e) => (columnY.current = e.nativeEvent.layout.y)}>
              <Conversation
                entry={entry}
                typing={busy}
                openLatest
                onLatestLayout={(y) => {
                  if (pending.current !== "latest") return;
                  pending.current = null;
                  scroll.current?.scrollTo({ y: Math.max(0, columnY.current + y - SPACING.md), animated: true });
                }}
              />
            </View>
          ) : null}

          {error ? (
            <View style={styles.error} accessibilityLiveRegion="polite">
              <MaterialIcons name="error-outline" size={20} color={HOME.red} />
              <View style={styles.errorBody}>
                <Text style={styles.errorText}>{error.message}</Text>
                <View style={styles.errorButtons}>
                  {!FINAL.has(error.code) ? <TextButton title="Try again" onPress={() => void ask(entry)} /> : null}
                  {answerPending ? <TextButton title="Change my answer" onPress={takeBack} /> : null}
                </View>
              </View>
            </View>
          ) : null}

          {step === "over" && hydrated ? (
            <View style={styles.after}>
              <ActionCard icon="replay" title="Another interview" detail="New questions, the same panel" onPress={() => router.back()} />
            </View>
          ) : null}
        </ScrollView>

        {step !== "over" ? (
          <View style={styles.composer}>
            <View style={styles.fieldRow}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                multiline
                placeholder={step === "answer" ? "Your answer" : `${INTERVIEWER.name} is speaking`}
                placeholderTextColor={HOME.text3}
                style={styles.field}
                autoCapitalize="sentences"
                autoCorrect
                spellCheck
                maxLength={MAX_ANSWER + 200}
                accessibilityLabel="Your answer"
                textAlignVertical="top"
                {...WEB_ONE_ROW}
              />
              <Pressable
                onPress={send}
                disabled={!canSend}
                accessibilityRole="button"
                accessibilityLabel="Send the answer"
                accessibilityState={{ disabled: !canSend }}
                hitSlop={6}
                style={({ pressed }) => [styles.send, !canSend && styles.sendOff, pressed && { backgroundColor: HOME.accentPressed }]}>
                {busy ? <ActivityIndicator color={HOME.onAccent} /> : hydrated ? <MaterialIcons name="arrow-upward" size={24} color={HOME.onAccent} /> : null}
              </Pressable>
            </View>
            {draft.trim().length > COUNT_FROM ? (
              <Text style={[styles.hint, draft.trim().length > MAX_ANSWER && styles.hintBad]}>{`${draft.trim().length} of ${MAX_ANSWER} characters`}</Text>
            ) : remaining !== null && remaining <= FEW_LEFT ? (
              <Text style={styles.hint}>{remaining === 1 ? "1 answer left today" : `${remaining} answers left today`}</Text>
            ) : null}
          </View>
        ) : null}
      </KeyboardScreen>
    </Frame>
  );
}

// The sheet with its bar: back to the interviews, the fleet manager's face,
// name and where the interview is.
function Frame({ insetTop, onBack, title, subtitle, children }: { insetTop: number; onBack: () => void; title: string; subtitle: string; children: React.ReactNode }) {
  const hydrated = useHydrated();
  // An iOS modal sheet starts below the status bar; elsewhere a modal is
  // the whole screen (as components/tester/Sheet.tsx).
  const top = Platform.OS === "ios" ? 0 : insetTop;
  return (
    <View style={[styles.root, { paddingTop: top }]}>
      <View style={styles.bar}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back to your interviews" hitSlop={10} style={styles.back}>
          {hydrated ? <MaterialIcons name="chevron-left" size={32} color={HOME.accent} /> : null}
        </Pressable>
        <View style={styles.barMiddle} accessibilityRole="header">
          <InterviewerAvatar size={34} />
          <View style={styles.barText}>
            <Text style={styles.barTitle} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.barSubtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={styles.back} />
      </View>
      {children}
    </View>
  );
}

function TextButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8} style={styles.textButton}>
      <Text style={styles.textButtonText}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HOME.sheet,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: HOME.edge,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  barMiddle: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
  },
  barText: {
    flexShrink: 1,
  },
  barTitle: {
    color: HOME.text,
    fontSize: 16,
    fontWeight: "600",
  },
  barSubtitle: {
    color: HOME.text2,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.lg,
    gap: SPACING.md,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  missing: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: SPACING.xl,
  },
  missingText: {
    color: HOME.text2,
    fontSize: 16,
    textAlign: "center",
  },
  error: {
    flexDirection: "row",
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: 16,
    backgroundColor: HOME.card,
  },
  errorBody: {
    flex: 1,
    gap: SPACING.xs,
  },
  errorText: {
    color: HOME.text,
    fontSize: 15,
    lineHeight: 20,
  },
  errorButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.lg,
  },
  textButton: {
    minHeight: 32,
    justifyContent: "center",
  },
  textButtonText: {
    color: HOME.accent,
    fontSize: 15,
    fontWeight: "600",
  },
  after: {
    marginTop: SPACING.sm,
  },
  composer: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
    gap: SPACING.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: HOME.edge,
    backgroundColor: HOME.sheet,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: SPACING.sm,
  },
  field: {
    flex: 1,
    minHeight: 44,
    maxHeight: 160,
    paddingHorizontal: SPACING.md,
    paddingTop: 11,
    paddingBottom: 11,
    borderRadius: 22,
    backgroundColor: HOME.field,
    color: HOME.text,
    fontSize: 16,
    lineHeight: 21,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HOME.accent,
  },
  sendOff: {
    opacity: 0.4,
  },
  hint: {
    color: HOME.text3,
    fontSize: 12,
    marginLeft: SPACING.md,
    fontVariant: ["tabular-nums"],
  },
  hintBad: {
    color: HOME.red,
  },
});
