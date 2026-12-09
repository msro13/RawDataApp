// The windshield drawn by Unity (the spike: unity/Windshield, Windshield.cs),
// in place of the web view's Three.js. Unity is told the view's size and
// where the nose points (noseLine, as WindshieldCanvas), the weather and the
// scene (nature: the mountains, the storm over the airport; the testers'
// only view since build 56), and gets the pilots' eyes and the attitude on
// every frame of the app's. Its view is a rectangle down to the glareshield's level edge: the
// eased sides of the sill show the displays' black under them. Leaving it
// pauses Unity, kept in memory; coming back starts it again.
import React, { useEffect, useRef } from "react";
import { View } from "react-native";

import type { PfdLiveValue } from "@/components/flightgame/pfd/live";
import { GAME_ILS } from "@/sim/world/runways";

import { poseOf } from "../livePose";
import { eyeHeightM, noseLine, type OutsideWeather } from "../scene";
import type { Sill } from "../sill";
import { NativeUnityView, toUnity, unity, type UnityMessageEvent } from "./native";

type Props = {
  width: number;
  height: number;
  live: PfdLiveValue;
  weather: OutsideWeather;
  topInset: number;
  sill?: Sill;
};

const scene = "nature";

const f = (n: number, d: number) => n.toFixed(d);

// Unity's frame: x east, y up, z north of the threshold, m.
function poseCsv(live: PfdLiveValue): string {
  const p = poseOf(live.get());
  const x = p.eastM - GAME_ILS.thresholdY_m;
  const z = p.northM - GAME_ILS.thresholdX_m;
  return [f(x, 2), f(eyeHeightM(p), 2), f(z, 2), f(p.headingDeg, 3), f(p.pitchDeg, 3), f(p.bankDeg, 3)].join(",");
}

export default function UnityWindshield({ width, height, live, weather, topInset, sill }: Props) {
  const viewH = Math.max(1, Math.round(sill ? sill.y : height));
  const nose = noseLine(width, topInset, viewH);
  const view = `${f(width, 1)},${f(viewH, 1)},${f(nose, 1)}`;
  const sky = `${f(weather.visibilityM, 0)},${weather.cloudBaseFt === undefined ? -1 : f(weather.cloudBaseFt, 0)}`;

  // What Unity was last told, sent again when it says it is ready (what
  // comes before it starts is dropped).
  const told = useRef({ view, sky });
  useEffect(() => {
    told.current = { view, sky };
  });
  const sendAll = () => {
    toUnity("OnView", told.current.view);
    toUnity("OnWeather", told.current.sky);
    toUnity("OnScene", scene);
  };

  useEffect(() => toUnity("OnView", view), [view]);
  useEffect(() => toUnity("OnWeather", sky), [sky]);

  // Back in the game: Unity was paused when its view went (the bridge
  // pauses it as its view leaves the window; paused here too, in case the
  // view is kept for reuse and never leaves).
  useEffect(() => {
    unity?.pauseUnity(false);
    sendAll(); // it reads the ref: once on mount
    return () => unity?.pauseUnity(true);
  }, []);

  // The pose on every frame it changes, and again after a restart (ready),
  // even if still.
  const lastPose = useRef("");
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const csv = poseCsv(live);
      if (csv === lastPose.current) return;
      lastPose.current = csv;
      toUnity("OnPose", csv);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [live]);

  // Unity's own figures (its stats, once a second) are not shown.
  const onUnityMessage = (e: UnityMessageEvent) => {
    let msg: { event?: string } | null = null;
    try {
      msg = JSON.parse(e.nativeEvent.message);
    } catch {
      return;
    }
    if (msg?.event === "ready") {
      lastPose.current = "";
      sendAll();
    }
  };
  if (!NativeUnityView) return null;
  return (
    <View pointerEvents="none" style={{ width, height }}>
      <NativeUnityView style={{ width, height: viewH }} autoUnloadOnUnmount={false} onUnityMessage={onUnityMessage} />
    </View>
  );
}
