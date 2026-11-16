"use dom";
// The windshield in the app: the view (WindshieldCanvas, in 3D) in a web
// view (an Expo DOM component), sent the aircraft's pose about 30 times a
// second (OutsideView.tsx). It is drawn every frame of the web view, the
// pose carried on from the last two that came by their rates of change (no
// further than a frame and a half ahead), so the view moves smoothly
// between them.
import React, { useCallback, useEffect, useRef } from "react";
import type { DOMProps } from "expo/dom";

import type { OutsidePose, OutsideWeather } from "./scene";
import type { Sill } from "./sill";
import WindshieldCanvas from "./WindshieldCanvas";

const AHEAD_MAX_MS = 50;

const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

export default function OutsideCanvas({
  width,
  height,
  pose,
  weather,
  topInset,
  sill,
}: {
  width: number;
  height: number;
  pose: OutsidePose;
  weather: OutsideWeather;
  topInset: number;
  sill?: Sill; // the glareshield's edge: the view is clear below it
  dom?: DOMProps;
}) {
  const track = useRef<{ prev: OutsidePose | null; prevT: number; last: OutsidePose; lastT: number }>({
    prev: null,
    prevT: 0,
    last: pose,
    lastT: 0,
  });
  useEffect(() => {
    const tr = track.current;
    const now = performance.now();
    tr.prev = tr.last;
    tr.prevT = tr.lastT;
    tr.last = pose;
    tr.lastT = now;
  }, [pose]);
  const poseAt = useCallback((): OutsidePose => {
    const { prev, prevT, last, lastT } = track.current;
    const span = lastT - prevT;
    // A jump (a reset, or the first pose) is not carried on.
    if (!prev || span <= 0 || span > 200 || Math.hypot(last.northM - prev.northM, last.eastM - prev.eastM) > 50) return last;
    const k = Math.min(performance.now() - lastT, AHEAD_MAX_MS) / span;
    const on = (a: number, b: number) => b + (b - a) * k;
    return {
      northM: on(prev.northM, last.northM),
      eastM: on(prev.eastM, last.eastM),
      heightFt: on(prev.heightFt, last.heightFt),
      eyeFt: last.eyeFt !== undefined && prev.eyeFt !== undefined ? on(prev.eyeFt, last.eyeFt) : last.eyeFt,
      headingDeg: last.headingDeg + wrap180(last.headingDeg - prev.headingDeg) * k,
      pitchDeg: on(prev.pitchDeg, last.pitchDeg),
      bankDeg: on(prev.bankDeg, last.bankDeg),
    };
  }, []);
  return <WindshieldCanvas width={width} height={height} poseAt={poseAt} weather={weather} topInset={topInset} sill={sill} />;
}
