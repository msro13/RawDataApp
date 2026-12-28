"use dom";

import React, { useEffect, useRef } from "react";
import type { DOMProps } from "expo/dom";
import { PerspectiveCamera } from "three";

import { Windshield3D } from "../../outside/three/Windshield3D";
import { INK } from "../../theme";
import { deckSettled } from "../deckReady";
import { eased, isTap, type Tap } from "../look";
import { makeDeck, parkedPose, weather } from "./deck";
import type { Indications, StepId } from "./flow";
import { aim, cue, focusOf, hit, viewOf, type View } from "./targets";

type Props = {
  id: StepId | null;
  panel: Indications;
  interactive: boolean;
  done: boolean;
  reduceMotion: boolean;
  onSelect: (id: StepId) => Promise<void>;
  onReady: () => Promise<void>;
  onFailed: () => Promise<void>;
  dom?: DOMProps;
};

// Draw on change only. A stopped clock and a stationary camera need no GPU.
export default function PrepCanvas(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const redraw = useRef<() => void>(undefined);
  useEffect(() => {
    latest.current = props;
    redraw.current?.();
  }, [props]);

  useEffect(() => {
    const c = canvas.current, mark = ring.current;
    if (!c || !mark) return;
    let gone = false, frame = 0, shown = 0, last = 0, ready = false;
    let world: Windshield3D | undefined;
    let deck: Awaited<ReturnType<typeof makeDeck>> | undefined;
    const head = new PerspectiveCamera(60, 1, 0.02, 10);
    let previous: View | undefined, target: View | undefined, at: View | undefined;
    let started = 0, w = 0, h = 0, focused: StepId | null = null;
    let stamp = "";
    let spot: ReturnType<typeof cue> | null = null;
    let press: Tap | null = null;
    let zoom = 1;
    const fail = () => {
      if (!gone) void latest.current.onFailed();
    };
    function schedule() {
      if (!gone && !frame) frame = requestAnimationFrame(draw);
    }
    const draw = (now: number) => {
      frame = 0;
      if (!world || !deck || !c.clientWidth || !c.clientHeight) return;
      try {
        const { id, panel, done, reduceMotion, interactive } = latest.current;
        const resized = w !== c.clientWidth || h !== c.clientHeight;
        if (resized) {
          w = c.clientWidth;
          h = c.clientHeight;
          world.setSize(w, h, Math.min(2, window.devicePixelRatio || 1));
        }
        const key = JSON.stringify(panel);
        if (stamp !== key) {
          deck.show(panel);
          stamp = key;
        }
        if (id !== focused || resized || !target) {
          previous = id === focused || reduceMotion ? undefined : at;
          target = viewOf(id, w, h);
          focused = id;
          started = now;
          zoom = 1;
          press = null;
        }
        at = target;
        if (previous) {
          const k = eased((now - started) / 650);
          if (k < 1 && !previous.eye.equals(target.eye)) {
            const distance = previous.eye.distanceTo(target.eye);
            const widen = previous.pitch === target.pitch ? 1 + Math.sin(k * Math.PI) * distance * 3 : 1;
            at = {
              eye: previous.eye.clone().lerp(target.eye, k),
              pitch: previous.pitch + (target.pitch - previous.pitch) * k,
              focal: previous.focal * (target.focal / previous.focal) ** k / widen,
            };
            schedule();
          } else previous = undefined;
        }
        aim(head, at, w, h);
        // Zoom about the highlighted fitting, keeping it in reach.
        if (id && zoom !== 1) {
          const centre = cue(head, focusOf(id), w, h);
          head.setViewOffset(w * zoom, h * zoom, centre.x * (zoom - 1), centre.y * (zoom - 1), w, h);
        }
        world.renderCockpit(parkedPose, deck.cabin, head);
        spot = id && !previous && id !== "fwc" ? cue(head, focusOf(id), w, h) : null;
        if (head.view?.enabled) head.clearViewOffset();
        c.style.cursor = interactive && spot ? "pointer" : "default";
        mark.hidden = !spot;
        if (spot) {
          const { x, y, radius } = spot;
          // Leave a gap over the detent labels to the right of a switch.
          const toggle = id && ["strobe", "nav", "belts", "smoking", "exit"].includes(id);
          Object.assign(mark.style, {
            transform: `translate(${x - radius}px, ${y - radius}px)`,
            width: radius * 2 + "px", height: radius * 2 + "px",
            borderColor: done ? INK.strong : INK.good,
            clipPath: toggle ? "polygon(-10% -10%,110% -10%,110% 18%,60% 18%,60% 82%,110% 82%,110% 110%,-10% 110%)" : "",
          });
        }
        if (!ready) {
          ready = deckSettled(++shown, now - last);
          last = now;
          if (ready) void latest.current.onReady();
          else schedule();
        }
      } catch (error) {
        console.warn("Cockpit preparation could not draw the deck", error);
        fail();
      }
    };

    const fingers = new Map<number, PointerEvent>();
    const distance = () => {
      const [a, b] = fingers.values();
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    const magnify = (factor: number) => {
      if (!focused || previous) return;
      zoom = Math.max(0.35, Math.min(3, zoom * factor));
      schedule();
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || fingers.size >= 2) return;
      fingers.set(e.pointerId, e);
      c.setPointerCapture(e.pointerId);
      press = fingers.size === 1 && spot ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
    };
    const move = (e: PointerEvent) => {
      if (fingers.size !== 2 || !fingers.has(e.pointerId)) return;
      const before = distance();
      fingers.set(e.pointerId, e);
      if (before >= 1) magnify(distance() / before);
    };
    const up = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId)) return;
      const { id, interactive, onSelect } = latest.current;
      const tap = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (e.type === "pointerup" && id && interactive && id === focused && spot && press && isTap(press, tap)) {
        const rect = c.getBoundingClientRect();
        if (hit(spot, tap.x - rect.left, tap.y - rect.top)) void onSelect(id);
      }
      press = null;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      magnify(Math.exp(-e.deltaY * 0.002));
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("lostpointercapture", up);
    c.addEventListener("wheel", wheel, { passive: false });
    const observer = new ResizeObserver(schedule);
    observer.observe(c);
    redraw.current = schedule;
    Windshield3D.create(c, { onLost: fail }).then(async renderer => {
      if (gone) return renderer.dispose();
      world = renderer;
      world.setWeather(weather);
      const made = await makeDeck();
      if (gone) return made.dispose();
      deck = made;
      schedule();
    }).catch(fail);
    return () => {
      gone = true;
      redraw.current = undefined;
      cancelAnimationFrame(frame);
      observer.disconnect();
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      c.removeEventListener("lostpointercapture", up);
      c.removeEventListener("wheel", wheel);
      deck?.dispose();
      world?.dispose();
    };
  }, []);

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", userSelect: "none", touchAction: "none" }}>
      <canvas ref={canvas} aria-label="A320 cockpit" style={{ width: "100%", height: "100%", display: "block", touchAction: "none" }} />
      <div ref={ring} hidden aria-hidden style={{ position: "absolute", top: 0, left: 0, boxSizing: "border-box", borderRadius: "50%",
        border: "3px solid", boxShadow: "0 0 0 2px rgba(0,0,0,.72), inset 0 0 0 1px rgba(0,0,0,.6)", pointerEvents: "none" }} />
    </div>
  );
}
