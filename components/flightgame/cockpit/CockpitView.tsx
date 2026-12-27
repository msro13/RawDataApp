// The live 3D cockpit in the app (CockpitCanvas, an Expo DOM component):
// the pose, altitude and V/S read from the game's live values about 30
// times a second and sent with the time they were read at, as the
// windshield's are (outside/OutsideView.tsx); the gauges only when what
// they show changes (feed.ts). It takes the touches: one finger looks
// around, two zoom. Behind it, on an iPhone, Unity draws what is outside, in
// the windshield's own scenery (outside/unity/UnityCockpit.tsx).
import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";

import type { PfdLiveValue } from "../pfd/live";
import { poseOf } from "../outside/livePose";
import { SEND_MS } from "../outside/poseTrack";
import type { OutsideWeather } from "../outside/scene";
import { cockpitsInUnity } from "../outside/unity/native";
import UnityCockpit, { type CockpitAim } from "../outside/unity/UnityCockpit";
import type { FlightFrame } from "./a350Layout";
import CockpitCanvas from "./CockpitCanvas";
import type { Aircraft3D } from "./decks";
import { gaugesKey } from "./feed";
import type { GlassData } from "./Glass";
import type { Gauges } from "./instruments";

type Props = {
  aircraft: Aircraft3D;
  glass?: GlassData;
  cameraButton: { top: number; left: number; height: number };
  live: PfdLiveValue;
  gauges: Gauges;
  weather: OutsideWeather;
  framing: FlightFrame;
  onReady: () => void; // drawn: the loading screen over it can go
  onFailed: () => void;
};

const read = (live: PfdLiveValue) => {
  const v = live.get();
  return { sample: v, pose: poseOf(v), altFt: Math.round(v.altFt), vsFpm: Math.round(v.vsFpm / 10) * 10, t: performance.now() };
};

export default function CockpitView({ aircraft, glass, cameraButton, live, gauges, weather, framing, onReady, onFailed }: Props) {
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
  // Across the web view a function answers with a promise.
  const failed = useCallback(async () => onFailed(), [onFailed]);
  // Unity outside until it says it cannot; then the web view's own, made anew.
  const [behind, setBehind] = useState(() => cockpitsInUnity() !== false);
  const outside = useRef<CockpitAim>(null);
  const aim = useCallback(async (head: string) => outside.current?.aim(head), []);
  // Ready once both are drawn.
  const drawn = useRef({ deck: false, outside: !behind });
  const giveUp = useCallback(() => {
    drawn.current = { deck: false, outside: true };
    setBehind(false);
  }, []);
  const both = useCallback((part: "deck" | "outside") => {
    drawn.current[part] = true;
    if (drawn.current.deck && drawn.current.outside) onReady();
  }, [onReady]);
  const deckReady = useCallback(async () => both("deck"), [both]);
  const outsideReady = useCallback(() => both("outside"), [both]);
  // The same object while the screens would show the same: nothing crosses.
  const [held, setHeld] = useState(gauges);
  if (gaugesKey(held) !== gaugesKey(gauges)) setHeld(gauges);
  const canvas = (
    <CockpitCanvas
      key={behind ? "clear" : "own"}
      aircraft={aircraft}
      glass={glass}
      sample={sent.sample}
      cameraButton={cameraButton}
      pose={sent.pose}
      poseT={sent.t}
      altFt={sent.altFt}
      vsFpm={sent.vsFpm}
      gauges={held}
      weather={weather}
      framing={framing}
      onReady={deckReady}
      onFailed={failed}
      onAim={behind ? aim : undefined}
      dom={{ scrollEnabled: false, style: StyleSheet.absoluteFill }}
    />
  );
  if (!behind) return canvas;
  return (
    <>
      <UnityCockpit ref={outside} live={live} weather={weather} onReady={outsideReady} onFailed={giveUp} />
      {canvas}
    </>
  );
}
