"use dom";
// The landing's replay drawn (outside/three/Replay3D.ts) in a web page: the
// web's own, and in the app a web view (an Expo DOM component, as the
// windshield's). It is handed the whole recording at once and plays it by
// its own clock: from the start on each new `run`, then the last moment
// held. Over it the figures of the moment, the touchdown's as it happens,
// and how far it has got.
import React, { useEffect, useRef } from "react";
import type { DOMProps } from "expo/dom";

import type { OutsideWeather } from "@/components/flightgame/outside/scene";
import { Replay3D } from "@/components/flightgame/outside/three/Replay3D";
import { INK, SPACING } from "@/components/flightgame/theme";
import type { ReplayFrame, ReplayTrack } from "@/sim/game/replay";

import { endOf, startOf } from "./shot";

const MAX_DPR = 2;
const BADGE_S = 2.5; // the touchdown's figure
const LEAD_MS = 250; // the first moment held, as the picture comes up

const num = (v: number) => `${v < 0 ? "−" : ""}${Math.abs(v)}`;

export default function ReplayCanvas({
  track,
  weather,
  run,
  foot,
  row,
  top,
  side,
  onReady,
  onFailed,
}: {
  track: ReplayTrack;
  weather: OutsideWeather;
  run: number; // a new one plays it again
  foot: number; // px kept at the foot (the buttons, over them the figures), and at the screen's other edges
  row: number; // in a short window, px kept at the row's end: the figures share the buttons' row
  top: number;
  side: number;
  onReady: () => Promise<void>;
  onFailed: () => Promise<void>;
  dom?: DOMProps;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const badge = useRef<HTMLDivElement | null>(null);
  const bar = useRef<HTMLDivElement | null>(null);
  const height = useRef<HTMLSpanElement | null>(null);
  const speed = useRef<HTMLSpanElement | null>(null);
  const sink = useRef<HTMLSpanElement | null>(null);
  const from = useRef<number | null>(null); // when this run began, ms
  const told = useRef({ onReady, onFailed });
  useEffect(() => {
    told.current = { onReady, onFailed };
  });
  useEffect(() => {
    from.current = null;
  }, [run]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let view: Replay3D | null = null;
    let raf = 0;
    const fail = () => {
      if (!gone) void told.current.onFailed();
    };
    const size = () => view?.setSize(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, MAX_DPR));
    const start = startOf(track);
    const end = endOf(track);
    const td = track.crashed ? "Crashed" : "Touchdown";
    const label = track.sinkFpm > 0 ? `${td} · ${num(-track.sinkFpm)} fpm` : td;
    const figures = (t: number, f: ReplayFrame) => {
      if (height.current) height.current.textContent = `${f.raFt}`;
      if (speed.current) speed.current.textContent = `${f.kt}`;
      if (sink.current) sink.current.textContent = num(Math.round(f.fpm / 10) * 10);
      if (bar.current) bar.current.style.transform = `scaleX(${(t - start) / (end - start)})`;
      if (badge.current) {
        badge.current.textContent = label;
        badge.current.style.opacity = t >= 0 && t < BADGE_S ? "1" : "0";
      }
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!view) return;
      from.current ??= now + LEAD_MS;
      const t = Math.min(end, start + Math.max(0, now - from.current) / 1000);
      figures(t, view.render(t));
    };
    Replay3D.create(c, track, weather, { onLost: fail, forceWebGL: /[?&]gl=webgl\b/.test(location.search) }).then((v) => {
      if (gone) return v.dispose();
      view = v;
      size();
      raf = requestAnimationFrame(frame);
      void told.current.onReady();
    }, fail);
    window.addEventListener("resize", size);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      view?.dispose();
    };
  }, [track, weather]);

  const touchAt = (0 - startOf(track)) / (endOf(track) - startOf(track));
  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", background: INK.bg, fontFamily: "system-ui, -apple-system, sans-serif", color: INK.text, userSelect: "none" }}>
      <canvas ref={canvas} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: foot + (row ? 90 : 150), background: "linear-gradient(to top, rgba(0,0,0,0.75), rgba(0,0,0,0))" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center" }}>
        <div
          ref={badge}
          style={{ padding: "11px 18px", borderRadius: 999, background: "rgba(0,0,0,0.62)", fontSize: 17, fontWeight: 600, fontVariantNumeric: "tabular-nums", opacity: 0, transition: "opacity 180ms" }}
        />
      </div>
      <div style={{ position: "absolute", left: side, right: side + row, bottom: foot, maxWidth: 520, margin: row ? 0 : "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: row ? SPACING.xs : SPACING.md }}>
          <Figure of={height} name="Height" unit="ft" />
          <Figure of={speed} name="Speed" unit="kt" />
          <Figure of={sink} name="Vertical speed" unit="fpm" />
        </div>
        <div style={{ position: "relative", height: 4, borderRadius: 2, background: "rgba(255,255,255,0.28)" }}>
          <div ref={bar} style={{ position: "absolute", inset: 0, borderRadius: 2, background: INK.text, transformOrigin: "left", transform: "scaleX(0)" }} />
          <div style={{ position: "absolute", left: `${touchAt * 100}%`, top: -4, width: 2, height: 12, marginLeft: -1, borderRadius: 1, background: INK.text }} />
        </div>
      </div>
    </div>
  );
}

function Figure({ of, name, unit }: { of: React.Ref<HTMLSpanElement>; name: string; unit: string }) {
  return (
    <div style={{ flex: 1, textAlign: "center" }}>
      <div style={{ fontSize: 13, fontWeight: 500, color: "rgba(255,255,255,0.78)" }}>{name}</div>
      <div style={{ fontSize: 24, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
        <span ref={of} />
        <span style={{ fontSize: 14, fontWeight: 600, marginLeft: 4 }}>{unit}</span>
      </div>
    </div>
  );
}
