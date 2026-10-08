// Plays the flight game's sound through the Web Audio API: react-native-audio-api
// on the phone, the browser's own on the web. Each continuous sound is a
// loop whose gain and rate follow the mix; the touchdown and gear locks are
// one-shots; the callouts and alerts take turns on one voice channel, the
// most urgent first; the repetitive chime loops while its warning lasts, the
// recorded one for OVERSPEED (it covers L/G GEAR NOT DOWN's).
import { Platform } from "react-native";
import { Asset } from "expo-asset";
import {
  AudioContext,
  AudioManager,
  type AudioBuffer,
  type AudioBufferSourceNode,
  type GainNode,
} from "react-native-audio-api";

import type { Phrase, Say } from "@/sim/aircraft/aural";

import { LOOP_NAMES, type LoopName, type Mix, type SoundEvents } from "./mix";

const LOOPS: Record<LoopName, number> = {
  engWhine: require("@/assets/sound/eng_whine.wav"),
  engRoar: require("@/assets/sound/eng_roar.wav"),
  wind: require("@/assets/sound/wind.wav"),
  buffet: require("@/assets/sound/buffet.wav"),
  runway: require("@/assets/sound/runway.wav"),
  reverse: require("@/assets/sound/reverse.wav"),
  hydraulic: require("@/assets/sound/hydraulic.wav"),
};
const VOICES: Record<Phrase, number> = {
  "2500": require("@/assets/sound/v_2500.wav"),
  "1000": require("@/assets/sound/v_1000.wav"),
  "500": require("@/assets/sound/v_500.wav"),
  "100": require("@/assets/sound/v_100.wav"),
  "50": require("@/assets/sound/v_50.wav"),
  "40": require("@/assets/sound/v_40.wav"),
  "30": require("@/assets/sound/v_30.wav"),
  "20": require("@/assets/sound/v_20.wav"),
  "10": require("@/assets/sound/v_10.wav"),
  RETARD: require("@/assets/sound/v_retard.wav"),
  "SINK RATE": require("@/assets/sound/v_sink_rate.wav"),
  "PULL UP": require("@/assets/sound/v_pull_up.wav"),
  "TOO LOW GEAR": require("@/assets/sound/v_too_low_gear.wav"),
  GLIDESLOPE: require("@/assets/sound/v_glideslope.wav"),
  "SPEED SPEED SPEED": require("@/assets/sound/v_speed.wav"),
};
const TOUCHDOWN = require("@/assets/sound/touchdown.wav");
const GEAR_LOCK = require("@/assets/sound/gear_lock.wav");
const CRC = require("@/assets/sound/crc.wav");
const OVERSPEED = require("@/assets/sound/overspeed.wav");

// The most urgent first: the EGPWS, low energy, then the FWC's callouts.
const PRIORITY: Record<Phrase, number> = {
  "PULL UP": 0,
  "SINK RATE": 1,
  "TOO LOW GEAR": 2,
  "SPEED SPEED SPEED": 3,
  GLIDESLOPE: 4,
  RETARD: 5,
  "2500": 6,
  "1000": 6,
  "500": 6,
  "100": 6,
  "50": 6,
  "40": 6,
  "30": 6,
  "20": 6,
  "10": 6,
};

const MASTER = 0.6;
const STALE_S = 0.8; // a phrase not started by then has missed its moment
const GAP_S = 0.06; // between phrases
const LOOKAHEAD_S = 0.06; // a little more than the time between updates
const SMOOTH_S = 0.08; // time constant of the loops' gain and rate changes

export class GameSound {
  private readonly ctx: AudioContext;
  private readonly master: GainNode;
  private readonly voice: GainNode;
  private readonly voiceSoft: GainNode; // the GLIDESLOPE soft alert
  private readonly touchdownBus: GainNode;
  private readonly gearBus: GainNode;
  private readonly chime: GainNode;
  private readonly buffers = new Map<number, AudioBuffer>();
  private loops: { name: LoopName; src: AudioBufferSourceNode; gain: GainNode }[] = [];
  private queue: (Say & { at: number })[] = [];
  private voiceFreeAt = 0;
  private chimes: Partial<Record<number, AudioBufferSourceNode>> = {}; // sounding, by sound
  private closed = false;

  constructor() {
    // iOS: a game's sound, silenced by the ring switch and mixed with other audio.
    if (Platform.OS === "ios") AudioManager.setAudioSessionOptions({ iosCategory: "ambient" });
    this.ctx = new AudioContext();
    this.master = this.bus(MASTER);
    this.voice = this.bus(1, this.master);
    this.voiceSoft = this.bus(0.45, this.master);
    this.touchdownBus = this.bus(1, this.master);
    this.gearBus = this.bus(0.5, this.master);
    this.chime = this.bus(0.5, this.master);
  }

  private bus(gain: number, to?: GainNode): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = gain;
    g.connect(to ?? this.ctx.destination);
    return g;
  }

  // Decodes every sound, then starts the loops silent.
  async load(): Promise<void> {
    const all = [...Object.values(LOOPS), ...Object.values(VOICES), TOUCHDOWN, GEAR_LOCK, CRC, OVERSPEED];
    await Promise.all(
      all.map(async (mod) => {
        // The phone's decoder reads the bundled asset; the browser fetches its URL.
        this.buffers.set(mod, await this.ctx.decodeAudioData(Platform.OS === "web" ? Asset.fromModule(mod).uri : mod));
      })
    );
    if (this.closed) return;
    const now = this.ctx.currentTime;
    this.loops = LOOP_NAMES.map((name) => {
      const buffer = this.buffers.get(LOOPS[name])!;
      const gain = this.bus(0, this.master);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(gain);
      src.start(now, Math.random() * buffer.duration);
      return { name, src, gain };
    });
  }

  update(mix: Mix, say: Say[], crc: boolean, overspeed: boolean, events: SoundEvents): void {
    if (this.closed || this.loops.length === 0) return;
    const now = this.ctx.currentTime;
    for (const { name, src, gain } of this.loops) {
      gain.gain.setTargetAtTime(mix[name].gain, now, SMOOTH_S);
      src.playbackRate.setTargetAtTime(mix[name].rate, now, SMOOTH_S);
    }
    if (events.touchdown !== undefined) {
      this.touchdownBus.gain.setValueAtTime(events.touchdown, now);
      this.play(TOUCHDOWN, this.touchdownBus, now);
    }
    if (events.gearLock) this.play(GEAR_LOCK, this.gearBus, now);
    this.setChime(OVERSPEED, overspeed, now);
    this.setChime(CRC, crc && !overspeed, now);
    for (const s of say) {
      if (!this.queue.some((q) => q.phrase === s.phrase)) this.queue.push({ ...s, at: now });
    }
    this.speak(now);
  }

  // After the game's reset: nothing left to say, the chimes off.
  reset(): void {
    this.queue = [];
    this.setChime(OVERSPEED, false, this.ctx.currentTime);
    this.setChime(CRC, false, this.ctx.currentTime);
  }

  setMuted(muted: boolean): void {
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
  private play(mod: number, to: GainNode, when: number): number {
    const buffer = this.buffers.get(mod);
    if (!buffer) return 0;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(to);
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
    this.voiceFreeAt = at + this.play(VOICES[next.phrase], next.soft ? this.voiceSoft : this.voice, at) + GAP_S;
  }

  private setChime(mod: number, on: boolean, now: number): void {
    const sounding = this.chimes[mod];
    if (on && !sounding) {
      const buffer = this.buffers.get(mod);
      if (!buffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(this.chime);
      src.start(now);
      this.chimes[mod] = src;
    } else if (!on && sounding) {
      sounding.stop(now);
      delete this.chimes[mod];
    }
  }
}
