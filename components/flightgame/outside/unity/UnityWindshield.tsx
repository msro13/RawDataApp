// The windshield drawn by Unity (unity/Windshield, Windshield.cs: the
// airport, the valley and its mountains), in place of the web view's
// Three.js. Unity is told the view's size and where the nose points
// (noseLine, as WindshieldCanvas), the weather and the flight (flight.ts).
// Its view is a rectangle down to the glareshield's level edge: the eased
// sides of the sill show the displays' black under them; without a sill,
// down to its full height. Leaving it pauses Unity, kept in memory; coming
// back starts it again.
import React, { useEffect, useRef } from "react";
import { View } from "react-native";

import type { PfdLiveValue } from "@/components/flightgame/pfd/live";

import { noseLine, type OutsideWeather } from "../scene";
import type { Sill } from "../sill";
import { useUnityFlight } from "./flight";
import { NativeUnityView, readUnity, toUnity, type UnityMessageEvent } from "./native";

type Props = {
  width: number;
  height: number;
  live: PfdLiveValue;
  weather: OutsideWeather;
  topInset: number;
  sill?: Sill;
  frameBottom?: number; // without a sill, where the frame ends for the nose (OutsideView)
};

const f = (n: number, d: number) => n.toFixed(d);

export default function UnityWindshield({ width, height, live, weather, topInset, sill, frameBottom }: Props) {
  const viewH = Math.max(1, Math.round(sill ? sill.y : height));
  // Without a sill (a phone's portrait since 13 Dec 2026) the view runs on
  // down behind the displays, seen round them; the nose stays where the
  // glareshield's edge would put it (Windshield.cs's frustum takes any
  // height under it).
  const nose = noseLine(width, topInset, sill ? viewH : (frameBottom ?? viewH));
  const view = `${f(width, 1)},${f(viewH, 1)},${f(nose, 1)},${f(frameBottom ?? viewH, 1)}`;
  const told = useRef(view);
  useEffect(() => {
    told.current = view;
    toUnity("OnView", view);
  }, [view]);
  const tellFlight = useUnityFlight(live, weather);

  const onUnityMessage = (e: UnityMessageEvent) => {
    if (readUnity(e)?.event !== "ready") return;
    toUnity("OnView", told.current);
    tellFlight();
  };
  if (!NativeUnityView) return null;
  return (
    <View pointerEvents="none" style={{ width, height }}>
      <NativeUnityView style={{ width, height: viewH }} autoUnloadOnUnmount={false} onUnityMessage={onUnityMessage} />
    </View>
  );
}
