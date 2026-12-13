// The fleet manager's voice on a screen: which message is being fetched or
// spoken, the last one's error, and the tap on its button (play, or stop
// what plays). A recording comes from the device if it is kept there, else
// from the server; it stops when the screen closes or the app leaves the
// front. The first tap asks the pilot's permission to send the message to
// ElevenLabs (consent.ts), and plays once it is given.
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { askVoice, InterviewError } from "./api";
import { askVoiceConsent } from "./askVoiceConsent";
import { voiceAllowed } from "./consent";
import { consentStore } from "./consentStore";
import { forgetVoice, keepVoice, readVoice } from "./voiceFiles";
import { VoicePlayer } from "./voicePlayer";

export type VoiceState = { turn: number; phase: "loading" | "speaking" } | { turn: number; phase: "failed"; message: string } | null;
export type Voice = { state: VoiceState; toggle: (turn: number, text: string) => void; stop: () => void };

export function useVoice(getToken: () => Promise<string | null>, demo = false): Voice {
  const [state, setState] = useState<VoiceState>(null);
  const [player] = useState(() => new VoicePlayer());
  // Each tap is a run; whatever an older run was waiting for is dropped.
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current += 1;
    player.stop();
    setState(null);
  }, [player]);

  const play = useCallback(
    (turn: number, text: string) => {
      const busy = state !== null && state.phase !== "failed" && state.turn === turn;
      stop();
      if (busy) return;
      const mine = run.current;
      const current = () => run.current === mine;
      void (async () => {
        setState({ turn, phase: "loading" });
        try {
          let audio = demo ? null : await readVoice(text);
          if (!audio) {
            audio = await askVoice(text, getToken, demo);
            // A copy: the decoder may take the original's memory.
            if (!demo) await keepVoice(text, audio.slice(0));
          }
          if (!current()) return;
          await player.play(audio, current, () => setState({ turn, phase: "speaking" }));
          if (current()) setState(null);
        } catch (e) {
          // A recording that does not play is not kept.
          if (!(e instanceof InterviewError)) forgetVoice(text);
          if (current()) setState({ turn, phase: "failed", message: e instanceof InterviewError ? e.message : "The voice did not play. Try again." });
        }
      })();
    },
    [state, stop, player, getToken, demo]
  );

  const toggle = useCallback(
    (turn: number, text: string) => {
      if (demo || voiceAllowed(consentStore.get())) return play(turn, text);
      stop();
      askVoiceConsent(() => play(turn, text));
    },
    [play, stop, demo]
  );

  useEffect(() => {
    const app = AppState.addEventListener("change", (s) => {
      if (s === "background") stop();
    });
    return () => {
      app.remove();
      run.current += 1;
      player.stop();
    };
  }, [player, stop]);

  return { state, toggle, stop };
}
