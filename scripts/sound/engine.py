# Makes the flight game's engine loop from the user's A320 recordings.
#
# - scripts/sound/recordings/a320_cfm_hum.wav (7 Dec 2026, the user's third
#   recording, 15 s, the CFM's low hum, almost all of it under 150 Hz): the
#   loop the game plays, used as it is, its end crossfaded into its start
#   ("whole", the default). Since 15 Dec 2026 (the user: on the phone's
#   speaker it sounded like wind) it carries its own overtones, made by
#   speaker(): a phone's speaker plays little under 200-300 Hz, where all of
#   the hum is, and the ear hears the overtones of its 143 Hz tone as that
#   tone (the missing fundamental). Headphones still play the hum itself.
#   The same day, lowered by lower() (the user: "a lower pitch sound").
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


# The loop played lower (15 Dec 2026, the user: "a lower pitch sound for the
# engines"): slowed to PITCH of its speed, its 143 Hz tone at 107 Hz,
# resampled over the whole loop at once (FFT), so it still loops cleanly.
PITCH = 0.75


def lower(x):
    m = int(round(len(x) / PITCH))
    spec = np.fft.rfft(x)
    out = np.zeros(m // 2 + 1, dtype=complex)
    k = min(len(spec), len(out))
    out[:k] = spec[:k]
    return np.fft.irfft(out, m) * m / len(x)


# The hum's overtones for a phone's speaker: its 50-170 Hz band (the 107 Hz
# tone and its neighbours, once lowered) bent by a soft clip and a rectifier,
# which give its odd and even harmonics, kept between about 190 and 700 Hz
# (higher ones made it sound thin and high), and
# mixed under the hum so that their band holds SPEAKER_SHARE of the power.
# The filters work on the whole loop at once (FFT, circular), so the loop
# still runs on from its end into its start.
SPEAKER_SHARE = 0.4


def band_pass(x, lo, hi, slope=2.0):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-6)) ** (2 * slope)) / np.sqrt(1 + (f / hi) ** (2 * slope))
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))


def speaker(x):
    b = band_pass(x, 50, 170, 3)
    b = b / np.sqrt(np.mean(b**2))
    bent = np.tanh(1.5 * b) + 0.6 * (np.abs(b) - np.mean(np.abs(b)))
    over = band_pass(bent, 190, 700, 4)
    p_hum, p_over = np.mean(x**2), np.mean(over**2)
    return x + over * np.sqrt(SPEAKER_SHARE / (1 - SPEAKER_SHARE) * p_hum / p_over)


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
    x = level(speaker(lower((weave if mode == "weave" else whole)(decode(sys.argv[2])))))
    write(f"{sys.argv[3]}/engine.wav", x)
    print(f"engine.wav {len(x) / SR:.2f} s")


if __name__ == "__main__":
    main()
