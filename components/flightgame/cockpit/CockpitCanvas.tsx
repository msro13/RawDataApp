"use dom";
// The live 3D cockpit, from the captain's seat (18 Dec 2026, the user: "point
// at whatever part of the cockpit he wants", one finger to look, two to
// zoom). The flight goes on: the pose comes about 30 times a second with
// the time it was read at and is played back by those times (poseTrack.ts),
// the screens are repainted from the latest readings a few times a second.
// One finger drags the view, two pinch the lens, a double tap looks ahead
// again (look.ts); a mouse's wheel zooms on the web.
import React, { useEffect, useRef, useState } from "react";
import type { DOMProps } from "expo/dom";
import { PerspectiveCamera } from "three";

import { PoseTrack } from "../outside/poseTrack";
import type { OutsidePose, OutsideWeather } from "../outside/scene";
import { Windshield3D } from "../outside/three/Windshield3D";
import type { Gauges, Readings } from "./instruments";
import { interior } from "./interior";
import { blend, drag, focal, FORWARD, isDoubleTap, isTap, pinch, RECENTRE_MS, type Tap } from "./look";

type Props = {
  pose: OutsidePose;
  poseT: number; // when the pose was read, ms by the app's clock
  altFt: number;
  vsFpm: number;
  gauges: Gauges;
  weather: OutsideWeather;
  bottom: number; // room kept at the foot for the controls, px
  dom?: DOMProps;
};

const PAINT_MS = 66; // the screens' repaints: about 15 a second

export default function CockpitCanvas({ pose, poseT, altFt, vsFpm, gauges, weather, bottom }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [hint, setHint] = useState(true);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const track = useRef<PoseTrack | null>(null);
  const latest = useRef<Readings>({ pose, altFt, vsFpm, ...gauges });
  const sky = useRef<Windshield3D | undefined>(undefined);

  useEffect(() => {
    (track.current ??= new PoseTrack()).push(pose, poseT, performance.now());
    latest.current = { ...latest.current, pose, altFt, vsFpm };
  }, [pose, poseT, altFt, vsFpm]);
  useEffect(() => {
    latest.current = { ...latest.current, ...gauges };
  }, [gauges]);
  useEffect(() => {
    sky.current?.setWeather(weather);
  }, [weather]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let world: Windshield3D | undefined;
    let deck: ReturnType<typeof interior> | undefined;
    const head = new PerspectiveCamera(60, 1, 0.02, 10);
    let look = FORWARD;
    let easing: { from: typeof look; t0: number } | null = null;
    let painted = 0;
    let frame = 0;
    const fail = () => {
      if (!gone) setStatus("failed");
    };
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (!world || !deck || !c.clientWidth || !c.clientHeight) return;
      if (easing) {
        const k = (now - easing.t0) / RECENTRE_MS;
        look = blend(easing.from, FORWARD, k);
        if (k >= 1) easing = null;
      }
      const at = track.current?.at(now) ?? latest.current.pose;
      if (now - painted >= PAINT_MS) {
        painted = now;
        deck.show({ ...latest.current, pose: at });
      }
      const w = c.clientWidth, h = c.clientHeight;
      head.aspect = w / h;
      head.fov = Math.atan(h / (2 * focal(h, w, look.zoom))) * 360 / Math.PI;
      head.rotation.set(look.pitch * Math.PI / 180, -look.yaw * Math.PI / 180, 0, "YXZ");
      head.updateProjectionMatrix();
      try {
        world.renderCockpit(at, deck.cabin, head);
      } catch {
        fail();
      }
    };
    const resize = () => {
      world?.setSize(c.clientWidth, c.clientHeight, Math.min(2, window.devicePixelRatio || 1));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    Windshield3D.create(c, { onLost: fail }).then((view) => {
      if (gone) return view.dispose();
      world = view;
      sky.current = view;
      world.setWeather(weather);
      deck = interior(latest.current);
      setStatus("ready");
      resize();
      frame = requestAnimationFrame(draw);
    }).catch(fail);

    // Rebase on every pointer change, including lifting just one finger.
    const contacts = new Map<number, PointerEvent>();
    let lastTap: Tap | null = null;
    let press: Tap | null = null;
    const distance = () => {
      const [a, b] = contacts.values();
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    const down = (e: PointerEvent) => {
      if (contacts.size === 2 || e.button !== 0) return;
      setHint(false);
      easing = null;
      c.setPointerCapture(e.pointerId);
      contacts.set(e.pointerId, e);
      press = contacts.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
    };
    const move = (e: PointerEvent) => {
      const prev = contacts.get(e.pointerId);
      if (!prev) return;
      if (contacts.size === 2) {
        const before = distance();
        contacts.set(e.pointerId, e);
        look = pinch(look, before, distance());
      } else {
        contacts.set(e.pointerId, e);
        look = drag(look, e.clientX - prev.clientX, e.clientY - prev.clientY, focal(c.clientHeight, c.clientWidth, look.zoom));
      }
    };
    const up = (e: PointerEvent) => {
      if (!contacts.delete(e.pointerId)) return;
      if (contacts.size || !press) return;
      const tap = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (isDoubleTap(press, tap, lastTap)) {
        lastTap = null;
        easing = { from: look, t0: performance.now() };
      } else {
        lastTap = isTap(press, tap) ? tap : null;
      }
      press = null;
    };
    const cancel = (e: PointerEvent) => {
      contacts.delete(e.pointerId);
      press = null;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      setHint(false);
      look = pinch(look, 100, 100 * Math.exp(-e.deltaY * 0.002));
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", cancel);
    c.addEventListener("lostpointercapture", cancel);
    c.addEventListener("wheel", wheel, { passive: false });
    return () => {
      gone = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", cancel);
      c.removeEventListener("lostpointercapture", cancel);
      c.removeEventListener("wheel", wheel);
      sky.current = undefined;
      deck?.dispose();
      world?.dispose();
    };
    // Made once: the readings and the weather reach it through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#0c141c", color: "white", userSelect: "none", touchAction: "none" }}>
      <canvas ref={canvas} style={{ width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "grab" }} />
      {status === "ready" && hint && (
        <div style={{
          position: "absolute", bottom: bottom + 12, left: "50%", transform: "translateX(-50%)",
          whiteSpace: "nowrap", pointerEvents: "none", background: "rgba(0,0,0,0.6)",
          borderRadius: 16, padding: "8px 14px", font: "600 13px system-ui",
        }}>
          Drag to look around · Pinch to zoom · Double-tap to look ahead
        </div>
      )}
      {status !== "ready" && (
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", font: "16px system-ui" }}>
          {status === "loading" ? "Loading cockpit…" : "3D view unavailable on this device."}
        </div>
      )}
    </div>
  );
}
