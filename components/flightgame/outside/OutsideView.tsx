// The windshield in the app: the scene drawn in a web view (OutsideCanvas,
// an Expo DOM component), sent the aircraft's pose about 30 times a second.
// (The web draws it on a canvas every frame: OutsideView.web.tsx.) With a
// sill it lies over the top of the displays: the web view is clear where
// the canvas is (a DOM component's is, unless given a background) and
// takes no touches.
import React, { useEffect, useState } from "react";
import { View } from "react-native";

import type { PfdLive } from "@/components/flightgame/pfd/live";

import OutsideCanvas from "./OutsideCanvas";
import type { OutsidePose } from "./scene";
import type { OutsideViewProps } from "./OutsideView.web";

const SEND_MS = 33;

const poseOf = (v: PfdLive): OutsidePose => ({
  northM: v.northM,
  eastM: v.eastM,
  heightFt: v.altFt,
  eyeFt: v.eyeFt >= 0 ? v.eyeFt : undefined,
  headingDeg: v.headingDeg,
  pitchDeg: v.pitchDeg,
  bankDeg: v.bankDeg,
});

export default function OutsideView({ width, height, live, weather, topInset = 0, sill }: OutsideViewProps) {
  const [pose, setPose] = useState(() => poseOf(live.get()));
  useEffect(() => {
    const id = setInterval(() => setPose(poseOf(live.get())), SEND_MS);
    return () => clearInterval(id);
  }, [live]);
  return (
    <View pointerEvents="none" style={{ width, height }}>
      <OutsideCanvas
        width={width}
        height={height}
        pose={pose}
        weather={weather}
        topInset={topInset}
        sill={sill}
        dom={{ scrollEnabled: false, style: { width, height, backgroundColor: "transparent" } }}
      />
    </View>
  );
}
