# The pedestal art in the three-dimensional cockpit (21 Dec 2026, the user,
# from a picture of a 3D-looking A320 cockpit; its tone the same day from a
# render of a real A320's: "more like the real thing"): each plate of
# assets/pedestal recoloured from the poster's light blue-grey to the
# render's darker slate blue-grey, its white legends kept white, into
# assets/pedestal/slate; where a plate shows the
# poster's bare panel colour it is clear, so the lit module it stands on
# (controls/Module.tsx) shows through. The moving parts (the levers, knobs
# and handles) are already black and chrome, and stay. And the sidestick's
# blue boot made black rubber (controls/sidestick_rubber.png).
# Run after build.py and flaps_extra.py.
#
#   python3 scripts/poster/graphite.py
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(__file__)
SRC = os.path.join(HERE, "..", "..", "assets", "pedestal")
OUT = os.path.join(SRC, "slate")
PLATES = ["thrust_plate", "speedbrake_plate", "flaps_plate", "gear_plate"]
# Luminance in → out: the poster's plate (about 110) to the render's slate
# (about 70), its lit edges and white legends brought back up.
CURVE = np.array([[0, 0], [40, 24], [110, 70], [170, 128], [215, 204], [255, 246]], np.float32)
TINT = np.array([0.86, 1.0, 1.17], np.float32)  # Airbus blue-grey, as the render's panels
CHROMA = 0.12  # of the poster's colour kept
PANEL = np.array([96, 113, 128], np.float32)  # the poster's bare panel
KEY = (6.0, 22.0)  # colour distance from it: clear below, opaque above


def graphite(rgb: np.ndarray) -> np.ndarray:
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    out = np.interp(lum, CURVE[:, 0], CURVE[:, 1]).astype(np.float32)
    grey = out[..., None] * TINT
    return grey + CHROMA * (rgb - lum[..., None])


os.makedirs(OUT, exist_ok=True)
for name in PLATES:
    img = Image.open(os.path.join(SRC, f"{name}.png"))
    a = np.asarray(img.convert("RGBA")).astype(np.float32)
    # The bare panel keyed out, softly, and the colour of a pixel partly
    # over it taken back to what lies on the panel.
    d = np.linalg.norm(a[..., :3] - PANEL, axis=2)
    alpha = np.clip((d - KEY[0]) / (KEY[1] - KEY[0]), 0, 1)
    safe = np.maximum(alpha, 1e-3)[..., None]
    fg = np.clip((a[..., :3] - (1 - alpha[..., None]) * PANEL) / safe, 0, 255)
    a[..., :3] = graphite(fg)
    a[..., 3] = a[..., 3] * alpha
    res = Image.fromarray(np.clip(np.round(a), 0, 255).astype(np.uint8), "RGBA")
    res.save(os.path.join(OUT, f"{name}.png"))
    print(name, "clear", round(float((alpha == 0).mean()), 2))

# The sidestick's boot: its blue (hue about 210°, saturated) to black rubber.
STICK = os.path.join(HERE, "..", "..", "components", "flightgame", "controls")
st = np.asarray(Image.open(os.path.join(STICK, "sidestick.png")).convert("RGBA")).astype(np.float32)
rgb = st[..., :3]
blue = np.clip((rgb[..., 2] - rgb[..., 0] - 20) / 40, 0, 1)[..., None]
lum = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
rubber = (lum[..., None] * 0.55 + 6) * np.array([0.97, 1.0, 1.04], np.float32)
st[..., :3] = rgb * (1 - blue) + rubber * blue
Image.fromarray(np.clip(np.round(st), 0, 255).astype(np.uint8), "RGBA").save(os.path.join(STICK, "sidestick_rubber.png"))

# The plate's colour, for the panels round the art (POSTER_PLATE in
# controls/PosterPart.tsx).
base = graphite(np.array([[96, 113, 128]], np.float32))[0]
print("POSTER_PLATE #%02x%02x%02x" % tuple(int(round(v)) for v in np.clip(base, 0, 255)))
