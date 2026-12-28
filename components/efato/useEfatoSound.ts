// The engine failure practice's sound, on the flight game's player
// (flightgame/sound/GameSound.ts): the engines as loud as the two of them
// together, the bang and the buffet of damage, the A350's automatic V1, the
// fire's repetitive chime, the caution's single chime and the AP's cavalry
// charge; and the two pilots, whose every line on the strip is heard
// (27 and 28 Dec 2026, voice/crewVoice.ts).
import { useCallback, useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";

import { GameSound } from "@/components/flightgame/sound/GameSound";
import { mixFor, soundEvents } from "@/components/flightgame/sound/mix";
import type { FwcSounds } from "@/sim/aircraft/fwc";
import type { CrewCall } from "@/sim/efato/calls";
import { gameProfile } from "@/sim/aircraft/profiles/game";
import { questionOf, type EfatoWorld } from "@/sim/efato/game";
import { TECHNIQUE, type EfatoAircraft } from "@/sim/efato/technique";

import { clipOf, SILENT, voiceStep } from "./voice/crewVoice";

const VOICES = { PM: require("@/assets/sound/crew.mp3"), PF: require("@/assets/sound/pf.mp3") };

// The buffet of a damaged engine, dying away as it stops turning.
const SHAKE_S = 6;
export const shakeOf = (w: EfatoWorld) => {
  if (w.plan.kind !== "DAMAGE" || !w.f.dead) return 0;
  return Math.max(0, 1 - (w.f.t - w.f.dead.t) / SHAKE_S);
};

export function useEfatoSound(muted: boolean, aircraft: EfatoAircraft) {
  const soundRef = useRef<GameSound | null>(null);
  const prevRef = useRef<EfatoWorld | null>(null);
  const voiceRef = useRef(SILENT);

  useEffect(() => {
    let sound: GameSound;
    try {
      sound = new GameSound("off", aircraft === "A320");
    } catch (e) {
      console.warn("Engine failure practice: no sound", e);
      return;
    }
    soundRef.current = sound;
    sound.load().catch((e) => console.warn("Engine failure practice: the sounds did not load", e));
    for (const voice of Object.values(VOICES)) {
      sound.add(voice).catch((e) => console.warn("Engine failure practice: a pilot's voice did not load", e));
    }
    const app = AppState.addEventListener("change", (state) => (state === "active" ? sound.resume() : sound.suspend()));
    // Browsers only start audio after a tap or a click on the page.
    const unlock = () => sound.resume();
    if (Platform.OS === "web") window.addEventListener("pointerdown", unlock);
    return () => {
      app.remove();
      if (Platform.OS === "web") window.removeEventListener("pointerdown", unlock);
      sound.close();
      soundRef.current = null;
    };
  }, [aircraft]);

  useEffect(() => {
    soundRef.current?.setMuted(muted);
  }, [muted, aircraft]);

  const update = useCallback((w: EfatoWorld, attention: FwcSounds) => {
    const sound = soundRef.current;
    const prev = prevRef.current;
    prevRef.current = w;
    if (!sound) return;
    const { s, dead } = w.f;
    const mix = mixFor(gameProfile(w.plan.aircraft), s, dead ? { side: w.plan.side, n1: dead.n1 } : undefined);
    const shake = shakeOf(w);
    if (shake > 0) mix.buffet = { gain: Math.max(mix.buffet.gain, 0.9 * shake), rate: 0.7 };
    const events = prev ? soundEvents(prev.f.s, s) : {};
    if (prev && !prev.f.dead && dead && w.plan.kind === "DAMAGE") events.damage = true;
    const v1 = TECHNIQUE[w.plan.aircraft].autoV1 && prev && prev.called.v1 === undefined && w.called.v1 !== undefined;
    sound.update(mix, v1 ? [{ phrase: "V1" }] : [], attention.crc, false, events);
    sound.attention(attention);
    // Nothing said while the sound stands still is kept for later.
    const now = sound.clock;
    if (now === null) {
      voiceRef.current = SILENT;
      return;
    }
    const calls = w.lines.flatMap((l): CrewCall[] => (l.call && l.id >= (prev?.nextLine ?? 0) ? [l.call] : []));
    const { voice, play } = voiceStep(voiceRef.current, calls, questionOf(w)?.call ?? null, now);
    voiceRef.current = voice;
    if (play) {
      const { voice: who, clip } = clipOf(play);
      sound.piece(VOICES[who], ...clip);
    }
  }, []);

  const reset = useCallback(() => {
    prevRef.current = null;
    voiceRef.current = SILENT;
    soundRef.current?.reset();
  }, []);
  const resume = useCallback(() => soundRef.current?.resume(), []);

  return { update, reset, resume };
}
