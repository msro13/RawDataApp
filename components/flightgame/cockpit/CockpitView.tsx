// The live 3D cockpit in the app (CockpitCanvas, an Expo DOM component):
// the pose, altitude and V/S read from the game's live values about 30
// times a second and sent with the time they were read at, as the
// windshield's are (outside/OutsideView.tsx); the gauges only when what
// they show changes (feed.ts). It takes the touches: one finger looks
// around, two zoom.
import React, { useEffect, useState } from "react";
import { StyleSheet } from "react-native";

import type { PfdLiveValue } from "../pfd/live";
import { poseOf } from "../outside/livePose";
import { SEND_MS } from "../outside/poseTrack";
import type { OutsideWeather } from "../outside/scene";
import type { GlassData } from "./A350Glass";
import CockpitCanvas from "./CockpitCanvas";
import type { FlightFrame } from "./a350Layout";
import { gaugesKey } from "./feed";
import type { Gauges } from "./instruments";

type Props = {
  a350: boolean;
  glass?: GlassData;
  cameraButton: { top: number; left: number; height: number };
  live: PfdLiveValue;
  gauges: Gauges;
  weather: OutsideWeather;
  framing: FlightFrame;
};

const read = (live: PfdLiveValue) => {
  const v = live.get();
  return { sample: v, pose: poseOf(v), altFt: Math.round(v.altFt), vsFpm: Math.round(v.vsFpm / 10) * 10, t: performance.now() };
};

export default function CockpitView({ a350, glass, cameraButton, live, gauges, weather, framing }: Props) {
  const [sent, setSent] = useState(() => read(live));
  useEffect(() => {
    let raf = 0;
    let lastT = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const now = performance.now();
      if (now - lastT < SEND_MS - 4) return;
      lastT = now;
      setSent(read(live));
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [live]);
  // The same object while the screens would show the same: nothing crosses.
  const [held, setHeld] = useState(gauges);
  if (gaugesKey(held) !== gaugesKey(gauges)) setHeld(gauges);
  return (
    <CockpitCanvas
      a350={a350}
      glass={glass}
      sample={a350 ? sent.sample : undefined}
      cameraButton={cameraButton}
      pose={sent.pose}
      poseT={sent.t}
      altFt={sent.altFt}
      vsFpm={sent.vsFpm}
      gauges={held}
      weather={weather}
      framing={framing}
      dom={{ scrollEnabled: false, style: StyleSheet.absoluteFill }}
    />
  );
}
