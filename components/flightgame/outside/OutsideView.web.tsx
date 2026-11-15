// The windshield on the web: a canvas the scene (scene.ts) is drawn on
// every animation frame, from the live values the game sets each frame
// (pfd/live.ts), so it moves as smoothly as the PFD. With a sill it lies
// over the top of the displays, clear below the glareshield's edge, and
// takes no touches (the swipe on the display under it).
import React, { useEffect, useRef } from "react";

import type { PfdLiveValue } from "@/components/flightgame/pfd/live";

import { drawScene, type OutsideWeather } from "./scene";
import type { Sill } from "./sill";

export type OutsideViewProps = {
  width: number;
  height: number;
  live: PfdLiveValue;
  weather: OutsideWeather;
  topInset?: number; // under the status bar and the game's bar
  sill?: Sill; // the glareshield's edge over the displays (sill.ts)
};

// The canvas's pixels a CSS pixel, at most: the scene is soft, and a
// phone's 3 would only cost frames.
const MAX_DPR = 1.5;
const SLOW_MS = 19; // frames this far apart, on average: drawing every other one
const HALF_RATE_MS = 4000;

export default function OutsideView({ width, height, live, weather, topInset = 0, sill }: OutsideViewProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || width <= 0 || height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    let raf = 0;
    // A device that cannot draw it every frame gets it every other frame for
    // a while (the PFD keeps its 60), then is tried at full rate again.
    let last = 0;
    let interval = 1000 / 60; // ms, smoothed
    let halfUntil = 0;
    let odd = false;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (last > 0) interval += (Math.min(t - last, 100) - interval) * 0.05;
      last = t;
      if (halfUntil < t && interval > SLOW_MS) {
        halfUntil = t + HALF_RATE_MS;
        interval = 1000 / 60;
      }
      odd = !odd;
      if (halfUntil > t && odd) return;
      const v = live.get();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene(
        ctx,
        width,
        height,
        {
          northM: v.northM,
          eastM: v.eastM,
          heightFt: v.altFt,
          eyeFt: v.eyeFt >= 0 ? v.eyeFt : undefined,
          headingDeg: v.headingDeg,
          pitchDeg: v.pitchDeg,
          bankDeg: v.bankDeg,
        },
        weather,
        topInset,
        sill
      );
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [width, height, live, weather, topInset, sill]);
  return <canvas ref={ref} style={{ width, height, display: "block", pointerEvents: "none" }} />;
}
