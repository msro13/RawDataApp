// The windshield on the web: the view (WindshieldCanvas: in 3D, or the 2D
// scene where WebGL 2 cannot be had) drawn every animation frame from the
// live values the game sets each frame (pfd/live.ts), so it moves as
// smoothly as the PFD. With a sill it lies over the top of the displays,
// clear below the glareshield's edge, and takes no touches (the swipe on
// the display under it).
import React, { useCallback } from "react";

import type { PfdLiveValue } from "@/components/flightgame/pfd/live";
import { poseOf } from "./livePose";
import type { OutsidePose, OutsideWeather } from "./scene";
import type { Sill } from "./sill";
import WindshieldCanvas from "./WindshieldCanvas";

export type OutsideViewProps = {
  width: number;
  height: number;
  live: PfdLiveValue;
  weather: OutsideWeather;
  topInset?: number; // under the status bar and the game's bar
  sill?: Sill; // the glareshield's edge over the displays (sill.ts)
  // Without a sill, where the view's frame ends for placing the nose
  // (noseLine), when the canvas runs on below it: in a phone's portrait it
  // lies behind the displays, seen round them (13 Dec 2026, the user).
  frameBottom?: number;
  game?: boolean; // the game's windshield: Unity's in a build with it (unity/; Setup's preview stays the web view's)
};

export default function OutsideView({ width, height, live, weather, topInset = 0, sill, frameBottom }: OutsideViewProps) {
  const poseAt = useCallback((): OutsidePose => poseOf(live.get()), [live]);
  return <WindshieldCanvas width={width} height={height} poseAt={poseAt} weather={weather} topInset={topInset} sill={sill} frameBottom={frameBottom} />;
}
