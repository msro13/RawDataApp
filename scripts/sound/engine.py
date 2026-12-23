# Makes the flight game's engine loop from the user's A320 recordings.
#
# - scripts/sound/recordings/a320_cockpit.m4a (23 Dec 2026, the user's fourth,
#   6.2 s, the engines and the airflow together, steady, two tones at 361 and
#   525 Hz in it): the loop the game plays, in the place of the hum and of
#   the synthesised wind ("splice", the default). It is cut into stretches
#   spliced where the recording best matches itself, the last into the first,
#   so the loop is over twice as long as the recording; then mastered by
#   master(). It needs no made overtones: a phone's speaker plays it as it is.
# - scripts/sound/recordings/a320_cfm_hum.wav (7 Dec 2026, the user's third
#   recording, 15 s, the CFM's low hum, almost all of it under 150 Hz): the
#   loop until 23 Dec, used as it is, its end crossfaded into its start
#   ("whole"). Since 15 Dec 2026 (the user: on the phone's
#   speaker it sounded like wind) it carries its own overtones, made by
#   speaker(): a phone's speaker plays little under 200-300 Hz, where all of
#   the hum is, and the ear hears the overtones of its 143 Hz tone as that
#   tone (the missing fundamental). Headphones still play the hum itself.
# - scripts/sound/recordings/a320_engine_cabin.m4a (20 Nov 2026, the second,
#   5 s, the engines' low rumble): the loop until 7 Dec, made the same way.
# - scripts/sound/recordings/a320_engine.m4a (the first, 1.6 s at approach
#   thrust, fan whine and hiss): too short to loop without the repeat
#   showing, so the loop is woven from short stretches of it taken at random
#   places, joined by equal-power crossfades, the last one wrapping into the
#   first ("weave").
#
# Usage: python3 -I scripts/sound/engine.py <dir with numpy, or ""> <recording> assets/sound [splice|whole|weave]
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


# The recording as a longer loop: stretches of it, each starting near one of
# SPLICE_STARTS_S (out of order, so that no moment comes back at a regular
# beat) and SPLICE_LEN_S long. Where each hands over to the next, both ends
# may move by SPLICE_SEEK_S to where the two stretches match best, which
# keeps the tones in step through the crossfade.
SPLICE_STARTS_S = [0.35, 1.45, 2.75, 0.75, 2.2]  # the first 0.1 s is louder
SPLICE_LEN_S = 2.8
SPLICE_SEEK_S = 0.2
SPLICE_FADE_S = 0.35


def best_match(src, end, start, seek, fade):
    # The pair (end, start), each within seek of where it was asked, whose
    # next fade samples are the most alike, and how alike (-1..1).
    lo, hi = max(0, start - seek), min(len(src) - fade, start + seek)
    region = src[lo : hi + fade]
    power = np.concatenate([[0.0], np.cumsum(region**2)])
    norms = np.sqrt(power[fade:] - power[:-fade])
    size = 2 ** int(np.ceil(np.log2(len(region) + fade)))
    spectrum = np.fft.rfft(region, size)
    best = (-2.0, end, start)
    for e in range(max(0, end - seek), min(len(src) - fade, end + seek) + 1, SR // 200):
        piece = src[e : e + fade]
        match = np.fft.irfft(spectrum * np.conj(np.fft.rfft(piece, size)), size)[: len(norms)]
        match = match / (norms * np.sqrt(np.sum(piece**2)))
        i = int(np.argmax(match))
        best = max(best, (float(match[i]), e, lo + i))
    return best


def splice(src):
    fade, seek = int(SPLICE_FADE_S * SR), int(SPLICE_SEEK_S * SR)
    asked = [int(s * SR) for s in SPLICE_STARTS_S]
    count = len(asked)
    starts, ends, alike = [0] * count, [0] * count, [0.0] * count
    for i in range(count):
        j = (i + 1) % count
        alike[i], ends[i], starts[j] = best_match(src, asked[i] + int(SPLICE_LEN_S * SR), asked[j], seek, fade)
    t = (np.arange(fade) + 0.5) / fade
    down, up = np.cos(0.5 * np.pi * t), np.sin(0.5 * np.pi * t)
    out = []
    for i in range(count):
        # Fades in over the end of the stretch before; the more alike the
        # two, the more they add up, so their sum is brought back to a
        # steady power.
        before = ends[i - 1]
        both = src[before : before + fade] * down + src[starts[i] : starts[i] + fade] * up
        out.append(both / np.sqrt(1 + 2 * alike[i - 1] * down * up))
        out.append(src[starts[i] + fade : ends[i]])
    print("splices alike:", ", ".join(f"{a:.2f}" for a in alike))
    return np.concatenate(out)


# The master: no rumble below the engines, which only takes headroom;
# nothing over 14 kHz, where the recording has a steady electronic whistle
# (15.7 kHz); and the lows, half of the recording's power, eased by
# LOW_SHELF_DB below about 130 Hz, so that a phone's speaker, which plays
# little of them, has the engines nearly as loud as headphones do.
LOW_SHELF_DB = -4.0
LOW_SHELF_HZ = 130


def master(x):
    x = band_pass(x, 35, 14000, 6)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    low = 1 / (1 + (f / LOW_SHELF_HZ) ** 4)
    return np.fft.irfft(np.fft.rfft(x) * 10 ** (LOW_SHELF_DB / 20 * low), len(x))


# The hum's overtones for a phone's speaker: its 60-220 Hz band (the 143 Hz
# tone and its neighbours) bent by a soft clip and a rectifier, which give
# its odd and even harmonics, kept between about 230 Hz and 1.6 kHz, and
# mixed under the hum so that their band holds SPEAKER_SHARE of the power.
# The filters work on the whole loop at once (FFT, circular), so the loop
# still runs on from its end into its start.
SPEAKER_SHARE = 0.35


def band_pass(x, lo, hi, slope=2.0):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-6)) ** (2 * slope)) / np.sqrt(1 + (f / hi) ** (2 * slope))
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))


def speaker(x):
    b = band_pass(x, 60, 220, 3)
    b = b / np.sqrt(np.mean(b**2))
    bent = np.tanh(1.5 * b) + 0.6 * (np.abs(b) - np.mean(np.abs(b)))
    over = band_pass(bent, 230, 1600, 4)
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
    mode = sys.argv[4] if len(sys.argv) > 4 else "splice"
    src = decode(sys.argv[2])
    if mode == "splice":
        x = master(splice(src))
    else:
        x = speaker((weave if mode == "weave" else whole)(src))
    x = level(x)
    write(f"{sys.argv[3]}/engine.wav", x)
    print(f"engine.wav {len(x) / SR:.2f} s")


if __name__ == "__main__":
    main()
