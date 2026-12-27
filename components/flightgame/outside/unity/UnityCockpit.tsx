// What is outside the 3D cockpit, drawn by Unity in the windshield's own scene
// (27 Dec 2026, the user: "I can see the new scenery from the 2d cockpit view
// but not from the 3d"). It lies behind the cockpit's web view, which draws
// the deck alone, its windows clear, and says where the pilot looks
// (cockpit/aim.ts); Windshield.cs's OnHead turns Unity's camera with it.
// onFailed gives the outside back to the web view: a build whose framework is
// from before this, or no Unity at all (the simulator).
import React, { useCallback, useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { StyleSheet, View } from "react-native";

import type { PfdLiveValue } from "@/components/flightgame/pfd/live";

import type { OutsideWeather } from "../scene";
import { useUnityFlight } from "./flight";
import { NativeUnityView, readUnity, toUnity, unity, type UnityMessageEvent } from "./native";

const START_MS = 5000; // Unity up by then, or not at all
const ANSWER_MS = 8000; // told where to look: well inside the loading screen's 20 s

export type CockpitAim = { aim(csv: string): void };

type Props = {
  ref: Ref<CockpitAim>;
  live: PfdLiveValue;
  weather: OutsideWeather;
  onReady: () => void; // the scenery can be seen
  onFailed: () => void;
};

export default function UnityCockpit({ ref, live, weather, onReady, onFailed }: Props) {
  const tellFlight = useUnityFlight(live, weather);
  const aimed = useRef("");
  const silent = useRef<ReturnType<typeof setTimeout>>(undefined);
  const answered = useRef(false);
  const aim = useCallback((csv: string) => {
    if (!aimed.current && !answered.current) silent.current = setTimeout(onFailed, ANSWER_MS);
    aimed.current = csv;
    toUnity("OnHead", csv);
  }, [onFailed]);
  useImperativeHandle(ref, () => ({ aim }), [aim]);

  useEffect(() => {
    toUnity("OnHead", ""); // a last look's, before a replay: it answers the next anew
    const absent = setTimeout(() => { if (!unity?.isInitialized()) onFailed(); }, START_MS);
    return () => {
      clearTimeout(absent);
      clearTimeout(silent.current);
    };
  }, [onFailed]);

  const onUnityMessage = (e: UnityMessageEvent) => {
    const message = readUnity(e);
    if (message?.event === "ready") {
      if (!message.cockpit) return onFailed();
      tellFlight();
      if (aimed.current) toUnity("OnHead", aimed.current);
    } else if (message?.event === "cockpit") {
      answered.current = true;
      clearTimeout(silent.current);
      onReady();
    }
  };
  if (!NativeUnityView) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <NativeUnityView style={StyleSheet.absoluteFill} autoUnloadOnUnmount={false} onUnityMessage={onUnityMessage} />
    </View>
  );
}
