// The flight game's sound files (assets/sound), read as WAV in Node: every
// callout the game plays (GameSound.ts's VOICES) is there, in the format the
// voice channel expects and short enough for the game's timing, and the
// engine loop (the user's cockpit recording since 23 Dec 2026) is long and joins
// its end to its start without a click, since the player starts it at a
// random place and loops it.
//
// Run with: npm run test:app
//
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { FEEL, type CrowdSound } from "@/data/feel";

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

// The longest each phrase may last, in seconds, by file name: the game's
// timing, explained over scripts/sound/voices.py's LIMITS. Since 23 Dec 2026
// most phrases are the user's recording as it is (scripts/sound/aurals.py):
// PULL UP is WHOOP WHOOP PULL UP, repeated every 1.45 s (sim/aircraft/aural.ts),
// and SPEED SPEED SPEED, every 5 s, may last 2.1 s.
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
  pull_up: 1.45,
  sink_rate: 1.8,
  too_low_gear: 1.8,
  speed: 2.1,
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
  v1: 1.0,
  autobrake_off: 1.5,
};

// The voice files the game requires, from its source.
const gameSound = readFileSync(join(ROOT, "components", "flightgame", "sound", "GameSound.ts"), "utf8");
const voiceNames = [...gameSound.matchAll(/require\("@\/assets\/sound\/v_([a-z0-9_]+)\.wav"\)/g)].map((m) => m[1]);

describe("callouts", () => {
  it("the game requires every phrase's file", () => {
    assert.equal(voiceNames.length, 31);
    assert.equal(new Set(voiceNames).size, voiceNames.length);
  });

  for (const name of voiceNames) {
    it(`v_${name}.wav is mono 16-bit 22,050 Hz, within ${LIMITS[name] ?? HEIGHT_S} s`, () => {
      const wav = readWav(join(SOUND, `v_${name}.wav`));
      assert.equal(wav.channels, 1);
      assert.equal(wav.bits, 16);
      assert.equal(wav.rate, 22050);
      const seconds = wav.samples.length / wav.rate;
      assert.ok(seconds > 0.25, `${seconds.toFixed(2)} s is too short to be speech`);
      assert.ok(seconds <= (LIMITS[name] ?? HEIGHT_S), `${seconds.toFixed(2)} s`);
      // Level-matched by the loudspeaker shaping: peaks under -1 dBFS, not silent.
      let peak = 0;
      for (const s of wav.samples) peak = Math.max(peak, Math.abs(s));
      assert.ok(peak <= Math.round(32767 * 10 ** (-1 / 20)) + 1, `peak ${peak}`);
      assert.ok(peak > 32767 * 0.3, `peak ${peak}`);
    });
  }
});

// The warning computer's sounds from the user's recording (23 Dec 2026,
// scripts/sound/aurals.py).
describe("chimes", () => {
  for (const name of ["crc", "cavalry", "single_chime", "triple_click", "c_chord"]) {
    it(`${name} is mono 16-bit 22,050 Hz, heard but not clipped`, () => {
      const { samples, channels, rate, bits } = readWav(join(SOUND, `${name}.wav`));
      assert.deepEqual([channels, rate, bits], [1, 22050, 16]);
      const peak = samples.reduce((m, s) => Math.max(m, Math.abs(s)), 0) / 32768;
      assert.ok(peak > 0.15 && peak < 0.95, `peak ${peak.toFixed(2)}`);
    });
  }

  it("the repetitive chime loops on the beat: four strikes, a quarter of a second apart", () => {
    // Each strike dies away over its quarter, and the file ends where the
    // next would begin, so the player can loop it.
    const { samples, rate } = readWav(join(SOUND, "crc.wav"));
    assert.ok(Math.abs(samples.length / rate - 1) < 0.01, `${samples.length / rate} s`);
    const strike = samples.length / 4;
    const level = (at: number) => {
      const part = samples.slice(Math.round(at), Math.round(at + 0.05 * rate));
      return 10 * Math.log10(part.reduce((a, s) => a + (s / 32768) ** 2, 0) / part.length);
    };
    for (let i = 0; i < 4; i++) {
      const [start, end] = [level(i * strike), level((i + 1) * strike - 0.05 * rate)];
      assert.ok(start - end > 3, `strike ${i + 1}: ${start.toFixed(1)} then ${end.toFixed(1)} dBFS`);
      assert.ok(Math.abs(start - level(0)) < 0.5, `strike ${i + 1}: ${start.toFixed(1)} dBFS`);
    }
  });
});

describe("rainy approach", () => {
  for (const name of ["rain", "wiper"]) it(`${name} plays at the intended level and joins without a click`, () => {
    const { samples, channels, rate, bits } = readWav(join(SOUND, name + ".wav"));
    assert.deepEqual([channels, rate, bits], [1, 22050, 16]);
    assert.equal(samples.length / rate, name === "rain" ? 9 : 0.68);
    const db = 10 * Math.log10(samples.reduce((a, n) => a + (n / 32768) ** 2, 0) / samples.length);
    assert.ok(db < -15 && db > -23, String(db));
    assert.ok(Math.abs(samples[0] - samples[samples.length - 1]) < 6500);
  });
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
    // wind, the hum of the time being all under 200 Hz, where a phone's
    // speaker plays almost nothing. The cockpit recording of 23 Dec 2026 has
    // its own sound above it, the lows eased by engine.py's master(). At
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

  it("stays even all the way round, splices included", () => {
    // Its level in half-second steps, the last running on into the first,
    // within 3 dB of the whole loop's: no dip or bump at a splice.
    const n = Math.round(0.5 * wav.rate);
    const whole = x.reduce((a, v) => a + v * v, 0) / x.length;
    for (let at = 0; at < x.length; at += Math.round(n / 4)) {
      let power = 0;
      for (let i = 0; i < n; i++) power += x[(at + i) % x.length] ** 2;
      const db = 10 * Math.log10(power / n / whole);
      assert.ok(Math.abs(db) < 3, `${db.toFixed(1)} dB at ${(at / wav.rate).toFixed(2)} s`);
    }
  });
});

// The cabin's reaction to the landing, by its load (15 Dec 2026, the user:
// "Depending on the landing load I need a different sounds"): their five
// recordings, shaped by scripts/sound/crowd.py, one for each sound
// data/feel.ts's crowd names.
describe("the cabin's reaction", () => {
  const sounds = [...new Set(Object.values(FEEL.crowd).filter((s): s is CrowdSound => s !== null))];

  it("has a sound for each reaction", () => {
    assert.deepEqual(sounds.sort(), ["boo", "cheering_for_the_best", "cheers", "hard", "scream"]);
  });

  for (const name of sounds) {
    describe(name, () => {
      const wav = readWav(join(SOUND, `crowd_${name}.wav`));
      const left = Array.from(wav.samples.filter((_, i) => i % 2 === 0), (s) => s / 32768);

      it("is stereo 16-bit, no longer than 10 s", () => {
        assert.equal(wav.channels, 2);
        assert.equal(wav.bits, 16);
        const seconds = left.length / wav.rate;
        assert.ok(seconds > 1 && seconds <= 10, `${seconds.toFixed(2)} s`);
      });

      it("fades in and out, with no click at either end", () => {
        assert.ok(Math.abs(left[0]) < 0.01 && Math.abs(left[left.length - 1]) < 0.01);
      });

      it("is levelled with the others (RMS -22 dBFS within 3 dB, peaks under -3 dBFS)", () => {
        const all = Array.from(wav.samples, (s) => s / 32768);
        const rms = 20 * Math.log10(Math.sqrt(all.reduce((a, v) => a + v * v, 0) / all.length));
        const peak = 20 * Math.log10(all.reduce((m, v) => Math.max(m, Math.abs(v)), 0));
        assert.ok(Math.abs(rms + 22) < 3, `RMS ${rms.toFixed(1)} dBFS`);
        assert.ok(peak <= -2.9, `peak ${peak.toFixed(1)} dBFS`);
      });
    });
  }
});

describe("A320 cockpit pack", () => {
  const sources = [...gameSound.matchAll(/require\("@\/assets\/sound\/a320\/([a-zA-Z]+)\.wav"\)/g)].map(m => m[1]);
  it("loads the cockpit set, without exterior engine samples", () => {
    assert.deepEqual([...sources].sort(), [
      "approach", "approachRight", "click", "climb", "climbRight", "flaps", "gear",
      "idle", "idleRight", "roll", "takeoff", "takeoffRight", "touch", "wind",
    ]);
  });
  for (const name of sources) it(name + " is audible, has headroom and has a clean join", () => {
    const { samples, rate, bits, channels } = readWav(join(SOUND, "a320", name + ".wav"));
    assert.deepEqual([rate, bits, channels], [22050, 16, 1]);
    const peak = samples.reduce((m, n) => Math.max(m, Math.abs(n)), 0) / 32768;
    assert.ok(peak > 0.1 && peak < 0.9, String(peak));
    if (name === "touch" || name === "click") {
      assert.equal(samples[0], 0);
      assert.equal(samples[samples.length - 1], 0);
      return;
    }
    const rms = Math.sqrt(samples.reduce((sum, n) => sum + (n / 32768) ** 2, 0) / samples.length);
    assert.ok(rms > 0.05 && rms < 0.14);
    const steps = samples.slice(1).map((n, i) => Math.min(32767, Math.abs(n - samples[i])));
    steps.sort();
    assert.ok(Math.abs(samples[0] - samples[samples.length - 1]) <= steps[Math.floor(steps.length * 0.999)]);
  });
});
