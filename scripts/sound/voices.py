# Makes the flight game's spoken callouts and alerts offline, then shapes each
# phrase like a cockpit loudspeaker: trimmed, band-limited, slightly saturated
# and level-matched. Two sources, one phrase table and one loudspeaker:
#
# - Recorded takes (since 7 Dec 2026): one take per phrase, made with
#   ElevenLabs from the PHRASES texts and kept in
#   scripts/sound/recordings/voices/<name>.mp3, so the shaping can be redone
#   without generating again. Their pauses are tightened and their tempo set
#   so each phrase fits the time the game gives it (LIMITS).
#     python3 -I scripts/sound/voices.py --from scripts/sound/recordings/voices assets/sound [name,name...]
#   (needs numpy and ffmpeg)
# - Piper (text to speech) and its LibriTTS voice (dataset CC BY 4.0), the
#   voices until 7 Dec 2026:
#     pip install --target <pylib> piper-tts
#     curl -LO https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-en-us-libritts-high.tar.gz
#     python3 -I scripts/sound/voices.py <pylib> <en-us-libritts-high.onnx> assets/sound [speaker] [name,name...]
# With names, only those phrases are made (the others keep their files).
import io
import os
import subprocess
import sys
import wave

FROM = "--from"
if __name__ == "__main__" and len(sys.argv) > 1 and sys.argv[1] != FROM:
    sys.path.insert(0, sys.argv[1])
import numpy as np  # noqa: E402

SPEAKER = 72  # LibriTTS reader index: a clear, low male voice
SR = 22050

# File name: (text, Piper's phoneme length scale; < 1 is faster).
PHRASES = {
    "2500": ("Two thousand five hundred.", 0.82),
    "1000": ("One thousand.", 0.82),
    "400": ("Four hundred.", 0.82),
    "100": ("One hundred.", 0.82),
    "50": ("Fifty.", 0.8),
    "40": ("Forty.", 0.8),
    "30": ("Thirty.", 0.8),
    "20": ("Twenty.", 0.8),
    "10": ("Ten.", 0.8),
    "5": ("Five.", 0.8),
    "20_retard": ("Twenty, retard.", 0.8),
    "retard": ("Retard.", 0.8),
    "hundred_above": ("Hundred above.", 0.82),
    "minimum": ("Minimum.", 0.82),
    "sink_rate": ("Sink rate.", 0.85),
    "pull_up": ("Pull up.", 0.85),
    "too_low_gear": ("Too low, gear.", 0.85),
    "speed": ("Speed, speed, speed.", 0.8),
    # The windshear warnings (sim/failures/windshear.ts).
    "windshear": ("Windshear, windshear, windshear.", 0.85),
    "go_around_windshear_ahead": ("Go around, windshear ahead.", 0.85),
    "monitor_radar_display": ("Monitor radar display.", 0.85),
    # The TCAS (sim/world/traffic.ts, the TCAS drill).
    "traffic_traffic": ("Traffic, traffic.", 0.85),
    "climb_climb": ("Climb, climb.", 0.85),
    "descend_descend": ("Descend, descend.", 0.85),
    "clear_of_conflict": ("Clear of conflict.", 0.85),
    # The EGPWS's terrain look-ahead (sim/failures/terrain.ts, the EGPWS drill).
    "terrain_ahead": ("Terrain ahead, terrain ahead.", 0.85),
    "terrain_ahead_pull_up": ("Terrain ahead, pull up.", 0.85),
    "glide_slope": ("Glide slope.", 0.85),
    # The stall warning in alternate law (sim/failures/stall.ts, the STALL
    # RECOVERY drill): the cricket, then the voice.
    "stall": ("Stall, stall.", 0.85),
}

# The longest each phrase may last, in seconds, from the game's timing
# (sim/aircraft/aural.ts, components/flightgame/sound/GameSound.ts): the
# callouts from 50 ft down come about 0.9 s apart on a 700 ft/min final and a
# phrase waiting more than 0.8 s is dropped; 2500, 1000, 400, 100 and HUNDRED
# ABOVE have seconds before the next one; RETARD repeats every 1.1 s,
# "twenty, retard" holds the next one for 1.4 s, PULL UP repeats every second,
# SINK RATE and TOO LOW GEAR every 2 s; WINDSHEAR is said once; TERRAIN
# AHEAD once, TERRAIN AHEAD PULL UP every 3 s, STALL (the cricket and the
# voice) every 2 s. Checked by
# components/__tests__/soundAssets.test.ts, which keeps its own copy.
HEIGHT_S = 0.85
LIMITS = {
    "2500": 1.6,
    "1000": 1.0,
    "400": 1.0,
    "100": 1.0,
    "20_retard": 1.35,
    "retard": 0.9,
    "hundred_above": 1.1,
    "minimum": HEIGHT_S,
    "pull_up": 0.9,
    "sink_rate": 1.8,
    "too_low_gear": 1.8,
    "speed": 2.0,
    "windshear": 2.4,
    "go_around_windshear_ahead": 2.0,
    "monitor_radar_display": 2.0,
    "traffic_traffic": 2.0,
    "climb_climb": 2.0,
    "descend_descend": 2.0,
    "clear_of_conflict": 2.0,
    "terrain_ahead": 2.8,
    "terrain_ahead_pull_up": 2.4,
    "glide_slope": 1.4,
    "stall": 1.95,
}


def cricket(L=0.42):
    # The stall warning's cricket: a 4 kHz chirp pulsed about 30 times a
    # second, in three bursts (general A320 knowledge: an estimate, from
    # tones, nothing random), ahead of the voice.
    t = np.arange(int(L * SR)) / SR
    chirp = np.sin(2 * np.pi * 4200 * t) + 0.4 * np.sin(2 * np.pi * 6300 * t)
    pulse = np.clip(np.sin(2 * np.pi * 32 * t), 0, None) ** 3
    bursts = np.clip(np.sin(np.pi * (t % 0.14) / 0.12), 0, None)
    x = chirp * pulse * bursts
    return x / np.abs(x).max() * 10 ** (-6 / 20)


# Sounds played ahead of a phrase, then a short gap.
PREFIX = {"stall": cricket}


def limit(name):
    return LIMITS.get(name, HEIGHT_S)


# Recorded takes: the longest pause kept inside a phrase (the takes are read
# slowly, an aircraft's voice is brisk), and each take's tempo (ffmpeg's
# atempo: faster without raising the pitch; 1.12 is what the user heard in
# the audition of 7 Dec 2026, the long phrases a little faster to fit; ONE
# THOUSAND too in the takes of 13 Dec 2026).
MAX_GAP_S = 0.09
TEMPO = 1.12
TEMPOS = {"2500": 1.2, "1000": 1.2, "20_retard": 1.25, "hundred_above": 1.2, "speed": 1.2, "windshear": 1.2}


def synth(voice, text, length_scale, speaker):
    from piper import SynthesisConfig

    buf = io.BytesIO()
    cfg = SynthesisConfig(speaker_id=speaker, length_scale=length_scale, noise_scale=0.5, noise_w_scale=0.6)
    with wave.open(buf, "wb") as wf:
        voice.synthesize_wav(text, wf, syn_config=cfg)
    buf.seek(0)
    with wave.open(buf, "rb") as wf:
        assert wf.getframerate() == SR
        return np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float64) / 32768


def biquad(x, kind, f0, q=0.707, gain_db=0.0):
    # RBJ cookbook filters, direct form I.
    w = 2 * np.pi * f0 / SR
    alpha = np.sin(w) / (2 * q)
    cw = np.cos(w)
    if kind == "hp":
        b = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2]
        a = [1 + alpha, -2 * cw, 1 - alpha]
    elif kind == "lp":
        b = [(1 - cw) / 2, 1 - cw, (1 - cw) / 2]
        a = [1 + alpha, -2 * cw, 1 - alpha]
    else:  # peaking
        A = 10 ** (gain_db / 40)
        b = [1 + alpha * A, -2 * cw, 1 - alpha * A]
        a = [1 + alpha / A, -2 * cw, 1 - alpha / A]
    b = np.array(b) / a[0]
    a = np.array(a) / a[0]
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    for i, xi in enumerate(x):
        yi = b[0] * xi + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2
        x2, x1, y2, y1 = x1, xi, y1, yi
        y[i] = yi
    return y


def shape(x):
    # Trim to the speech, keeping a little air either side.
    env = np.abs(x)
    on = np.where(env > env.max() * 10 ** (-40 / 20))[0]
    x = x[max(0, on[0] - int(0.015 * SR)): on[-1] + int(0.04 * SR)]
    # Loudspeaker: 300 Hz to 4.5 kHz with some presence, then soft saturation.
    x = biquad(x, "hp", 300)
    x = biquad(x, "lp", 4500)
    x = biquad(x, "peak", 2200, q=1.0, gain_db=4)
    x = x / np.abs(x).max()
    x = np.tanh(2.0 * x) / np.tanh(2.0)
    # Same loudness for every phrase (RMS of the speech), peaks under -1 dBFS.
    loud = np.sqrt(np.mean(x[np.abs(x) > 0.05] ** 2))
    x = x * min(10 ** (-12 / 20) / loud, 10 ** (-1 / 20) / np.abs(x).max())
    fade = int(0.005 * SR)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


def write(path, x):
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def decode(path, tempo=1.0):
    # Any file ffmpeg reads, as mono float at SR, sped up by tempo.
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR)]
    if tempo != 1.0:
        cmd += ["-af", f"atempo={tempo}"]
    raw = subprocess.run(cmd + ["-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def recorded_cricket(path):
    x = decode(path)
    if len(x) == 0:
        raise ValueError(f"{path}: empty recording")
    x *= 10 ** (-6 / 20) / np.abs(x).max()
    fade = min(int(0.005 * SR), len(x) // 2)
    if fade:
        x[:fade] *= np.linspace(0, 1, fade)
        x[-fade:] *= np.linspace(1, 0, fade)
    return x


def tighten(x, max_gap=MAX_GAP_S):
    # Shortens every pause between words to max_gap: 10 ms frames under
    # -35 dB of the loudest frame count as silence.
    hop = int(0.01 * SR)
    n = len(x) // hop
    rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1))
    quiet = rms < rms.max() * 10 ** (-35 / 20)
    keep = int(max_gap / 0.01)
    out, i = [], 0
    while i < n:
        j = i
        while j < n and quiet[j] == quiet[i]:
            j += 1
        span = x[i * hop : j * hop]
        if quiet[i] and 0 < i and j < n and j - i > keep:
            # Keep the pause's two ends, so each word's tail and onset stay.
            half = keep * hop // 2
            span = np.concatenate([span[:half], span[-half:]])
        out.append(span)
        i = j
    return np.concatenate(out + [x[n * hop :]])


def recorded(path, name):
    return tighten(decode(path, TEMPOS.get(name, TEMPO)))


def main():
    if sys.argv[1] == FROM:
        src, out = sys.argv[2], sys.argv[3]
        only = set(sys.argv[4].split(",")) if len(sys.argv) > 4 else None
        make = lambda name, text, ls: recorded(f"{src}/{name}.mp3", name)  # noqa: E731
        cricket_path = f"{src}/cricket.mp3"
        cricket_prefix = lambda: recorded_cricket(cricket_path)  # noqa: E731
    else:
        from piper import PiperVoice

        model, out = sys.argv[2], sys.argv[3]
        speaker = int(sys.argv[4]) if len(sys.argv) > 4 else SPEAKER
        only = set(sys.argv[5].split(",")) if len(sys.argv) > 5 else None
        voice = PiperVoice.load(model)
        make = lambda name, text, ls: synth(voice, text, ls, speaker)  # noqa: E731
        cricket_prefix = cricket
    for name, (text, ls) in PHRASES.items():
        if only is not None and name not in only:
            continue
        x = shape(make(name, text, ls))
        if name in PREFIX:
            prefix = cricket_prefix() if name == "stall" else PREFIX[name]()
            x = np.concatenate([prefix, np.zeros(int(0.06 * SR)), x])
        write(f"{out}/v_{name}.wav", x)
        over = "" if len(x) / SR <= limit(name) else f"  over its {limit(name)} s"
        print(f"v_{name}.wav {len(x) / SR:.2f} s{over}")


if __name__ == "__main__":
    main()
