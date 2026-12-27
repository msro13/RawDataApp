// The look at a control on the engine failure practice's screen
// (LookCanvas.tsx, an Expo DOM component): over the windshield, under the
// displays and the controls. It takes touches only while the control is the
// pilot flying's to move. What crosses to the web view is the same object
// while it would show the same.
import React, { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import type { OutsideWeather } from "@/components/flightgame/outside/scene";
import { P } from "@/sim/efato/flight";
import type { EfatoAircraft, Side } from "@/sim/efato/technique";

import type { LookLayout } from "./frame";
import type { Look } from "./look";
import LookCanvas, { type LeverTouch } from "./LookCanvas";
import type { LookScene } from "./scene";

type Props = {
  aircraft: EfatoAircraft;
  weather: OutsideWeather;
  look: Look | null;
  layout: LookLayout;
  scene: LookScene;
  onReady: () => void;
  onFailed: () => void;
  onDeed: () => void;
  onLever: (what: LeverTouch, side: Side, t: number) => void;
};

const DETENTS = [0, P.leverCl, P.leverMct, 1];

function useSame<T>(v: T): T {
  const [held, setHeld] = useState(v);
  if (held === v || JSON.stringify(held) === JSON.stringify(v)) return held;
  setHeld(v);
  return v;
}

function LookView({ aircraft, weather, look, layout, scene, onReady, onFailed, onDeed, onLever }: Props) {
  const still = useReducedMotion();
  const { x, y, w, h } = layout.area;
  const clip = useSame(layout.clip);
  const clear = useSame(layout.clear);
  const seen = useSame(scene);
  // Across the web view a function answers with a promise.
  const ready = useCallback(async () => onReady(), [onReady]);
  const failed = useCallback(async () => onFailed(), [onFailed]);
  const deed = useCallback(async () => onDeed(), [onDeed]);
  const lever = useCallback(async (what: LeverTouch, side: Side, t: number) => onLever(what, side, t), [onLever]);
  const dom = useMemo(() => ({ scrollEnabled: false, style: { width: w, height: h, backgroundColor: "transparent" } }), [w, h]);
  return (
    <View pointerEvents={look?.act ? "auto" : "none"} style={{ position: "absolute", left: x, top: y, width: w, height: h }}>
      <LookCanvas
        aircraft={aircraft}
        weather={weather}
        look={look}
        clip={clip}
        clear={clear}
        scene={seen}
        detents={DETENTS}
        still={still}
        onReady={ready}
        onFailed={failed}
        onDeed={deed}
        onLever={lever}
        dom={dom}
      />
    </View>
  );
}

export default React.memo(LookView);
