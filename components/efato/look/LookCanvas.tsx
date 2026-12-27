"use dom";
// The look at one control of the flight deck in the engine failure practice
// (27 Dec 2026, the user: "The view should point automatically towards the
// item … just a hand pointing the control"): the game's own 3D deck
// (cockpit/decks.ts), its windows clear over the windshield behind it. The
// eye swings from the seat to the control and back; a hand points at it,
// the pilot monitoring's or the pilot flying's, moves with it as it is
// moved; and what is the pilot flying's to do is done on the control
// itself: pressed, pulled down as on the game's FCU, or dragged.
//
// The deck is loaded before the take-off and warmed with a frame of each
// place, then drawn only while there is something to look at.
import React, { useEffect, useRef } from "react";
import type { DOMProps } from "expo/dom";
import { PerspectiveCamera, Vector3 } from "three";

import { type DeckModel, DECKS } from "@/components/flightgame/cockpit/decks";
import { DeckView } from "@/components/flightgame/cockpit/DeckView";
import type { Readings } from "@/components/flightgame/cockpit/instruments";
import { eased, isTap, type Tap } from "@/components/flightgame/cockpit/look";
import type { OutsidePose, OutsideWeather } from "@/components/flightgame/outside/scene";
import { UI } from "@/components/flightgame/theme";
import type { EfatoAircraft, Side } from "@/sim/efato/technique";

import type { Rect } from "../layout";
import type { Control, Look } from "./look";
import { type Handles, PLACES, touchAt } from "./places";
import { partId, type Rig, rigOf, SIDES } from "./rig";
import type { LookScene } from "./scene";

export type LeverTouch = "TAKE" | "MOVE" | "DROP";
type Props = {
  aircraft: EfatoAircraft;
  weather: OutsideWeather;
  look: Look | null;
  clip: Rect; // what of the view is seen
  clear: Rect; // and clear of everything over it
  scene: LookScene;
  detents: readonly number[]; // the thrust levers': IDLE, CL, MCT and TOGA
  still: boolean; // no swinging: Reduce Motion
  onReady: () => Promise<void>;
  onFailed: () => Promise<void>;
  onDeed: () => Promise<void>; // pressed or pulled
  onLever: (what: LeverTouch, side: Side, t: number) => Promise<void>;
  dom?: DOMProps;
};

const SWING_MS = 620;
const NEAR_MS = 420; // between two controls of one panel
const SHOW_MS = 260;
const PAINT_MS = 200;
const PRESS_MS = 460;
// The levers' detents hold them this near, the one asked for more; the
// view foreshortens their travel, so the finger's is no shorter than this.
const CAPTURE = 0.04;
const WANTED = 0.08;
const TRAVEL_PX = 170;
const PULL_PX = 26;
const REACH_PX = 60; // a touch this near the control is on it
const RAD = Math.PI / 180;

type Cam = { eye: Vector3; yaw: number; pitch: number; f: number; cx: number; cy: number };
type Part = { control: Control; side: Side | null; k: number };

// Pressed and let go: 0 to 1 and back.
const bump = (ms: number) => (ms <= 0 || ms >= PRESS_MS ? 0 : ms < 120 ? eased(ms / 120) : ms < 230 ? 1 : 1 - eased((ms - 230) / 230));
const toward = (v: number, to: number, step: number) => (Math.abs(to - v) <= step ? to : v + Math.sign(to - v) * step);

export default function LookCanvas(props: Props) {
  const { aircraft, weather, clip, still } = props;
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hands = useRef<(HTMLDivElement | null)[]>([]);
  const ring = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const wake = useRef<() => void>(undefined);
  useEffect(() => {
    latest.current = props;
    wake.current?.();
  });

  useEffect(() => {
    const c = canvas.current;
    const box = root.current;
    if (!c || !box) return;
    let gone = false;
    let view: DeckView | undefined;
    let model: DeckModel | undefined;
    let rig: Rig | undefined;
    let frame = 0;
    let running = false;
    const deck = DECKS[aircraft];
    const places = PLACES[aircraft];
    const head = new PerspectiveCamera(50, 1, 0.02, 10);
    const now = () => performance.now();

    // --- What moves ---
    const parts = new Map<string, Part>();
    const part = (control: Control, side: Side | null) => {
      const id = partId(control, side);
      let p = parts.get(id);
      if (!p) parts.set(id, (p = { control, side, k: 0 }));
      return p;
    };
    const at: { gear: number; flaps: number; levers: [number, number] } = { gear: 1, flaps: 2, levers: [0.8, 0.8] };
    let settled = false; // the first readings are taken as they are
    let shown: Look | null = null; // the look in view, or turning away
    let leaving = false;
    let there = 0; // when it is reached
    let deedT = Infinity;
    let pulled = 0; // a knob under the finger
    let held: { side: Side; t0: number; y0: number; perPx: number } | null = null;

    // --- The eye ---
    const size = () => ({ w: c.clientWidth, h: c.clientHeight });
    const ahead = (): Cam => {
      const { eye, yaw, pitch } = deck.stations.Flight;
      const { clear: r } = latest.current;
      return { eye: new Vector3(...eye), yaw, pitch: pitch + 4, f: Math.max(r.h, r.w * 0.8) * 1.1, cx: r.x + r.w / 2, cy: r.y + r.h / 2 };
    };
    const to = (l: Look): Cam => {
      const { eye, at: point, span } = places.shot(l.control, l.side);
      const { clear: r } = latest.current;
      const e = new Vector3(...eye), d = new Vector3(...point).sub(e);
      const far = d.length() * 1000;
      return {
        eye: e,
        yaw: Math.atan2(d.x, -d.z) / RAD,
        pitch: Math.asin(d.y / d.length()) / RAD,
        f: Math.min(r.w / span[0], r.h / span[1]) * far,
        cx: r.x + r.w / 2,
        cy: r.y + r.h / 2,
      };
    };
    const blend = (a: Cam, b: Cam, k: number): Cam => {
      const s = eased(k), on = (x: number, y: number) => x + (y - x) * s;
      return { eye: a.eye.clone().lerp(b.eye, s), yaw: on(a.yaw, b.yaw), pitch: on(a.pitch, b.pitch), f: a.f * (b.f / a.f) ** s, cx: on(a.cx, b.cx), cy: on(a.cy, b.cy) };
    };
    let cam = ahead();
    let from = cam;
    let camT = 0;
    let camMs = 0;
    const aim = (o: Cam) => {
      const { w, h } = size();
      head.position.copy(o.eye);
      head.rotation.set(o.pitch * RAD, -o.yaw * RAD, 0, "YXZ");
      head.aspect = w / h;
      head.fov = (2 * Math.atan(h / 2 / o.f)) / RAD;
      head.setViewOffset(w, h, w / 2 - o.cx, h / 2 - o.cy, w, h);
      head.updateMatrixWorld();
    };
    const project = (p: Vector3) => {
      const { w, h } = size();
      const v = p.project(head);
      return { x: (v.x + 1) * 0.5 * w, y: (1 - v.y) * 0.5 * h };
    };
    const handles = (): Handles => at;
    const spotOf = (l: Look, side = l.side) => places.spot(l.control, side, handles());
    const pressOf = (l: Look, t: number) => (l.act === "PULL" && pulled > 0 ? pulled : bump(t - deedT));
    const point = (l: Look, where: "L" | "R" | "MID", t: number, side = l.side) =>
      project(touchAt(spotOf(l, side), where, parts.get(partId(l.control, side))?.k ?? 0, pressOf(l, t)));

    // --- The hands ---
    const hand = [{ x: 0, y: 0, o: 0 }, { x: 0, y: 0, o: 0 }];
    let halo = 0;
    const lay = (t: number, dt: number) => {
      const l = shown;
      const live = latest.current.look !== null;
      const r = latest.current.clear;
      const big = Math.max(38, Math.min(124, 0.3 * Math.min(r.w, r.h * 1.5)));
      // From the engine's own side, so that it hides neither, and to an
      // agent clear of the FIRE pushbutton; else the pilot monitoring's
      // from the left, the pilot flying's from the right.
      const right = l?.control === "AGENT1" ? false : l?.control === "AGENT2" ? true : l?.side ? l.side === "R" : l?.hand === "PF";
      const from = right ? 1 : 0;
      const arrived = t >= there - 160;
      const leaves = !!l?.done && t - deedT > 760;
      let busy = false;
      hand.forEach((h, i) => {
        const el = hands.current[i];
        if (!el) return;
        const wants = l && live && l.hand && from === i && arrived && !leaves ? 1 : 0;
        if (l && l.hand && from === i) {
          const tip = point(l, i ? "R" : "L", t);
          const press = bump(t - deedT);
          const wait = l.done || latest.current.still ? 0 : (1 - Math.cos((t - there) / 260)) * 4;
          const away = (1 - h.o) * big * 0.7 + wait - press * 9;
          const x = tip.x + (i ? away : -away), y = tip.y + (1 - h.o) * big * 0.2;
          const ease = h.o < 0.05 ? 1 : 1 - Math.exp(-dt / 45);
          h.x += (x - h.x) * ease;
          h.y += (y - h.y) * ease;
        }
        h.o = toward(h.o, wants, dt / 220);
        if (h.o > 0) busy = true;
        el.style.opacity = String(eased(h.o));
        el.style.transform = `translate(${h.x.toFixed(1)}px, ${h.y.toFixed(1)}px)`;
        el.style.fontSize = `${big}px`;
        const [glyph, words] = Array.from(el.children) as HTMLElement[];
        const over = l && (l.control === "FIRE" || l.control === "AGENT1" || l.control === "AGENT2");
        glyph.style.transform = `translate(${i ? "-3%" : "-97%"}, -42%) rotate(${over ? (i ? 32 : -32) : i ? -8 : 8}deg) scale(${1 - 0.07 * bump(t - deedT)})`;
        if (l && wants) {
          const text = l.hand === "PM" && l.words && l.words !== "PM" ? `PM: ${l.words}` : l.words;
          if (words.textContent !== text) words.textContent = text;
          words.style.display = text ? "block" : "none";
          words.style.fontSize = `${Math.max(14, Math.round(big * 0.17))}px`;
          // Under the hand, and never out of what is seen.
          const wide = words.offsetWidth, tall = words.offsetHeight;
          const x = i ? big * 0.18 : -big * 0.18 - wide;
          const y = big * (over ? 0.95 : 0.62);
          words.style.left = `${Math.max(r.x + 4 - h.x, Math.min(r.x + r.w - 4 - wide - h.x, x))}px`;
          words.style.top = `${Math.min(r.y + r.h - 4 - tall - h.y, y)}px`;
        }
      });
      // The ring round what is the pilot flying's to do.
      const due = l && live && l.act && !l.done && arrived ? 1 : 0;
      halo = toward(halo, due, dt / 180);
      const el = ring.current;
      if (el) {
        el.style.opacity = String(halo);
        if (l && halo > 0) {
          const s = spotOf(l), mid = point(l, "MID", t);
          const k = cam.f / head.position.distanceTo(touchAt(s, "MID", 0, 0)) / 1000;
          const w = Math.max(44, s.size[0] * k + 18), h = Math.max(44, s.size[1] * k + 18);
          const pulse = latest.current.still ? 1 : 1 + 0.05 * Math.sin(t / 190);
          el.style.width = `${w}px`;
          el.style.height = `${h}px`;
          el.style.borderRadius = `${Math.min(w, h) / 2}px`;
          el.style.transform = `translate(${mid.x - w / 2}px, ${mid.y - h / 2}px) scale(${pulse})`;
          busy = true;
        }
      }
      return busy;
    };

    // --- A frame ---
    let seen = 0; // how much of the deck shows
    let painted = -Infinity;
    let lastT = 0;
    let drawnAs = "";
    const fail = () => {
      if (gone) return;
      cancelAnimationFrame(frame);
      running = false;
      gone = true;
      void latest.current.onFailed();
    };
    const step = (t: number, dt: number) => {
      const p = latest.current;
      const l = p.look;
      // Another thing to look at, or nothing more: the eye moves on.
      if (l && (l.key !== shown?.key || leaving)) {
        const same = shown && seen > 0 && String(places.shot(l.control, l.side).at) === String(places.shot(shown.control, shown.side).at);
        camMs = p.still ? 0 : same ? 0 : seen > 0 ? NEAR_MS : SWING_MS;
        from = seen > 0 ? cam : ahead();
        camT = t;
        leaving = false;
        there = t + camMs;
        deedT = l.done ? there + 60 : Infinity;
        pulled = 0;
        // One pull goes on from CL to MCT.
        if (held?.side !== l.side || l.act !== "LEVER") held = null;
      } else if (l && l.done && deedT === Infinity) {
        deedT = Math.max(t, there);
      }
      if (l) shown = l;
      else if (shown && !leaving) {
        // Back to flying.
        camMs = p.still ? 0 : SWING_MS;
        from = cam;
        camT = t;
        leaving = true;
      }
      seen = toward(seen, l ? 1 : 0, dt / (l ? SHOW_MS : SWING_MS * 0.8));
      if (!shown) return false;
      const k = camMs ? Math.min(1, (t - camT) / camMs) : 1;
      cam = blend(from, l ? to(l) : ahead(), k);
      aim(cam);

      // The switches as they are, once the hand has got to them.
      const s = p.scene;
      const goals: [Control, Side | null, boolean][] = [
        ["MODE", null, s.ign],
        ["MASTER", "L", s.off[0]],
        ["MASTER", "R", s.off[1]],
        ["TCAS", null, s.ta],
      ];
      for (const [control, side, on] of goals) {
        const o = part(control, side);
        const early = on && l && t < deedT && partId(control, side) === partId(l.control, l.side);
        if (!settled) o.k = on ? 1 : 0;
        else if (!early) o.k = toward(o.k, on ? 1 : 0, dt / 260);
      }
      at.gear = settled ? toward(at.gear, s.gauges.gearDown ? 1 : 0, dt / 420) : s.gauges.gearDown ? 1 : 0;
      at.flaps = settled ? toward(at.flaps, s.gauges.flaps, dt / 420) : s.gauges.flaps;
      SIDES.forEach((side, i) => {
        if (held?.side === side) return;
        at.levers[i] = settled ? at.levers[i] + (s.levers[i] - at.levers[i]) * (1 - Math.exp(-dt / 60)) : s.levers[i];
      });
      settled = true;
      return true;
    };
    // The deck as the parts and the readings have it, drawn only when that
    // or the eye has changed.
    const draw = (t: number) => {
      if (!view || !model || !rig) return;
      const p = latest.current;
      const l = shown;
      const mean = (at.levers[0] + at.levers[1]) / 2;
      let repaint = false;
      if (t - painted >= PAINT_MS) {
        painted = t;
        repaint = true;
      }
      const moving = JSON.stringify([
        cam.eye.toArray().map((v) => v.toFixed(4)), cam.yaw.toFixed(2), cam.pitch.toFixed(2), cam.f.toFixed(1), cam.cx.toFixed(1), cam.cy.toFixed(1),
        [...parts.values()].map((o) => o.k.toFixed(2)), at.gear.toFixed(2), at.flaps.toFixed(2), at.levers.map((v) => v.toFixed(3)),
        l && pressOf(l, t).toFixed(2), JSON.stringify(p.scene.lights),
      ]);
      const readings = repaint ? JSON.stringify(p.scene) : "";
      if (moving === drawnAs && (!repaint || readings === read)) return;
      drawnAs = moving;
      if (repaint) read = readings;
      const { pose, altFt, vsFpm, gauges, lights } = p.scene;
      const d: Readings = { ...gauges, pose: pose as OutsidePose, altFt, vsFpm, flaps: at.flaps, gearLever: at.gear, thrust: mean };
      model.show(d);
      rig.levers(aircraft, mean, at.levers);
      rig.light(lights);
      for (const [id, o] of parts) rig.move(id, o.k, l && id === partId(l.control, l.side) ? pressOf(l, t) : 0);
      if (l && !parts.has(partId(l.control, l.side))) part(l.control, l.side);
      view.renderCockpit(pose as OutsidePose, model.cabin, head);
    };
    let read = "";
    const loop = () => {
      const t = now();
      try {
        const dt = Math.min(60, t - lastT);
        lastT = t;
        const on = step(t, dt);
        c.style.opacity = String(eased(seen));
        if (on) draw(t);
        const busy = on && lay(t, dt);
        if (seen <= 0 && !latest.current.look && !busy) {
          shown = null;
          leaving = false;
          running = false;
          ring.current?.style.setProperty("opacity", "0");
          return;
        }
      } catch {
        fail();
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    wake.current = () => {
      if (gone || running || !rig || !latest.current.look) return;
      running = true;
      lastT = now();
      settled = false;
      frame = requestAnimationFrame(loop);
    };

    const resize = () => {
      const { w, h } = size();
      if (!w || !h) return;
      view?.setSize(w, h, Math.min(w * h > 450_000 ? 1.5 : 2, window.devicePixelRatio || 1));
      drawnAs = "";
    };
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    const soon = () => new Promise<void>((done) => requestAnimationFrame(() => done()));
    void (async () => {
      view = await DeckView.create(c, { onLost: fail });
      if (gone) return view.dispose();
      model = await deck.load(weather);
      if (gone) return model.dispose();
      rig = rigOf(aircraft, model);
      resize();
      // A frame of each place builds the shaders and sends the pictures.
      const { pose, altFt, vsFpm, gauges, lights } = latest.current.scene;
      model.show({ ...gauges, pose: pose as OutsidePose, altFt, vsFpm });
      rig.light({ ...lights, fire: [true, true], squib: [true, true] });
      for (const control of ["LEVER", "FIRE", "AP"] as const) {
        await soon();
        if (gone) return;
        aim(to({ control, side: null } as Look));
        view.renderCockpit(pose as OutsidePose, model.cabin, head);
      }
      rig.light(lights);
      void latest.current.onReady();
      wake.current?.();
    })().catch(fail);

    // --- The pilot flying's touch ---
    let press: Tap | null = null;
    const near = (l: Look, x: number, y: number, side = l.side) => {
      const mid = point(l, "MID", now(), side);
      return Math.hypot(x - mid.x, y - mid.y);
    };
    const inside = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const down = (e: PointerEvent) => {
      const l = latest.current.look;
      if (!l?.act || l.done || now() < there - 120) return;
      const { x, y } = inside(e);
      box.setPointerCapture(e.pointerId);
      press = { x, y, t: e.timeStamp };
      if (l.act !== "LEVER") return;
      // The live engine's; or, asked for one of the two, the one nearer the
      // finger: which it is, is theirs to tell.
      const [a, b] = SIDES.map((side) => point(l, "MID", now(), side).x);
      const side: Side = l.key !== "IDLE" && l.side ? l.side : Math.abs(x - a) <= Math.abs(x - b) ? "L" : "R";
      const i = side === "L" ? 0 : 1;
      const was = at.levers[i];
      const y1 = (t: number) => {
        at.levers[i] = t;
        return point(l, "MID", now(), side).y;
      };
      const travel = y1(0) - y1(1);
      at.levers[i] = was;
      held = { side, t0: was, y0: y, perPx: 1 / Math.max(TRAVEL_PX, travel) };
      void latest.current.onLever("TAKE", side, was);
    };
    const drag = (e: PointerEvent) => {
      const l = latest.current.look;
      // A lever on its way goes on to where the finger takes it, but for the
      // failed engine's once it is at IDLE.
      if (!press || !l || (l.done && (!held || l.key === "IDLE"))) return;
      const { y } = inside(e);
      if (l.act === "PULL" && near(l, press.x, press.y) < REACH_PX * 1.6) {
        pulled = Math.max(0, Math.min(1, (y - press.y) / PULL_PX));
        if (pulled >= 1) {
          press = null;
          void latest.current.onDeed();
        }
      } else if (held) {
        const i = held.side === "L" ? 0 : 1;
        const raw = Math.max(0, Math.min(1, held.t0 + (held.y0 - y) * held.perPx));
        const { detents } = latest.current;
        const wanted = l.key === "CL" ? detents[1] : l.key === "MCT" ? detents[2] : 0;
        const t = detents.find((d) => Math.abs(raw - d) < (d === wanted ? WANTED : CAPTURE)) ?? raw;
        if (t === at.levers[i]) return;
        at.levers[i] = t;
        void latest.current.onLever("MOVE", held.side, t);
      }
    };
    const up = (e: PointerEvent) => {
      const l = latest.current.look;
      if (held) {
        const { side } = held;
        void latest.current.onLever("DROP", side, at.levers[side === "L" ? 0 : 1]);
        held = null;
      } else if (press && l?.act === "PRESS" && !l.done) {
        const { x, y } = inside(e);
        if (isTap(press, { x, y, t: e.timeStamp }) && near(l, x, y) < REACH_PX) void latest.current.onDeed();
      }
      pulled = 0;
      press = null;
    };
    box.addEventListener("pointerdown", down);
    box.addEventListener("pointermove", drag);
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", up);
    return () => {
      gone = true;
      wake.current = undefined;
      observer.disconnect();
      cancelAnimationFrame(frame);
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointermove", drag);
      box.removeEventListener("pointerup", up);
      box.removeEventListener("pointercancel", up);
      rig?.dispose();
      model?.dispose();
      view?.dispose();
    };
    // Made once for an aircraft: the rest reaches it through `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aircraft]);

  return (
    <div
      ref={root}
      aria-hidden // the orders' buttons say and do the same
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        userSelect: "none",
        WebkitUserSelect: "none",
        touchAction: "none",
        clipPath: `inset(${clip.y}px calc(100% - ${clip.x + clip.w}px) calc(100% - ${clip.y + clip.h}px) ${clip.x}px round ${clip.x > 0 ? 8 : 0}px)`,
        transition: still ? undefined : "clip-path 320ms ease",
      }}
    >
      <canvas ref={canvas} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", opacity: 0 }} />
      <div ref={ring} style={{ position: "absolute", left: 0, top: 0, boxSizing: "border-box", border: `3px solid ${UI.coach}`, boxShadow: `0 0 18px ${UI.coach}66`, opacity: 0, pointerEvents: "none" }} />
      {["👉🏻", "👈🏻"].map((glyph, i) => (
        <div
          key={glyph}
          ref={(el) => {
            hands.current[i] = el;
          }}
          style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, opacity: 0, pointerEvents: "none" }}
        >
          <div style={{ position: "absolute", lineHeight: 1, transformOrigin: i ? "3% 42%" : "97% 42%", filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.45))" }}>{glyph}</div>
          <div
            style={{
              position: "absolute",
              whiteSpace: "nowrap",
              padding: "4px 10px",
              borderRadius: 14,
              background: "rgba(0,0,0,0.78)",
              color: UI.text,
              font: '600 14px -apple-system, system-ui, "Helvetica Neue", Arial, sans-serif',
            }}
          />
        </div>
      ))}
    </div>
  );
}
