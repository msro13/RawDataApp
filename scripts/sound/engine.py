# Makes the flight game's engine loop from the user's A320 recordings.
#
# - scripts/sound/recordings/a320_cfm_hum.wav (7 Dec 2026, the user's third
#   recording, 15 s, the CFM's low hum, almost all of it under 150 Hz): the
#   loop the game plays, used as it is, its end crossfaded into its start
#   ("whole", the default). Quiet on a phone's own speaker, by the user's
#   choice; headphones play it fully.
# - scripts/sound/recordings/a320_engine_cabin.m4a (20 Nov 2026, the second,
#   5 s, the engines' low rumble): the loop until 7 Dec, made the same way.
# - scripts/sound/recordings/a320_engine.m4a (the first, 1.6 s at approach
#   thrust, fan whine and hiss): too short to loop without the repeat
#   showing, so the loop is woven from short stretches of it taken at random
#   places, joined by equal-power crossfades, the last one wrapping into the
#   first ("weave").
#
# Usage: python3 -I scripts/sound/engine.py <dir with numpy, or ""> <recording> assets/sound [whole|weave]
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


# The whole recording as a loop: its last WHOLE_FADE_S faded out over its
# first faded in (equal power), so the end runs on into the start.
WHOLE_FADE_S = 0.5


def whole(src):
    fade = int(WHOLE_FADE_S * SR)
    n = len(src) - fade
    t = (np.arange(fade) + 0.5) / fade
    out = src[:n].copy()
    out[:fade] = src[:fade] * np.sin(0.5 * np.pi * t) + src[n:] * np.cos(0.5 * np.pi * t)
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
    mode = sys.argv[4] if len(sys.argv) > 4 else "whole"
    x = level((weave if mode == "weave" else whole)(decode(sys.argv[2])))
    write(f"{sys.argv[3]}/engine.wav", x)
    print(f"engine.wav {len(x) / SR:.2f} s")


if __name__ == "__main__":
    main()
