// The flight game's sound for the flight state: the warning computers'
// callouts and alerts (sim/aircraft/aural), the loops' mix and the one-off
// moments. The game calls update from its loop and reset with its reset.
import { useCallback, useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";

import type { CrowdSound } from "@/data/feel";
import { AURAL_INIT, auralStep, type AuralState, type Phrase } from "@/sim/aircraft/aural";
import type { FwcSounds } from "@/sim/aircraft/fwc";
import type { AircraftProfile } from "@/sim/aircraft/profile";
import type { AircraftState } from "@/sim/aircraft/state";
import type { RunwayILS } from "@/sim/world/ils";

import { GameSound } from "./GameSound";
import type { Rain } from "../setup/conditions";
import { mixFor, soundEvents } from "./mix";

// ils: the runway and its ground as the flight's autoflight has them (a
// drill's hill included: the radio height's callouts meet it).
export function useGameSound(p: AircraftProfile, muted: boolean, ils?: RunwayILS, rain: Rain = "off") {
  const soundRef = useRef<GameSound | null>(null);
  const auralRef = useRef<AuralState>(AURAL_INIT);
  const prevRef = useRef<AircraftState | null>(null);

  useEffect(() => {
    let sound: GameSound;
    try {
      sound = new GameSound(rain);
    } catch (e) {
      console.warn("Flight game: no sound", e);
      return;
    }
    soundRef.current = sound;
    sound.load().catch((e) => console.warn("Flight game: the sounds did not load", e));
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
  }, [rain]);

  useEffect(() => {
    soundRef.current?.setMuted(muted);
  }, [muted, rain]);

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
    (s: AircraftState, dt: number, autoland = false, attention?: FwcSounds, seconds = 0) => {
      const sound = soundRef.current;
      const extra = extraRef.current;
      extraRef.current = [];
      if (!sound) return;
      const out = auralStep(p, s, auralRef.current, dt, ils, undefined, autoland);
      auralRef.current = out.state;
      const events = prevRef.current ? soundEvents(prevRef.current, s) : {};
      prevRef.current = s;
      const crc = attention ? attention.crc : out.crc || out.overspeed;
      sound.update(mixFor(p, s), [...extra.map((phrase) => ({ phrase })), ...out.say], crc, false, events);
      if (rain !== "off") sound.rainfall(seconds, s.vTAS, s.crashed);
      if (attention) sound.attention(attention);
    },
    [p, ils, rain]
  );

  const reset = useCallback(() => {
    auralRef.current = AURAL_INIT;
    extraRef.current = [];
    prevRef.current = null;
    soundRef.current?.reset();
  }, []);

  const beep = useCallback((go: boolean) => {
    const sound = soundRef.current;
    if (!sound) return;
    sound.resume();
    sound.beep(go);
  }, []);

  // The cabin's reaction to the landing (landing/celebration.ts), and its
  // end at Fly again.
  const crowd = useCallback((s: CrowdSound) => {
    const sound = soundRef.current;
    if (!sound) return;
    sound.resume();
    sound.crowd(s);
  }, []);

  const hushCrowd = useCallback(() => soundRef.current?.hushCrowd(), []);

  return { update, say, reset, beep, crowd, hushCrowd };
}
