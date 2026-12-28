// What is heard through a memory item's flow, on the flight game's player
// (flightgame/sound/GameSound.ts): the engines and the air, the alert as
// long as it lasts, the cavalry charge as the AP goes off; and the tap in
// the hand as each control is worked. Held, it falls quiet.
import { useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";
import * as Haptics from "expo-haptics";

import type { GameAircraft } from "@/components/aircraft/choice";
import { GameSound } from "@/components/flightgame/sound/GameSound";
import { mixFor } from "@/components/flightgame/sound/mix";
import type { Flow } from "@/data/memoryFlows";
import { gameProfile } from "@/sim/aircraft/profiles/game";
import type { Say } from "@/sim/aircraft/aural";

import { craftAt, type Shown } from "./craft";
import { stateOf } from "./displays";
import { DEED_S } from "./player";

const STEP_MS = 90;

export type Moment = { at: number; t: number; playing: boolean };

export function useFlowSound(aircraft: GameAircraft, flow: Flow, moment: () => Moment, ready: boolean, muted: boolean) {
  const soundRef = useRef<GameSound | null>(null);
  useEffect(() => {
    let sound: GameSound;
    try {
      sound = new GameSound("off", aircraft === "A320");
    } catch (e) {
      console.warn("Memory item: no sound", e);
      return;
    }
    soundRef.current = sound;
    sound.load().catch((e) => console.warn("Memory item: the sounds did not load", e));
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

  useEffect(() => {
    if (!ready) return;
    let was: { craft: Shown; m: Moment } | null = null;
    let quiet = true;
    let saidT = -Infinity;
    const timer = setInterval(() => {
      const sound = soundRef.current;
      const m = moment();
      if (!m.playing) {
        if (!quiet) sound?.reset();
        quiet = true;
        was = null;
        return;
      }
      const craft = craftAt(flow, m.at, m.t);
      const now = performance.now();
      const say: Say[] = [];
      const { voice } = craft;
      const again = voice?.every !== undefined && now - saidT >= voice.every * 1000;
      if (voice && (voice.say !== was?.craft.voice?.say || again)) {
        say.push({ phrase: voice.say });
        saidT = now;
      }
      sound?.update(mixFor(gameProfile(aircraft), stateOf(aircraft, flow, craft)), say, craft.chime, false, {});
      if (was?.craft.ap && !craft.ap) sound?.attention({ cavalry: "SHORT", singleChime: false, tripleClick: false, cChord: false });
      const step = flow.steps[m.at];
      if (was && was.m.at === m.at && was.m.t < DEED_S && m.t >= DEED_S && step?.touch !== false && Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      quiet = false;
      was = { craft, m };
    }, STEP_MS);
    return () => {
      clearInterval(timer);
      // The next flow's sounds start afresh; the player is closed with the screen.
      soundRef.current?.reset();
    };
  }, [aircraft, flow, moment, ready]);
}
