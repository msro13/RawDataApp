// Plays the flight game's sound through the Web Audio API: react-native-audio-api
// on the phone, the browser's own on the web. Each continuous sound is a
// loop whose gain and rate follow the mix; the touchdown and gear locks are
// one-shots; the callouts and alerts take turns on one voice channel, the
// most urgent first; the repetitive chime loops while a warning that sounds
// it lasts (L/G GEAR NOT DOWN, OVERSPEED).
import { Platform } from "react-native";
import { Asset } from "expo-asset";
import {
  AudioContext,
  AudioManager,
  type AudioBuffer,
  type AudioBufferSourceNode,
  type GainNode,
  type StereoPannerNode,
} from "react-native-audio-api";

import type { CrowdSound } from "@/data/feel";
import type { Phrase, Say } from "@/sim/aircraft/aural";

import { A320_LOOPS, A350_LOOPS, CFM, CFM_RIGHT, type LoopName, type Mix, type SoundEvents } from "./mix";
import { sweepAt, WIPERS } from "../outside/rain";
import type { Rain } from "../setup/conditions";

const RAIN = require("@/assets/sound/rain.wav");
const WIPER = require("@/assets/sound/wiper.wav");

const LOOPS: Record<LoopName, number> = {
  idle: require("@/assets/sound/a320/idle.wav"),
  approach: require("@/assets/sound/a320/approach.wav"),
  climb: require("@/assets/sound/a320/climb.wav"),
  takeoff: require("@/assets/sound/a320/takeoff.wav"),
  idleRight: require("@/assets/sound/a320/idleRight.wav"),
  approachRight: require("@/assets/sound/a320/approachRight.wav"),
  climbRight: require("@/assets/sound/a320/climbRight.wav"),
  takeoffRight: require("@/assets/sound/a320/takeoffRight.wav"),
  wind: require("@/assets/sound/a320/wind.wav"),
  gear: require("@/assets/sound/a320/gear.wav"),
  flaps: require("@/assets/sound/a320/flaps.wav"),
  engine: require("@/assets/sound/engine.wav"),
  buffet: require("@/assets/sound/buffet.wav"),
  runway: require("@/assets/sound/runway.wav"),
  reverse: require("@/assets/sound/reverse.wav"),
  hydraulic: require("@/assets/sound/hydraulic.wav"),
};
const VOICES: Record<Phrase, number> = {
  "2500": require("@/assets/sound/v_2500.wav"),
  "1000": require("@/assets/sound/v_1000.wav"),
  "400": require("@/assets/sound/v_400.wav"),
  "100": require("@/assets/sound/v_100.wav"),
  "50": require("@/assets/sound/v_50.wav"),
  "40": require("@/assets/sound/v_40.wav"),
  "30": require("@/assets/sound/v_30.wav"),
  "20": require("@/assets/sound/v_20.wav"),
  "10": require("@/assets/sound/v_10.wav"),
  "5": require("@/assets/sound/v_5.wav"),
  "20 RETARD": require("@/assets/sound/v_20_retard.wav"),
  RETARD: require("@/assets/sound/v_retard.wav"),
  "HUNDRED ABOVE": require("@/assets/sound/v_hundred_above.wav"),
  MINIMUM: require("@/assets/sound/v_minimum.wav"),
  "SINK RATE": require("@/assets/sound/v_sink_rate.wav"),
  "PULL UP": require("@/assets/sound/v_pull_up.wav"),
  "TOO LOW GEAR": require("@/assets/sound/v_too_low_gear.wav"),
  "SPEED SPEED SPEED": require("@/assets/sound/v_speed.wav"),
  WINDSHEAR: require("@/assets/sound/v_windshear.wav"),
  "GO AROUND WINDSHEAR AHEAD": require("@/assets/sound/v_go_around_windshear_ahead.wav"),
  "MONITOR RADAR DISPLAY": require("@/assets/sound/v_monitor_radar_display.wav"),
  "TRAFFIC TRAFFIC": require("@/assets/sound/v_traffic_traffic.wav"),
  "CLIMB CLIMB": require("@/assets/sound/v_climb_climb.wav"),
  "DESCEND DESCEND": require("@/assets/sound/v_descend_descend.wav"),
  "CLEAR OF CONFLICT": require("@/assets/sound/v_clear_of_conflict.wav"),
  "TERRAIN AHEAD": require("@/assets/sound/v_terrain_ahead.wav"),
  "TERRAIN AHEAD PULL UP": require("@/assets/sound/v_terrain_ahead_pull_up.wav"),
  "GLIDE SLOPE": require("@/assets/sound/v_glide_slope.wav"),
  STALL: require("@/assets/sound/v_stall.wav"),
  "AUTOBRAKE OFF": require("@/assets/sound/v_autobrake_off.wav"),
  V1: require("@/assets/sound/v_v1.wav"),
};
const A320_ROLL = require("@/assets/sound/a320/roll.wav");
const A320_TOUCH = require("@/assets/sound/a320/touch.wav");
const A320_CLICK = require("@/assets/sound/a320/click.wav");
const TOUCHDOWN = require("@/assets/sound/touchdown.wav");
const GEAR_LOCK = require("@/assets/sound/gear_lock.wav");
// The cabin's reaction to the landing, by its load (data/feel.ts's crowd;
// the user's recordings, shaped by scripts/sound/crowd.py).
const CROWD: Record<CrowdSound, number> = {
  cheering_for_the_best: require("@/assets/sound/crowd_cheering_for_the_best.wav"),
  cheers: require("@/assets/sound/crowd_cheers.wav"),
  boo: require("@/assets/sound/crowd_boo.wav"),
  hard: require("@/assets/sound/crowd_hard.wav"),
  scream: require("@/assets/sound/crowd_scream.wav"),
};
const CRC = require("@/assets/sound/crc.wav");
// The autopilot's disconnection.
const CAVALRY = require("@/assets/sound/cavalry.wav");
// The warning computer's other sounds (sim/aircraft/fwc.ts).
const SINGLE_CHIME = require("@/assets/sound/single_chime.wav");
const TRIPLE_CLICK = require("@/assets/sound/triple_click.wav");
const C_CHORD = require("@/assets/sound/c_chord.wav");

// The most urgent first: the stall warning, the windshear warnings, the EGPWS, low energy,
// then the FWC's synthetic voice in the A32NX's order (RETARD, the minimum,
// heights). Windshear before the EGPWS is an estimate (the A32NX's FWC
// order); the TCAS after the EGPWS (TCAS II: the GPWS and windshear
// inhibit its aural), the predictive caution after them.
const PRIORITY: Record<Phrase, number> = {
  STALL: -3,
  WINDSHEAR: -2,
  "GO AROUND WINDSHEAR AHEAD": -1,
  "PULL UP": 0,
  "TERRAIN AHEAD PULL UP": 0,
  "SINK RATE": 1,
  "TERRAIN AHEAD": 1.5,
  "GLIDE SLOPE": 2.5,
  "TOO LOW GEAR": 2,
  "SPEED SPEED SPEED": 3,
  V1: 3,
  "CLIMB CLIMB": 3.5,
  "DESCEND DESCEND": 3.5,
  "MONITOR RADAR DISPLAY": 4,
  "TRAFFIC TRAFFIC": 5,
  "CLEAR OF CONFLICT": 5,
  "AUTOBRAKE OFF": 5,
  "20 RETARD": 6,
  RETARD: 7,
  "HUNDRED ABOVE": 8,
  MINIMUM: 8,
  "2500": 9,
  "1000": 9,
  "400": 9,
  "100": 9,
  "50": 9,
  "40": 9,
  "30": 9,
  "20": 9,
  "10": 9,
  "5": 9,
};

const MASTER = 0.6;
const STALE_S = 0.8; // a phrase not started by then has missed its moment
const GAP_S = 0.06; // between phrases
const LOOKAHEAD_S = 0.06; // a little more than the time between updates
const SMOOTH_S = 0.08; // time constant of the loops' gain and rate changes
const FADE_S = 5 * SMOOTH_S; // a stopped loop's fade, before it ends

export class GameSound {
  private readonly ctx: AudioContext;
  private readonly master: GainNode;
  private readonly voice: GainNode;
  private readonly engines = new Map<LoopName, StereoPannerNode>();
  private readonly loopNames: readonly LoopName[];
  private lastClick = -Infinity;
  private readonly gearBus: GainNode;
  private readonly chime: GainNode;
  private readonly buffers = new Map<number, AudioBuffer>();
  private loops: { name: LoopName; src: AudioBufferSourceNode; gain: GainNode }[] = [];
  private queue: (Say & { at: number })[] = [];
  private voiceFreeAt = 0;
  private crc: AudioBufferSourceNode | null = null;
  private cavalrySrc: AudioBufferSourceNode | null = null;
  private crowdSrc: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private pieceSrc: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private closed = false;
  private muted = false;
  private loaded = false;

  private rainLoop?: { src: AudioBufferSourceNode; gain: GainNode };
  private blade?: { src: AudioBufferSourceNode; gain: GainNode; start: number };

  constructor(private readonly rain: Rain = "off", private readonly a320 = true) {
    this.loopNames = a320 ? A320_LOOPS : A350_LOOPS;
    // iOS: a game's sound, silenced by the ring switch and mixed with other audio.
    if (Platform.OS === "ios") AudioManager.setAudioSessionOptions({ iosCategory: "ambient" });
    this.ctx = new AudioContext();
    this.master = this.bus(MASTER);
    // One equal-power panner per engine. Leave some of each engine in
    // both ears, as heard from the flight deck.
    if (a320) {
      for (const names of [CFM, CFM_RIGHT]) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = names === CFM ? -0.35 : 0.35;
        panner.connect(this.master);
        for (const name of names) this.engines.set(name, panner);
      }
    }
    this.voice = this.bus(1, this.master);
    this.gearBus = this.bus(0.5, this.master);
    this.chime = this.bus(0.5, this.master);
  }

  private bus(gain: number, to?: GainNode | StereoPannerNode): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = gain;
    g.connect(to ?? this.ctx.destination);
    return g;
  }

  private loopFile(name: LoopName): number {
    return this.a320 && name === "runway" ? A320_ROLL : LOOPS[name];
  }

  // Decode just the selected aircraft's sounds, then start the loops silent.
  async load(): Promise<void> {
    const all = [
      ...this.loopNames.map(name => this.loopFile(name)),
      ...(this.a320 ? [A320_TOUCH, A320_CLICK] : []),
      ...Object.values(VOICES),
      TOUCHDOWN,
      GEAR_LOCK,
      CRC,
      CAVALRY,
      SINGLE_CHIME,
      TRIPLE_CLICK,
      C_CHORD,
      ...Object.values(CROWD),
      ...(this.rain === "off" ? [] : [RAIN, WIPER]),
    ];
    await Promise.all(
      all.map(async (mod) => {
        this.buffers.set(mod, await this.decode(mod));
      })
    );
    if (this.closed) return;
    this.loaded = true;
    this.startLoops();
  }

  // A recording of many pieces, one after the other (the engine failure
  // practice's crew), decoded apart from the rest: one that will not decode
  // leaves the others.
  async add(mod: number): Promise<void> {
    const buffer = await this.decode(mod);
    if (!this.closed) this.buffers.set(mod, buffer);
  }

  // The phone's decoder reads the bundled asset; the browser fetches its URL.
  private decode(mod: number): Promise<AudioBuffer> {
    return this.ctx.decodeAudioData(Platform.OS === "web" ? Asset.fromModule(mod).uri : mod);
  }

  // One piece of it, now, from `from` for `length` seconds; the one before
  // it, if still heard, fades out.
  piece(mod: number, from: number, length: number): void {
    if (this.closed) return;
    this.hushPiece();
    const buffer = this.buffers.get(mod);
    if (!buffer) return;
    const gain = this.bus(1, this.master);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(gain);
    src.onEnded = () => {
      if (this.pieceSrc?.src === src) this.pieceSrc = null;
      gain.disconnect();
    };
    src.start(this.ctx.currentTime, from, length);
    this.pieceSrc = { src, gain };
  }

  hushPiece(): void {
    if (this.closed || !this.pieceSrc) return;
    const now = this.ctx.currentTime;
    this.pieceSrc.gain.gain.setTargetAtTime(0, now, 0.02);
    this.pieceSrc.src.stop(now + 0.1);
    this.pieceSrc = null;
  }

  // The player's clock, s; null while it stands still (the app away, or a
  // page that has not been tapped yet).
  get clock(): number | null {
    return this.closed || this.ctx.state !== "running" ? null : this.ctx.currentTime;
  }

  // Check after update(), so even a callout started this frame has priority.
  get aircraftSpeaking(): boolean {
    return this.queue.length > 0 || this.ctx.currentTime < this.voiceFreeAt;
  }

  // A continuous wash with individual impacts. Start each swish at its
  // actual phase, even if the first sound update came late or after a pause.
  rainfall(seconds: number, speedMS: number, crashed: boolean) {
    if (this.closed || this.muted || !this.loaded || this.rain === "off") return;
    const now = this.ctx.currentTime;
    if (crashed) return this.stopRain(now);
    if (!this.rainLoop) {
      const src = this.ctx.createBufferSource();
      const gain = this.bus(0, this.master);
      src.buffer = this.buffers.get(RAIN)!;
      src.loop = true;
      src.connect(gain);
      src.start(now);
      this.rainLoop = { src, gain };
    }
    const speed = Math.min(1.3, Math.max(0, speedMS / 75));
    const { src, gain } = this.rainLoop;
    gain.gain.setTargetAtTime(WIPERS[this.rain].gain * (0.56 + 0.44 * speed), now, SMOOTH_S);
    src.playbackRate.setTargetAtTime(0.82 + 0.18 * speed, now, SMOOTH_S);

    const { phase, travel, stroke } = sweepAt(this.rain, seconds);
    if (travel >= 2) return;
    const returning = travel >= 1;
    const elapsed = phase - (returning ? stroke : 0);
    const start = seconds - elapsed;
    if (this.blade && Math.abs(this.blade.start - start) < 0.001) return;
    const blade = this.ctx.createBufferSource();
    const bus = this.bus(returning ? 0.42 : 0.5, this.master);
    const buffer = this.buffers.get(WIPER)!;
    blade.buffer = buffer;
    blade.playbackRate.value = buffer.duration / stroke;
    blade.connect(bus);
    blade.onEnded = () => bus.disconnect();
    blade.start(now, elapsed * buffer.duration / stroke);
    this.blade = { src: blade, gain: bus, start };
  }

  private stopRain(now: number) {
    if (this.rainLoop) {
      const { src, gain } = this.rainLoop;
      gain.gain.setTargetAtTime(0, now, 0.025);
      src.onEnded = () => gain.disconnect();
      src.stop(now + 0.15);
      this.rainLoop = undefined;
    }
    this.blade?.gain.gain.setTargetAtTime(0, now, 0.015);
    this.blade = undefined;
  }

  // The loops, silent until the next update sets their gains.
  private startLoops(): void {
    const now = this.ctx.currentTime;
    this.loops = this.loopNames.map((name) => {
      const buffer = this.buffers.get(this.loopFile(name))!;
      const gain = this.bus(0, this.engines.get(name) ?? this.master);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(gain);
      src.start(now, Math.random() * buffer.duration);
      return { name, src, gain };
    });
  }

  // A fast turn can send several commands for the same physical detent.
  click(): void {
    if (!this.a320 || !this.loaded || this.muted) return;
    const now = this.clock;
    if (now === null || now - this.lastClick < 0.045) return;
    this.lastClick = now;
    this.play(A320_CLICK, this.gearBus, now);
  }

  update(mix: Mix, say: Say[], crc: boolean, overspeed: boolean, events: SoundEvents): void {
    if (this.closed || !this.loaded) return;
    if (this.loops.length === 0) this.startLoops();
    const now = this.ctx.currentTime;
    for (const { name, src, gain } of this.loops) {
      gain.gain.setTargetAtTime(mix[name].gain, now, SMOOTH_S);
      src.playbackRate.setTargetAtTime(mix[name].rate, now, SMOOTH_S);
    }
    const thump = events.damage ? 1 : events.touchdown ?? events.noseGear;
    if (thump !== undefined) {
      // The nose wheel must not lower the main wheels' still-audible impact.
      const bus = this.bus(thump, this.master);
      this.play(this.a320 && !events.damage ? A320_TOUCH : TOUCHDOWN, bus, now, () => bus.disconnect());
    }
    if (events.click) this.click();
    if (events.gearLock) this.play(GEAR_LOCK, this.gearBus, now);
    this.setChime(crc || overspeed, now);
    for (const s of say) {
      if (!this.queue.some((q) => q.phrase === s.phrase)) this.queue.push({ ...s, at: now });
    }
    this.speak(now);
  }

  // The cabin's reaction to the landing, once, over whatever plays. It
  // outlives the flight's reset (the report stops the simulation's sounds,
  // not the cabin's); the next one, or hushCrowd, ends it.
  crowd(sound: CrowdSound): void {
    if (this.closed) return;
    this.hushCrowd();
    const buffer = this.buffers.get(CROWD[sound]);
    if (!buffer) return;
    const gain = this.bus(1, this.master);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(gain);
    src.onEnded = () => gain.disconnect();
    src.start(this.ctx.currentTime);
    this.crowdSrc = { src, gain };
  }

  // Try again: the cabin falls quiet, faded rather than cut.
  hushCrowd(): void {
    if (this.closed || !this.crowdSrc) return;
    const now = this.ctx.currentTime;
    this.crowdSrc.gain.gain.setTargetAtTime(0, now, SMOOTH_S);
    this.crowdSrc.src.stop(now + FADE_S);
    this.crowdSrc = null;
  }

  // The warning computer's sounds this update (sim/aircraft/fwc.ts): the
  // cavalry charge once (the takeover pushbutton's 1.5 s), looping until
  // stopped, or stopped; the single chime, the triple click, the C-chord.
  attention(a: { cavalry: "SHORT" | "CONT" | "STOP" | null; singleChime: boolean; tripleClick: boolean; cChord: boolean }): void {
    if (this.closed) return;
    const now = this.ctx.currentTime;
    if (a.cavalry) {
      this.cavalrySrc?.stop(now);
      this.cavalrySrc = null;
      if (a.cavalry !== "STOP") {
        const buffer = this.buffers.get(CAVALRY);
        if (buffer) {
          const src = this.ctx.createBufferSource();
          src.buffer = buffer;
          src.loop = a.cavalry === "CONT";
          src.connect(this.chime);
          src.start(now);
          this.cavalrySrc = src;
        }
      }
    }
    if (a.singleChime) this.play(SINGLE_CHIME, this.chime, now);
    if (a.tripleClick) this.play(TRIPLE_CLICK, this.chime, now);
    if (a.cChord) this.play(C_CHORD, this.chime, now);
  }

  // After the game's reset, and when the simulation stops (a report, a
  // debrief): nothing left to say, the chime off, the loops faded out and
  // stopped, not left running silent (14 Dec 2026, the user: the engines
  // were still heard over the report after the replay); the next update
  // starts them again.
  reset(): void {
    if (this.closed) return;
    const now = this.ctx.currentTime;
    this.queue = [];
    this.lastClick = -Infinity;
    this.hushPiece();
    this.stopRain(now);
    this.setChime(false, now);
    this.cavalrySrc?.stop(now);
    this.cavalrySrc = null;
    for (const { src, gain } of this.loops) {
      gain.gain.setTargetAtTime(0, now, SMOOTH_S);
      src.onEnded = () => gain.disconnect();
      src.stop(now + FADE_S);
    }
    this.loops = [];
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.stopRain(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(muted ? 0 : MASTER, this.ctx.currentTime, 0.03);
  }

  resume(): void {
    if (!this.closed && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }

  suspend(): void {
    if (!this.closed) this.ctx.suspend().catch(() => {});
  }

  close(): void {
    this.closed = true;
    this.ctx.close().catch(() => {});
  }

  // Plays a sound once; returns its length in seconds.
  private play(mod: number, to: GainNode, when: number, ended?: () => void): number {
    const buffer = this.buffers.get(mod);
    if (!buffer) return 0;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(to);
    if (ended) src.onEnded = ended;
    src.start(when);
    return buffer.duration;
  }

  // The next phrase, the most urgent waiting, as soon as the channel is free.
  private speak(now: number): void {
    this.queue = this.queue.filter((q) => now - q.at < STALE_S);
    if (this.queue.length === 0 || this.voiceFreeAt - now > LOOKAHEAD_S) return;
    const next = this.queue.reduce((a, b) => (PRIORITY[b.phrase] < PRIORITY[a.phrase] ? b : a));
    this.queue.splice(this.queue.indexOf(next), 1);
    const at = Math.max(now, this.voiceFreeAt);
    this.voiceFreeAt = at + this.play(VOICES[next.phrase], this.voice, at) + GAP_S;
  }

  private setChime(on: boolean, now: number): void {
    if (on && !this.crc) {
      const buffer = this.buffers.get(CRC);
      if (!buffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(this.chime);
      src.start(now);
      this.crc = src;
    } else if (!on && this.crc) {
      this.crc.stop(now);
      this.crc = null;
    }
  }
}
