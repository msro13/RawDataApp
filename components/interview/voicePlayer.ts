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

const ios = Platform.OS === "ios";
const LATE_MS = 1500;

export class VoicePlayer {
  private finish: (() => void) | null = null;

  constructor(private readonly live = false) {}

  // Plays to the end, or until stop(); `current` is asked again after the
  // decoding, as the pilot may have stopped it or tapped another by then.
  async play(audio: ArrayBuffer, current: () => boolean, onStart: () => void): Promise<void> {
    this.stop();
    // Asked for by a tap, so heard with the ring switch on silent too (the
    // game's sound, which is not, sets its own category as it starts).
    if (ios)
      AudioManager.setAudioSessionOptions(
        this.live
          ? { iosCategory: "playAndRecord", iosMode: "default", iosOptions: ["defaultToSpeaker", "allowBluetoothHFP"] }
          : { iosCategory: "playback", iosMode: "spokenAudio" }
      );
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

  // Lets the phone's audio go.
  release(): void {
    if (ios) AudioManager.setAudioSessionActivity(false).catch(() => {});
  }

  stop(): void {
    this.finish?.();
    this.finish = null;
  }
}
