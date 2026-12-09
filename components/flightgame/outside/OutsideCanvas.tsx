"use dom";
// The windshield in the app: the view (WindshieldCanvas, in 3D) in a web
// view (an Expo DOM component), sent the aircraft's pose about 30 times a
// second with the time it was read at (OutsideView.tsx). It is drawn every
// frame of the web view from those poses played back by their own times
// (poseTrack.ts), so the view moves evenly however unevenly they arrive.
import React, { useCallback, useEffect, useRef } from "react";
import type { DOMProps } from "expo/dom";

import { PoseTrack } from "./poseTrack";
import type { OutsidePose, OutsideWeather } from "./scene";
import type { Sill } from "./sill";
import WindshieldCanvas, { type WindshieldCanvasProps } from "./WindshieldCanvas";

export default function OutsideCanvas({
  width,
  height,
  pose,
  poseT,
  weather,
  topInset,
  sill,
  onStats,
}: {
  width: number;
  height: number;
  pose: OutsidePose;
  poseT: number; // when the pose was read, ms by the app's clock
  weather: OutsideWeather;
  topInset: number;
  sill?: Sill; // the glareshield's edge: the view is clear below it
  onStats?: WindshieldCanvasProps["onStats"]; // the windshield spike's figures, once a second
  dom?: DOMProps;
}) {
  const track = useRef<PoseTrack | null>(null);
  const latest = useRef(pose);
  useEffect(() => {
    latest.current = pose;
    (track.current ??= new PoseTrack()).push(pose, poseT, performance.now());
  }, [pose, poseT]);
  const poseAt = useCallback((): OutsidePose => track.current?.at(performance.now()) ?? latest.current, []);
  return (
    <WindshieldCanvas width={width} height={height} poseAt={poseAt} weather={weather} topInset={topInset} sill={sill} onStats={onStats} />
  );
}
