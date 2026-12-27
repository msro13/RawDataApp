"""Makes the land round the airport for the Unity windshield (Assets/Art's
Land*), after the picture the user gave on 27 Dec 2026: an Icelandic valley
with a braided river on its floor, mossy hills and mountains with snow.
All of it is worked out here, none of it from pictures: relief.py the shape,
surface.py what it wears, mesh.py the triangles. WindshieldBuild.cs imports
it and Windshield/Land draws it. About three minutes on 4 cores:

  python3.13 -m venv v && v/bin/pip install numpy scipy numba pillow
  v/bin/python scripts/scenery/land/bake.py          # all of it
  v/bin/python scripts/scenery/land/bake.py keep     # the mountains as last eroded

It writes:
  Land.bytes        the meshes by cells
  LandHeight.bytes  513 x 513 heights, dm, from the south-west corner (Relief.cs)
  LandColour.jpg    the land's colour
  LandShape.jpg     its normal (x, z) and how open it is to the sky
  LandWater.png     metres outside the water, 64 either way
  LandDetail.jpg    the floor's creeks and lumps, and the clouds, repeating"""
import struct
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mesh  # noqa: E402
import relief  # noqa: E402
import surface  # noqa: E402

OUT = Path(__file__).resolve().parents[3] / "unity/Windshield/Assets/Art"
KEPT = Path(tempfile.gettempdir()) / "land-relief.npy"
N = 4096


def log(*what, start=time.time()):
    print(f"{time.time() - start:5.0f} s", *what, flush=True)


def picture(name, a, **how):
    """Row 0 of `a` is the south; a picture's first row is its top."""
    a = (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)[::-1]
    Image.fromarray(a).save(OUT / name, **how)


def main():
    if "keep" in sys.argv and KEPT.exists():
        h = np.load(KEPT)
    else:
        h, _ = relief.erode(log=log)
        np.save(KEPT, h)
    m = surface.bake(h, N, log)
    np.save(KEPT.with_name("land-high.npy"), m["h"])
    c = m["colour"].reshape(N // 2, 2, N // 2, 2, 3).mean((1, 3))
    c = np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055)
    picture("LandColour.jpg", c, quality=90, subsampling=0)
    picture("LandShape.jpg", np.concatenate([m["normal"] * 0.5 + 0.5, m["open"][..., None]], -1), quality=82, subsampling=0)
    picture("LandWater.png", m["water"] / (2 * surface.FAR) + 0.5, optimize=True)
    d, lumps, cloud = surface.creeks()
    picture("LandDetail.jpg", np.stack([np.clip(d / 64 + 0.5, 0, 1), lumps, cloud], -1), quality=90, subsampling=0)
    log("maps")
    # The meshes' heights, at the corners between the maps' samples.
    from scipy.ndimage import map_coordinates

    def at(n):
        k = np.arange(n) / (n - 1) * N - 0.5
        return map_coordinates(m["h"], np.meshgrid(k, k, indexing="ij"), order=1, mode="nearest", output=np.float32)

    high = at(2049)
    x, z = relief.grid(2049)
    # Under the fields and the airport by a metre, for the depth's sake.
    sink = 0.1 + 1.1 * (1 - relief.smooth(1100, 1900, relief.home(x, z)))
    cells = mesh.build(high, sink, log=log)
    with open(OUT / "Land.bytes", "wb") as f:
        f.write(struct.pack("<i", len(cells)))
        for v, t in cells:
            f.write(struct.pack("<ii", len(v), len(t)))
            f.write(v.astype("<f4").tobytes())
            f.write(t.astype("<i4").tobytes())
    (OUT / "LandHeight.bytes").write_bytes(np.round(at(513) * 10).clip(0, 65535).astype("<u2").tobytes())
    log("meshes:", len(cells), "cells")


if __name__ == "__main__":
    main()
