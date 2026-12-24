// The live interview on a phone (22 Dec 2026): its turn-taking (live.ts)
// with the fleet manager's voice (ElevenLabs, voicePlayer.ts), the
// microphone (Apple's recognition on the device, useDictation.ts), our
// server (api.ts) and the clock. The screen stays lit meanwhile, and the
// interview waits while the app is not in front. `ready`: the account is
// loaded, so that a request can be signed.
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform, type Animated } from "react-native";
import { requireOptionalNativeModule } from "expo";
import * as Haptics from "expo-haptics";

import { askFeedback, askSpokenTurn, askTurn, askVerdict } from "./api";
import { saveInterview } from "./historyStore";
import { asWritten, type InterviewEntry } from "./interview";
import { LiveInterview, type LiveState } from "./live";
import type { SpokenAudio } from "./spokenTurn";
import { useDictation, type LiveEvents } from "./useDictation";
import { recordingOf } from "./useVoice";
import { forgetVoice, keepVoice } from "./voiceFiles";
import { VoicePlayer } from "./voicePlayer";

const TICK_MS = 100;
// The longest wait for a line's voice before it is shown instead.
const VOICE_WAIT_MS = 10_000;
// The longest wait for the first of a voice that comes as it is made, before
// it is asked for apart.
const FIRST_SOUND_MS = 4000;
// The recogniser lets the microphone go a moment after it is told to.
const RELEASE_MS = 500;

// Expo's own keep-awake module, in every build with Expo; none, no matter.
const keepAwake = Platform.OS === "web" ? null : requireOptionalNativeModule<Record<"activate" | "deactivate", (tag: string) => Promise<unknown>>>("ExpoKeepAwake");
const AWAKE_TAG = "live-interview";

const within = <T,>(p: Promise<T>, ms: number): Promise<T> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The voice took too long.")), ms);
    p.then(resolve, reject).finally(() => clearTimeout(timer));
  });

export type Live = {
  state: LiveState;
  level: Animated.Value; // the pilot's voice, 0 to 1
  done: () => void;
  resume: () => void;
  retry: () => void;
  // Ends the live part and keeps the interview as a written one.
  toWritten: () => void;
};

export function useLive(entry: InterviewEntry, { getToken, ready, demo }: { getToken: () => Promise<string | null>; ready: boolean; demo: boolean }): Live {
  const [state, setState] = useState<LiveState>(() => ({ entry, phase: "thinking", shown: null, heard: false, problem: null }));
  const first = useRef(entry);
  const live = useRef<LiveInterview | null>(null);
  const token = useRef(getToken);
  useEffect(() => {
    token.current = getToken;
  }, [getToken]);

  const [events] = useState<LiveEvents>(() => ({
    onListening: () => live.current?.listening(),
    onLevel: (v) => live.current?.level(v),
    onStopped: (problem) => live.current?.stopped(problem),
  }));
  const onText = useCallback((text: string) => live.current?.heard(text), []);
  const { start, finish, cancel, allow, level } = useDictation(onText, demo, events);

  useEffect(() => {
    if (!ready) return;
    const player = new VoicePlayer(true);
    const tokenNow = () => token.current();
    const recordings = new Map<string, Promise<ArrayBuffer>>();
    const recording = (text: string) => {
      const known = recordings.get(text);
      if (known) return known;
      const fresh = recordingOf(text, tokenNow, demo);
      recordings.set(text, fresh);
      fresh.catch(() => recordings.delete(text)); // asked for again the next time
      return fresh;
    };
    // The turns' voices still being made, each played so once: after that it
    // is a recording as any other.
    const incoming = new Map<string, SpokenAudio>();
    const ask = async (e: InterviewEntry) => {
      if (demo) return askTurn(e, tokenNow, demo);
      const { reply, audio } = await askSpokenTurn(e, tokenNow);
      if (audio) {
        const text = reply.turn.message;
        incoming.set(text, audio);
        recordings.set(text, audio.whole);
        audio.whole.then(
          (all) => keepVoice(text, all.slice(0)),
          () => recordings.get(text) === audio.whole && recordings.delete(text)
        );
      }
      return reply;
    };
    // The lines got ready ahead, one at a time, not to hold up the interview's own.
    const inHand = new Set<string>();
    let preparing = Promise.resolve();
    let saying = 0;
    const interview = new LiveInterview(first.current, {
      ask,
      feedback: (e, answer) => askFeedback(e, answer, tokenNow, demo),
      verdict: (e) => askVerdict(e, tokenNow, demo),
      prepare: (text) => {
        preparing = preparing
          .then(() => (live.current === interview ? recording(text) : null))
          .then((audio) => void (audio && inHand.add(text)))
          .catch(() => {});
      },
      acknowledge: async (text) => {
        // The preview's one recording is no acknowledgement.
        if (demo || !inHand.has(text)) return;
        const mine = ++saying;
        await player.play((await recording(text)).slice(0), () => saying === mine, () => {});
      },
      say: async (text, onStart) => {
        const mine = ++saying;
        const coming = incoming.get(text);
        incoming.delete(text);
        if (coming) {
          let begun = false;
          try {
            await within(coming.listen().next(), FIRST_SOUND_MS);
            if (saying !== mine) return;
            await player.playLive(
              coming,
              () => saying === mine,
              () => {
                begun = true;
                onStart();
              }
            );
            return;
          } catch (e) {
            if (saying !== mine) return;
            if (begun) throw e; // half heard: shown in writing
            recordings.delete(text); // the voice asked for apart, below
          }
        }
        const audio = await within(recording(text), VOICE_WAIT_MS);
        if (saying !== mine) return;
        try {
          // A copy: the decoder may take the original's memory.
          await player.play(audio.slice(0), () => saying === mine, onStart);
        } catch (e) {
          // A recording that does not play is not kept.
          recordings.delete(text);
          forgetVoice(text);
          throw e;
        }
      },
      listen: (before) => {
        if (!before && Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        start(before);
      },
      finish,
      hush: () => {
        saying += 1;
        player.stop();
        cancel();
      },
      save: saveInterview,
      onState: setState,
      now: Date.now,
    });
    live.current = interview;
    void allow().then((refused) => {
      if (live.current !== interview) return;
      if (refused) interview.refuse(refused);
      else interview.start();
    });

    const clock = setInterval(() => interview.tick(), TICK_MS);
    const app = AppState.addEventListener("change", (s) => {
      if (s === "background") interview.pause();
    });
    keepAwake?.activate(AWAKE_TAG).catch(() => {});
    return () => {
      clearInterval(clock);
      app.remove();
      interview.close();
      first.current = interview.state.entry;
      live.current = null;
      setTimeout(() => player.release(), RELEASE_MS);
      keepAwake?.deactivate(AWAKE_TAG).catch(() => {});
    };
  }, [ready, demo, start, finish, cancel, allow]);

  return {
    state,
    level,
    done: useCallback(() => live.current?.done(), []),
    resume: useCallback(() => live.current?.resume(), []),
    retry: useCallback(() => live.current?.retry(), []),
    toWritten: useCallback(() => {
      const e = live.current?.state.entry ?? first.current;
      live.current?.close();
      saveInterview(asWritten(e));
    }, []),
  };
}
