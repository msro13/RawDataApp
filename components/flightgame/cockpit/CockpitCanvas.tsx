"use dom";
// The live 3D cockpit, from the selected seat (18 Dec 2026, the user: "point
// at whatever part of the cockpit he wants", one finger to look, two to
// zoom). The flight goes on: the pose comes about 30 times a second with
// the time it was read at and is played back by those times (poseTrack.ts),
// the screens are repainted from the latest readings a few times a second.
// One finger drags the view, two pinch the lens, a double tap looks ahead
// again (look.ts); a mouse's wheel zooms on the web.
import React, { useEffect, useRef, useState } from "react";
import type { DOMProps } from "expo/dom";
import { PerspectiveCamera } from "three";

import { A350Glass, type GlassData } from "./A350Glass";
import { flightGlass, glassTransform, projectGlass } from "./glassProjection";
import type { PfdLive } from "../pfd/liveData";
import { type FlightFrame, stationFocal, stationLook, stations, views, type Station } from "./a350Layout";
import { PoseTrack } from "../outside/poseTrack";
import type { OutsidePose, OutsideWeather } from "../outside/scene";
import { Windshield3D } from "../outside/three/Windshield3D";
import type { Gauges, Readings } from "./instruments";
import { interior } from "./interior";
import { blend, drag, focal, FORWARD, isDoubleTap, isTap, pinch, RECENTRE_MS, type Tap } from "./look";

type Props = {
  a350: boolean;
  glass?: GlassData;
  sample?: PfdLive;
  cameraButton: { top: number; left: number; height: number };
  pose: OutsidePose;
  poseT: number; // when the pose was read, ms by the app's clock
  altFt: number;
  vsFpm: number;
  gauges: Gauges;
  weather: OutsideWeather;
  framing: FlightFrame;
  dom?: DOMProps;
};

const PAINT_MS = 66; // the screens' repaints: about 15 a second

export default function CockpitCanvas({ a350, glass, sample, cameraButton, pose, poseT, altFt, vsFpm, gauges, weather, framing }: Props) {
  const faces = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [station, setStation] = useState<Station>("Flight");
  const select = useRef<(v: Station) => void>(undefined);
  const bounds = useRef(framing);
  useEffect(() => { bounds.current = framing; }, [framing]);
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
    let layout = bounds.current;
    let glassPlane = flightGlass(layout);
    let forward = a350 ? stationLook("Flight", layout) : FORWARD;
    let look = forward;
    let view: Station = "Flight";
    const lens = () => a350
      ? stationFocal(view, c.clientWidth, c.clientHeight, look.zoom, layout)
      : focal(c.clientHeight, c.clientWidth, look.zoom);
    if (a350) head.position.set(...stations.Flight.eye);
    let easing: { from: typeof look; t0: number } | null = null;
    select.current = (next) => {
      view = next;
      setStation(next);
      const [x, y, z] = stations[next].eye;
      head.position.set(x, y, z);
      look = stationLook(next, layout);
      easing = null;
    };
    let painted = 0;
    let frame = 0;
    const fail = () => {
      if (gone) return;
      cancelAnimationFrame(frame);
      setStatus("failed");
    };
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (!world || !deck || !c.clientWidth || !c.clientHeight) return;
      if (easing) {
        const k = (now - easing.t0) / RECENTRE_MS;
        look = blend(easing.from, forward, k);
        if (k >= 1) easing = null;
      }
      const at = track.current?.at(now) ?? latest.current.pose;
      if (now - painted >= PAINT_MS) {
        painted = now;
        deck.show({ ...latest.current, pose: at });
      }
      const w = c.clientWidth, h = c.clientHeight;
      const flight = a350 && view === "Flight";
      if (layout !== bounds.current) {
        layout = bounds.current;
        glassPlane = flightGlass(layout);
        const next = stationLook("Flight", layout);
        if (flight) look = { ...look, pitch: Math.max(-89, Math.min(89, look.pitch + next.pitch - forward.pitch)) };
        forward = next;
      }
      head.aspect = w / h;
      head.fov = Math.atan(h / (2 * lens())) * 360 / Math.PI;
      head.rotation.set(look.pitch * Math.PI / 180, -look.yaw * Math.PI / 180, 0, "YXZ");
      head.updateProjectionMatrix();
      try {
        world.renderCockpit(at, deck.cabin, head);
        if (faces.current) {
          Array.from(faces.current.children).forEach((face, index) => {
            const style = (face as HTMLElement).style;
            const matrix = projectGlass(head, w, h, index, flight ? glassPlane : undefined);
            style.visibility = matrix ? "visible" : "hidden";
            if (matrix) style.transform = glassTransform(matrix);
          });
        }
      } catch {
        fail();
      }
    };
    const resize = () => {
      world?.setSize(c.clientWidth, c.clientHeight, Math.min(a350 ? 1.5 : 2, window.devicePixelRatio || 1));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    Windshield3D.create(c, { onLost: fail }).then(async (renderer) => {
      if (gone) return renderer.dispose();
      world = renderer;
      sky.current = renderer;
      world.setWeather(weather);
      const model = a350
        ? await (await import("./a350")).a350Interior(weather)
        : interior(latest.current);
      if (gone) return model.dispose();
      deck = model;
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
        look = drag(look, e.clientX - prev.clientX, e.clientY - prev.clientY, lens(), a350);
      }
    };
    const up = (e: PointerEvent) => {
      if (!contacts.delete(e.pointerId)) return;
      if (contacts.size || !press) return;
      const tap = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (isDoubleTap(press, tap, lastTap)) {
        lastTap = null;
        if (a350 && view !== "Flight") select.current?.("Flight");
        else easing = { from: look, t0: performance.now() };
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
      select.current = undefined;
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
  }, [a350]);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#0c141c", color: "white", userSelect: "none", touchAction: "none" }}>
      <canvas ref={canvas} style={{ width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "grab" }} />
      {status === "ready" && a350 && glass && sample && (
        <div ref={faces} style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
          <A350Glass data={glass} sample={sample} flight={station === "Flight" ? framing : undefined} gauges={gauges} />
        </div>
      )}
      {status === "ready" && a350 && (
        <button type="button" aria-label="Cycle A350 camera" title="Drag to look around · Pinch to zoom · Double-tap to look ahead" onClick={() => select.current?.(views[(views.indexOf(station) + 1) % views.length])}
          style={{ position: "absolute", ...cameraButton,
            background: "rgba(10,20,30,0.84)", color: "white", border: "1px solid #ffffff44",
            padding: "0 10px", borderRadius: 22, font: "600 13px system-ui", cursor: "pointer" }}>
          {station}  ›
        </button>
      )}
      {status !== "ready" && (
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", font: "16px system-ui" }}>
          {status === "loading" ? "Loading cockpit…" : "3D view unavailable on this device."}
        </div>
      )}
    </div>
  );
}
