// The replay's playback clock and camera, for whichever renderer draws it
// (ReplayCanvas.tsx, outside/unity/UnityReplay.tsx): the controls' commands,
// the clip's own film, what to draw now, and when to tell the controls.
import type { ReplayTrack } from "@/sim/game/replay";

import type { ReplayGestures } from "./gestures";
import { Playback } from "./playback";
import { endOf, NO_LOOK, startOf, type CameraMode, type Look } from "./shot";

const REPORT_MS = 80; // the controls follow the clock this often
const CLIP_FROM_S = -4;
const CLIP_TO_S = 3;

export type Moment = { t: number; look: Look; ghost: boolean; mode: CameraMode };
type Progress = (time: number, playing: boolean, touched: boolean) => void;

export class Director {
  filming = false; // recording a clip, which plays its own film
  private player: Playback;
  private clip: Playback;
  private ghost = false;
  private last = 0;
  private sent = -Infinity;
  private drawn: { t: number; look: Look } | null = null;

  constructor(track: ReplayTrack, private gestures: ReplayGestures, private onProgress: Progress) {
    this.player = new Playback(startOf(track), endOf(track));
    this.clip = new Playback(Math.max(CLIP_FROM_S, this.player.start), Math.min(CLIP_TO_S, this.player.end));
  }

  private get current() { return this.filming ? this.clip : this.player; }

  report(now: number) {
    this.sent = now;
    this.onProgress(this.current.time, this.current.playing, this.gestures.used);
  }

  play(now: number, restart: boolean) { this.player.play(now, restart); this.report(now); }
  pause(now: number) { this.player.seek(this.player.time); this.report(now); }
  seek(now: number, t: number) { this.player.seek(t); this.report(now); }
  compare(now: number, show: boolean) { this.ghost = show; this.play(now, true); }
  centre() { this.gestures.centre(); }
  runway(on: boolean) { this.gestures.select(on ? "runway" : "follow"); this.redraw(); }
  // The size or something else of the picture has changed.
  redraw() { this.drawn = null; }

  startClip(now: number) {
    this.player.seek(this.player.time);
    this.clip.play(now, true);
    this.filming = true;
    this.redraw();
  }

  endClip(now: number) {
    this.filming = false;
    this.redraw();
    this.report(now);
  }

  // What to draw now, null when it is as it was: a paused or finished replay
  // only needs another draw after a seek, a camera move or a resize.
  step(now: number): Moment | null {
    const { current, filming, gestures } = this;
    const playing = current.playing;
    const t = current.at(now);
    gestures.step(Math.min(0.1, (now - this.last) / 1000));
    this.last = now;
    const look = filming ? NO_LOOK : gestures.look;
    const same = !playing && !filming && this.drawn?.t === t && this.drawn.look === look;
    this.drawn = { t, look };
    if (playing && (!current.playing || now - this.sent >= REPORT_MS)) this.report(now);
    return same ? null : { t, look, ghost: !filming && this.ghost, mode: gestures.mode };
  }

  // The clip's film has run to its end.
  get clipOver() { return this.filming && !this.clip.playing; }
}
