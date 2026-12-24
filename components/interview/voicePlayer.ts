// Plays the fleet manager's recordings, one at a time, through the Web
// Audio API, as the game's sound is (react-native-audio-api: no native
// code of its own). Each recording has its own context, closed when it
// ends, so nothing holds the phone's audio between questions. In a live
// interview (`live`) the voice and the microphone take turns every few
// seconds: both use the one audio session (LIVE_SESSION, speech.ts), kept
// from the first question to release(), so that letting it go after a
// question cannot close the microphone that has just opened.
import { Platform } from "react-native";
import { AudioContext, AudioManager } from "react-native-audio-api";

import { SPEECH_RATE } from "@/server/interview/protocol";

import type { SpokenAudio } from "./spokenTurn";

const ios = Platform.OS === "ios";
const LATE_MS = 1500;
// Sound in hand before a voice that is still being made begins, so that a
// slow moment of the network is not heard; and the least time ahead of the
// clock at which the next of it can be set.
const HOLD_S = 0.2;
const AHEAD_S = 0.05;

export class VoicePlayer {
  private finish: (() => void) | null = null;

  constructor(private readonly live = false) {}

  // Plays to the end, or until stop(); `current` is asked again after the
  // decoding, as the pilot may have stopped it or tapped another by then.
  async play(audio: ArrayBuffer, current: () => boolean, onStart: () => void): Promise<void> {
    this.stop();
    this.session();
    const ctx = new AudioContext();
    try {
      const buffer = await ctx.decodeAudioData(audio);
      if (!current()) return;
      if (ctx.state === "suspended") await ctx.resume();
      if (!current()) return;
      let late: ReturnType<typeof setTimeout> | undefined;
      await new Promise<void>((resolve) => {
        this.finish = resolve;
        // Live, a call or Siri that cuts it off must not leave the interview
        // waiting for its end.
        if (this.live) late = setTimeout(resolve, buffer.duration * 1000 + LATE_MS);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.onEnded = () => resolve();
        src.start();
        onStart();
      });
      clearTimeout(late);
    } finally {
      await ctx.close().catch(() => {});
      // The pilot's own music may come back, unless another recording has begun.
      if (!this.live && current()) this.release();
    }
  }

  // Plays a voice still being made, each part set to begin as the one before
  // it ends, until the last has sounded or stop(). Throws where the voice is
  // cut short, what had come having been heard.
  async playLive(audio: SpokenAudio, current: () => boolean, onStart: () => void): Promise<void> {
    this.stop();
    this.session();
    const ctx = new AudioContext({ sampleRate: SPEECH_RATE });
    let stopped = false;
    const stop = new Promise<void>((resolve) => {
      this.finish = () => {
        stopped = true;
        resolve();
      };
    });
    const on = () => !stopped && current();
    try {
      if (ctx.state === "suspended") await ctx.resume();
      let end = 0; // where the next part begins, on the context's clock
      let held: Float32Array<ArrayBuffer>[] = [];
      let last: Promise<void> | null = null;
      const set = () => {
        for (const samples of held) {
          const buffer = ctx.createBuffer(1, samples.length, SPEECH_RATE);
          buffer.copyToChannel(samples, 0);
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.connect(ctx.destination);
          last = new Promise((resolve) => {
            src.onEnded = () => resolve();
          });
          const at = Math.max(end, ctx.currentTime + AHEAD_S);
          src.start(at);
          end = at + buffer.duration;
        }
        held = [];
      };
      const begin = () => {
        set();
        onStart();
      };
      let cut: { why: unknown } | null = null;
      const feed = (async () => {
        let waiting = 0;
        try {
          for await (const samples of audio.listen()) {
            if (!on()) return;
            held.push(samples);
            waiting += samples.length / SPEECH_RATE;
            if (last) set();
            else if (waiting >= HOLD_S) begin();
          }
        } catch (e) {
          cut = { why: e };
        }
        if (!on()) return;
        if (!last && held.length && !cut) begin(); // shorter than the hold
        // To the end of the last part, or a little after it should have been
        // (a call that cuts it off).
        if (last) {
          let late: ReturnType<typeof setTimeout> | undefined;
          await Promise.race([last, new Promise<void>((resolve) => (late = setTimeout(resolve, Math.max(0, end - ctx.currentTime) * 1000 + LATE_MS)))]);
          clearTimeout(late);
        }
      })();
      await Promise.race([feed, stop]);
      if (cut && on()) throw (cut as { why: unknown }).why;
    } finally {
      await ctx.close().catch(() => {});
    }
  }

  // Asked for by a tap, so heard with the ring switch on silent too (the
  // game's sound, which is not, sets its own category as it starts).
  private session(): void {
    if (ios)
      AudioManager.setAudioSessionOptions(
        this.live
          ? { iosCategory: "playAndRecord", iosMode: "default", iosOptions: ["defaultToSpeaker", "allowBluetoothHFP"] }
          : { iosCategory: "playback", iosMode: "spokenAudio" }
      );
  }

  // Lets the phone's audio go.
  release(): void {
    if (ios) AudioManager.setAudioSessionActivity(false).catch(() => {});
  }

  stop(): void {
    this.finish?.();
    this.finish = null;
  }
}
