import { useEffect, useRef } from "react";

import type { SimClock, Tick } from "@/sim/core/clock";

// Drives a SimClock from requestAnimationFrame: each frame feeds the real
// elapsed time (the clock applies speed, pause and the stall cap), runs the
// due steps, then calls onFrame (publish to the store).
export function useSimLoop(clock: SimClock, tick: Tick, onFrame: () => void): void {
  const tickRef = useRef(tick);
  tickRef.current = tick;
  const frameRef = useRef(onFrame);
  frameRef.current = onFrame;

  useEffect(() => {
    let raf = 0;
    let last: number | null = null;
    const loop = (now: number) => {
      if (last !== null) {
        clock.advance((now - last) / 1000, (dt, t) => tickRef.current(dt, t));
        frameRef.current();
      }
      last = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [clock]);
}
