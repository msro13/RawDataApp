# Makes the flight game's engine loop from the user's A320 cabin recording
# (scripts/sound/recordings/a320_engine.m4a, 1.6 s at approach thrust). The
# recording is too short to loop as it is without the repeat showing, so the
# loop is woven from short stretches of it taken at random places, joined by
# equal-power crossfades (the sound is steady broadband noise and fan tones,
# so the joins do not show), the last one wrapping into the first.
#
# Usage: python3 -I scripts/sound/engine.py <dir with numpy, or ""> scripts/sound/recordings/a320_engine.m4a assets/sound
# (needs ffmpeg to decode the recording)
import subprocess
import sys
import wave

if sys.argv[1]:
    sys.path.insert(0, sys.argv[1])
import numpy as np  # noqa: E402

SR = 44100
LOOP_S = 6.0
SEG_S = 0.6  # each stretch of the recording
FADE_S = 0.2  # crossfade between stretches
EDGE_S = 0.05  # skipped at the recording's start and end
rng = np.random.default_rng(320)


def decode(path):
    raw = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        check=True,
        capture_output=True,
    ).stdout
    x = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    e = int(EDGE_S * SR)
    x = x[e:-e]
    return x - x.mean()


def weave(src):
    seg, fade = int(SEG_S * SR), int(FADE_S * SR)
    hop = seg - fade
    count = int(round(LOOP_S * SR / hop))
    n = count * hop
    t = (np.arange(fade) + 0.5) / fade
    window = np.ones(seg)
    window[:fade] = np.sin(0.5 * np.pi * t)  # sin² + cos² = 1: steady power
    window[-fade:] = np.cos(0.5 * np.pi * t)
    out = np.zeros(n)
    for i in range(count):
        start = rng.integers(0, len(src) - seg)
        idx = (i * hop + np.arange(seg)) % n
        out[idx] += src[start : start + seg] * window
    return out


def level(x, rms_db=-20.0, peak_db=-1.0):
    rms = np.sqrt(np.mean(x**2))
    return x * min(10 ** (rms_db / 20) / rms, 10 ** (peak_db / 20) / np.abs(x).max())


def write(path, x):
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def main():
    x = level(weave(decode(sys.argv[2])))
    write(f"{sys.argv[3]}/engine.wav", x)
    print(f"engine.wav {len(x) / SR:.2f} s")


if __name__ == "__main__":
    main()
