"""Build the A320 cockpit effects (Python 3, numpy, ffmpeg).

--sounds PATH: use a supplied A320-family Sounds directory or ZIP with the FL2070
cockpit files and click.wav. No network access or changes to the source files.
"""
import argparse
from pathlib import Path
import subprocess
from zipfile import ZipFile

import numpy as np

import synth

ROOT = Path(__file__).resolve().parents[2]
SR = synth.SR
PACK = {
    "idle": "FL2070/cfm11a.wav", "approach": "FL2070/cfm12a.wav",
    "climb": "FL2070/cfm13a.wav", "takeoff": "FL2070/cfm14a.wav",
    "idleRight": "FL2070/cfm11b.wav", "approachRight": "FL2070/cfm12b.wav",
    "climbRight": "FL2070/cfm13b.wav", "takeoffRight": "FL2070/cfm14b.wav",
    "wind": "FL2070/320wind.wav", "gear": "FL2070/320gear.wav",
    "flaps": "FL2070/320flaps.wav", "roll": "FL2070/320roll.wav",
    "touch": "FL2070/320touch.wav", "click": "click.wav",
}


def read(path, wav=None):
    src = ["-f", "wav", "-i", "pipe:0"] if wav is not None else ["-i", str(path)]
    data = subprocess.check_output([
        "ffmpeg", "-v", "error", *src, "-ac", "1", "-ar", str(SR),
        "-t", "20", "-f", "f32le", "-",
    ], input=wav)
    x = np.frombuffer(data, dtype="<f4").astype(float)
    if len(x) < 80 or not np.isfinite(x).all() or x.std() < 1e-6:
        raise ValueError(f"Invalid or silent sound: {path}")
    return x - x.mean()


def supplied(path):
    if path.is_dir():
        return {key: read(path / name) for key, name in PACK.items()}
    # Read only the expected WAVs. Accept the Sounds folder itself or
    # a repository archive with a single enclosing Sounds directory.
    with ZipFile(path) as archive:
        marker = PACK["idle"]
        prefixes = [name[:-len(marker)] for name in archive.namelist()
                    if name == marker or ("/" + name).endswith("/Sounds/" + marker)]
        if len(prefixes) != 1:
            raise ValueError(f"Expected one Sounds folder containing {marker}")
        clips = {}
        for key, name in PACK.items():
            entry = archive.getinfo(prefixes[0] + name)
            if entry.file_size > 64 * 1024 * 1024:
                raise ValueError(f"Sound too large: {name}")
            clips[key] = read(name, archive.read(entry))
        return clips


def loop(x):
    # Wrap the head over the tail with equal power, leaving a continuous seam.
    n = min(len(x) // 5, round(0.16 * SR))
    theta = np.linspace(0, np.pi / 2, n)
    return np.concatenate([x[n:-n], x[-n:] * np.cos(theta) + x[:n] * np.sin(theta)])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sounds", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=ROOT / "assets/sound/a320")
    args = parser.parse_args()
    # Read the complete pack before replacing any existing files.
    clips = supplied(args.sounds)
    for name, x in clips.items():
        if name in ("click", "touch"):
            n = min(len(x) // 5, int(SR * 0.002))
            x[:n] *= np.linspace(0, 1, n)
            x[-n:] *= np.linspace(1, 0, n)
            x = x / np.abs(x).max() * (0.62 if name == "click" else 0.86)
        else:
            if len(x) < SR // 4:
                raise ValueError(f"Loop too short: {name}")
            x = synth.level(loop(x), -18 if name == "roll" else -20, -3)
        clips[name] = x
    args.out.mkdir(exist_ok=True, parents=True)
    for name, x in clips.items():
        synth.write(str(args.out / f"{name}.wav"), x)
        print(f"{name}: {len(x)/SR:.2f} s, {20*np.log10(x.std()):.1f} dBFS")


if __name__ == "__main__":
    main()
