"use dom";
// The replay where Unity does not draw it (outside/unity/UnityReplay.tsx):
// on the web, on Android and in an iPhone build whose Unity cannot.
// The renderer owns the animation clock, pointer tracking and clean video
// capture. Native controls send commands without resending the flight track.
import React, { useEffect, useRef, useState } from "react";
import { useDOMImperativeHandle, type DOMProps } from "expo/dom";

import { Replay3D } from "@/components/flightgame/outside/three/Replay3D";

import { recordClip, clipFormat } from "./clip";
import { Director } from "./director";
import { ReplayGestures } from "./gestures";
import { handleOf, type Commands, type ReplayHandle, type ReplayPictureProps } from "./picture";

export default function ReplayCanvas({ ref, livery, track, ghost, weather, result, onReady, onFailed, onProgress, onClip }: ReplayPictureProps & { dom?: DOMProps }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [gestures] = useState(() => new ReplayGestures());
  const [recording, setRecording] = useState(false);
  const controls = useRef<Commands | null>(null);

  useDOMImperativeHandle<ReplayHandle>(ref, () => handleOf(controls), []);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let view: Replay3D | null = null;
    let raf = 0;
    let capture: ReturnType<typeof recordClip> | null = null;
    const director = new Director(track, gestures, (time, playing, touched) => void onProgress(time, playing, touched));
    const fail = () => {
      if (!gone) void onFailed();
    };
    const size = () => {
      director.redraw();
      if (capture) view?.setSize(540, 960, 1);
      else view?.setSize(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, 2));
    };

    controls.current = {
      play: (restart) => director.play(performance.now(), restart),
      pause: () => director.pause(performance.now()),
      seek: (t) => director.seek(performance.now(), t),
      compare: (show) => director.compare(performance.now(), show),
      centre: () => director.centre(),
      runway: (on) => director.runway(on),
      record(technical) {
        if (capture) return;
        const now = performance.now();
        director.pause(now);
        try {
          capture = recordClip(c, result, technical, (saved) => {
            if (gone) return;
            capture = null;
            size();
            setRecording(false);
            director.endClip(performance.now());
            void onClip(saved);
          });
          director.startClip(now);
          setRecording(true);
          size();
        } catch {
          void onClip(null);
        }
      },
    };
    const frame = (now: number) => {
      if (!view || gone) return;
      raf = requestAnimationFrame(frame);
      const m = director.step(now);
      if (!m) return;
      const f = view.render(m.t, m.look, m.ghost, m.mode);
      if (capture && director.filming) {
        capture.draw(m.t, f);
        if (director.clipOver) {
          capture.stop();
          capture = null;
          size();
        }
      }
    };
    Replay3D.create(c, track, weather, { livery, onLost: fail, forceWebGL: /[?&]gl=webgl\b/.test(location.search) }).then((v) => {
      if (gone) return v.dispose();
      view = v;
      if (ghost) view.setGhost(ghost);
      size();
      raf = requestAnimationFrame(frame);
      void onReady(!!clipFormat());
    }, fail);
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || capture) return;
      try {
        // Moves outside the picture still reach it (a mouse on the web).
        c.setPointerCapture(e.pointerId);
      } catch {
        // A pointer the browser no longer tracks: the drag works without it.
      }
      gestures.down(e);
    };
    const move = (e: PointerEvent) => gestures.move(e);
    const up = (e: PointerEvent) => gestures.up(e.pointerId, e.timeStamp);
    const cancel = (e: PointerEvent) => gestures.up(e.pointerId);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!capture) gestures.wheel(e.deltaY);
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", cancel);
    c.addEventListener("lostpointercapture", cancel);
    c.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("resize", size);
    return () => {
      gone = true;
      controls.current = null;
      capture?.stop(true);
      cancelAnimationFrame(raf);
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", cancel);
      c.removeEventListener("lostpointercapture", cancel);
      c.removeEventListener("wheel", wheel);
      window.removeEventListener("resize", size);
      view?.dispose();
    };
  }, [livery, track, weather, ghost, result, onReady, onFailed, onClip, onProgress, gestures]);

  return (
    <div
      style={{ position: "fixed", inset: 0, touchAction: "none", cursor: "grab", pointerEvents: recording ? "none" : "auto" }}
    >
      <canvas ref={canvas} style={{ objectFit: recording ? "contain" : "fill", width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}
