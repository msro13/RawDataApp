"use dom";
// The renderer owns the animation clock, pointer tracking and clean video
// capture. Native controls send commands without resending the flight track.
import React, { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useDOMImperativeHandle, type DOMProps } from "expo/dom";

import type { GameAircraft } from "@/components/aircraft/choice";
import type { OutsideWeather } from "@/components/flightgame/outside/scene";
import { Replay3D } from "@/components/flightgame/outside/three/Replay3D";
import type { ReplayTrack } from "@/sim/game/replay";

import { recordClip, clipFormat, type Clip } from "./clip";
import { Playback } from "./playback";
import { dragLook, easeLook, endOf, NO_LOOK, startOf, type Look } from "./shot";

const DOUBLE_TAP_MS = 300;
const TAP_SLOP_PX = 10;
const EASE_HOME_S = 0.12;

type Commands = {
  play(restart: boolean): void;
  pause(): void;
  seek(t: number): void;
  compare(show: boolean): void;
  centre(): void;
  record(technical: boolean): void;
};

// Expo can send arbitrary JSON arguments. Validate them at the bridge.
export type ReplayHandle = { [K in keyof Commands]: (...args: unknown[]) => void };

type Props = {
  ref: React.Ref<ReplayHandle>;
  aircraft: GameAircraft; // the exterior drawn (Home's choice); every one flies the A320's recording
  track: ReplayTrack;
  ghost: ReplayTrack | null;
  weather: OutsideWeather;
  result: string;
  onReady: (supported: boolean) => Promise<void>;
  onFailed: () => Promise<void>;
  onProgress: (time: number, playing: boolean, dragged: boolean) => Promise<void>;
  onClip: (clip: Clip | null) => Promise<void>;
  dom?: DOMProps;
};

export default function ReplayCanvas({ ref, aircraft, track, ghost, weather, result, onReady, onFailed, onProgress, onClip }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const look = useRef<Look>(NO_LOOK);
  const home = useRef(false);
  const dragged = useRef(false);
  const finger = useRef<{ id: number; x: number; y: number; moved: number; second: boolean } | null>(null);
  const lastTap = useRef(-Infinity);
  const [recording, setRecording] = useState(false);
  const controls = useRef<Commands | null>(null);

  useDOMImperativeHandle<ReplayHandle>(ref, () => ({
    play: (restart) => controls.current?.play(restart === true),
    pause: () => controls.current?.pause(),
    seek: (t) => { if (typeof t === "number" && Number.isFinite(t)) controls.current?.seek(t); },
    compare: (show) => controls.current?.compare(show === true),
    centre: () => controls.current?.centre(),
    record: (technical) => controls.current?.record(technical === true),
  }), []);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let view: Replay3D | null = null;
    let raf = 0;
    let compare = false;
    let capture: ReturnType<typeof recordClip> | null = null;
    const player = new Playback(startOf(track), endOf(track));
    const film = new Playback(Math.max(-4, player.start), Math.min(3, player.end));
    const fail = () => {
      if (!gone) void onFailed();
    };
    let drawnTime = NaN;
    let drawnLook = NO_LOOK;
    const size = () => {
      drawnTime = NaN;
      if (capture) view?.setSize(540, 960, 1);
      else view?.setSize(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, 2));
    };
    let sent = -Infinity;
    const report = () => {
      const current = capture ? film : player;
      sent = performance.now();
      void onProgress(current.time, current.playing, dragged.current);
    };

    controls.current = {
      play(restart) { player.play(performance.now(), restart); report(); },
      pause() { player.seek(player.time); report(); },
      seek(t) { player.seek(t); report(); },
      compare(show) { compare = show; player.play(performance.now(), true); report(); },
      centre() { home.current = true; },
      record(technical) {
        if (capture) return;
        player.seek(player.time);
        try {
          capture = recordClip(c, result, technical, (saved) => {
            if (gone) return;
            capture = null;
            size();
            setRecording(false);
            report();
            void onClip(saved);
          });
          film.play(performance.now(), true);
          setRecording(true);
          size();
        } catch {
          report();
          void onClip(null);
        }
      },
    };
    let last = 0;
    const frame = (now: number) => {
      if (!view || gone) return;
      raf = requestAnimationFrame(frame);
      const current = capture ? film : player;
      const playing = current.playing;
      const t = current.at(now);
      if (home.current) {
        const dt = Math.min(0.1, (now - last) / 1000);
        look.current = easeLook(look.current, 1 - Math.exp(-dt / EASE_HOME_S));
        if (look.current === NO_LOOK) home.current = false;
      }
      last = now;
      // A paused or finished replay only needs another draw after a
      // seek, camera move or resize.
      if (!playing && !capture && drawnTime === t && drawnLook === look.current) return;
      drawnTime = t;
      drawnLook = look.current;
      const f = view.render(t, capture ? NO_LOOK : look.current, !capture && compare);
      // Avoid a bridge round trip on every rendered frame.
      if (playing && (!current.playing || now - sent >= 80)) report();
      if (capture) {
        capture.draw(t, f);
        if (!film.playing) {
          capture.stop();
          capture = null;
          size();
        }
      }
    };
    Replay3D.create(c, track, weather, { aircraft, onLost: fail, forceWebGL: /[?&]gl=webgl\b/.test(location.search) }).then((v) => {
      if (gone) return v.dispose();
      view = v;
      if (ghost) view.setGhost(ghost);
      size();
      raf = requestAnimationFrame(frame);
      void onReady(!!clipFormat());
    }, fail);
    window.addEventListener("resize", size);
    return () => {
      gone = true;
      controls.current = null;
      capture?.stop(true);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      view?.dispose();
    };
  }, [aircraft, track, weather, ghost, result, onReady, onFailed, onClip, onProgress]);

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
    if (f.moved > TAP_SLOP_PX && !dragged.current) {
      dragged.current = true;
    }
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

  return (
    <div
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      style={{ position: "fixed", inset: 0, touchAction: "none", cursor: "grab", pointerEvents: recording ? "none" : "auto" }}
    >
      <canvas ref={canvas} style={{ objectFit: recording ? "contain" : "fill", width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}
