# The cabin's applause for a Butter landing (15 Dec 2026, the user: the
# synthesised one "sounds so artificial, like the claps overlap each other
# and produce some resonance"). Real-sounding claps from ElevenLabs' sound
# effects (eleven_text_to_sound_v3, four takes of one prompt, kept in
# scripts/sound/recordings/applause/), shaped here: the cabin's rumble under
# the claps taken out, the take trimmed to the clapping, faded in and out,
# and levelled like the synthesised applause it replaces. In stereo, as
# recorded: the claps spread across the cabin.
#
#   python3 -I scripts/sound/applause.py scripts/sound/recordings/applause/take3.mp3 assets/sound/applause.wav
#   (needs numpy and ffmpeg)
#
# The prompt: "Passengers inside an airliner cabin applauding right after a
# smooth landing: about 60 people clapping naturally with their hands,
# recorded from the front of the cabin, a few close claps in front over a
# wider wash behind, it builds quickly, holds for a few seconds and dies
# away as people stop one by one. Only hand claps: no music, no speech, no
# cheering, no engine noise, dry small-room acoustics."
import subprocess
import sys
import wave

import numpy as np

SR = 32000  # the takes are MP3s, nothing above 16 kHz
START_S = 0.45  # the first claps
END_S = 9.3  # the last stragglers
FADE_IN_S = 0.12
FADE_OUT_S = 1.6
HIGH_PASS_HZ = 140  # the cabin's rumble, under the claps


def read(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-f", "s16le", "-ac", "2", "-ar", str(SR), "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(float).reshape(-1, 2) / 32768


def high_pass(x, hz):
    # Fourth order, in the spectrum: the whole take at once.
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    h = (f / hz) ** 4 / (1 + (f / hz) ** 4)
    return np.fft.irfft(np.fft.rfft(x, axis=0) * h[:, None], n, axis=0)


def shape(x):
    x = high_pass(x, HIGH_PASS_HZ)
    x = x[int(START_S * SR) : int(END_S * SR)]
    t = np.arange(len(x)) / SR
    env = np.minimum(1, t / FADE_IN_S) * np.clip((t[-1] - t) / FADE_OUT_S, 0, 1) ** 1.5
    x = x * env[:, None]
    # As loud as the synthesised applause was (RMS -22 dBFS), peaks under -3 dBFS.
    rms = np.sqrt(np.mean(x**2))
    return x * min(10 ** (-22 / 20) / rms, 10 ** (-3 / 20) / np.abs(x).max())


def write(path, x):
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    x = shape(read(sys.argv[1]))
    write(sys.argv[2], x)
    print(f"{sys.argv[2]} {len(x) / SR:.2f} s")
