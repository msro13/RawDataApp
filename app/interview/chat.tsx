import React, { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAccount } from "@/components/account/useAccount";
import { INK, SPACING } from "@/components/flightgame/theme";
import { askTurn, InterviewError } from "@/components/interview/api";
import { InterviewerAvatar } from "@/components/interview/ChatBits";
import Composer from "@/components/interview/Composer";
import Conversation from "@/components/interview/Conversation";
import { interviewById, saveInterview } from "@/components/interview/historyStore";
import { answerProblem, canSpeak, currentQuestion, INTERVIEWER, MAX_ANSWER, nextStep, type InterviewEntry } from "@/components/interview/interview";
import { Footer, InkScreen, PillButton, RoundButton, TextLink } from "@/components/ui/Ink";
import KeyboardScreen from "@/components/interview/KeyboardScreen";
import { useDictation } from "@/components/interview/useDictation";
import { useVoice, type Voice } from "@/components/interview/useVoice";
import { useHydrated } from "@/components/ui/useHydrated";

// Where trying again cannot help: the day's turns spent, the server without
// its key, the sign-in refused, the pilot's permission withdrawn (consent.ts:
// the consent screen asks again).
const FINAL = new Set(["daily_limit", "not_configured", "no_session", "invalid_session", "no_consent"]);
// Shown under the field once the answer comes near the limit.
const COUNT_FROM = MAX_ANSWER - 300;
// Shown once the day's turns run low.
const FEW_LEFT = 10;

// The interview itself (from app/interview/index.tsx, by its id), in the
// black-and-white look (INK): the fleet manager's questions and the
// pilot's answers as a chat, the coach's feedback on each answer, the
// verdict at the end. Each turn is saved as it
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
  const spokenVoice = useVoice(account.getToken, demo);
  // Speaking an answer (the composer's microphone): the words into the field.
  const dictation = useDictation(setDraft, demo);
  // The fleet manager's voice and the microphone take turns: Listen stops
  // the listening first.
  const voice: Voice = {
    ...spokenVoice,
    toggle: (turn, text) => {
      dictation.cancel();
      spokenVoice.toggle(turn, text);
    },
  };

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
      <InkScreen left={<RoundButton icon="chevron-left" label="Back to your interviews" onPress={() => router.back()} />}>
        <View style={styles.missing}>
          <Text style={styles.missingText}>This interview is no longer on this device.</Text>
        </View>
      </InkScreen>
    );
  }

  const step = nextStep(entry);
  const problem = answerProblem(draft);
  const canSend = step === "answer" && !busy && problem === null;
  const sendText = (text: string) => {
    if (step !== "answer" || busy || answerProblem(text) !== null) return;
    const next: InterviewEntry = { ...entry, turns: [...entry.turns, { role: "candidate", text: text.trim() }] };
    saveInterview(next);
    pending.current = "end";
    setEntry(next);
    setDraft("");
    void ask(next);
  };
  const send = () => {
    if (!canSend) return;
    spokenVoice.stop();
    // Still listening: the last words in first, then the answer goes.
    if (dictation.phase !== "off") {
      void dictation.finish().then((text) => sendText(text ?? draft));
      return;
    }
    sendText(draft);
  };
  // The fleet manager's last words, to hear again from the composer's +.
  const lastSaid = (() => {
    for (let i = entry.turns.length - 1; i >= 0; i--) {
      const t = entry.turns[i];
      if (t.role === "interviewer") return canSpeak(t.message) ? { turn: i, text: t.message } : null;
    }
    return null;
  })();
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
    <InkScreen
      left={<RoundButton icon="chevron-left" label="Back to your interviews" onPress={() => router.back()} />}
      center={
        <View style={styles.who} accessibilityRole="header">
          <InterviewerAvatar size={34} />
          <View style={styles.whoText}>
            <Text style={styles.whoName} numberOfLines={1}>
              {INTERVIEWER.name}
            </Text>
            <Text style={styles.whoSub} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </View>
      }>
      <KeyboardScreen rest={step === "over" ? 0 : insets.bottom}>
        <ScrollView
          ref={scroll}
          style={styles.scroll}
          contentContainerStyle={styles.content}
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
                voice={voice}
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
              <Text style={styles.errorText}>{error.message}</Text>
              <View style={styles.errorButtons}>
                {!FINAL.has(error.code) ? <TextLink title="Try again" tint={INK.text} onPress={() => void ask(entry)} /> : null}
                {error.code === "no_consent" ? (
                  <TextLink title="Review and agree" tint={INK.text} onPress={() => router.replace({ pathname: "/interview/consent", params: { id: entry.id } })} />
                ) : null}
                {answerPending ? <TextLink title="Change my answer" tint={INK.text} onPress={takeBack} /> : null}
              </View>
            </View>
          ) : null}
        </ScrollView>

        {step === "over" ? (
          <Footer>
            <PillButton title="Another interview" onPress={() => router.back()} />
          </Footer>
        ) : (
          <Composer
            draft={draft}
            onChangeDraft={setDraft}
            waiting={step !== "answer"}
            waitingLabel={`${INTERVIEWER.name} is speaking`}
            maxLength={MAX_ANSWER + 200}
            canSend={canSend}
            busy={busy}
            onSend={send}
            dictation={dictation}
            onHear={lastSaid ? () => voice.toggle(lastSaid.turn, lastSaid.text) : undefined}
            hint={
              draft.trim().length > COUNT_FROM ? (
                <Text style={[styles.hint, draft.trim().length > MAX_ANSWER && styles.hintBad]}>{`${draft.trim().length} of ${MAX_ANSWER} characters`}</Text>
              ) : remaining !== null && remaining <= FEW_LEFT ? (
                <Text style={styles.hint}>{remaining === 1 ? "1 answer left today" : `${remaining} answers left today`}</Text>
              ) : null
            }
          />
        )}
      </KeyboardScreen>
    </InkScreen>
  );
}

const styles = StyleSheet.create({
  who: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    maxWidth: "100%",
  },
  whoText: {
    flexShrink: 1,
  },
  whoName: {
    color: INK.text,
    fontSize: 16,
    fontWeight: "600",
  },
  whoSub: {
    color: INK.text2,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl,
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
    color: INK.text2,
    fontSize: 17,
    textAlign: "center",
  },
  error: {
    gap: SPACING.xs,
    padding: SPACING.lg,
    borderRadius: 22,
    borderCurve: "continuous",
    backgroundColor: INK.card,
  },
  errorText: {
    color: INK.text,
    fontSize: 16,
    lineHeight: 22,
  },
  errorButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.xl,
  },
  hint: {
    color: INK.text3,
    fontSize: 13,
    marginLeft: SPACING.lg,
    fontVariant: ["tabular-nums"],
  },
  hintBad: {
    color: INK.weak,
  },
});
