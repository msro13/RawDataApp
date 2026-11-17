import { useEffect, useRef } from "react";

const FIXED_DT = 1 / 60;
const MAX_ACCUM_S = 0.25;

// tick runs the simulation in fixed steps; frame, once per animation frame
// after them, shows it. The steps do not line up with the screen's frames
// (a frame can get none or two, and many phones refresh at 90 or 120 Hz),
// so frame gets how far the time is between the last two steps, 0 to 1,
// to show the state in between: what moves then moves evenly.
export function useGameLoop(
  tick: (dt: number) => void,
  frame?: (alpha: number) => void,
  enabled: boolean = true
): void {
  // The latest callbacks, for the loop (set after each render: a ref is not
  // to be written while rendering).
  const tickRef = useRef(tick);
  const frameRef = useRef(frame);
  useEffect(() => {
    tickRef.current = tick;
    frameRef.current = frame;
  });

  useEffect(() => {
    if (!enabled) return;

    let rafId: number | null = null;
    let last: number | null = null;
    let accumulator = 0;

    const loop = (now: number) => {
      if (last != null) {
        let elapsed = (now - last) / 1000;
        if (elapsed > MAX_ACCUM_S) elapsed = MAX_ACCUM_S;
        accumulator += elapsed;
        while (accumulator >= FIXED_DT) {
          tickRef.current(FIXED_DT);
          accumulator -= FIXED_DT;
        }
        frameRef.current?.(accumulator / FIXED_DT);
      }
      last = now;
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId != null) cancelAnimationFrame(rafId);
    };
  }, [enabled]);
}
