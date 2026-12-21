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
import { PerspectiveCamera, type Matrix4, type Scene } from "three";

import { A350Glass, type GlassData } from "./A350Glass";
import { a350Faces, projectGlass, SIDE } from "./glassProjection";
import type { PfdLive } from "../pfd/liveData";
import { stationFocal, stations, views as a350Views } from "./a350Layout";
import { A320_GLASS_GAP, A320_NEAR, a320Faces, a320Focal, a320Stations, a320Views } from "./a320Layout";
import { PoseTrack } from "../outside/poseTrack";
import type { OutsidePose, OutsideWeather } from "../outside/scene";
import { Windshield3D } from "../outside/three/Windshield3D";
import type { Gauges, Readings } from "./instruments";
import { interior } from "./interior";
import { blend, drag, focal, FORWARD, isDoubleTap, isTap, pinch, RECENTRE_MS, type Look, type Tap } from "./look";

// A model's flight deck: its camera stations (the first the flight's own),
// the lens for each, where its PFDs and NDs are and how its cabin loads.
type Deck = {
  name: string;
  stations: Record<string, { eye: readonly [number, number, number]; yaw: number; pitch: number }>;
  views: readonly string[]; // the camera button's order
  focal: (view: string, w: number, h: number, zoom: number) => number;
  faces: Matrix4[];
  gap: number;
  near: number;
  load: (weather: OutsideWeather) => Promise<{ cabin: Scene; show: (d: Readings) => void; dispose: () => void }>;
};
const DECKS = {
  a350: {
    name: "A350", stations, views: a350Views, focal: stationFocal as Deck["focal"], faces: a350Faces, gap: 0, near: 0.02,
    load: async weather => (await import("./a350")).a350Interior(weather),
  },
  // The A321's (21 Dec 2026, the user: "Add free look view"), from A320
  // Cockpit 2: a320Look.ts, a320Layout.ts.
  a320: {
    name: "A321", stations: a320Stations, views: a320Views, focal: a320Focal as Deck["focal"], faces: a320Faces, gap: A320_GLASS_GAP, near: A320_NEAR,
    load: async weather => (await import("./a320Look")).a320Interior(weather),
  },
} satisfies Record<string, Deck>;
export type DeckModel = keyof typeof DECKS;
const lookFrom = (deck: Deck, view: string): Look => ({ yaw: deck.stations[view].yaw, pitch: deck.stations[view].pitch, zoom: 1 });

type Props = {
  model?: DeckModel; // none: the drawn cabin of interior.ts
  glass?: GlassData;
  sample?: PfdLive;
  cameraButton: { top: number; left: number; height: number };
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

export default function CockpitCanvas({ model, glass, sample, cameraButton, pose, poseT, altFt, vsFpm, gauges, weather, bottom }: Props) {
  const deck: Deck | undefined = model ? DECKS[model] : undefined;
  const views = deck?.views ?? [];
  const faces = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [station, setStation] = useState("Flight");
  const select = useRef<(v: string) => void>(undefined);
  const [hint, setHint] = useState(true);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    if (!model || status !== "ready") return;
    const timer = setTimeout(() => setHint(false), 3500);
    return () => clearTimeout(timer);
  }, [model, status]);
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
    let cockpit: Awaited<ReturnType<Deck["load"]>> | undefined;
    const head = new PerspectiveCamera(60, 1, deck?.near ?? 0.02, 10);
    const forward = deck ? lookFrom(deck, "Flight") : FORWARD;
    let look = forward;
    let view = "Flight";
    const lens = () => deck
      ? deck.focal(view, c.clientWidth, c.clientHeight, look.zoom)
      : focal(c.clientHeight, c.clientWidth, look.zoom);
    if (deck) head.position.set(...deck.stations.Flight.eye);
    let easing: { from: typeof look; t0: number } | null = null;
    select.current = (next) => {
      if (!deck) return;
      view = next;
      setStation(next);
      setHint(false);
      const [x, y, z] = deck.stations[next].eye;
      head.position.set(x, y, z);
      look = lookFrom(deck, next);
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
      if (!world || !cockpit || !c.clientWidth || !c.clientHeight) return;
      if (easing) {
        const k = (now - easing.t0) / RECENTRE_MS;
        look = blend(easing.from, forward, k);
        if (k >= 1) easing = null;
      }
      const at = track.current?.at(now) ?? latest.current.pose;
      if (now - painted >= PAINT_MS) {
        painted = now;
        cockpit.show({ ...latest.current, pose: at });
      }
      const w = c.clientWidth, h = c.clientHeight;
      head.aspect = w / h;
      head.fov = Math.atan(h / (2 * lens())) * 360 / Math.PI;
      head.rotation.set(look.pitch * Math.PI / 180, -look.yaw * Math.PI / 180, 0, "YXZ");
      head.updateProjectionMatrix();
      try {
        world.renderCockpit(at, cockpit.cabin, head);
        if (faces.current && deck) {
          Array.from(faces.current.children).forEach((face, index) => {
            const style = (face as HTMLElement).style;
            const matrix = projectGlass(head, w, h, deck.faces[index], 2 * SIDE + deck.gap);
            style.visibility = matrix ? "visible" : "hidden";
            if (matrix) style.transform = "matrix3d(" + matrix.elements.join(",") + ")";
          });
        }
      } catch {
        fail();
      }
    };
    const resize = () => {
      world?.setSize(c.clientWidth, c.clientHeight, Math.min(deck ? 1.5 : 2, window.devicePixelRatio || 1));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    Windshield3D.create(c, { onLost: fail }).then(async (renderer) => {
      if (gone) return renderer.dispose();
      world = renderer;
      sky.current = renderer;
      world.setWeather(weather);
      const loaded = deck ? await deck.load(weather) : interior(latest.current);
      if (gone) return loaded.dispose();
      cockpit = loaded;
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
        look = drag(look, e.clientX - prev.clientX, e.clientY - prev.clientY, lens(), !!deck);
      }
    };
    const up = (e: PointerEvent) => {
      if (!contacts.delete(e.pointerId)) return;
      if (contacts.size || !press) return;
      const tap = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (isDoubleTap(press, tap, lastTap)) {
        lastTap = null;
        if (deck && view !== "Flight") select.current?.("Flight");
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
      cockpit?.dispose();
      world?.dispose();
    };
    // Made once: the readings and the weather reach it through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model]);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#0c141c", color: "white", userSelect: "none", touchAction: "none" }}>
      <canvas ref={canvas} style={{ width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "grab" }} />
      {status === "ready" && deck && glass && sample && (
        <div ref={faces} style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
          <A350Glass data={glass} sample={sample} gap={deck.gap} />
        </div>
      )}
      {status === "ready" && deck && (
        <button type="button" aria-label={`Cycle ${deck.name} camera`} onClick={() => select.current?.(views[(views.indexOf(station) + 1) % views.length])}
          style={{ position: "absolute", ...cameraButton,
            background: "rgba(10,20,30,0.84)", color: "white", border: "1px solid #ffffff44",
            padding: "0 10px", borderRadius: 22, font: "600 13px system-ui", cursor: "pointer" }}>
          {station}  ›
        </button>
      )}
      {status === "ready" && hint && (
        <div style={{
          position: "absolute", bottom: bottom + 12, left: "50%", transform: "translateX(-50%)",
          width: "max-content", maxWidth: "85%", textAlign: "center", pointerEvents: "none", background: "rgba(0,0,0,0.6)",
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
