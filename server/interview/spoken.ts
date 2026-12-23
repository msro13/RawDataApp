// A live turn spoken as it is written (23 Dec 2026, the user: "expedite the
// agent response to make it feel more natural"). Before, the pilot waited
// for the whole line, then for the whole recording; now the voice starts on
// the first sentence while Claude writes the rest, and its sound goes to the
// app as it is made (protocol.ts SPOKEN_TYPE has the shape). No database and
// no keys in here: the handler (handlers.ts) gives it the voice and the
// day's count. Tested in server/__tests__/interview.test.ts.
import { MAX_SPOKEN, type TurnResponse } from "./protocol";

// Shorter than this, a first sentence ("Thank you.") waits for the next one:
// so few words sound odd by themselves, and the voice would run out before
// the rest is made.
export const MIN_PIECE = 25;

// The message in a turn's JSON as far as it is written, and whether that is
// all of it; null before it begins. The turn's shape puts it first.
export function messageSoFar(json: string): { text: string; whole: boolean } | null {
  const open = /^\s*\{\s*"message"\s*:\s*"/.exec(json);
  if (!open) return null;
  const from = open[0].length;
  let at = from;
  let whole = false;
  while (at < json.length) {
    if (json[at] === '"') {
      whole = true;
      break;
    }
    // An escape is taken once it is all there: \n, or \u and four digits.
    const step = json[at] !== "\\" ? 1 : json[at + 1] === "u" ? 6 : 2;
    if (at + step > json.length) break;
    at += step;
  }
  try {
    return { text: JSON.parse(`"${json.slice(from, at)}"`) as string, whole };
  } catch {
    return null;
  }
}

// Where the first piece ends: after a sentence, once a space shows that it
// has ended (not "3.5"), and not at an abbreviation. 0: not yet.
export function firstPiece(text: string): number {
  for (const m of text.matchAll(/[.?!]["'”’)]*(?=\s)/g)) {
    const end = m.index + m[0].length;
    if (end >= MIN_PIECE && !/\b(?:Mr|Mrs|Ms|Dr|Capt|St|vs|No|approx|e\.g|i\.e)\.$/i.test(text.slice(0, end))) return end;
  }
  return 0;
}

export type Voice = {
  speak: (text: string) => Promise<ReadableStream<Uint8Array>>;
  // Counts the characters in the day's (false: over its limit), and gives
  // them back.
  take: (characters: number) => Promise<boolean>;
  giveBack: (characters: number) => Promise<void>;
  // Milliseconds from the request to each step, for the logs.
  onTimes?: (times: { firstPiece: number | null; turn: number; firstSound: number }) => void;
  now?: () => number;
};

const frame = (bytes: Uint8Array): Uint8Array => {
  const out = new Uint8Array(4 + bytes.length);
  new DataView(out.buffer).setUint32(0, bytes.length);
  out.set(bytes, 4);
  return out;
};

export class SpokenTurn {
  private readonly pieces: { text: string; sound: Promise<ReadableStream<Uint8Array>> }[] = [];
  private taken = 0;
  private readonly now: () => number;
  private readonly began: number;
  private firstAt: number | null = null;

  constructor(private readonly voice: Voice) {
    this.now = voice.now ?? Date.now;
    this.began = this.now();
  }

  // The turn's JSON so far: its first sentence is said as soon as it is there.
  written(json: string): void {
    if (this.pieces.length) return;
    const message = messageSoFar(json);
    if (!message) return;
    const end = message.whole ? message.text.length : firstPiece(message.text);
    if (end > 0) this.say(message.text.slice(0, end));
  }

  private say(text: string): void {
    this.firstAt ??= this.now() - this.began;
    const sound = (async () => {
      if (text.length > MAX_SPOKEN || !(await this.voice.take(text.length))) throw new Error("no voice left");
      this.taken += text.length;
      return this.voice.speak(text);
    })();
    sound.catch(() => {}); // told to the app as the sound cut short
    this.pieces.push({ text, sound });
  }

  // The turn as it was read and checked, and the voice saying it. The rest
  // of the message is asked for at once.
  answer(res: TurnResponse): ReadableStream<Uint8Array> {
    const { message } = res.turn;
    const said = this.pieces.map((p) => p.text).join("");
    // Another message than the one begun (a decline rescued half-way):
    // nothing of it is right.
    const ours = message.startsWith(said);
    const rest = message.slice(said.length);
    if (ours && rest.trim()) this.say(rest);
    const turn = this.now() - this.began;
    const sound = ours ? this.sound() : this.nothing();
    let first = true;
    return new ReadableStream<Uint8Array>(
      {
        start: (out) => out.enqueue(frame(new TextEncoder().encode(JSON.stringify(res)))),
        pull: async (out) => {
          try {
            const { done, value } = await sound.next();
            if (!done && first) this.voice.onTimes?.({ firstPiece: this.firstAt, turn, firstSound: this.now() - this.began });
            first = false;
            out.enqueue(frame(done ? new Uint8Array(0) : value));
            if (done) out.close();
          } catch {
            // No last, empty frame: the app sees that it was cut short.
            await this.abandon();
            out.close();
          }
        },
        cancel: async () => {
          await sound.return(undefined);
          this.leave();
        },
      },
      { highWaterMark: 1 }
    );
  }

  private async *nothing(): AsyncGenerator<Uint8Array, void> {
    throw new Error("another message");
  }

  private async *sound(): AsyncGenerator<Uint8Array, void> {
    for (const piece of this.pieces) {
      const reader = (await piece.sound).getReader();
      let bytes = 0;
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.length;
          if (value.length) yield value;
        }
      } finally {
        reader.cancel().catch(() => {});
      }
      if (!bytes) throw new Error("no sound");
    }
  }

  // What was asked of the voice is not needed: let go.
  private leave(): void {
    for (const p of this.pieces) p.sound.then((s) => (s.locked ? undefined : s.cancel())).catch(() => {});
  }

  // The turn failed, or its voice did: the characters are given back.
  async abandon(): Promise<void> {
    await Promise.allSettled(this.pieces.map((p) => p.sound));
    this.leave();
    const { taken } = this;
    this.taken = 0;
    if (taken) await this.voice.giveBack(taken);
  }
}
