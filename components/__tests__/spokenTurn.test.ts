// A live turn with its voice, as the app reads it
// (components/interview/spokenTurn.ts): the turn before its sound, the sound
// as it comes however the bytes are cut, and the recording made of it.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readSpokenTurn, samplesOf, wavOf } from "../interview/spokenTurn";

const frame = (bytes: Uint8Array) => {
  const out = new Uint8Array(4 + bytes.length);
  new DataView(out.buffer).setUint32(0, bytes.length);
  out.set(bytes, 4);
  return out;
};
const TURN = frame(new TextEncoder().encode('{"turn":1}'));
const END = frame(new Uint8Array(0));
const PCM = new Uint8Array([0, 0, 0, 64, 0, 128, 255, 127]); // 0, a half, the lowest, the highest
const join = (...parts: Uint8Array[]) => new Uint8Array(parts.flatMap((p) => [...p]));

// The bytes a few at a time, then the end.
const source = (all: Uint8Array, step: number) => {
  let at = 0;
  return {
    async read() {
      if (at >= all.length) return { done: true };
      const value = all.slice(at, at + step);
      at += step;
      return { done: false, value };
    },
  };
};
const heard = async (listen: AsyncIterable<Float32Array>) => {
  const out: number[] = [];
  for await (const s of listen) out.push(...s);
  return out;
};

describe("a turn with its voice", () => {
  it("reads the same however the bytes are cut", async () => {
    const all = join(TURN, frame(PCM.slice(0, 3)), frame(PCM.slice(3)), END); // a sample across two frames
    for (const step of [1, 3, 7, 1000]) {
      const { turn, audio } = await readSpokenTurn(source(all, step));
      assert.deepEqual(turn, { turn: 1 });
      assert.deepEqual(await heard(audio.listen()), [...samplesOf(PCM)], `${step} at a time`);
      assert.deepEqual(new Uint8Array(await audio.whole), new Uint8Array(wavOf([PCM])));
      assert.deepEqual(await heard(audio.listen()), [...samplesOf(PCM)], "again, from its beginning");
    }
  });

  it("gives the turn and the first of the sound before the rest has come", async () => {
    const parts = [TURN, frame(PCM)];
    let more: (v: { done: boolean; value?: Uint8Array }) => void = () => {};
    const { audio } = await readSpokenTurn({
      read: () => (parts.length ? Promise.resolve({ done: false, value: parts.shift() }) : new Promise((r) => (more = r))),
    });
    const listen = audio.listen();
    assert.equal((await listen.next()).value?.length, 4);
    const next = listen.next();
    more({ done: false, value: END });
    assert.equal((await next).done, true);
  });

  it("says that the voice was cut short, after what came of it", async () => {
    const { audio } = await readSpokenTurn(source(join(TURN, frame(PCM)), 5));
    const listen = audio.listen();
    assert.equal((await listen.next()).value?.length, 4);
    await assert.rejects(listen.next());
    await assert.rejects(audio.whole);
    const none = await readSpokenTurn(source(join(TURN, END), 5));
    await assert.rejects(none.audio.whole, "no sound is a failure");
    await assert.rejects(readSpokenTurn(source(TURN.slice(0, 6), 5)), "no turn");
  });

  it("makes a WAV of it", () => {
    const view = new DataView(wavOf([PCM, PCM]));
    assert.equal(view.byteLength, 44 + 16);
    assert.equal(view.getUint32(4, true), 36 + 16);
    assert.equal(view.getUint32(24, true), 24_000);
    assert.equal(view.getUint32(40, true), 16);
    assert.deepEqual([...samplesOf(PCM)].map((v) => Math.round(v * 100) / 100), [0, 0.5, -1, 1]);
  });
});
