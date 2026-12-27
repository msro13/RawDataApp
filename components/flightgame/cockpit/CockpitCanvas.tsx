"use dom";
// The live 3D cockpit, from the selected seat (18 Dec 2026, the user: "point
// at whatever part of the cockpit he wants", one finger to look, two to
// zoom). The flight goes on: the pose comes about 30 times a second with
// the time it was read at and is played back by those times (poseTrack.ts),
// the screens are repainted from the latest readings a few times a second.
// One finger drags the view, two pinch the lens, a double tap looks ahead
// again (look.ts); a mouse's wheel zooms on the web. In the Flight view the
// PFD and the ND float forward, to be read on a phone; a tap on either
// sends both back to their places on the panel, a tap there brings them
// forward again (23 Dec 2026, the user). On an iPhone what is outside is
// Unity's (27 Dec 2026, the user), behind this view: with `onAim` the deck
// alone is drawn, its windows clear (DeckView.ts), and onAim says where the
// pilot looks (aim.ts); elsewhere the web view's own scenery.
import React, { useEffect, useRef, useState } from "react";
import type { DOMProps } from "expo/dom";
import { type Matrix4, PerspectiveCamera } from "three";

import { type FlightFrame, type Station, stationFocal, stationLook, views } from "./a350Layout";
import { type Aim, AimTrack, headCsv } from "./aim";
import { deckSettled } from "./deckReady";
import { type Aircraft3D, type DeckModel, DECKS } from "./decks";
import { DeckView } from "./DeckView";
import { Glass, type GlassData } from "./Glass";
import { between, dockedPair, floatingPair, glassTransform, projectGlass, SIDE, tapsPair } from "./glassProjection";
import type { PfdLive } from "../pfd/liveData";
import { PoseTrack } from "../outside/poseTrack";
import type { OutsidePose, OutsideWeather } from "../outside/scene";
import { Windshield3D } from "../outside/three/Windshield3D";
import type { Gauges, Readings } from "./instruments";
import { blend, DOCK_MS, drag, eased, isDoubleTap, isTap, pinch, RECENTRE_MS, type Tap } from "./look";

type Props = {
  aircraft: Aircraft3D;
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
  // Drawn and steady (deckReady.ts): the loading screen over it can go; or
  // no 3D here, for the 2D panel to take over.
  onReady: () => Promise<void>;
  onFailed: () => Promise<void>;
  onAim?: (head: string) => Promise<void>;
  dom?: DOMProps;
};

const PAINT_MS = 66; // the screens' repaints: about 15 a second
const AHEAD: Station = "Flight"; // the view it opens on and a double tap goes back to

export default function CockpitCanvas({ aircraft, glass, sample, cameraButton, pose, poseT, altFt, vsFpm, gauges, weather, framing, onReady, onFailed, onAim }: Props) {
  const faces = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [station, setStation] = useState<Station>(AHEAD);
  const [floating, setFloating] = useState(true);
  const select = useRef<(v: Station) => void>(undefined);
  const bounds = useRef(framing);
  useEffect(() => { bounds.current = framing; }, [framing]);
  const [loaded, setLoaded] = useState(false);
  const tell = useRef({ onReady, onFailed, onAim });
  useEffect(() => { tell.current = { onReady, onFailed, onAim }; }, [onReady, onFailed, onAim]);
  const clear = !!onAim;
  const track = useRef<PoseTrack | null>(null);
  const latest = useRef<Readings>({ pose, altFt, vsFpm, ...gauges });
  const sky = useRef<Windshield3D | DeckView | undefined>(undefined);

  useEffect(() => {
    (track.current ??= new PoseTrack()).push(pose, poseT, performance.now());
    latest.current = { ...latest.current, pose, altFt, vsFpm, stbyKt: sample?.stbyKt };
  }, [pose, poseT, altFt, vsFpm, sample]);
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
    let world: Windshield3D | DeckView | undefined;
    let model: DeckModel | undefined;
    const deck = DECKS[aircraft];
    const head = new PerspectiveCamera(60, 1, 0.02, 10);
    let layout = bounds.current;
    let view = AHEAD;
    let forward = stationLook(AHEAD, layout, deck.stations);
    let look = forward;
    const lens = () => stationFocal(view, c.clientWidth, c.clientHeight, look.zoom, layout);
    // What is drawn: the look, or Unity's with it behind.
    const aims = clear ? new AimTrack() : null;
    let seen: Aim = { view, yaw: 0, pitch: 0, fov: 60 };
    let easing: { from: typeof look; t0: number } | null = null;
    select.current = (next) => {
      view = next;
      setStation(next);
      look = stationLook(next, layout, deck.stations);
      easing = null;
    };
    // The pilot's displays: `share` 1 floating, 0 on the panel.
    const docked = dockedPair(deck.faces);
    let afloat = floatingPair(layout, deck.stations[AHEAD].eye);
    let share = 1;
    let moving: { from: number; to: number; t0: number } | null = null;
    let drawn: ReturnType<typeof place> | undefined;
    const move = () => {
      const to = moving ? 1 - moving.to : 1 - share;
      moving = { from: share, to, t0: performance.now() };
      if (to) setFloating(true);
    };
    const place = (w: number, h: number) => {
      const out = seen.view === AHEAD ? share : 0;
      const at = (plane: Matrix4) => projectGlass(head, w, h, plane);
      const pair = {
        housing: out ? at(between(docked.housing, afloat.housing, out)) : null,
        nd: at(between(docked.nd, afloat.nd, out)),
        pfd: at(between(docked.pfd, afloat.pfd, out)),
      };
      // The glareshield hides what is under it, once it is back there.
      const cut = deck.hidden(head.position) * SIDE;
      const lay = (style: CSSStyleDeclaration, matrix: Matrix4 | null, hidden: number) => {
        style.visibility = matrix ? "visible" : "hidden";
        if (matrix) style.transform = glassTransform(matrix);
        style.clipPath = hidden > 0.5 ? `inset(${hidden}px 0 0 0)` : "";
      };
      const [housing, ...units] = Array.from(faces.current?.children ?? [], (e) => (e as HTMLElement).style);
      if (housing) {
        lay(housing, pair.housing, 0);
        housing.opacity = String(Math.max(0, Math.min(1, out * 2 - 1)));
        [at(deck.faces[0]), at(deck.faces[1]), pair.nd, pair.pfd].forEach((m, i) => lay(units[i], m, i < 2 ? cut : cut * (1 - out)));
      }
      return pair;
    };
    let painted = 0;
    // The frames drawn with the displays on them, until it is steady.
    let shown = 0;
    let shownT = 0;
    let told = false;
    let frame = 0;
    const fail = () => {
      if (gone) return;
      cancelAnimationFrame(frame);
      void tell.current.onFailed();
    };
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (!world || !model || !c.clientWidth || !c.clientHeight) return;
      if (easing) {
        const k = (now - easing.t0) / RECENTRE_MS;
        look = blend(easing.from, forward, k);
        if (k >= 1) easing = null;
      }
      if (moving) {
        const k = (now - moving.t0) / DOCK_MS;
        share = moving.from + (moving.to - moving.from) * eased(k);
        if (k >= 1) {
          share = moving.to;
          moving = null;
          if (!share) setFloating(false);
        }
      }
      const at = track.current?.at(now) ?? latest.current.pose;
      if (now - painted >= PAINT_MS) {
        painted = now;
        model.show({ ...latest.current, pose: at });
      }
      const w = c.clientWidth, h = c.clientHeight;
      if (layout !== bounds.current) {
        layout = bounds.current;
        afloat = floatingPair(layout, deck.stations[AHEAD].eye);
        const next = stationLook(AHEAD, layout, deck.stations);
        if (view === AHEAD) look = { ...look, pitch: Math.max(-89, Math.min(89, look.pitch + next.pitch - forward.pitch)) };
        forward = next;
      }
      head.aspect = w / h;
      seen = { view, yaw: look.yaw, pitch: look.pitch, fov: Math.atan(h / (2 * lens())) * 360 / Math.PI };
      if (aims) {
        if (aims.push(seen, now)) {
          const t = performance.now();
          void tell.current.onAim?.(headCsv(seen, deck.stations[view].eye[0])).then(() => aims.timed(performance.now() - t));
        }
        seen = aims.at(now);
      }
      head.position.set(...deck.stations[seen.view].eye);
      head.fov = seen.fov;
      head.rotation.set(seen.pitch * Math.PI / 180, -seen.yaw * Math.PI / 180, 0, "YXZ");
      head.updateProjectionMatrix();
      try {
        world.renderCockpit(at, model.cabin, head);
        drawn = place(w, h);
        if (!told && faces.current) {
          told = deckSettled(++shown, now - shownT);
          shownT = now;
          if (told) void tell.current.onReady();
        }
      } catch {
        fail();
      }
    };
    const resize = () => {
      world?.setSize(c.clientWidth, c.clientHeight, Math.min(1.5, window.devicePixelRatio || 1));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    (clear ? DeckView : Windshield3D).create(c, { onLost: fail }).then(async (renderer: Windshield3D | DeckView) => {
      if (gone) return renderer.dispose();
      world = renderer;
      sky.current = renderer;
      world.setWeather(weather);
      const made = await deck.load(weather);
      if (gone) return made.dispose();
      model = made;
      setLoaded(true);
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
    const swipe = (e: PointerEvent) => {
      const prev = contacts.get(e.pointerId);
      if (!prev) return;
      if (contacts.size === 2) {
        const before = distance();
        contacts.set(e.pointerId, e);
        look = pinch(look, before, distance());
      } else {
        contacts.set(e.pointerId, e);
        look = drag(look, e.clientX - prev.clientX, e.clientY - prev.clientY, lens());
      }
    };
    const up = (e: PointerEvent) => {
      if (!contacts.delete(e.pointerId)) return;
      if (contacts.size || !press) return;
      const tap = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (view === AHEAD && drawn && isTap(press, tap) && tapsPair(drawn, tap.x, tap.y, share > 0.5)) {
        lastTap = null;
        move();
      } else if (isDoubleTap(press, tap, lastTap)) {
        lastTap = null;
        if (view !== AHEAD) select.current?.(AHEAD);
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
    c.addEventListener("pointermove", swipe);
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
      c.removeEventListener("pointermove", swipe);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", cancel);
      c.removeEventListener("lostpointercapture", cancel);
      c.removeEventListener("wheel", wheel);
      sky.current = undefined;
      model?.dispose();
      world?.dispose();
    };
    // Made once: the readings and the weather reach it through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aircraft, clear]);

  return (
    <div style={{ position: "fixed", inset: 0, background: clear ? "transparent" : "#0c141c", color: "white", userSelect: "none", touchAction: "none" }}>
      <canvas ref={canvas} style={{ width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "grab" }} />
      {loaded && glass && sample && (
        <div ref={faces} style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
          <Glass data={glass} sample={sample} floating={floating && station === AHEAD} navGap={framing.navGap} gauges={gauges} />
        </div>
      )}
      {loaded && (
        <button type="button" aria-label={`Cycle ${aircraft} camera`} title="Drag to look around · Pinch to zoom · Double-tap to look ahead · Tap the PFD or ND to put it back on the panel"
          onClick={() => select.current?.(views[(views.indexOf(station) + 1) % views.length])}
          style={{ position: "absolute", ...cameraButton,
            background: "rgba(10,20,30,0.84)", color: "white", border: "1px solid #ffffff44",
            padding: "0 10px", borderRadius: 22, font: "600 13px system-ui", cursor: "pointer" }}>
          {station}  ›
        </button>
      )}
    </div>
  );
}
