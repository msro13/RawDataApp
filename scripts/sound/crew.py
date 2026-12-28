# The two pilots' voices in the engine failure practice: the pilot
# monitoring's (27 Dec 2026, the user: "add the standard callouts from the PM
# in each situation") and the pilot flying's (28 Dec 2026, the user: "I need
# to listen as well to the voice of the pilot flying"). Cuts the takes in
# scripts/sound/recordings/crew into one piece a call, shapes them as heard
# on a headset, and writes each voice's one after the other into its own
# file, assets/sound/crew.mp3 and pf.mp3, with where each one is in
# components/efato/voice/crewVoice.data.ts.
#
# The takes were made with ElevenLabs (assets/sound/CREDITS.md), each a list
# of phrases with a long pause between them, in the order of TAKES. The keys
# are sim/efato/calls.ts's. To add a call: make a take of it with the same
# voice, add the take and its phrases here, and run
#   python3 -I scripts/sound/crew.py
# (needs numpy and ffmpeg).
import json
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "scripts/sound/recordings/crew"
SOUND = ROOT / "assets/sound"
DATA = ROOT / "components/efato/voice/crewVoice.data.ts"
SR = 24000

# Each take's phrases, in order; None is left out (another take has it
# better), and a phrase with a pause as long as those between them is two,
# the second marked "+".
PM_TAKES = {
    "a": [
        "THRUST_SET", "KNOTS_100", "V1", "ROTATE", "POSITIVE_CLIMB", "GEAR_UP", "CHECKED", "SPEED_CHECKED",
        "FLAPS_1", "FLAPS_0", "TO_GO", "AP_OFF", "SPEED", "BANK", "PITCH", "HEADING", "SINK_RATE", "STATUS",
        "CLEAR_ENG", "REMOVE_STATUS", None,
    ],
    "b": [
        "FAIL_1", "FAIL_2", "FIRE_1", "FIRE_2", "IGN", "LEVER_1", "LEVER_2", "CONFIRM", "ANY_DAMAGE", "RELIGHT",
        "NO_RELIGHT", "MASTER_1", "MASTER_2", "OFF", "FIRE_PB_1", "FIRE_PB_2", "PUSHED", "AGENT1_WAIT", "AGENT1",
        "FIRE_OUT", "AGENT2", "AGENT2+", "SHUT_DOWN_1", "SHUT_DOWN_2", "FUEL", None,
    ],
    "c": [
        None, "NEGATIVE_1", "NEGATIVE_2", "FAILED_1", "FAILED_2", "CORRECTION", "BOTH_RUNNING", "NO_CLIMB",
        "AP_MIN", "BELOW_ECAM", None, "NOT_SECURED", None, "BELOW_F", "BELOW_S", "FLAPS_FIRST", "BELOW_GD",
        "AFTER_STATUS",
    ],
    "d": [None, "ECAM_EMPTY", "TCAS", None, None],
    # SPEED CHECKED, which it says twice, and a first go at the call.
    "e": [None, None, None, "ECAM_DONE", None],
    # 28 Dec 2026: the failure called, and the checklist item by item.
    "f": ["ENGINE_FAILURE", "CONSIDER_RELIGHT", "CHECK_GEAR", "CHECK_FLAPS", "DOWN_LINE"],
}
PF_TAKES = {
    "pf_a": [
        None, "PF_CHECKED", "PF_GEAR_UP", "PF_RWY_TRK", "PF_AP_ON", "PF_AP_OFF", "PF_ATHR", "PF_CLEARANCE",
        "PF_CLEARANCE_HDG", "PF_HDG", "PF_PULL_SPEED", "PF_MANAGE_SPEED", "PF_LEVEL_OFF", "PF_VS_0", "PF_ALT",
        "PF_FLAPS_1", "PF_FLAPS_0", "PF_OP_CLB", "PF_UP", "PF_ZERO", None,
    ],
    "pf_b": [
        None, "PF_CONFIRM", "PF_NEGATIVE", "PF_ECAM", "PF_STOP_ECAM", "PF_CONTINUE_ECAM", "PF_LEVER_1", "PF_LEVER_2",
        "PF_DAMAGE", "PF_NO_DAMAGE", "PF_CLEAR_ENG", "PF_REMOVE_STATUS", "PF_AFTER_TO", "PF_MCT",
        "PF_MAYDAY_FAILURE", "PF_MAYDAY_FIRE", "PF_DEPARTURE", None,
    ],
}
TEMPO = 1.1  # the takes are read a little slowly for a flight deck
MAX_GAP_S = 0.14  # the longest pause kept inside a call
LONGER_GAP_S = {"AGENT2": 0.26}  # item by item
LEAD_S = 0.02  # before the first sound
TAIL_S = 0.12  # after the last: also what a decoder that keeps the MP3's start-up delay needs
BETWEEN_S = 0.3
RMS_DB = -15  # the speech's level


def decode(path):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-af", f"atempo={TEMPO}", "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, check=True, capture_output=True).stdout, dtype=np.float32).astype(np.float64)


HOP = SR // 100  # 10 ms


def quiet(x, db=-38):
    n = len(x) // HOP
    rms = np.sqrt(np.mean(x[: n * HOP].reshape(n, HOP) ** 2, axis=1))
    return rms < rms.max() * 10 ** (db / 20)


def runs(flags):
    # (value, start, end) of each run of equal flags.
    edges = np.flatnonzero(np.diff(flags.astype(int))) + 1
    marks = [0, *edges.tolist(), len(flags)]
    return [(bool(flags[a]), a, b) for a, b in zip(marks, marks[1:])]


def split(x, count):
    # The count - 1 longest pauses are those between the phrases.
    q = quiet(x)
    inner = [(b - a, a, b) for still, a, b in runs(q) if still and a > 0 and b < len(q)]
    pauses = sorted(sorted(inner, reverse=True)[: count - 1], key=lambda p: p[1])
    assert len(pauses) == count - 1
    cuts = [0, *[(a + b) // 2 for _, a, b in pauses], len(q)]
    shortest = min(p[0] for p in pauses) / 100
    longest_inside = max([p[0] for p in inner if p not in pauses], default=0) / 100
    print(f"  pauses between phrases from {shortest:.2f} s, inside them up to {longest_inside:.2f} s")
    return [x[a * HOP : b * HOP] for a, b in zip(cuts, cuts[1:])]


def trim(x):
    on = np.flatnonzero(~quiet(x, -40))
    return x[on[0] * HOP : (on[-1] + 1) * HOP]


def tighten(x, gap_s):
    keep = int(gap_s * 100)
    out = []
    for still, a, b in runs(quiet(x, -35)):
        span = x[a * HOP : b * HOP]
        if still and b - a > keep:
            half = keep * HOP // 2
            span = np.concatenate([span[:half], span[-half:]])
        out.append(span)
    return np.concatenate(out)


def shape(x):
    # A headset: no rumble, no air, the voice brought level.
    spec = np.fft.rfft(np.concatenate([x, np.zeros(SR // 4)]))
    f = np.fft.rfftfreq(len(x) + SR // 4, 1 / SR)
    gain = 1 / np.sqrt(1 + (170 / np.maximum(f, 1)) ** 6) / np.sqrt(1 + (f / 5200) ** 6)
    gain *= 1 + 0.35 * np.exp(-(((f - 2400) / 1100) ** 2))
    x = np.fft.irfft(spec * gain)[: len(x)]
    x = np.tanh(1.6 * x / np.abs(x).max()) / np.tanh(1.6)
    loud = np.sqrt(np.mean(x[np.abs(x) > 0.05] ** 2))
    x *= min(10 ** (RMS_DB / 20) / loud, 10 ** (-1.5 / 20) / np.abs(x).max())
    fade = int(0.006 * SR)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


def voice(takes, out):
    clips = {}
    for take, keys in takes.items():
        print(take)
        for key, part in zip(keys, split(decode(SRC / f"{take}.mp3"), len(keys))):
            if key is None:
                continue
            part = trim(part)
            if key.endswith("+"):
                key = key[:-1]
                part = np.concatenate([clips[key], np.zeros(int(LONGER_GAP_S[key] * SR)), part])
            clips[key] = part
    at = BETWEEN_S
    line = [np.zeros(int(BETWEEN_S * SR))]
    where = {}
    for key, raw in clips.items():
        x = shape(tighten(raw, LONGER_GAP_S.get(key, MAX_GAP_S)))
        where[key] = (round(at - LEAD_S, 3), round(len(x) / SR + LEAD_S + TAIL_S, 3))
        line += [x, np.zeros(int(BETWEEN_S * SR))]
        at = sum(map(len, line)) / SR
        print(f"  {key:15} {len(x) / SR:.2f} s")
    pcm = (np.clip(np.concatenate(line), -1, 1) * 32767).astype("<i2").tobytes()
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-"]
    subprocess.run([*cmd, "-c:a", "libmp3lame", "-b:a", "64k", str(out)], input=pcm, check=True)
    print(json.dumps({"calls": len(where), "s": round(at, 1), "KB": out.stat().st_size // 1024}))
    return "\n".join(f"  {k}: [{a:g}, {n:g}]," for k, (a, n) in where.items())


def main():
    pm = voice(PM_TAKES, SOUND / "crew.mp3")
    pf = voice(PF_TAKES, SOUND / "pf.mp3")
    DATA.write_text(
        "// Written by scripts/sound/crew.py: where each of the two pilots' calls is\n"
        "// in its voice's recording, assets/sound/crew.mp3 (the pilot monitoring's)\n"
        "// and pf.mp3 (the pilot flying's), and how long it lasts, s.\n"
        'import type { PfCall, PmCall } from "@/sim/efato/calls";\n\n'
        "type Clip = readonly [from: number, length: number];\n"
        f"export const CREW_CLIPS: Record<PmCall, Clip> = {{\n{pm}\n}};\n\n"
        f"export const PF_CLIPS: Record<PfCall, Clip> = {{\n{pf}\n}};\n"
    )


if __name__ == "__main__":
    main()
