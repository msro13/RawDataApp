import { filmTime } from "./clip";

// The slider and telemetry use seconds relative to touchdown. Playback
// spends 2.5 seconds per second of flight between -1 and +1.
export function elapsedAt(start: number, t: number) {
  return t - start + 1.5 * Math.max(0, Math.min(t, 1) - Math.max(start, -1));
}

export class Playback {
  time: number;
  playing = true;
  private origin: number | null = null;

  constructor(readonly start: number, readonly end: number) {
    this.time = start;
  }

  seek(t: number) {
    this.time = Math.max(this.start, Math.min(this.end, t));
    this.playing = false;
  }

  play(now: number, restart = false) {
    if (restart || this.time >= this.end) this.time = this.start;
    this.origin = now - elapsedAt(this.start, this.time) * 1000;
    this.playing = true;
  }

  at(now: number) {
    if (!this.playing) return this.time;
    this.origin ??= now + 250;
    this.time = Math.min(this.end, filmTime(this.start, Math.max(0, now - this.origin) / 1000));
    if (this.time === this.end) this.playing = false;
    return this.time;
  }
}
