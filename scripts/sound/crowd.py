# The cabin's reaction to the landing, by its load (15 Dec 2026, the user:
# "Depending on the landing load I need a different sounds. Use these"):
# the user's five recordings, kept in scripts/sound/recordings/crowd/,
# shaped here into assets/sound/crowd_<name>.wav. Which landing hears which
# is data/feel.ts's `crowd`, by the touchdown's word.
#
#   cheering_for_the_best   a Greaser
#   cheers                  a Soft touchdown
#   boo                     a Firm touchdown, a bounce
#   hard                    a hard landing
#   scream                  a crash
#
# Each recording is trimmed of the quiet before it starts, cut to at most
# its MAX_S with a fade out (the longest run 22 s, past the report's first
# look), faded in over a few milliseconds against a click, and levelled to
# the applause it replaces (RMS -22 dBFS over its sounding part, peaks under
# -3 dBFS). In stereo at 32 kHz, as the applause was.
#
#   python3 -I scripts/sound/crowd.py
#   (needs numpy and ffmpeg; run from the repository's root)
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 32000
IN = Path("scripts/sound/recordings/crowd")
OUT = Path("assets/sound")
QUIET_DB = -45  # below this, 50 ms at a time, is the quiet before and after
FADE_IN_S = 0.01
TARGET_RMS_DB = -22
PEAK_DB = -3

# name: (the longest it plays, its fade out)
SOUNDS = {
    "cheering_for_the_best": (10.0, 2.0),
    "cheers": (10.0, 2.0),
    "boo": (6.0, 0.4),
    "hard": (6.0, 0.4),
    "scream": (8.0, 1.6),
}


def read(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "2", "-ar", str(SR), "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(float).reshape(-1, 2) / 32768


def sounding(x):
    # The first and last 50 ms windows above QUIET_DB.
    w = int(0.05 * SR)
    n = len(x) // w
    rms = np.sqrt(np.mean(x[: n * w].reshape(n, w, 2) ** 2, axis=(1, 2)))
    loud = np.nonzero(20 * np.log10(rms + 1e-12) > QUIET_DB)[0]
    return loud[0] * w, (loud[-1] + 1) * w


def shape(x, max_s, fade_out_s):
    a, b = sounding(x)
    x = x[a : min(b, a + int(max_s * SR))]
    t = np.arange(len(x)) / SR
    env = np.minimum(1, t / FADE_IN_S) * np.clip((t[-1] - t) / fade_out_s, 0, 1) ** 1.5
    x = x * env[:, None]
    rms = np.sqrt(np.mean(x**2))
    return x * min(10 ** (TARGET_RMS_DB / 20) / rms, 10 ** (PEAK_DB / 20) / np.abs(x).max())


def write(path, x):
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    for name, (max_s, fade_out_s) in SOUNDS.items():
        x = shape(read(IN / f"{name}.mp3"), max_s, fade_out_s)
        out = OUT / f"crowd_{name}.wav"
        write(out, x)
        rms = 20 * np.log10(np.sqrt(np.mean(x**2)))
        print(f"{out} {len(x) / SR:.2f} s, RMS {rms:.1f} dBFS, peak {20 * np.log10(np.abs(x).max()):.1f} dBFS")
