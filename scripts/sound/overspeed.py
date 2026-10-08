# Cuts the flight game's overspeed warning loop from the user's recording
# (assets/sound/overspeed.mp3): its first part, 0 to 14 s, is an Airbus
# continuous repetitive chime, a beep every 0.446 s; the rest is another
# aircraft's alarm. The loop is ten whole beep periods, so it repeats
# seamlessly; mono, 22,050 Hz like the other sounds, peak at -3 dBFS
# like the synthesised chime. Needs ffmpeg.
#
# Usage: python3 -I scripts/sound/overspeed.py <dir with numpy, or ""> assets/sound/overspeed.mp3 assets/sound
import subprocess
import sys
import wave

if sys.argv[1]:
    sys.path.insert(0, sys.argv[1])
import numpy as np  # noqa: E402

SR = 22050
START_S = 0.56  # in the gap before the second beep, so the seam is quiet
BEEPS = 10
PERIOD_S = 0.4455


def main():
    src, out = sys.argv[2], sys.argv[3]
    raw = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True,
        check=True,
    ).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    a = int(round(START_S * SR))
    x = x[a : a + int(round(BEEPS * PERIOD_S * SR))]
    x = x - x.mean()
    x = x / np.abs(x).max() * 10 ** (-3 / 20)
    with wave.open(f"{out}/overspeed.wav", "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    print(f"overspeed.wav {len(x) / SR:.2f} s")


if __name__ == "__main__":
    main()
