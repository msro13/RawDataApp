// The windshield's canvases, in a web page: the web's own (OutsideView.web)
// and the app's web view (OutsideCanvas). The view in 3D (Windshield3D),
// drawn every animation frame from `poseAt`; where WebGL 2 cannot be had,
// the 2D scene (scene.ts) instead.
//
// With a sill the 3D canvas is cut along the glareshield's edge (a CSS
// clip-path), so the displays under it show below the edge, and the edge's
// shade and line are drawn once over it, on a canvas of their own.
import React, { useEffect, useMemo, useRef, useState } from "react";

import { drawScene, drawSillEdge, viewOutline, type OutsidePose, type OutsideWeather } from "./scene";
import type { Sill } from "./sill";
import { Windshield3D } from "./three/Windshield3D";

export type WindshieldCanvasProps = {
  width: number;
  height: number;
  poseAt: () => OutsidePose;
  weather: OutsideWeather;
  topInset: number;
  sill?: Sill;
};

// The 3D view's pixels a CSS pixel, at most; the 2D scene's.
const MAX_DPR_3D = 2;
const MAX_DPR_2D = 1.5;
const SLOW_MS = 19; // frames this far apart, on average: drawing every other one
const HALF_RATE_MS = 4000;

function noWebGL2(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext(); // only a test
    return !gl;
  } catch {
    return true;
  }
}

const full = { position: "absolute", left: 0, top: 0, display: "block", pointerEvents: "none" } as const;

export default function WindshieldCanvas({ width, height, poseAt, weather, topInset, sill }: WindshieldCanvasProps) {
  const glRef = useRef<HTMLCanvasElement | null>(null);
  const edgeRef = useRef<HTMLCanvasElement | null>(null);
  const flatRef = useRef<HTMLCanvasElement | null>(null);
  const [flat, setFlat] = useState(noWebGL2); // the 2D scene
  const engine = useRef<Windshield3D | null>(null);
  const latest = useRef({ width, height, poseAt, weather, topInset, sill });
  useEffect(() => {
    latest.current = { width, height, poseAt, weather, topInset, sill };
  });

  // The 3D view, once.
  useEffect(() => {
    if (flat || !glRef.current) return;
    try {
      engine.current = new Windshield3D(glRef.current);
    } catch {
      // It failed all the same (out of memory, a shader refused): 2D.
      const id = requestAnimationFrame(() => setFlat(true));
      return () => cancelAnimationFrame(id);
    }
    return () => {
      engine.current?.dispose();
      engine.current = null;
    };
  }, [flat]);

  useEffect(() => {
    const e = engine.current;
    if (!e || width <= 0 || height <= 0) return;
    e.setSize(width, height, Math.min(window.devicePixelRatio || 1, MAX_DPR_3D));
  }, [flat, width, height]);
  useEffect(() => engine.current?.setWeather(weather), [flat, weather]);

  // The glareshield's edge over the 3D view.
  useEffect(() => {
    const c = edgeRef.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || !sill || width <= 0 || height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    drawSillEdge(ctx, width, sill);
  }, [flat, sill, width, height]);

  // Every frame. A device that cannot keep up gets it every other frame for
  // a while (the PFD keeps its 60), then is tried at full rate again.
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let interval = 1000 / 60; // ms, smoothed
    let halfUntil = 0;
    let odd = false;
    const ctx2d = flat ? flatRef.current?.getContext("2d") : null;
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
      const p = latest.current;
      if (p.width <= 0 || p.height <= 0) return;
      const pose = p.poseAt();
      if (engine.current) engine.current.render(pose, p.topInset);
      else if (ctx2d && flatRef.current) {
        const c = flatRef.current;
        const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR_2D);
        const cw = Math.round(p.width * dpr);
        const ch = Math.round(p.height * dpr);
        if (c.width !== cw) c.width = cw;
        if (c.height !== ch) c.height = ch;
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawScene(ctx2d, p.width, p.height, pose, p.weather, p.topInset, p.sill);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [flat]);

  const clip = useMemo(
    () => (sill ? `polygon(${viewOutline(width, sill).map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(", ")})` : undefined),
    [sill, width]
  );
  return (
    <div style={{ position: "relative", width, height, pointerEvents: "none", overflow: "hidden" }}>
      {flat ? (
        <canvas ref={flatRef} style={{ ...full, width, height }} />
      ) : (
        <>
          <canvas ref={glRef} style={{ ...full, width, height, clipPath: clip, WebkitClipPath: clip }} />
          {sill && <canvas ref={edgeRef} style={{ ...full, width, height }} />}
        </>
      )}
    </div>
  );
}
