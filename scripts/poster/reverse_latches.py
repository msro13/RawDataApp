# The thrust levers' reverse latches, the dark parts under the two handles,
# a quarter shorter (decided 18 Nov 2026, the user): the part of each below
# the handle squeezed to 3/4 of its length, the rows it leaves cleared.
# build.py applies it to the levers it cuts from the poster; run on the
# asset it does the same once:
#
#   python3 scripts/poster/reverse_latches.py assets/pedestal/thrust_levers.png
#
# Latches already short are left as they are, so it can run again.
import sys

import numpy as np
from PIL import Image

TOP = 448  # the first row under the handles, on the 510 x 816 canvas
BOTTOM = 515  # one past the latches' last row, as the poster draws them
SPANS = [(120, 199), (280, 358)]  # each latch's columns, with its soft edges
SHARE = 0.75


def shorten(lever):
    """lever: an RGBA array (h, w, 4), 0-255, the canvas build.py saves.
    Returns it with the latches shortened (the same dtype)."""
    out = np.array(lever, dtype=np.float32, copy=True)
    new_bottom = TOP + round((BOTTOM - TOP) * SHARE)
    if max(out[new_bottom:BOTTOM, x0:x1, 3].max() for x0, x1 in SPANS) < 8:
        return lever  # already short
    for x0, x1 in SPANS:
        part = Image.fromarray(np.clip(np.round(out[TOP:BOTTOM, x0:x1]), 0, 255).astype(np.uint8), "RGBA")
        # Pillow scales RGBA premultiplied: no dark fringe at the soft edges.
        squeezed = np.asarray(part.resize((x1 - x0, new_bottom - TOP), Image.Resampling.LANCZOS), dtype=np.float32)
        out[TOP:new_bottom, x0:x1] = squeezed
        out[new_bottom:BOTTOM, x0:x1] = 0
    return out.astype(lever.dtype) if isinstance(lever, np.ndarray) else out


if __name__ == "__main__":
    path = sys.argv[1]
    img = np.asarray(Image.open(path).convert("RGBA"))
    short = shorten(img)
    if short is img:
        print("already short:", path)
    else:
        Image.fromarray(np.clip(np.round(short), 0, 255).astype(np.uint8), "RGBA").save(path, optimize=True)
        print("shortened:", path)
