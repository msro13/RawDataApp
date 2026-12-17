// The windshield's canvases, in a web page: the web's own (OutsideView.web)
// and the app's web view (OutsideCanvas). The view in 3D (Windshield3D, on
// WebGPU or WebGL 2), drawn every animation frame from `poseAt`; where
// neither can be had, the 2D scene (scene.ts) instead.
//
// With a sill the 3D canvas is cut along the glareshield's edge (a CSS
// clip-path), so the displays under it show below the edge, and the edge's
// shade and line are drawn once over it, on a canvas of their own.
//
// The generic airport, not Malé's terrain (30 Nov 2026, the user: with the
// terrain, which first drew on the iPhone in build 42, the game lagged on
// older iPhones; the light airport everyone flew before it, with more 3D
// shapes). The terrain's code stays (three/terrain.ts, three/vrmm.ts) but
// nothing here loads it, so its files are not in the app either.
import React, { useEffect, useMemo, useRef, useState } from "react";

import { drawScene, drawSillEdge, noseLine, viewOutline, type OutsidePose, type OutsideWeather } from "./scene";
import { FramePacer } from "./poseTrack";
import { RainGlass } from "./RainGlass";
import type { Sill } from "./sill";
import { Windshield3D } from "./three/Windshield3D";

export type WindshieldCanvasProps = {
  width: number;
  height: number;
  poseAt: () => OutsidePose;
  weather: OutsideWeather;
  topInset: number;
  sill?: Sill;
  // Without a sill, where the view's frame ends for the nose (noseLine),
  // the canvas running on below it (OutsideView.web.tsx).
  frameBottom?: number;
};

// The 3D view's pixels a CSS pixel, at most; the 2D scene's.
const MAX_DPR_3D = 2;
const MAX_DPR_2D = 1.5;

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

// WebGL 2 even where WebGPU is had: `gl=webgl` on the web's address (to
// compare the two).
function forceWebGL(): boolean {
  return typeof location !== "undefined" && /[?&]gl=webgl\b/.test(location.search);
}

const full = { position: "absolute", left: 0, top: 0, display: "block", pointerEvents: "none" } as const;

export default function WindshieldCanvas({ width, height, poseAt, weather, topInset, sill, frameBottom }: WindshieldCanvasProps) {
  const glRef = useRef<HTMLCanvasElement | null>(null);
  const edgeRef = useRef<HTMLCanvasElement | null>(null);
  const flatRef = useRef<HTMLCanvasElement | null>(null);
  const rainRef = useRef<HTMLCanvasElement | null>(null);
  const [flat, setFlat] = useState(noWebGL2); // the 2D scene
  const engine = useRef<Windshield3D | null>(null);
  const latest = useRef({ width, height, poseAt, weather, topInset, sill, frameBottom });
  useEffect(() => {
    latest.current = { width, height, poseAt, weather, topInset, sill, frameBottom };
  });

  // The 3D view, once it is ready. Where it fails all the same (no GPU
  // device, out of memory, a shader refused, the device lost later): the
  // 2D scene.
  useEffect(() => {
    const canvas = glRef.current;
    if (flat || !canvas) return;
    let gone = false;
    let view: Windshield3D | null = null;
    const toFlat = () => {
      if (!gone) setFlat(true);
    };
    Windshield3D.create(canvas, { forceWebGL: forceWebGL(), onLost: toFlat }).then((v) => {
      if (gone) return v.dispose();
      view = v;
      engine.current = v;
      const p = latest.current;
      if (p.width > 0 && p.height > 0) v.setSize(p.width, p.height, Math.min(window.devicePixelRatio || 1, MAX_DPR_3D));
      v.setWeather(p.weather);
    }, toFlat);
    return () => {
      gone = true;
      view?.dispose();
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

  // Every frame. A device whose frames come late and unevenly gets it every
  // other frame for a while (the PFD keeps its 60), then is tried at full
  // rate again (FramePacer).
  useEffect(() => {
    let raf = 0;
    const pacer = new FramePacer();
    let glass: RainGlass | undefined;
    const ctx2d = flat ? flatRef.current?.getContext("2d") : null;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (!pacer.draw(t)) return;
      const p = latest.current;
      if (p.width <= 0 || p.height <= 0) return;
      const pose = p.poseAt();
      const nose = noseLine(p.width, p.topInset, p.sill ? p.sill.y : (p.frameBottom ?? p.height));
      if (engine.current) engine.current.render(pose, nose);
      else if (ctx2d && flatRef.current) {
        const c = flatRef.current;
        const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR_2D);
        const cw = Math.round(p.width * dpr);
        const ch = Math.round(p.height * dpr);
        if (c.width !== cw) c.width = cw;
        if (c.height !== ch) c.height = ch;
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawScene(ctx2d, p.width, p.height, pose, p.weather, nose, p.sill);
      }
      const rain = p.weather.rain;
      const pane = rainRef.current;
      if (rain && rain !== "off" && pane) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const ctx = pane.getContext("2d");
        if (!ctx) return;
        const cw = Math.round(p.width * dpr), ch = Math.round(p.height * dpr);
        if (pane.width !== cw) pane.width = cw;
        if (pane.height !== ch) pane.height = ch;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        glass ??= new RainGlass();
        glass.draw(ctx, p.width, p.height, p.sill?.y ?? p.frameBottom ?? p.height, pose, p.weather, rain, pose.simSeconds ?? t / 1000);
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
        <canvas ref={glRef} style={{ ...full, width, height, clipPath: clip, WebkitClipPath: clip }} />
      )}
      {weather.rain && weather.rain !== "off" && <canvas ref={rainRef} style={{ ...full, width, height, clipPath: clip, WebkitClipPath: clip }} />}
      {!flat && sill && <canvas ref={edgeRef} style={{ ...full, width, height }} />}
    </div>
  );
}
