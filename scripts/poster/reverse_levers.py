# The thrust levers' reverse levers, the arms from the handles up to the
# black caps, a quarter shorter (decided 18 Nov 2026, the user, circled on
# a screenshot): the plain part of the arms squeezed, the caps moved down
# by a quarter of their distance from the handles, the handles and all
# under them as they were. build.py applies it to the levers it cuts from
# the poster; run on the asset it does the same once:
#
#   python3 scripts/poster/reverse_levers.py assets/pedestal/thrust_levers.png
#
# Levers already short are left as they are, so it can run again.
import sys

import numpy as np
from PIL import Image

CAPS = (29, 104)  # the caps' rows, on the 510 x 816 canvas
ARMS = (104, 215)  # the arms' plain part, down to their side pieces
HANDLES = 335  # the handles' top
SHARE = 0.75


def shorten(lever):
    """lever: an RGBA array (h, w, 4), 0-255, the canvas build.py saves.
    Returns it with the reverse levers shortened (the same dtype)."""
    a = np.array(lever, dtype=np.float32, copy=True)
    if a[CAPS[0]:CAPS[1], :, 3].max() < 8:
        return lever  # already short: nothing where the caps were
    cut = round((HANDLES - CAPS[0]) * (1 - SHARE))  # 76 rows
    arms = ARMS[1] - ARMS[0] - cut
    part = Image.fromarray(np.clip(np.round(a[ARMS[0]:ARMS[1]]), 0, 255).astype(np.uint8), "RGBA")
    # Pillow scales RGBA premultiplied: no dark fringe at the soft edges.
    squeezed = np.asarray(part.resize((a.shape[1], arms), Image.Resampling.LANCZOS), dtype=np.float32)
    out = np.zeros_like(a)
    out[ARMS[1]:] = a[ARMS[1]:]
    out[ARMS[1] - arms:ARMS[1]] = squeezed
    out[CAPS[0] + cut:CAPS[1] + cut] = a[CAPS[0]:CAPS[1]]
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
