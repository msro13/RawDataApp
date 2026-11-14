"use dom";
// The windshield in the app: the web's canvas in a web view (an Expo DOM
// component), drawn each time the aircraft's pose arrives (OutsideView.tsx
// sends it about 30 times a second).
import React, { useEffect, useRef } from "react";
import type { DOMProps } from "expo/dom";

import { drawScene, type OutsidePose, type OutsideWeather } from "./scene";
import type { Sill } from "./sill";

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
  sill?: Sill; // the glareshield's edge: the canvas is clear below it
  dom?: DOMProps;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || width <= 0 || height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * dpr)) canvas.width = Math.round(width * dpr);
    if (canvas.height !== Math.round(height * dpr)) canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScene(ctx, width, height, pose, weather, topInset, sill);
  }, [width, height, pose, weather, topInset, sill]);
  return <canvas ref={ref} style={{ width, height, display: "block", margin: 0 }} />;
}
