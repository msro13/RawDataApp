// Speaking an answer on the interview's screen (13 Dec 2026, the user): the
// microphone listens, on the device (speech.ts), and the words go into the
// field as they are said, after what was typed (dictation.ts). Stopped by a
// tap, by sending, by the screen closing or the app leaving the front.
// A live interview (22 Dec 2026, useLive.ts) listens through it too: `live`
// is told what the microphone does, and shares the voice's audio.
// `demo` (the scripted interview of a development build) types a scripted
// answer instead, for the web's preview.
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, AppState } from "react-native";

import { dictationProblem, hear, INTERVIEW_WORDS, levelOf, NOTHING_HEARD, spoken, withSpoken, type Heard } from "./dictation";
import { LIVE_SESSION, speech } from "./speech";

export type DictationPhase = "off" | "starting" | "listening" | "stopping";
export type Dictation = {
  available: boolean;
  phase: DictationPhase;
  // How loud the pilot is, 0 to 1, for the button's ring.
  level: Animated.Value;
  problem: string | null;
  // Listens, the words going after `before` (the field as it is).
  start: (before: string) => void;
  // Stops listening and gives the field as it ends (null if it was not
  // listening), once the last words are in.
  finish: () => Promise<string | null>;
  // Stops at once (the words so far stay in the field).
  cancel: () => void;
  dismissProblem: () => void;
  // Asks for the microphone and speech recognition ahead of listening: why
  // not, or null.
  allow: () => Promise<string | null>;
};
export type LiveEvents = {
  onListening: () => void;
  onLevel: (v: number) => void;
  // It stopped by itself, not by finish or cancel; and why, if something is
  // wrong.
  onStopped: (problem: string | null) => void;
};

// The longest wait for the last words after a stop.
const FINISH_TIMEOUT_MS = 2000;
const DEMO_ANSWER =
  "I joined the airline six years ago as a second officer on the A320, and I have been a first officer on the A350 for the last three. What I would bring to the left seat is a calm way of sharing the workload.";

async function permitted(): Promise<string | null> {
  if (!speech) return dictationProblem("service-not-allowed");
  let allowed = await speech.getPermissionsAsync();
  if (!allowed.granted && allowed.canAskAgain) allowed = await speech.requestPermissionsAsync();
  return allowed.granted ? null : dictationProblem("not-allowed");
}

export function useDictation(onText: (text: string) => void, demo = false, live?: LiveEvents): Dictation {
  const available = demo || speech !== null;
  const [phase, setPhase] = useState<DictationPhase>("off");
  const [problem, setProblem] = useState<string | null>(null);
  const [level] = useState(() => new Animated.Value(0));

  const phaseRef = useRef<DictationPhase>("off");
  const before = useRef("");
  const heard = useRef<Heard>(NOTHING_HEARD);
  const text = useRef("");
  const waiting = useRef<((t: string | null) => void)[]>([]);
  const textOut = useRef(onText);
  const liveOut = useRef(live);
  const demoTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    textOut.current = onText;
    liveOut.current = live;
  }, [onText, live]);

  const go = useCallback((p: DictationPhase) => {
    phaseRef.current = p;
    setPhase(p);
    if (p === "listening") liveOut.current?.onListening();
  }, []);

  // Listening has ended, however: the field's last words to whoever waits.
  const ended = useCallback(() => {
    if (demoTimer.current) clearInterval(demoTimer.current);
    demoTimer.current = null;
    const was = phaseRef.current;
    go("off");
    level.setValue(0);
    const result = was === "off" ? null : text.current;
    const resolve = waiting.current;
    waiting.current = [];
    resolve.forEach((r) => r(result));
  }, [go, level]);

  // Listening has ended by itself, or never began.
  const stopped = useCallback(
    (why: string | null) => {
      const unasked = phaseRef.current === "starting" || phaseRef.current === "listening";
      if (why) setProblem(why);
      ended();
      if (unasked) liveOut.current?.onStopped(why);
    },
    [ended]
  );

  const heardWords = useCallback((transcript: string, isFinal: boolean) => {
    heard.current = hear(heard.current, transcript, isFinal);
    text.current = withSpoken(before.current, spoken(heard.current));
    textOut.current(text.current);
  }, []);

  useEffect(() => {
    if (!speech) return;
    const subs = [
      speech.addListener("start", () => {
        if (phaseRef.current === "starting") go("listening");
      }),
      speech.addListener("result", (e) => heardWords(e.results[0]?.transcript ?? "", e.isFinal)),
      speech.addListener("volumechange", (e) => {
        level.setValue(levelOf(e.value));
        liveOut.current?.onLevel(levelOf(e.value));
      }),
      // An abort is ours (cancel): its "aborted" and "end" come later, and
      // may find the microphone opening again, which they must not close.
      // A start that fails says so with an error first.
      speech.addListener("error", (e) => {
        if (e.error !== "aborted") stopped(dictationProblem(e.error));
      }),
      speech.addListener("end", () => {
        if (phaseRef.current !== "starting") stopped(null);
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, [go, heardWords, stopped, level]);

  const start = useCallback(
    (field: string) => {
      if (!available || phaseRef.current !== "off") return;
      setProblem(null);
      before.current = field;
      heard.current = NOTHING_HEARD;
      text.current = field;
      go("starting");
      if (demo || !speech) {
        const words = DEMO_ANSWER.split(" ");
        let n = 0;
        go("listening");
        demoTimer.current = setInterval(() => {
          n += 1;
          level.setValue(0.3 + 0.7 * Math.abs(Math.sin(n * 1.7)));
          heardWords(words.slice(0, n).join(" "), false);
          // Live, the silence after the last word ends the answer.
          if (n >= words.length && liveOut.current) {
            level.setValue(0);
            if (demoTimer.current) clearInterval(demoTimer.current);
          } else if (n >= words.length) {
            heardWords(DEMO_ANSWER, true);
            ended();
          }
        }, 180);
        return;
      }
      const s = speech;
      void (async () => {
        try {
          const refused = await permitted();
          if (phaseRef.current !== "starting") return;
          if (refused) return stopped(refused);
          s.start({
            lang: "en-US",
            interimResults: true,
            continuous: true,
            requiresOnDeviceRecognition: true,
            addsPunctuation: true,
            maxAlternatives: 1,
            iosTaskHint: "dictation",
            contextualStrings: INTERVIEW_WORDS,
            volumeChangeEventOptions: { enabled: true, intervalMillis: 100 },
            ...(liveOut.current ? { iosCategory: { ...LIVE_SESSION, categoryOptions: [...LIVE_SESSION.categoryOptions] } } : {}),
          });
        } catch {
          stopped(dictationProblem("unknown"));
        }
      })();
    },
    [available, demo, go, heardWords, ended, stopped, level]
  );

  const finish = useCallback((): Promise<string | null> => {
    const p = phaseRef.current;
    if (p === "off") return Promise.resolve(null);
    return new Promise((resolve) => {
      waiting.current.push(resolve);
      if (p === "stopping") return;
      go("stopping");
      if (demo || !speech) return ended();
      if (p === "starting") {
        // Not listening yet: nothing to wait for.
        speech.abort();
        return ended();
      }
      speech.stop();
      const s = speech;
      setTimeout(() => {
        if (phaseRef.current === "stopping") {
          s.abort();
          ended();
        }
      }, FINISH_TIMEOUT_MS);
    });
  }, [demo, go, ended]);

  const cancel = useCallback(() => {
    if (phaseRef.current === "off") return;
    if (!demo) speech?.abort();
    ended();
  }, [demo, ended]);

  useEffect(() => {
    const app = AppState.addEventListener("change", (s) => {
      if (s === "background") cancel();
    });
    return () => {
      app.remove();
      cancel();
    };
  }, [cancel]);

  const allow = useCallback(() => (demo ? Promise.resolve(null) : permitted().catch(() => dictationProblem("unknown"))), [demo]);

  return { available, phase, level, problem, start, finish, cancel, dismissProblem: useCallback(() => setProblem(null), []), allow };
}
