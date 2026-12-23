// The aircraft's pose on its way to the app's web view (OutsideView.tsx to
// OutsideCanvas.tsx): about 30 a second, each with the time it was read at,
// by the app's clock. They do not arrive evenly (the app's JS thread also
// runs the simulation), so the view is not drawn from when they arrive: it
// plays them back by their own times, one sending interval behind, between
// the two poses around that moment; when the next is late, it carries on
// from the last two at their true rate, for a tenth of a second at most.
// The two clocks' difference is taken from the quickest trip seen.
// Pure: no React, no DOM.
import type { OutsidePose } from "./scene";

export const SEND_MS = 33;
export const DELAY_MS = SEND_MS;
export const AHEAD_MAX_MS = 100;
const GAP_MS = 250; // longer without a pose: a pause, not carried across
const JUMP_M = 50; // further in one step: a reset
const KEEP = 4;
const SLEW_MS = 0.05;
const DRIFT_MS = 0.02; // a pose: the quickest trip is forgotten slowly, as clocks drift

type Stamped = { pose: OutsidePose; t: number };

const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

// From a to b and on: k 0 at a, 1 at b, beyond 1 past b.
function along(a: OutsidePose, b: OutsidePose, k: number): OutsidePose {
  const on = (x: number, y: number) => x + (y - x) * k;
  return {
    simSeconds: a.simSeconds !== undefined && b.simSeconds !== undefined ? on(a.simSeconds, b.simSeconds) : b.simSeconds,
    taxiSeconds: a.taxiSeconds !== undefined && b.taxiSeconds !== undefined ? on(a.taxiSeconds, b.taxiSeconds) : b.taxiSeconds,
    iasKt: a.iasKt !== undefined && b.iasKt !== undefined ? on(a.iasKt, b.iasKt) : b.iasKt,
    northM: on(a.northM, b.northM),
    eastM: on(a.eastM, b.eastM),
    heightFt: on(a.heightFt, b.heightFt),
    eyeFt: a.eyeFt !== undefined && b.eyeFt !== undefined ? on(a.eyeFt, b.eyeFt) : b.eyeFt,
    headingDeg: a.headingDeg + wrap180(b.headingDeg - a.headingDeg) * k,
    pitchDeg: on(a.pitchDeg, b.pitchDeg),
    bankDeg: on(a.bankDeg, b.bankDeg),
  };
}

export class PoseTrack {
  private buf: Stamped[] = [];
  private offset = Infinity; // the view's clock less the app's, as the quickest trip has it
  private shown: number | null = null; // the one drawn with: it follows a little a frame

  // A pose read at `t` (the app's clock, ms) that came at `arrival` (the
  // view's).
  push(pose: OutsidePose, t: number, arrival: number): void {
    const last = this.buf[this.buf.length - 1];
    if (last) {
      if (t <= last.t) return;
      if (t - last.t > GAP_MS || Math.hypot(pose.northM - last.pose.northM, pose.eastM - last.pose.eastM) > JUMP_M) {
        this.buf = [];
        this.shown = null;
      }
    }
    this.offset = Math.min(arrival - t, this.offset + DRIFT_MS);
    this.buf.push({ pose, t });
    if (this.buf.length > KEEP) this.buf.shift();
  }

  // The pose to draw at `now` (the view's clock); null before the first.
  at(now: number): OutsidePose | null {
    const b = this.buf;
    const n = b.length;
    if (n === 0) return null;
    if (n === 1) return b[0].pose;
    // A quicker trip must not jerk the view: a frame takes up at most a
    // twentieth of a millisecond of it.
    this.shown = this.shown === null ? this.offset : this.shown + Math.min(SLEW_MS, Math.max(-SLEW_MS, this.offset - this.shown));
    const t = now - this.shown - DELAY_MS;
    const last = b[n - 1];
    if (t >= last.t) {
      const prev = b[n - 2];
      return along(prev.pose, last.pose, 1 + Math.min(t - last.t, AHEAD_MAX_MS) / (last.t - prev.t));
    }
    for (let i = n - 2; i >= 0; i--) {
      if (t >= b[i].t) return along(b[i].pose, b[i + 1].pose, (t - b[i].t) / (b[i + 1].t - b[i].t));
    }
    return b[0].pose;
  }
}

// Frames that come late and unevenly look worse than every other frame
// drawn evenly, so the 3D view then halves its rate for a while
// (WindshieldCanvas.tsx). Frames that come slowly but evenly are the
// screen's own pace (an iPhone in Low Power Mode gives a web view 30 a
// second): halving those would only show 15.
export const SLOW_MS = 19;
export const UNEVEN_MS = 3;
const HOLD_MS = 4000;
const HOLD_MAX_MS = 64_000;

export class FramePacer {
  private last = 0;
  private interval = 0; // ms, smoothed; 0: not known yet
  private uneven = 0; // ms, how far frames stray from it, smoothed
  private halfUntil = 0;
  private hold = HOLD_MS;
  private odd = false;

  // A frame at `t` (ms): whether to draw it.
  draw(t: number): boolean {
    if (this.last > 0) {
      const dt = Math.min(t - this.last, 100);
      if (this.interval === 0) this.interval = dt;
      this.uneven += (Math.abs(dt - this.interval) - this.uneven) * 0.05;
      this.interval += (dt - this.interval) * 0.05;
    }
    this.last = t;
    if (this.halfUntil < t && this.interval > SLOW_MS && this.uneven > UNEVEN_MS) {
      // Tried at full rate again and late at once: half for twice as long.
      this.hold = this.halfUntil > 0 && t - this.halfUntil < HOLD_MS ? Math.min(this.hold * 2, HOLD_MAX_MS) : HOLD_MS;
      this.halfUntil = t + this.hold;
      this.interval = 0;
      this.uneven = 0;
    }
    this.odd = !this.odd;
    return !(this.halfUntil > t && this.odd);
  }
}
