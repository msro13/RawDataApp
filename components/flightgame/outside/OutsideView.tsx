// The windshield in the app: the scene drawn in a web view (OutsideCanvas,
// an Expo DOM component), sent the aircraft's pose about 30 times a second.
// (The web draws it on a canvas every frame: OutsideView.web.tsx.) The pose
// is read on the game's own frames and sent with the time it was read at,
// so the web view can play it back evenly (poseTrack.ts); a pose that
// stands still (Setup's preview, the countdown) is sent once more, then
// not again. With a sill it lies over the top of the displays: the web
// view is clear where the canvas is (a DOM component's is, unless given a
// background) and takes no touches. Expo's own web view, as before build 42
// (30 Nov 2026: with the generic airport the view loads no files, so the
// file access react-native-webview gave Malé's terrain is not needed).
import React, { useEffect, useState } from "react";
import { View } from "react-native";

import { poseOf, samePose } from "./livePose";
import OutsideCanvas from "./OutsideCanvas";
import { SEND_MS } from "./poseTrack";
import type { OutsideViewProps } from "./OutsideView.web";
import { unity } from "./unity/native";
import { reportViewStats, useSpike } from "./unity/spike";
import UnityWindshield from "./unity/UnityWindshield";

// The windshield spike: the Three.js view's figures, once a second, and
// whether Unity had been started by then (it stays in memory, paused, once
// it has: build 54's Three.js figures, 30 fps, came after it had, build
// 55's, 60, before).
const threeStats = (s: { fps: number; worstMs: number; detail: string }) =>
  reportViewStats("threejs", { ...s, detail: `${s.detail} · Unity ${unity?.isInitialized() ? "started, paused" : "not started"}` });

// The game's windshield in a build with Unity (the spike, unity/): the view
// the readout's switch chose (SpikeHud), Unity's or the web view's.
export default function OutsideView(props: OutsideViewProps) {
  const { mode } = useSpike();
  if (props.spike && unity && mode !== "threejs") {
    const { width, height, live, weather, topInset = 0, sill } = props;
    return <UnityWindshield width={width} height={height} live={live} weather={weather} topInset={topInset} sill={sill} scene={mode} />;
  }
  return <WebOutsideView {...props} />;
}

function WebOutsideView({ width, height, live, weather, topInset = 0, sill, spike }: OutsideViewProps) {
  const [sent, setSent] = useState(() => ({ pose: poseOf(live.get()), t: performance.now() }));
  useEffect(() => {
    let raf = 0;
    let last = poseOf(live.get());
    let lastT = 0;
    let moved = true; // the first is sent, and one more after the last change
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const now = performance.now();
      // Every other frame at 60 a second, every fourth at 120.
      if (now - lastT < SEND_MS - 4) return;
      const pose = poseOf(live.get());
      const still = samePose(pose, last);
      if (still && !moved) return;
      moved = !still;
      last = pose;
      lastT = now;
      setSent({ pose, t: now });
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [live]);
  return (
    <View pointerEvents="none" style={{ width, height }}>
      <OutsideCanvas
        width={width}
        height={height}
        pose={sent.pose}
        poseT={sent.t}
        weather={weather}
        topInset={topInset}
        sill={sill}
        onStats={spike && unity ? threeStats : undefined}
        dom={{ scrollEnabled: false, style: { width, height, backgroundColor: "transparent" } }}
      />
    </View>
  );
}
