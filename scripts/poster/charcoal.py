# The pedestal's plates in the cockpit's charcoal (decided 14 Dec 2026, the
# user, from a picture of a refined cockpit: dark grey panels in rounded
# modules) instead of the poster's blue-grey: the panel's grey made neutral
# and darker, the white marks kept white and the coloured ones their colour.
# build.py applies it to the plates it cuts from the poster; run on the
# assets it does the same once:
#
#   python3 scripts/poster/charcoal.py assets/pedestal/*_plate.png
#
# Plates already charcoal are left as they are, so it can run again.
import sys

import numpy as np
from PIL import Image

POSTER = np.array([96, 113, 128], dtype=np.float32)  # the poster's panel
CHARCOAL = np.array([56, 59, 63], dtype=np.float32)  # POSTER_PLATE's charcoal
LUMA = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)


def charcoal(rgb):
    """rgb: an (h, w, 3) array, 0-255. Returns it in charcoal (uint8)."""
    a = np.asarray(rgb, dtype=np.float32)
    # The poster's panel's lightness goes to the charcoal's, white stays white.
    gamma = np.log((CHARCOAL @ LUMA) / 255) / np.log((POSTER @ LUMA) / 255)
    lum = np.clip((a @ LUMA) / 255, 0, 1)
    grey = (lum ** gamma)[..., None] * 255 * (CHARCOAL / (CHARCOAL @ LUMA))
    # Colourful marks (green, red, amber) keep their colour, darkened alike.
    hi, lo = a.max(axis=2), a.min(axis=2)
    sat = (hi - lo) / np.maximum(hi, 1)
    keep = np.clip((sat - 0.4) / 0.2, 0, 1)[..., None]
    out = grey * (1 - keep) + a * keep
    return np.clip(np.round(out), 0, 255).astype(np.uint8)


def is_charcoal(rgb):
    corner = np.asarray(rgb, dtype=np.float32)[:6, :6].reshape(-1, 3).mean(axis=0)
    return np.abs(corner - CHARCOAL).max() < 8


if __name__ == "__main__":
    for path in sys.argv[1:]:
        im = Image.open(path).convert("RGB")
        if is_charcoal(np.asarray(im)):
            print(f"{path}: already charcoal")
            continue
        Image.fromarray(charcoal(np.asarray(im)), "RGB").save(path, optimize=True)
        print(f"{path}: charcoal")
