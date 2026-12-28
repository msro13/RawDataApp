// The flight game's sound for the flight state: the warning computers'
// callouts and alerts (sim/aircraft/aural), the loops' mix and the one-off
// moments. The game calls update from its loop and reset with its reset.
import { useCallback, useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";

import { CREW_CLIPS } from "@/components/efato/voice/crewVoice.data";
import type { ApproachRecord } from "@/sim/game/approach";
import type { CrowdSound } from "@/data/feel";
import { AURAL_INIT, auralStep, type AuralState, type Phrase } from "@/sim/aircraft/aural";
import type { FwcSounds } from "@/sim/aircraft/fwc";
import type { AircraftProfile } from "@/sim/aircraft/profile";
import { A320CEO_CFM56 } from "@/sim/aircraft/profiles/a320ceo-cfm56";
import type { AircraftState } from "@/sim/aircraft/state";
import type { RunwayILS } from "@/sim/world/ils";

import { approachVoiceStep, QUIET } from "./approachVoice";
import { GameSound } from "./GameSound";
import type { Rain } from "../setup/conditions";
import { mixFor, soundEvents } from "./mix";

const CREW = require("@/assets/sound/crew.mp3");

// ils: the runway and its ground as the flight's autoflight has them (a
// drill's hill included: the radio height's callouts meet it).
export function useGameSound(p: AircraftProfile, muted: boolean, ils?: RunwayILS, rain: Rain = "off") {
  const a320 = p === A320CEO_CFM56;
  const soundRef = useRef<GameSound | null>(null);
  const pilotRef = useRef(QUIET);
  const auralRef = useRef<AuralState>(AURAL_INIT);
  const prevRef = useRef<AircraftState | null>(null);

  useEffect(() => {
    let sound: GameSound;
    try {
      sound = new GameSound(rain, a320);
    } catch (e) {
      console.warn("Flight game: no sound", e);
      return;
    }
    soundRef.current = sound;
    sound.load().catch((e) => console.warn("Flight game: the sounds did not load", e));
    sound.add(CREW).catch((e) => console.warn("Flight game: the pilot's voice did not load", e));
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
  }, [rain, a320]);

  useEffect(() => {
    soundRef.current?.setMuted(muted);
  }, [muted, rain, a320]);

  // A failure's warnings (sim/failures), as the game's steps give them;
  // said with the next update's.
  const extraRef = useRef<Phrase[]>([]);
  const say = useCallback((phrases: readonly Phrase[]) => {
    if (phrases.length > 0) extraRef.current.push(...phrases);
  }, []);

  // autoland: the AP in FLARE or ROLL OUT (RETARD at 10 ft). attention:
  // the warning computer's sounds since the last update (sim/aircraft/
  // fwc.ts), its repetitive chime in place of the callouts' computer's.
  const update = useCallback(
    (s: AircraftState, dt: number, autoland: boolean, attention: FwcSounds, seconds: number, approach: ApproachRecord | null) => {
      const sound = soundRef.current;
      const extra = extraRef.current;
      extraRef.current = [];
      if (!sound) return;
      const out = auralStep(p, s, auralRef.current, dt, ils, undefined, autoland);
      auralRef.current = out.state;
      const events = prevRef.current ? soundEvents(prevRef.current, s) : {};
      prevRef.current = s;
      sound.update(mixFor(p, s), [...extra.map((phrase) => ({ phrase })), ...out.say], attention.crc, false, events);
      if (rain !== "off") sound.rainfall(seconds, s.vTAS, s.crashed);
      sound.attention(attention);

      const warning = attention.crc || out.state.gpwsS < 2 || s.lowEnergy || extra.length > 0;
      const channel = warning ? "warning" : sound.aircraftSpeaking ? "busy" : "free";
      const pilot = approachVoiceStep(pilotRef.current, approach, s, muted ? null : sound.clock, channel);
      pilotRef.current = pilot.voice;
      if (pilot.hush) sound.hushPiece();
      if (pilot.play) sound.piece(CREW, ...CREW_CLIPS[pilot.play]);
    },
    [p, ils, rain, muted]
  );

  const reset = useCallback(() => {
    pilotRef.current = QUIET;
    auralRef.current = AURAL_INIT;
    extraRef.current = [];
    prevRef.current = null;
    soundRef.current?.reset();
  }, []);

  // The cabin's reaction to the landing (landing/celebration.ts), and its
  // end at Try again.
  const crowd = useCallback((s: CrowdSound) => {
    const sound = soundRef.current;
    if (!sound) return;
    sound.resume();
    sound.crowd(s);
  }, []);

  const hushCrowd = useCallback(() => soundRef.current?.hushCrowd(), []);

  const click = useCallback(() => soundRef.current?.click(), []);
  return { update, say, reset, crowd, hushCrowd, click };
}
