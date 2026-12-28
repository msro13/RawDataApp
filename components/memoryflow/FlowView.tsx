// The 3D cockpit of a memory item's flow (FlowCanvas, an Expo DOM
// component), and behind it on an iPhone Unity's scenery, as the game's 3D
// cockpit has it (cockpit/CockpitView.tsx): fed with the flow's own flight.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useReducedMotion, useSharedValue } from "react-native-reanimated";

import type { GameAircraft } from "@/components/aircraft/choice";
import { SEND_MS } from "@/components/flightgame/outside/poseTrack";
import { cockpitsInUnity } from "@/components/flightgame/outside/unity/native";
import UnityCockpit, { type CockpitAim } from "@/components/flightgame/outside/unity/UnityCockpit";
import type { Flow } from "@/data/memoryFlows";

import { SEEN_FT, sceneOf, weatherOf } from "./displays";
import FlowCanvas from "./FlowCanvas";
import type { Moment } from "./useFlowSound";

type Props = {
  aircraft: GameAircraft;
  flow: Flow;
  playing: Moment & { stamp: number }; // as it was last changed
  moment: () => Moment; // now
  width: number;
  height: number;
  bar: number;
  foot: number;
  onReady: () => void;
  onFailed: () => void;
};

function liveOf(aircraft: GameAircraft, flow: Flow, m: Moment) {
  const { live } = sceneOf(aircraft, flow, m.at, m.t, (m.at + 1) * 10 + m.t);
  // From a cruise level the ground is seen from nearer.
  return live.altFt > SEEN_FT ? { ...live, altFt: SEEN_FT, eyeFt: SEEN_FT } : live;
}

export default function FlowView({ aircraft, flow, playing, moment, width, height, bar, foot, onReady, onFailed }: Props) {
  const still = useReducedMotion();
  // Unity outside until it says it cannot; then the web view's own, made anew.
  const [behind, setBehind] = useState(() => cockpitsInUnity() !== false);
  const live = useSharedValue(liveOf(aircraft, flow, playing));
  useEffect(() => {
    if (!behind) return;
    let raf = 0;
    let lastT = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - lastT < SEND_MS - 4) return;
      lastT = now;
      live.set(liveOf(aircraft, flow, moment()));
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [behind, aircraft, flow, moment, live]);

  const outside = useRef<CockpitAim>(null);
  const aim = useCallback(async (head: string) => outside.current?.aim(head), []);
  // Ready once both are drawn.
  const drawn = useRef({ deck: false, outside: !behind });
  const both = useCallback((part: "deck" | "outside") => {
    drawn.current[part] = true;
    if (drawn.current.deck && drawn.current.outside) onReady();
  }, [onReady]);
  const giveUp = useCallback(() => {
    drawn.current = { deck: false, outside: true };
    setBehind(false);
  }, []);
  // Across the web view a function answers with a promise.
  const deckReady = useCallback(async () => both("deck"), [both]);
  const outsideReady = useCallback(() => both("outside"), [both]);
  const failed = useCallback(async () => onFailed(), [onFailed]);
  const weather = useMemo(() => weatherOf(flow), [flow]);
  const dom = useMemo(() => ({ scrollEnabled: false, style: StyleSheet.absoluteFill }), []);
  return (
    <View pointerEvents="none" style={{ width, height, overflow: "hidden" }}>
      {behind && <UnityCockpit ref={outside} live={live} weather={weather} onReady={outsideReady} onFailed={giveUp} />}
      <FlowCanvas
        key={behind ? "clear" : "own"}
        aircraft={aircraft}
        flow={flow.id}
        at={playing.at}
        t={playing.t}
        playing={playing.playing}
        stamp={playing.stamp}
        bar={bar}
        foot={foot}
        still={still}
        onReady={deckReady}
        onFailed={failed}
        onAim={behind ? aim : undefined}
        dom={dom}
      />
    </View>
  );
}
