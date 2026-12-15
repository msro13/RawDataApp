// The flight game's sound files (assets/sound), read as WAV in Node: every
// callout the game plays (GameSound.ts's VOICES) is there, in the format the
// voice channel expects and short enough for the game's timing, and the
// engine loop (the user's CFM recording since 7 Dec 2026) is long and joins
// its end to its start without a click, since the player starts it at a
// random place and loops it.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

const ROOT = join(__dirname, "..", "..");
const SOUND = join(ROOT, "assets", "sound");

type Wav = { channels: number; rate: number; bits: number; samples: Int16Array };

function readWav(path: string): Wav {
  const buf = readFileSync(path);
  assert.equal(buf.toString("ascii", 0, 4), "RIFF", `${path}: not RIFF`);
  assert.equal(buf.toString("ascii", 8, 12), "WAVE", `${path}: not WAVE`);
  let at = 12;
  let fmt: Omit<Wav, "samples"> | null = null;
  while (at + 8 <= buf.length) {
    const id = buf.toString("ascii", at, at + 4);
    const size = buf.readUInt32LE(at + 4);
    const body = at + 8;
    if (id === "fmt ") {
      assert.equal(buf.readUInt16LE(body), 1, `${path}: not PCM`);
      fmt = { channels: buf.readUInt16LE(body + 2), rate: buf.readUInt32LE(body + 4), bits: buf.readUInt16LE(body + 14) };
    } else if (id === "data") {
      assert.ok(fmt, `${path}: data before fmt`);
      const bytes = buf.subarray(body, body + size);
      const samples = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
      return { ...fmt, samples };
    }
    at = body + size + (size % 2);
  }
  throw new Error(`${path}: no data chunk`);
}

// The longest each phrase may last, in seconds: scripts/sound/voices.py's
// LIMITS (the game's timing, explained there), by file name.
const HEIGHT_S = 0.85;
const LIMITS: Record<string, number> = {
  "2500": 1.6,
  "1000": 1.0,
  "400": 1.0,
  "100": 1.0,
  "20_retard": 1.35,
  retard: 0.9,
  hundred_above: 1.1,
  minimum: HEIGHT_S,
  pull_up: 0.9,
  sink_rate: 1.8,
  too_low_gear: 1.8,
  speed: 2.0,
  windshear: 2.4,
  go_around_windshear_ahead: 2.0,
  monitor_radar_display: 2.0,
  traffic_traffic: 2.0,
  climb_climb: 2.0,
  descend_descend: 2.0,
  clear_of_conflict: 2.0,
  terrain_ahead: 2.8,
  terrain_ahead_pull_up: 2.4,
  glide_slope: 1.4,
  stall: 1.95,
};

// The voice files the game requires, from its source.
const gameSound = readFileSync(join(ROOT, "components", "flightgame", "sound", "GameSound.ts"), "utf8");
const voiceNames = [...gameSound.matchAll(/require\("@\/assets\/sound\/v_([a-z0-9_]+)\.wav"\)/g)].map((m) => m[1]);

describe("callouts", () => {
  it("the game requires every phrase's file", () => {
    assert.equal(voiceNames.length, 29);
    assert.equal(new Set(voiceNames).size, voiceNames.length);
  });

  for (const name of voiceNames) {
    it(`v_${name}.wav is mono 16-bit 22,050 Hz, within ${LIMITS[name] ?? HEIGHT_S} s`, () => {
      const wav = readWav(join(SOUND, `v_${name}.wav`));
      assert.equal(wav.channels, 1);
      assert.equal(wav.bits, 16);
      assert.equal(wav.rate, 22050);
      const seconds = wav.samples.length / wav.rate;
      assert.ok(seconds > 0.3, `${seconds.toFixed(2)} s is too short to be speech`);
      assert.ok(seconds <= (LIMITS[name] ?? HEIGHT_S), `${seconds.toFixed(2)} s`);
      // Level-matched by the loudspeaker shaping: peaks under -1 dBFS, not silent.
      let peak = 0;
      for (const s of wav.samples) peak = Math.max(peak, Math.abs(s));
      assert.ok(peak <= Math.round(32767 * 10 ** (-1 / 20)) + 1, `peak ${peak}`);
      assert.ok(peak > 32767 * 0.3, `peak ${peak}`);
    });
  }
});

describe("engine loop", () => {
  const wav = readWav(join(SOUND, "engine.wav"));
  const x = Array.from(wav.samples, (s) => s / 32768);

  it("is mono 16-bit, long enough not to show its repeat", () => {
    assert.equal(wav.channels, 1);
    assert.equal(wav.bits, 16);
    assert.ok(x.length / wav.rate > 5, `${(x.length / wav.rate).toFixed(2)} s`);
  });

  it("is at the level the mix was tuned for (RMS -20 dBFS)", () => {
    const rms = Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);
    assert.ok(Math.abs(20 * Math.log10(rms) + 20) < 0.5, `${(20 * Math.log10(rms)).toFixed(1)} dBFS`);
  });

  it("runs on from its end into its start", () => {
    // The step from the last sample to the first is no bigger than the
    // loop's own steps from one sample to the next (99th percentile).
    const steps = x.slice(1).map((v, i) => Math.abs(v - x[i]));
    steps.sort((a, b) => a - b);
    const p99 = steps[Math.floor(steps.length * 0.99)];
    const seam = Math.abs(x[0] - x[x.length - 1]);
    assert.ok(seam <= p99, `seam ${seam.toFixed(4)}, p99 step ${p99.toFixed(4)}`);
    // And the level either side of it matches (within 3 dB over 0.25 s).
    const n = Math.round(0.25 * wav.rate);
    const rms = (a: number[]) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
    const ratio = rms(x.slice(-n)) / rms(x.slice(0, n));
    assert.ok(Math.abs(20 * Math.log10(ratio)) < 3, `${(20 * Math.log10(ratio)).toFixed(1)} dB`);
  });

  it("has overtones a phone's speaker can play", () => {
    // 15 Dec 2026, the user: on the phone's speaker the engine sounded like
    // wind. The recorded hum is all under 200 Hz, where a phone's speaker
    // plays almost nothing; engine.py's speaker() adds its overtones. At
    // least a fifth of the loop's power is above 200 Hz (a second-order
    // high-pass, RBJ's biquad, run over the loop twice to settle).
    const w0 = (2 * Math.PI * 200) / wav.rate;
    const alpha = Math.sin(w0) / Math.SQRT2;
    const cos = Math.cos(w0);
    const a0 = 1 + alpha;
    const [b0, b1, b2] = [(1 + cos) / 2 / a0, -(1 + cos) / a0, (1 + cos) / 2 / a0];
    const [a1, a2] = [(-2 * cos) / a0, (1 - alpha) / a0];
    let [x1, x2, y1, y2] = [0, 0, 0, 0];
    let high = 0;
    for (let pass = 0; pass < 2; pass++) {
      for (const v of x) {
        const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        [x2, x1, y2, y1] = [x1, v, y1, y];
        if (pass === 1) high += y * y;
      }
    }
    const share = high / x.reduce((a, v) => a + v * v, 0);
    assert.ok(share > 0.2, `${(100 * share).toFixed(1)} % above 200 Hz`);
  });
});

// The cabin's applause for a Butter (15 Dec 2026, the user: the synthesised
// one sounded artificial, its claps running into one resonant hiss):
// recorded-sounding claps from ElevenLabs, shaped by scripts/sound/applause.py.
describe("applause", () => {
  const wav = readWav(join(SOUND, "applause.wav"));
  const left = Array.from(wav.samples.filter((_, i) => i % 2 === 0), (s) => s / 32768);

  it("is stereo 16-bit, a few seconds long", () => {
    assert.equal(wav.channels, 2);
    assert.equal(wav.bits, 16);
    const seconds = left.length / wav.rate;
    assert.ok(seconds > 5 && seconds < 11, `${seconds.toFixed(2)} s`);
  });

  it("fades in and out, with no click at either end", () => {
    assert.ok(Math.abs(left[0]) < 0.01 && Math.abs(left[left.length - 1]) < 0.01);
  });

  it("is made of crisp, separate claps, not a dull steady hiss", () => {
    // Over its loudest second the peaks stand clear of the level (crest
    // factor), and the claps' crack reaches up the spectrum (the RMS
    // frequency, from the signal's slope). The synthesised applause came
    // to 15.0 dB and 1,510 Hz, its band-passed bursts running together.
    const n = wav.rate;
    let best = { rms: 0, peak: 0 };
    for (let at = 0; at + n <= left.length; at += n / 2) {
      const part = left.slice(at, at + n);
      const rms = Math.sqrt(part.reduce((a, v) => a + v * v, 0) / n);
      if (rms > best.rms) best = { rms, peak: part.reduce((m, v) => Math.max(m, Math.abs(v)), 0) };
    }
    const crest = 20 * Math.log10(best.peak / best.rms);
    assert.ok(crest > 16, `crest ${crest.toFixed(1)} dB`);
    let slope = 0;
    let level = 0;
    for (let i = 1; i < left.length; i++) {
      slope += (left[i] - left[i - 1]) ** 2;
      level += left[i] ** 2;
    }
    const hz = (Math.sqrt(slope / level) * wav.rate) / (2 * Math.PI);
    assert.ok(hz > 1800, `${hz.toFixed(0)} Hz`);
  });
});
