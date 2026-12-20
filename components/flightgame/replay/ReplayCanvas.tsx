"use dom";
// The landing's replay drawn (outside/three/Replay3D.ts) in a web page: the
// web's own, and in the app a web view (an Expo DOM component, as the
// windshield's). It is handed the whole recording at once and plays it by
// its own clock: from the start on each new `run`, then the last moment
// held. Over it the figures of the moment, the touchdown's as it happens,
// and how far it has got. A finger dragged over it swings the camera round
// the aircraft (14 Dec 2026, the user), kept as the film goes on and plays
// again; a double tap brings back the film's own shot.
import React, { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { DOMProps } from "expo/dom";

import type { GameAircraft } from "@/components/aircraft/choice";
import type { OutsideWeather } from "@/components/flightgame/outside/scene";
import { Replay3D } from "@/components/flightgame/outside/three/Replay3D";
import { INK, SPACING } from "@/components/flightgame/theme";
import type { ReplayFrame, ReplayTrack } from "@/sim/game/replay";

import { filmTime, recordClip, clipFormat, type Clip } from "./clip";
import { dragLook, easeLook, endOf, NO_LOOK, startOf, type Look } from "./shot";

const tool = { border: 0, background: "#09090bba", color: "white", borderRadius: 24, padding: "12px 11px", font: "600 13px system-ui" };
const MAX_DPR = 2;
const BADGE_S = 2.5; // the touchdown's figure
const LEAD_MS = 250; // the first moment held, as the picture comes up
const HINT_S = 3.5; // "Drag to look around", from each run's start, until the first drag
const DOUBLE_TAP_MS = 300; // from the first tap's lift to the second's touch
const TAP_SLOP_PX = 10;
const HINT_BELOW_PX = 56; // under the touchdown's badge
const EASE_HOME_S = 0.12; // the camera's way back to the film's shot, time constant

const num = (v: number) => `${v < 0 ? "−" : ""}${Math.abs(v)}`;

export default function ReplayCanvas({
  aircraft,
  track,
  ghost,
  result,
  canInvite,
  onInvite,
  onExport,
  weather,
  run,
  foot,
  row,
  top,
  side,
  onReady,
  onFailed,
}: {
  aircraft: GameAircraft;
  track: ReplayTrack;
  ghost: ReplayTrack | null;
  result: string;
  canInvite: boolean;
  onInvite: () => Promise<string>;
  onExport: (data: string, mime: string) => Promise<void>;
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
  const [technical, setTechnical] = useState(true);
  const [compare, setCompare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [clip, setClip] = useState<Clip | null>(null);
  const [notice, setNotice] = useState("");
  const [supported, setSupported] = useState(false);
  const recorder = useRef<ReturnType<typeof recordClip> | null>(null);
  const comparing = useRef(false);
  const redraw = useRef<() => void>(() => {});
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const badge = useRef<HTMLDivElement | null>(null);
  const bar = useRef<HTMLDivElement | null>(null);
  const height = useRef<HTMLSpanElement | null>(null);
  const speed = useRef<HTMLSpanElement | null>(null);
  const sink = useRef<HTMLSpanElement | null>(null);
  const hint = useRef<HTMLDivElement | null>(null);
  const from = useRef<number | null>(null); // when this run began, ms
  // The pilot's look round, and the finger dragging it: where it was last,
  // how far it has gone, when the last tap ended (a second one soon after
  // sends the camera home).
  const look = useRef<Look>(NO_LOOK);
  const home = useRef(false);
  const dragged = useRef(false);
  const finger = useRef<{ id: number; x: number; y: number; moved: number; second: boolean } | null>(null);
  const lastTap = useRef(-Infinity);
  const told = useRef({ onReady, onFailed });
  useEffect(() => {
    told.current = { onReady, onFailed };
  });
  useEffect(() => {
    if (!recorder.current) from.current = null;
  }, [run]);
  useEffect(() => { comparing.current = compare; }, [compare]);

  const exportFilm = async () => {
    if (busy || !canvas.current) return;
    setNotice("");
    if (clip) {
      try { await onExport(clip.base64, clip.mime); }
      catch { setNotice("Could not share the clip. Try again."); }
      return;
    }
    try {
      recorder.current = recordClip(canvas.current, result, technical, (saved) => {
        setClip(saved);
        setBusy(false);
        if (!saved) setNotice("Recording failed. Play the replay again.");
      });
      from.current = null;
      redraw.current();
      setBusy(true);
    } catch { setNotice("Video export is unavailable here."); }
  };

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let view: Replay3D | null = null;
    let raf = 0;
    const fail = () => {
      if (!gone) void told.current.onFailed();
    };
    const size = () => recorder.current ? view?.setSize(540, 960, 1)
      : view?.setSize(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, MAX_DPR));
    redraw.current = size;
    setSupported(!!clipFormat());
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
      if (hint.current) hint.current.style.opacity = !dragged.current && t < start + HINT_S ? "1" : "0";
    };
    let last: number | null = null;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!view) return;
      from.current ??= now + LEAD_MS;
      const capture = recorder.current;
      const until = capture ? Math.min(end, 3) : end;
      const t = Math.min(until, filmTime(capture ? Math.max(-4, start) : start, Math.max(0, now - from.current) / 1000));
      const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now;
      if (home.current) {
        look.current = easeLook(look.current, 1 - Math.exp(-dt / EASE_HOME_S));
        if (look.current === NO_LOOK) home.current = false;
      }
      const f = view.render(t, capture ? NO_LOOK : look.current, !capture && comparing.current);
      figures(t, f);
      if (capture) {
        capture.draw(t, f);
        if (t >= until) {
          recorder.current = null;
          capture.stop();
          size();
          from.current = now - 60000;
        }
      }
    };
    Replay3D.create(c, track, weather, { aircraft, onLost: fail, forceWebGL: /[?&]gl=webgl\b/.test(location.search) }).then((v) => {
      if (gone) return v.dispose();
      view = v;
      if (ghost) view.setGhost(ghost);
      size();
      raf = requestAnimationFrame(frame);
      void told.current.onReady();
    }, fail);
    window.addEventListener("resize", size);
    return () => {
      gone = true;
      recorder.current?.stop(true);
      recorder.current = null;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      view?.dispose();
    };
  }, [track, weather, ghost, aircraft]);

  // One finger turns the camera; a second is ignored.
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (finger.current) return;
    try {
      // Moves outside the picture still reach it (a mouse on the web).
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // A pointer the browser no longer tracks: the drag works without it.
    }
    finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, second: e.timeStamp - lastTap.current < DOUBLE_TAP_MS };
    home.current = false;
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const f = finger.current;
    if (!f || f.id !== e.pointerId) return;
    const dx = e.clientX - f.x;
    const dy = e.clientY - f.y;
    f.x = e.clientX;
    f.y = e.clientY;
    f.moved += Math.abs(dx) + Math.abs(dy);
    if (f.moved > TAP_SLOP_PX) dragged.current = true;
    look.current = dragLook(look.current, dx, dy);
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const f = finger.current;
    if (!f || f.id !== e.pointerId) return;
    finger.current = null;
    if (f.moved > TAP_SLOP_PX) {
      lastTap.current = -Infinity;
    } else if (f.second) {
      home.current = true;
      lastTap.current = -Infinity;
    } else {
      lastTap.current = e.timeStamp;
    }
  };
  const onCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (finger.current?.id === e.pointerId) finger.current = null;
  };

  const touchAt = (0 - startOf(track)) / (endOf(track) - startOf(track));
  return (
    <div
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      style={{
        position: "fixed",
        inset: 0,
        overflow: "hidden",
        background: INK.bg,
        fontFamily: "system-ui, -apple-system, sans-serif",
        color: INK.text,
        userSelect: "none",
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
        touchAction: "none",
        cursor: "grab",
      }}
    >
      <canvas ref={canvas} style={{ objectFit: busy ? "contain" : "fill", position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: foot + (row ? 90 : 150), background: "linear-gradient(to top, rgba(0,0,0,0.75), rgba(0,0,0,0))" }} />
      <div onPointerDown={e => e.stopPropagation()} style={{ position: "absolute", top, left: side, right: side, display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap", zIndex: 2 }}>
        <button style={tool} type="button" disabled={busy} onClick={() => { setTechnical(!technical); setClip(null); }}>
          {technical ? "Technical" : "Cinematic"}
        </button>
        {ghost && <button style={tool} type="button" disabled={busy} onClick={() => { setCompare(!compare); from.current = null; }}>
          {compare ? "Hide best" : "Show best"}
        </button>}
        {supported && <button style={tool} type="button" disabled={busy} onClick={exportFilm}>
          {busy ? "Recording…" : clip ? "Share clip" : "Make clip"}
        </button>}
        {canInvite && <button style={tool} type="button" disabled={busy} onClick={async () => setNotice(await onInvite())}>Invite</button>}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: top + 50, display: "flex", justifyContent: "center" }}>
        <div
          ref={badge}
          style={{ padding: "11px 18px", borderRadius: 999, background: "rgba(0,0,0,0.62)", fontSize: 17, fontWeight: 600, fontVariantNumeric: "tabular-nums", opacity: 0, transition: "opacity 180ms" }}
        />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: top + 42 + HINT_BELOW_PX, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
        <div ref={hint} style={{ display: busy || !!notice ? "none" : "block", padding: "11px 18px", borderRadius: 999, background: "rgba(0,0,0,0.62)", fontSize: 15, fontWeight: 600, opacity: 0, transition: "opacity 300ms" }}>
          Drag to look around
        </div>
      </div>
      {notice && <div role="status" style={{ position: "absolute", left: side, right: side, bottom: foot + 90, textAlign: "center" }}>{notice}</div>}
      <div style={{ position: "absolute", left: side, right: side + row, bottom: foot, maxWidth: 520, margin: row ? 0 : "0 auto" }}>
        <div style={{ display: technical ? "flex" : "none", justifyContent: "space-between", marginBottom: row ? SPACING.xs : SPACING.md }}>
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
