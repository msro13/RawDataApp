// The windshield in the app: the scene drawn in a web view (OutsideCanvas,
// an Expo DOM component), sent the aircraft's pose about 30 times a second.
// (The web draws it on a canvas every frame: OutsideView.web.tsx.)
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
  headingDeg: v.headingDeg,
  pitchDeg: v.pitchDeg,
  bankDeg: v.bankDeg,
});

export default function OutsideView({ width, height, live, weather, topInset = 0 }: OutsideViewProps) {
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
        dom={{ scrollEnabled: false, style: { width, height } }}
      />
    </View>
  );
}
