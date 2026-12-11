// Plays the fleet manager's recordings, one at a time, through the Web
// Audio API, as the game's sound is (react-native-audio-api: no native
// code of its own). Each recording has its own context, closed when it
// ends, so nothing holds the phone's audio between questions.
import { Platform } from "react-native";
import { AudioContext, AudioManager } from "react-native-audio-api";

export class VoicePlayer {
  private finish: (() => void) | null = null;

  // Plays to the end, or until stop(); `current` is asked again after the
  // decoding, as the pilot may have stopped it or tapped another by then.
  async play(audio: ArrayBuffer, current: () => boolean, onStart: () => void): Promise<void> {
    this.stop();
    // Asked for by a tap, so heard with the ring switch on silent too (the
    // game's sound, which is not, sets its own category as it starts).
    const ios = Platform.OS === "ios";
    if (ios) AudioManager.setAudioSessionOptions({ iosCategory: "playback", iosMode: "spokenAudio" });
    const ctx = new AudioContext();
    try {
      const buffer = await ctx.decodeAudioData(audio);
      if (!current()) return;
      if (ctx.state === "suspended") await ctx.resume();
      if (!current()) return;
      await new Promise<void>((resolve) => {
        this.finish = resolve;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.onEnded = () => resolve();
        src.start();
        onStart();
      });
    } finally {
      await ctx.close().catch(() => {});
      // The pilot's own music may come back, unless another recording has begun.
      if (ios && current()) AudioManager.setAudioSessionActivity(false).catch(() => {});
    }
  }

  stop(): void {
    this.finish?.();
    this.finish = null;
  }
}
