# Cuts the user's recording of the Airbus aural callouts and warnings
# (23 Dec 2026, scripts/sound/recordings/airbus_aurals.mp4: 45 different sounds, one
# after the other) into one file per sound, and makes the game's callouts and
# chimes from them. What each piece says was worked out by comparing it with
# spoken references and with its neighbours (the heights come in order), not
# by ear: CREDITS.md names the ones to listen to.
#   python3 -I scripts/sound/aurals.py assets/sound          the game's files
#   python3 -I scripts/sound/aurals.py --split <folder>      every sound, as recorded
#   (needs numpy and ffmpeg)
# The voices are left as recorded: cut, faded over 4 ms and level-matched, with
# none of the loudspeaker shaping, tempo or tightening voices.py gives its own
# takes, which still make the phrases the recording does not have.
import os
import subprocess
import sys
import wave

import numpy as np

SR = 22050
SOURCE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "recordings", "airbus_aurals.mp4")

# Each sound: a window around it in the recording, in seconds. The cut is made
# at the sound's own first and last moment inside it. A warning the aircraft
# says twice or three times in a row is one sound; a second take of a callout
# is left out.
CUTS = {
    "single_chime": (0.05, 1.35),
    "v1": (1.45, 2.60),
    "cavalry_charge": (2.85, 3.95),
    "triple_click": (3.958, 4.70),
    "too_low_gear": (4.85, 6.10),
    "terrain_terrain": (6.30, 7.55),
    "whoop_whoop_pull_up": (7.65, 9.30),
    "sink_rate": (9.45, 10.75),
    "repetitive_chime": (10.90, 14.75),
    "buzzer": (14.95, 16.45),
    "windshear": (16.55, 18.80),
    "windshear_ahead": (19.15, 20.19),
    "go_around_windshear_ahead": (21.45, 23.65),
    "stall_stall": (23.70, 25.05),
    "cricket": (25.20, 26.42),
    "speed_speed_speed": (26.44, 28.75),
    "priority_right": (28.80, 29.97),
    "priority_left": (29.97, 31.08),
    "dual_input": (31.08, 31.685),
    "2500": (31.685, 32.95),
    "1000": (32.95, 33.80),
    "500": (33.82, 34.60),
    "400": (34.65, 35.45),
    "300": (35.50, 36.30),
    "200": (36.33, 37.15),
    "100": (37.17, 37.95),
    "hundred_above": (37.97, 38.84),
    "90": (38.85, 39.56),
    "80": (39.56, 40.17),
    "70": (40.17, 40.98),
    "60": (40.98, 41.85),
    "50": (41.93, 42.36),
    "40": (42.36, 42.84),
    "30": (42.84, 43.30),
    "20": (43.32, 43.82),
    "10": (43.82, 44.26),
    "retard": (44.26, 44.98),
    "5": (45.66, 46.38),
    "pitch_pitch": (46.48, 47.88),
    "minimum": (47.88, 48.61),
    "runway_too_short": (49.90, 51.53),
    "brake_max_braking": (56.75, 58.56),
    "set_max_reverse": (60.33, 62.03),
    "keep_max_reverse": (67.60, 69.14),
    "autobrake_off": (69.14, 70.60),
}

# The game's voices (GameSound.ts) and the recording's sounds that make them.
VOICES = {
    "2500": "2500",
    "1000": "1000",
    "400": "400",
    "100": "100",
    "50": "50",
    "40": "40",
    "30": "30",
    "20": "20",
    "10": "10",
    "5": "5",
    "retard": "retard",
    "hundred_above": "hundred_above",
    "minimum": "minimum",
    "sink_rate": "sink_rate",
    "pull_up": "whoop_whoop_pull_up",
    "too_low_gear": "too_low_gear",
    "speed": "speed_speed_speed",
    "windshear": "windshear",
    "go_around_windshear_ahead": "go_around_windshear_ahead",
    "v1": "v1",
    "autobrake_off": "autobrake_off",
}
CRICKET_S = 0.70  # the cricket ahead of STALL, STALL, which come every 2 s


def decode():
    cmd = ["ffmpeg", "-v", "error", "-i", SOURCE, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    raw = subprocess.run(cmd, check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def fade(x, ms=4):
    n = int(ms / 1000 * SR)
    x = x.copy()
    x[:n] *= np.linspace(0, 1, n)
    x[-n:] *= np.linspace(1, 0, n)
    return x


def cut(tape, name):
    a, b = CUTS[name]
    x = tape[int(a * SR) : int(b * SR)]
    # The sound: above -45 dB of its own peak, with 5 ms of air either side.
    on = np.where(np.abs(x) > np.abs(x).max() * 10 ** (-45 / 20))[0]
    air = int(0.005 * SR)
    return fade(x[max(0, on[0] - air) : on[-1] + air])


def speech_rms(x):
    return np.sqrt(np.mean(x[np.abs(x) > 0.05 * np.abs(x).max()] ** 2))


def level(x, db=-12.0):
    # voices.py's level: the speech's RMS at -12 dBFS, peaks under -1 dBFS.
    return x * min(10 ** (db / 20) / speech_rms(x), 10 ** (-1 / 20) / np.abs(x).max())


def rms_to(x, db):
    y = x * 10 ** (db / 20) / np.sqrt(np.mean(x**2))
    assert np.abs(y).max() < 1, "clips"
    return y


def silence(s):
    return np.zeros(int(s * SR))


def write(path, x):
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    print(f"{os.path.basename(path)} {len(x) / SR:.2f} s, {20 * np.log10(speech_rms(x)):.1f} dBFS")


def looped(x, period_s, count):
    # Whole periods from the first onset, so the player can loop them.
    return x[: int(round(period_s * count * SR))]


def game(tape, out):
    for name, source in VOICES.items():
        write(f"{out}/v_{name}.wav", level(cut(tape, source)))
    write(f"{out}/v_20_retard.wav", np.concatenate([level(cut(tape, "20")), silence(0.08), level(cut(tape, "retard"))]))
    cricket = fade(cut(tape, "cricket")[: int(CRICKET_S * SR)], 8)
    write(f"{out}/v_stall.wav", np.concatenate([level(cricket, -14), silence(0.05), level(cut(tape, "stall_stall"))]))
    # The chimes, at the levels of the synthesised ones they replace.
    write(f"{out}/single_chime.wav", rms_to(cut(tape, "single_chime"), -17))
    write(f"{out}/triple_click.wav", rms_to(cut(tape, "triple_click"), -20))
    a, _ = CUTS["repetitive_chime"]
    chime = tape[int(a * SR) : int(14.6 * SR)]
    on = np.where(np.abs(chime) > 0.02)[0][0]
    write(f"{out}/crc.wav", rms_to(looped(chime[on:], CHIME_S, 4), -16))
    a, b = CUTS["cavalry_charge"]
    bursts = tape[int(a * SR) : int(b * SR)]
    on = np.where(np.abs(bursts) > 0.02)[0][0]
    bursts = fade(bursts[on:])
    whole = int(round(3 * CAVALRY_S * SR))
    write(f"{out}/cavalry.wav", rms_to(np.pad(bursts, (0, whole - len(bursts))), -12))


CHIME_S = 0.25025  # the repetitive chime's period
CAVALRY_S = 0.4  # the cavalry charge's, from one burst to the next


def main():
    tape = decode()
    if sys.argv[1] == "--split":
        os.makedirs(sys.argv[2], exist_ok=True)
        for i, name in enumerate(CUTS, 1):
            write(f"{sys.argv[2]}/{i:02d}_{name}.wav", cut(tape, name))
    else:
        game(tape, sys.argv[1])


if __name__ == "__main__":
    main()
