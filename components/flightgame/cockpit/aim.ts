// Where the pilot looks in the 3D cockpit, for Unity to draw what is outside
// behind it (outside/unity/UnityCockpit.tsx). The look is made in the web
// view, which draws the deck; Unity hears of it a moment later. Drawn at once,
// the window frames would run ahead of the land behind them at every drag, so
// the deck is drawn that moment late too, as long as the message takes.
// Pure, tested in components/__tests__/cockpitAim.test.ts.
import type { Station } from "./a350Layout";

// Degrees right and up of the nose; `fov` the lens, top to bottom.
export type Aim = { view: Station; yaw: number; pitch: number; fov: number };

// Unity's OnHead (Windshield.cs): `x` the eye's place right of the middle, m.
export const headCsv = (a: Aim, x: number) => [a.yaw.toFixed(3), a.pitch.toFixed(3), a.fov.toFixed(3), x.toFixed(3)].join(",");

const FIRST_TRIP_MS = 30; // there and back, until one is timed
const UNITY_MS = 10; // from its message to Unity's next frame, about
const LATE_MAX_MS = 80; // a busy phone: rather a little apart than a slow look

export class AimTrack {
  private past: { aim: Aim; t: number }[] = [];
  private trip = FIRST_TRIP_MS;

  // Where the pilot looks at `t`, ms, a frame at a time; whether Unity must
  // be told (it has moved).
  push(aim: Aim, t: number): boolean {
    const last = this.past[this.past.length - 1]?.aim;
    this.past.push({ aim, t });
    while (this.past.length > 2 && this.past[1].t <= t - LATE_MAX_MS) this.past.shift();
    return !last || last.view !== aim.view || last.yaw !== aim.yaw || last.pitch !== aim.pitch || last.fov !== aim.fov;
  }

  // Unity's message went and its answer came back in `ms`.
  timed(ms: number) {
    this.trip += (ms - this.trip) * 0.1;
  }

  get lateMs() {
    return Math.min(LATE_MAX_MS, this.trip / 2 + UNITY_MS);
  }

  // The look to draw the deck with at `now`: Unity's.
  at(now: number): Aim {
    const t = now - this.lateMs;
    const p = this.past;
    let i = p.length - 1;
    while (i > 0 && p[i].t > t) i--;
    const a = p[i], b = p[i + 1];
    // From one seat to another there is no way between.
    if (!b || a.t >= t || a.aim.view !== b.aim.view) return a.aim;
    const k = (t - a.t) / (b.t - a.t);
    const on = (x: number, y: number) => x + (y - x) * k;
    return { view: a.aim.view, yaw: on(a.aim.yaw, b.aim.yaw), pitch: on(a.aim.pitch, b.aim.pitch), fov: on(a.aim.fov, b.aim.fov) };
  }
}
