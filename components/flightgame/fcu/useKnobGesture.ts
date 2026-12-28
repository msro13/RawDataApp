// An FCU knob on the touch screen (decided 20 Nov 2026, the user): a swipe
// across it turns it, a click every STEP_PT, a quick swipe's clicks counted
// FAST times; a tap pushes it; a swipe down pulls it (a swipe up pushes it
// too). A light tick for each click, a firmer one for a push or a pull. On
// the glareshield's FCU (decided 21 Nov 2026) the knob is its window: the
// gesture is the window's, and `active` says while a finger is on it.
import { useEffect, useMemo, useRef, useState } from "react";
import { usePanGesture } from "react-native-gesture-handler";

import { detent, knobTick } from "../haptics";

const STEP_PT = 7; // a click every 7 pt across
const TAP_PT = 6; // within this a touch is a tap
const PULL_PT = 16; // a swipe down (up) this far pulls (pushes)
const FAST_PT_S = 700; // a swipe this fast counts its clicks FAST times
export const FAST = 5;

type Handlers = {
  onTurn: (clicks: number) => void;
  onPush: () => void;
  onPull: () => void;
  onTap?: () => void; // where a tap is not a push
};

export type Slop = { top: number; bottom: number; left: number; right: number };

export function useKnobGesture(handlers: Handlers, slop: Slop) {
  const { top, bottom, left, right } = slop;
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  const [active, setActive] = useState(false);
  const gesture = useRef({ mode: null as null | "turn" | "axial", consumed: 0 });

  // The gesture hook's API (react-native-gesture-handler 3), its callbacks
  // on the JS thread, as the levers'.
  const pan = usePanGesture(
    useMemo(
      () => ({
        runOnJS: true,
        minDistance: 0,
        hitSlop: { top, bottom, left, right },
        onBegin: () => {
          gesture.current = { mode: null, consumed: 0 };
          setActive(true);
        },
        onUpdate: (e: { translationX: number; translationY: number; velocityX: number }) => {
          const g = gesture.current;
          const ax = Math.abs(e.translationX);
          const ay = Math.abs(e.translationY);
          if (g.mode === null) {
            if (ax >= TAP_PT && ax >= ay) g.mode = "turn";
            else if (ay >= TAP_PT) g.mode = "axial";
          }
          if (g.mode !== "turn") return;
          const total = Math.trunc(e.translationX / STEP_PT);
          const n = total - g.consumed;
          if (n === 0) return;
          g.consumed = total;
          knobTick();
          latest.current.onTurn(n * (Math.abs(e.velocityX) > FAST_PT_S ? FAST : 1));
        },
        onDeactivate: (e: { translationY: number }) => {
          const g = gesture.current;
          if (g.mode === null) {
            detent(true);
            (latest.current.onTap ?? latest.current.onPush)();
          } else if (g.mode === "axial") {
            if (e.translationY >= PULL_PT) {
              detent(true);
              latest.current.onPull();
            } else if (e.translationY <= -PULL_PT) {
              detent(true);
              latest.current.onPush();
            }
          }
        },
        onFinalize: () => setActive(false),
      }),
      [top, bottom, left, right]
    )
  );
  return { pan, active };
}
