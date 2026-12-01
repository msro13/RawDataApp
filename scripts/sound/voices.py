# Generates the flight game's spoken callouts and alerts offline with Piper
# (text to speech) and its LibriTTS voice (dataset CC BY 4.0: credit in
# assets/sound/CREDITS.md), then shapes each phrase like a cockpit
# loudspeaker: trimmed, band-limited, slightly saturated and level-matched.
#
# Usage:
#   pip install --target <pylib> piper-tts
#   curl -LO https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-en-us-libritts-high.tar.gz
#   python3 -I scripts/sound/voices.py <pylib> <en-us-libritts-high.onnx> assets/sound [speaker] [name,name...]
# With names, only those phrases are generated (the others keep their files).
import io
import sys
import wave

sys.path.insert(0, sys.argv[1])
import numpy as np  # noqa: E402
from piper import PiperVoice, SynthesisConfig  # noqa: E402

SPEAKER = 72  # LibriTTS reader index: a clear, low male voice
SR = 22050

# File name: (text, phoneme length scale; < 1 is faster).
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
}


def synth(voice, text, length_scale, speaker):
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


def main():
    model, out = sys.argv[2], sys.argv[3]
    speaker = int(sys.argv[4]) if len(sys.argv) > 4 else SPEAKER
    only = set(sys.argv[5].split(",")) if len(sys.argv) > 5 else None
    voice = PiperVoice.load(model)
    for name, (text, ls) in PHRASES.items():
        if only is not None and name not in only:
            continue
        x = shape(synth(voice, text, ls, speaker))
        write(f"{out}/v_{name}.wav", x)
        print(f"v_{name}.wav {len(x) / SR:.2f} s")


if __name__ == "__main__":
    main()
