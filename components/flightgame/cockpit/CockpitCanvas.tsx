"use dom";

import React, { useEffect, useRef, useState } from "react";
import type { DOMProps } from "expo/dom";
import { PerspectiveCamera } from "three";

import type { OutsideWeather } from "../outside/scene";
import { Windshield3D } from "../outside/three/Windshield3D";
import type { Readings } from "./instruments";
import { interior } from "./interior";
import { drag, focal, FORWARD, pinch } from "./look";

type Props = {
  readings: Readings;
  bottom: number;
  weather: OutsideWeather;
  dom?: DOMProps;
};

export default function CockpitCanvas({ readings, weather, bottom }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [hint, setHint] = useState(true);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let world: Windshield3D | undefined;
    let deck: ReturnType<typeof interior> | undefined;
    const head = new PerspectiveCamera(60, 1, 0.02, 10);
    let look = FORWARD;
    let frame = 0;
    const fail = () => {
      if (!gone) setStatus("failed");
    };
    // The flight is paused. Draw only when the view changes.
    const draw = () => {
      frame = 0;
      if (!world || !deck || !c.clientWidth || !c.clientHeight) return;
      const w = c.clientWidth, h = c.clientHeight;
      head.aspect = w / h;
      head.fov = Math.atan(h / (2 * focal(h, w, look.zoom))) * 360 / Math.PI;
      head.rotation.set(look.pitch * Math.PI / 180, -look.yaw * Math.PI / 180, 0, "YXZ");
      head.updateProjectionMatrix();
      try {
        world.renderCockpit(readings.pose, deck.cabin, head);
      } catch {
        fail();
      }
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      world?.setSize(c.clientWidth, c.clientHeight, Math.min(2, window.devicePixelRatio || 1));
      request();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    Windshield3D.create(c, { onLost: fail }).then((view) => {
      if (gone) return view.dispose();
      world = view;
      world.setWeather(weather);
      deck = interior(readings);
      setStatus("ready");
      resize();
    }).catch(fail);

    // Rebase on every pointer change, including lifting just one finger.
    const contacts = new Map<number, PointerEvent>();
    const distance = () => {
      const [a, b] = contacts.values();
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    const down = (e: PointerEvent) => {
      if (contacts.size === 2 || e.button !== 0) return;
      setHint(false);
      c.setPointerCapture(e.pointerId);
      contacts.set(e.pointerId, e);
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
      request();
    };
    const up = (e: PointerEvent) => { contacts.delete(e.pointerId); };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      setHint(false);
      look = pinch(look, 100, 100 * Math.exp(-e.deltaY * 0.002));
      request();
    };
    const centre = () => {
      look = FORWARD;
      request();
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("lostpointercapture", up);
    c.addEventListener("wheel", wheel, { passive: false });
    c.addEventListener("dblclick", centre);
    return () => {
      gone = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      c.removeEventListener("lostpointercapture", up);
      c.removeEventListener("wheel", wheel);
      c.removeEventListener("dblclick", centre);
      deck?.dispose();
      world?.dispose();
    };
  }, [readings, weather]);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#0c141c", color: "white", userSelect: "none", touchAction: "none" }}>
      <canvas ref={canvas} style={{ width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "grab" }} />
      {status === "ready" && hint && (
        <div style={{
          position: "absolute", bottom: bottom + 12, left: "50%", transform: "translateX(-50%)",
          whiteSpace: "nowrap", pointerEvents: "none", background: "rgba(0,0,0,0.6)",
          borderRadius: 16, padding: "8px 14px", font: "600 13px system-ui",
        }}>
          Drag to look around · Pinch to zoom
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
