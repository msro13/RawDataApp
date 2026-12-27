// The windshield drawn by Unity (unity/Windshield, Windshield.cs: the
// airport, the mountains, the storm over it), in place of the web view's
// Three.js. Unity is told the view's size and where the nose points
// (noseLine, as WindshieldCanvas) and the weather, and gets the pilots' eyes
// and the attitude on every frame of the app's. Its view is a rectangle down to the glareshield's level edge: the
// eased sides of the sill show the displays' black under them; without a
// sill, down to its full height. Leaving it
// pauses Unity, kept in memory; coming back starts it again.
import React, { useEffect, useRef } from "react";
import { View } from "react-native";

import type { PfdLiveValue } from "@/components/flightgame/pfd/live";
import { sceneryHeading, toScenery } from "@/sim/world/runways";

import { unityTraffic } from "../taxi";
import { poseOf } from "../livePose";
import { weatherCsv } from "./conditions";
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
  frameBottom?: number; // without a sill, where the frame ends for the nose (OutsideView)
};

const f = (n: number, d: number) => n.toFixed(d);

// Unity's frame: x east, y up, z north of the threshold, m, with its runway,
// airport and land on the scenery's course (runways.ts), 36's.
function poseCsv(live: PfdLiveValue): string {
  const p = poseOf(live.get());
  const { n: z, e: x } = toScenery(p.northM, p.eastM);
  const fields = [f(x, 2), f(eyeHeightM(p), 2), f(z, 2), f(sceneryHeading(p.headingDeg), 3), f(p.pitchDeg, 3), f(p.bankDeg, 3),
    f(p.simSeconds ?? 0, 3), f(p.iasKt ?? 140, 1)];
  // Append local runway poses. Older frameworks read just the first eight fields.
  for (const route of unityTraffic) {
    const { a, r, heading } = route.at(p.taxiSeconds ?? 0);
    fields.push(f(r, 2), f(a, 2), f(heading * 180 / Math.PI, 2));
  }
  return fields.join(",");
}

export default function UnityWindshield({ width, height, live, weather, topInset, sill, frameBottom }: Props) {
  const viewH = Math.max(1, Math.round(sill ? sill.y : height));
  // Without a sill (a phone's portrait since 13 Dec 2026) the view runs on
  // down behind the displays, seen round them; the nose stays where the
  // glareshield's edge would put it (Windshield.cs's frustum takes any
  // height under it).
  const nose = noseLine(width, topInset, sill ? viewH : (frameBottom ?? viewH));
  const view = `${f(width, 1)},${f(viewH, 1)},${f(nose, 1)},${f(frameBottom ?? viewH, 1)}`;
  const sky = weatherCsv(weather);

  // What Unity was last told, sent again when it says it is ready (what
  // comes before it starts is dropped).
  const told = useRef({ view, sky });
  useEffect(() => {
    told.current = { view, sky };
  });
  const sendAll = () => {
    toUnity("OnView", told.current.view);
    toUnity("OnWeather", told.current.sky);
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
