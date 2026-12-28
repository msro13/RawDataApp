"use dom";
// A memory item's actions, one after the other, on the 3D flight deck
// (28 Dec 2026, the user: "I want to show the flow of the required actions
// during each memory in the 3d cockpit"). The game's own deck
// (cockpit/decks.ts) and its live displays; the eye goes to each control as
// its turn comes, a hand works it, the levers, switches and lights move
// with it, and the eye goes to what answers. The PFD is kept small in a
// corner whenever the view is not on it. As the engine failure practice's
// look (components/efato/look/LookCanvas.tsx), but nothing here is the
// pilot's to do.
//
// What is shown is worked out here from the flow and the moment (craft.ts,
// displays.ts), so only the step and the playing cross to the web view. On
// an iPhone what is outside is Unity's (`onAim`, as CockpitCanvas.tsx).
import React, { useEffect, useRef, useState } from "react";
import type { DOMProps } from "expo/dom";
import { Group, type Matrix4, PerspectiveCamera, Vector3 } from "three";

import type { GameAircraft } from "@/components/aircraft/choice";
import { carve } from "@/components/efato/look/rig";
import { moveMatrix, PLACES, type Spot, touchAt } from "@/components/efato/look/places";
import { headCsv } from "@/components/flightgame/cockpit/aim";
import { deckSettled } from "@/components/flightgame/cockpit/deckReady";
import { type DeckModel, DECKS } from "@/components/flightgame/cockpit/decks";
import { DeckView } from "@/components/flightgame/cockpit/DeckView";
import { Glass } from "@/components/flightgame/cockpit/Glass";
import { glassTransform, projectGlass, SIDE } from "@/components/flightgame/cockpit/glassProjection";
import { eased as smooth } from "@/components/flightgame/cockpit/look";
import { Windshield3D } from "@/components/flightgame/outside/three/Windshield3D";
import PFD from "@/components/flightgame/pfd/PFD";
import type { PfdLive } from "@/components/flightgame/pfd/liveData";
import { UI } from "@/components/flightgame/theme";
import { flowById, type FlowControl } from "@/data/memoryFlows";
import type { CardActor } from "@/data/memoryitems";
import { useSharedValue } from "react-native-reanimated";

import { craftAt, difference, eased, EASE_OFF_S, type Shown } from "./craft";
import { poseIn, type Scene, sceneOf, weatherOf } from "./displays";
import { type Piece, pieceOf, pieceSpots, shotOf, sideOf, spotOf, thrownBy } from "./places";
import { DEED_S, lineOf, stepS, thenS } from "./player";

type Props = {
  aircraft: GameAircraft;
  flow: string;
  at: number; // the step, −1 how it begins
  t: number; // s into it as this was sent
  playing: boolean;
  stamp: number; // another each time one of them is set
  bar: number; // px at the top under the screen's buttons
  foot: number; // and at the foot, under the card's edge
  still: boolean; // no swinging: Reduce Motion
  onReady: () => Promise<void>;
  onFailed: () => Promise<void>;
  onAim?: (head: string) => Promise<void>;
  dom?: DOMProps;
};

const SWING_MS = 760;
const PAINT_MS = 33;
const DATA_MS = 180;
const PRESS_MS = 520;
const RAD = Math.PI / 180;

type Cam = { eye: Vector3; yaw: number; pitch: number; f: number };

const bump = (ms: number) => (ms <= 0 || ms >= PRESS_MS ? 0 : ms < 130 ? smooth(ms / 130) : ms < 260 ? 1 : 1 - smooth((ms - 260) / 260));
const toward = (v: number, to: number, step: number) => (Math.abs(to - v) <= step ? to : v + Math.sign(to - v) * step);
// Pushed for managed, pulled for selected.
const KNOBS: readonly FlowControl[] = ["SPD", "HDG", "ALT"];
const DISPLAYS: readonly FlowControl[] = ["AHEAD", "PFD", "ND"];

export default function FlowCanvas(props: Props) {
  const { aircraft, flow: flowId, foot, onAim } = props;
  const clear = !!onAim;
  const canvas = useRef<HTMLCanvasElement>(null);
  const faces = useRef<HTMLDivElement>(null);
  const hands = useRef<(HTMLDivElement | null)[]>([]);
  const ring = useRef<HTMLDivElement>(null);
  const inset = useRef<HTMLDivElement>(null);
  const psi = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<Pick<Scene, "glass" | "gauges"> | null>(null);
  const [sample, setSample] = useState<PfdLive | null>(null);
  const [wide, setWide] = useState(0);

  // The flow's own clock, set by what was last sent.
  const latest = useRef({ ...props, since: 0 });
  useEffect(() => {
    const { stamp, since } = latest.current;
    latest.current = { ...props, since: since && stamp === props.stamp ? since : performance.now() };
  });

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let gone = false;
    let view: Windshield3D | DeckView | undefined;
    let model: DeckModel | undefined;
    let dispose: (() => void) | undefined;
    let frame = 0;
    const deck = DECKS[aircraft];
    const head = new PerspectiveCamera(50, 1, 0.02, 10);
    const pieces = new Map<Piece, { spot: Spot; group: Group }>();
    const size = () => ({ w: c.clientWidth, h: c.clientHeight });
    const fail = () => {
      if (gone) return;
      cancelAnimationFrame(frame);
      gone = true;
      void latest.current.onFailed();
    };

    // --- The eye ---
    const cameraTo = (control: FlowControl, actor: CardActor, craft: Shown): Cam => {
      const { w, h } = size();
      // What the bar and the card leave clear, and how far down its middle is.
      const top = latest.current.bar;
      const { foot: under } = latest.current;
      const room = { w, h: h - top - under };
      const low = (top - under) / 2;
      const shot = shotOf(aircraft, control, actor, craft);
      if (!shot) {
        const { eye } = deck.stations.Flight;
        // The runway over the glareshield, the pilot's PFD under it.
        const f = Math.max(room.h * 0.78, room.w * 0.62);
        return { eye: new Vector3(...eye), yaw: 0, pitch: -17 + Math.atan(low / f) / RAD, f };
      }
      const e = new Vector3(...shot.eye), d = new Vector3(...shot.at).sub(e);
      const far = d.length() * 1000;
      const f = Math.min(room.w / shot.span[0], room.h / shot.span[1]) * far;
      return {
        eye: e,
        yaw: Math.atan2(d.x, -d.z) / RAD,
        pitch: Math.asin(d.y / d.length()) / RAD + Math.atan(low / f) / RAD,
        f,
      };
    };
    const blend = (a: Cam, b: Cam, k: number): Cam => {
      const s = smooth(k), on = (x: number, y: number) => x + (y - x) * s;
      return { eye: a.eye.clone().lerp(b.eye, s), yaw: on(a.yaw, b.yaw), pitch: on(a.pitch, b.pitch), f: a.f * (b.f / a.f) ** s };
    };
    let cam: Cam | null = null;
    let from: Cam | null = null;
    let camT = 0;
    let camMs = 0;
    let seen = ""; // what the eye is on, or on its way to
    let said = "";
    const aim = (o: Cam) => {
      const { w, h } = size();
      head.position.copy(o.eye);
      head.rotation.set(o.pitch * RAD, -o.yaw * RAD, 0, "YXZ");
      head.aspect = w / h;
      head.fov = (2 * Math.atan(h / 2 / o.f)) / RAD;
      head.updateProjectionMatrix();
      head.updateMatrixWorld();
      if (!latest.current.onAim) return;
      const csv = headCsv({ view: "Flight", yaw: o.yaw, pitch: o.pitch, fov: head.fov }, o.eye.x);
      if (csv !== said) void latest.current.onAim((said = csv));
    };
    const project = (p: Vector3) => {
      const { w, h } = size();
      const v = p.project(head);
      return { x: (v.x + 1) * 0.5 * w, y: (1 - v.y) * 0.5 * h };
    };

    // --- What is shown ---
    let was: { key: string; flow: string; craft: Shown } | null = null;
    let off: ReturnType<typeof difference> = {};
    let offT = 0;
    const now = () => performance.now();
    const moment = (t: number) => {
      const p = latest.current;
      const flow = flowById(p.flow)!;
      const into = p.playing ? p.t + (t - p.since) / 1000 : p.t;
      return { flow, at: p.at, t: Math.min(into, stepS(flow, p.at)) };
    };
    const craftNow = (t: number) => {
      const m = moment(t);
      const raw = craftAt(m.flow, m.at, m.t);
      const key = `${m.flow.id} ${m.at}`;
      if (was && was.key !== key) {
        off = was.flow === m.flow.id ? difference(was.craft, raw) : {};
        offT = t;
      }
      const craft = eased(raw, off, (t - offT) / 1000);
      was = { key, flow: m.flow.id, craft };
      return { ...m, craft, easing: (t - offT) / 1000 < EASE_OFF_S };
    };

    // --- The hands and the ring ---
    const hand = [{ x: 0, y: 0, o: 0 }, { x: 0, y: 0, o: 0 }];
    let halo = 0;
    type Now = ReturnType<typeof craftNow>;
    const lay = (n: Now, spot: Spot | null, k: number, p: number, arrived: boolean, ms: number, dt: number) => {
      const step = n.flow.steps[n.at];
      const line = step && lineOf(n.flow, step);
      const { w, h } = size();
      const top = latest.current.bar;
      const big = Math.max(40, Math.min(120, 0.26 * Math.min(w, (h - top) * 1.4)));
      // Feet work the pedals: they get the ring alone.
      const touched = !!step && step.touch !== false && step.look !== "SEAT" && step.look !== "PEDALS";
      const side = line && touched ? sideOf(line.actor) : null;
      const near = spot !== null && arrived;
      let busy = false;
      const leaves = n.t > DEED_S + Math.max(1.1, step?.pulses ? step.pulses * 1.25 : 0);
      hand.forEach((o, i) => {
        const el = hands.current[i];
        if (!el) return;
        const mine = side === (i ? "R" : "L");
        const wants = near && mine && !leaves ? 1 : 0;
        if (spot && mine) {
          const tip = project(touchAt(spot, step.look === "MASK" || step.look === "STICK" ? "MID" : i ? "R" : "L", k, p));
          const wait = latest.current.still || n.t > DEED_S - 0.2 ? 0 : (1 - Math.cos(ms / 230)) * 4;
          const away = (1 - o.o) * big * 0.7 + wait - bump((n.t - DEED_S) * 1000) * 8;
          const x = tip.x + (i ? away : -away), y = tip.y + (1 - o.o) * big * 0.2;
          const ease = o.o < 0.05 ? 1 : 1 - Math.exp(-dt / 45);
          o.x += (x - o.x) * ease;
          o.y += (y - o.y) * ease;
        }
        o.o = toward(o.o, wants, dt / 220);
        if (o.o > 0) busy = true;
        el.style.opacity = String(smooth(o.o));
        el.style.transform = `translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px)`;
        el.style.fontSize = `${big}px`;
        const [glyph, who] = Array.from(el.children) as HTMLElement[];
        const over = step?.look === "SIGNS";
        glyph.style.transform = `translate(${i ? "-3%" : "-97%"}, -42%) rotate(${over ? (i ? 32 : -32) : i ? -8 : 8}deg)`;
        if (wants && line) {
          if (who.textContent !== line.actor) who.textContent = line.actor;
          const x = i ? big * 0.3 : -big * 0.3 - who.offsetWidth;
          who.style.left = `${Math.max(6 - o.x, Math.min(w - 6 - who.offsetWidth - o.x, x))}px`;
          who.style.top = `${Math.min(h - 6 - who.offsetHeight - o.y, big * (over ? 0.95 : 0.6))}px`;
        }
      });
      // What is being looked at: until it has been worked; a check, throughout.
      const due = near && step && (step.touch === false || n.t < DEED_S + 0.25) ? 1 : 0;
      halo = toward(halo, due, dt / 200);
      const el = ring.current;
      if (el) {
        el.style.opacity = String(halo);
        if (spot && cam && halo > 0) {
          const middle = touchAt(spot, "MID", k, p);
          const scale = cam.f / head.position.distanceTo(middle) / 1000;
          const mid = project(middle);
          const rw = Math.max(46, spot.size[0] * scale + 18), rh = Math.max(46, spot.size[1] * scale + 18);
          const pulse = latest.current.still ? 1 : 1 + 0.045 * Math.sin(ms / 190);
          el.style.width = `${rw}px`;
          el.style.height = `${rh}px`;
          el.style.borderRadius = `${Math.min(rw, rh, 120) / 2}px`;
          el.style.transform = `translate(${mid.x - rw / 2}px, ${mid.y - rh / 2}px) scale(${pulse})`;
          busy = true;
        }
      }
      return busy;
    };
    const place = () => {
      const { w, h } = size();
      const cut = deck.hidden(head.position) * SIDE;
      const [housing, ...units] = Array.from(faces.current?.children ?? [], (e) => (e as HTMLElement).style);
      if (!housing) return false;
      housing.visibility = "hidden";
      deck.faces.forEach((plane: Matrix4, i) => {
        const m = projectGlass(head, w, h, plane);
        units[i].visibility = m ? "visible" : "hidden";
        if (m) units[i].transform = glassTransform(m);
        units[i].clipPath = cut > 0.5 ? `inset(${cut}px 0 0 0)` : "";
      });
      return true;
    };

    // --- A frame ---
    let lastT = now();
    let painted = -Infinity;
    let dataT = -Infinity;
    let dataKey = "";
    let shown = 0;
    let shownT = 0;
    let told = false;
    let little = 1; // the PFD in the corner
    let idle = "";
    const draw = (ms: number) => {
      frame = requestAnimationFrame(draw);
      const { w, h } = size();
      if (!view || !model || !w || !h) return;
      const dt = Math.min(60, ms - lastT);
      lastT = ms;
      try {
        const n = craftNow(ms);
        const step = n.flow.steps[n.at];
        const line = step && lineOf(n.flow, step);
        const actor = line?.actor ?? "PF";
        const look: FlowControl = !step ? "AHEAD" : step.then && n.t >= thenS ? step.then : step.look;

        // Another thing to look at: the eye moves on.
        const on = `${look} ${sideOf(actor)}`;
        if (on !== seen) {
          from = cam;
          camT = ms;
          camMs = !cam || latest.current.still ? 0 : SWING_MS;
          seen = on;
        }
        const target = cameraTo(look, actor, n.craft);
        const k = camMs ? Math.min(1, (ms - camT) / camMs) : 1;
        cam = from && k < 1 ? blend(from, target, k) : target;
        aim(cam);

        // Its readings, and what moves on the deck.
        const spot = step && !DISPLAYS.includes(look) ? spotOf(aircraft, look, actor, n.craft) : null;
        const piece = step ? pieceOf(step.look, actor) : null;
        const pushes = step && step.touch !== false ? bump((n.t - DEED_S) * 1000) : 0;
        const p = step && KNOBS.includes(step.look) && step.by?.spd === null ? -0.35 * pushes : pushes;
        if (ms - painted >= PAINT_MS) {
          painted = ms;
          const s = sceneOf(aircraft, n.flow, n.at, n.t, seconds(n), n.craft);
          // Held and still: nothing to draw again.
          const key = JSON.stringify([s.gauges, s.live, cam.eye, cam.f, cam.yaw, cam.pitch, w, h]);
          if (key !== idle || shown < 40) {
            idle = key;
            model.show({ ...s.gauges, pose: poseIn(s.live), altFt: s.altFt, vsFpm: s.vsFpm, stbyKt: s.live.stbyKt, brakePsi: n.craft.psi });
            setSample(s.live);
            pose = poseIn(s.live);
            fresh = true;
          }
          if (ms - dataT >= DATA_MS) {
            const next = JSON.stringify([s.glass, s.gauges]);
            dataT = ms;
            if (next !== dataKey) {
              dataKey = next;
              setScene({ glass: s.glass, gauges: s.gauges });
            }
          }
        }
        for (const [id, o] of pieces) o.group.matrix.copy(moveMatrix(o.spot, thrownBy(id, n.craft), id === piece ? p : 0));
        if (fresh || k < 1 || pushes) {
          view.renderCockpit(pose!, model.cabin, head);
          fresh = false;
        }
        const placed = place();
        lay(n, spot, piece ? thrownBy(piece, n.craft) : 0, piece ? p : 0, k > 0.86, ms, dt);

        // The PFD in the corner, but where it is looked at itself.
        little = toward(little, DISPLAYS.includes(look) ? 0 : 1, dt / 220);
        if (inset.current) {
          inset.current.style.opacity = String(smooth(little));
          inset.current.style.visibility = little > 0 ? "visible" : "hidden";
          // Away from the hand; the FCU's windows are over its knobs.
          const right = sideOf(actor) === "L";
          const x = right ? w - inset.current.offsetWidth - 12 : 12;
          inset.current.style.transform = `translateX(${x}px)`;
        }
        if (psi.current) {
          const value = n.craft.psi;
          psi.current.style.opacity = value > 20 ? "1" : "0";
          if (value > 20) psi.current.textContent = `BRAKES ${Math.round(value / 50) * 50} PSI`;
        }
        if (!told && placed) {
          told = deckSettled(++shown, ms - shownT);
          shownT = ms;
          if (told) void latest.current.onReady();
        } else if (told) shown++;
      } catch (e) {
        console.error(e);
        fail();
      }
    };
    let pose: ReturnType<typeof poseIn> | undefined;
    let fresh = true;
    // The clock the displays flash by: goes on only as the flow does.
    const seconds = (n: { flow: { id: string }; at: number; t: number }) => (n.at + 1) * 10 + n.t;

    const resize = () => {
      const { w, h } = size();
      if (!w || !h) return;
      view?.setSize(w, h, Math.min(w * h > 450_000 ? 1.5 : 2, window.devicePixelRatio || 1));
      setWide(Math.round(Math.max(118, Math.min(230, Math.min(w * 0.36, h * 0.36)))));
      idle = "";
    };
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    void (async () => {
      const weather = weatherOf(flowById(latest.current.flow)!);
      view = await (clear ? DeckView : Windshield3D).create(c, { onLost: fail });
      if (gone) return view.dispose();
      view.setWeather(weather);
      model = await deck.load(weather);
      if (gone) return model.dispose();
      for (const [id, spot] of pieceSpots(aircraft)) pieces.set(id, { spot, group: new Group() });
      dispose = carve(model.cabin, [...pieces.values()], PLACES[aircraft].still).dispose;
      resize();
      frame = requestAnimationFrame(draw);
    })().catch((e) => {
      console.error(e);
      fail();
    });
    return () => {
      gone = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      dispose?.();
      model?.dispose();
      view?.dispose();
    };
    // Made once for an aircraft and a flow: the rest reaches it through `latest`.
  }, [aircraft, flowId, clear]);

  return (
    <div
      aria-hidden // the card under it says the same
      style={{ position: "absolute", inset: 0, overflow: "hidden", background: clear ? "transparent" : "#0c141c", userSelect: "none", WebkitUserSelect: "none", touchAction: "none" }}
    >
      <canvas ref={canvas} style={{ width: "100%", height: "100%", display: "block" }} />
      {scene && sample && (
        <div ref={faces} style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
          <Glass data={scene.glass} sample={sample} floating={false} navGap={0} gauges={scene.gauges} />
        </div>
      )}
      <div
        ref={ring}
        style={{ position: "absolute", left: 0, top: 0, boxSizing: "border-box", border: `3px solid ${UI.coach}`, boxShadow: `0 0 18px ${UI.coach}66`, opacity: 0, pointerEvents: "none" }}
      />
      {["👉🏻", "👈🏻"].map((glyph, i) => (
        <div
          key={glyph}
          ref={(el) => {
            hands.current[i] = el;
          }}
          style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, opacity: 0, pointerEvents: "none" }}
        >
          <div style={{ position: "absolute", lineHeight: 1, transformOrigin: i ? "3% 42%" : "97% 42%", filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.45))" }}>{glyph}</div>
          <div style={{ position: "absolute", ...chip }} />
        </div>
      ))}
      {scene && sample && wide > 0 && (
        <div
          ref={inset}
          style={{ position: "absolute", left: 0, bottom: foot + 12, transition: "transform 320ms ease", width: wide, height: wide, borderRadius: 12, overflow: "hidden", background: "#000", boxShadow: "0 0 0 3px #1b2027, 0 0 0 4px #56616c, 0 10px 24px rgba(0,0,0,0.5)", pointerEvents: "none" }}
        >
          <Corner size={wide} sample={sample} glass={scene.glass} />
        </div>
      )}
      <div ref={psi} style={{ position: "absolute", right: 14, bottom: foot + 14, opacity: 0, transition: "opacity 200ms", ...chip }} />
    </div>
  );
}

const chip: React.CSSProperties = {
  whiteSpace: "nowrap",
  padding: "4px 11px",
  borderRadius: 14,
  background: "rgba(0,0,0,0.78)",
  color: UI.text,
  font: '600 14px -apple-system, system-ui, "Helvetica Neue", Arial, sans-serif',
  fontVariantNumeric: "tabular-nums",
};

function Corner({ size, sample, glass }: { size: number; sample: PfdLive; glass: Scene["glass"] }) {
  const live = useSharedValue(sample);
  useEffect(() => {
    live.set(sample);
  }, [live, sample]);
  return <PFD width={size} height={size} live={live} data={glass.pfd} ls={glass.ls} altLaw={glass.altLaw} leverMct={glass.leverMct} />;
}
