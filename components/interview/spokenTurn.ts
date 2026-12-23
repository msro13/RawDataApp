// A live turn with its voice, as the server sends it (23 Dec 2026, the user:
// "expedite the agent response"; server/interview/protocol.ts SPOKEN_TYPE has
// the frames): the turn first, then its sound while it is still being made.
// The sound is played as it comes (voicePlayer.ts playLive) and gathered
// into a recording at the same time, whoever listens. No React and no phone
// in here; tested in components/__tests__/spokenTurn.test.ts.
import { SPEECH_RATE } from "@/server/interview/protocol";

type Source = { read: () => Promise<{ done: boolean; value?: Uint8Array }> };

// The longest frame there can be: more is not one.
const MAX_FRAME = 1 << 22;
// No byte for this long, with more to come: it will not come.
const STALL_MS = 6000;

const soon = <T,>(p: Promise<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The voice stopped coming.")), STALL_MS);
    p.then(resolve, reject).finally(() => clearTimeout(timer));
  });

// The frames out of the bytes, however they are cut. Ends at the empty
// frame; throws if the bytes end before it.
async function* framesOf(source: Source): AsyncGenerator<Uint8Array, void> {
  let held = new Uint8Array(0);
  const take = async (n: number): Promise<Uint8Array> => {
    while (held.length < n) {
      const { done, value } = await soon(source.read());
      if (done) throw new Error("The voice was cut short.");
      if (!value?.length) continue;
      const more = new Uint8Array(held.length + value.length);
      more.set(held);
      more.set(value, held.length);
      held = more;
    }
    const out = held.slice(0, n);
    held = held.slice(n);
    return out;
  };
  for (;;) {
    const length = new DataView((await take(4)).buffer).getUint32(0);
    if (length > MAX_FRAME) throw new Error("The voice did not read.");
    if (length === 0) return;
    yield await take(length);
  }
}

// 16-bit PCM, the low byte first, as the Web Audio API's samples.
export function samplesOf(pcm: Uint8Array): Float32Array<ArrayBuffer> {
  const view = new DataView(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const out = new Float32Array(pcm.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 32768;
  return out;
}

// The whole of it as a WAV, which plays as any recording does.
export function wavOf(pcm: readonly Uint8Array[], rate = SPEECH_RATE): ArrayBuffer {
  const bytes = pcm.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(44 + bytes);
  const view = new DataView(out.buffer);
  const word = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  view.setUint32(4, 36 + bytes, true);
  word(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  word(36, "data");
  view.setUint32(40, bytes, true);
  let at = 44;
  for (const p of pcm) {
    out.set(p, at);
    at += p.length;
  }
  return out.buffer;
}

export class SpokenAudio {
  // The recording once all of it is in; throws if it is cut short.
  readonly whole: Promise<ArrayBuffer>;
  private readonly parts: Uint8Array[] = []; // whole samples each
  private over = false;
  private failure: unknown = null;
  private wake: (() => void)[] = [];

  constructor(frames: AsyncIterable<Uint8Array>) {
    this.whole = this.gather(frames);
    this.whole.catch(() => {});
  }

  private async gather(frames: AsyncIterable<Uint8Array>): Promise<ArrayBuffer> {
    let odd: number | null = null; // half a sample, for the next frame
    try {
      for await (const f of frames) {
        const joined: Uint8Array = new Uint8Array(f.length + (odd === null ? 0 : 1));
        if (odd !== null) joined[0] = odd;
        joined.set(f, odd === null ? 0 : 1);
        const even: number = joined.length & ~1;
        odd = even < joined.length ? joined[even] : null;
        if (even) this.parts.push(joined.subarray(0, even));
        this.rouse();
      }
      if (!this.parts.length) throw new Error("The voice said nothing.");
      return wavOf(this.parts);
    } catch (e) {
      this.failure = e;
      throw e;
    } finally {
      this.over = true;
      this.rouse();
    }
  }

  private rouse(): void {
    const wake = this.wake;
    this.wake = [];
    wake.forEach((w) => w());
  }

  // The sound from its beginning, each part as it comes; throws where it was
  // cut short.
  async *listen(): AsyncGenerator<Float32Array<ArrayBuffer>, void> {
    for (let i = 0; ; i++) {
      while (i >= this.parts.length) {
        if (this.failure) throw this.failure;
        if (this.over) return;
        await new Promise<void>((resolve) => this.wake.push(resolve));
      }
      yield samplesOf(this.parts[i]);
    }
  }
}

// The turn (its JSON, read by the caller) as soon as it is in, and the sound
// that follows it.
export async function readSpokenTurn(source: Source): Promise<{ turn: unknown; audio: SpokenAudio }> {
  const frames = framesOf(source);
  const first = await frames.next();
  if (first.done) throw new Error("There is no turn.");
  return { turn: JSON.parse(new TextDecoder().decode(first.value)) as unknown, audio: new SpokenAudio(frames) };
}
