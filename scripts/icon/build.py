# Makes Runway 35's app icons from the user's picture (23 Dec 2026, the
# user: "Change the app icon to this one"): an airliner head on over a
# runway, its landing light on and the edge lights green, inside a slab of
# glass. The pictures before it (the attitude sphere) are in git history.
#
# The user's picture, scripts/icon/original.jpg, is 348 x 348. The build
# reads scripts/icon/source.jpg, the same picture enlarged four times
# (Real-ESRGAN x4plus), so that the 1024 icon is not soft. If the user sends
# a larger original, put it there and measure SCALE, SQUARE and GLASS again.
#
# The slab stands on white with rounder corners than iOS's. The icon is the
# square round it (SQUARE), the slab's rim kept, and what lies outside the
# slab (GLASS) is painted over in the colours next to it: iOS's own mask
# hides most of it, but the favicon, the web's icons and some Android
# launchers show the whole square.
#
# Writes:
# - assets/images/icon.png (1024, opaque): the icon for iOS (app.json's
#   ios.icon since 23 Dec 2026), where iOS rounds the corners and makes the
#   dark and tinted versions itself, and for all that takes `icon`.
# - assets/images/icon-small.png (264, 88 pt at 3x): the welcome sheet's
#   (components/tester/Onboarding.tsx).
# - assets/images/adaptive-icon.png and adaptive-icon-background.png
#   (Android, 1024 on the 108 dp canvas): the picture fills the 72 dp in
#   view; behind it its sky and its foot, for the launcher's parallax.
# - assets/images/favicon.png (48) and the web's public/apple-touch-icon.png
#   (180), icon-192.png and icon-512.png, all opaque squares.
# Not the splash's splash-icon.png: scripts/icon/splash.mjs draws that from
# assets/icon/AppIconHorizon.icon, the icon before this one.
#
# Usage: python3 -I scripts/icon/build.py <dir with pillow and numpy, or "">
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SOURCE = os.path.join(ROOT, "scripts/icon/source.jpg")

# Measured on the picture at 1000 pixels a side; SCALE takes them to the
# source's own size.
SCALE = 1.392
# The icon's square: left, top, side.
SQUARE = (57, 38, 886)
# The slab, a superellipse: its centre, half width, half height, exponent.
GLASS = (500, 481, 457, 434, 3.6)
# How far (in the source's pixels) the colours beside the slab reach.
BLUR = 40
SIZE = 1024
# Android: the 72 dp in view on the 108 dp canvas.
VIEW = round(SIZE * 72 / 108)


def picture():
    """The icon's square, in sRGB, at the source's own size."""
    import numpy as np
    from PIL import Image

    a = np.asarray(Image.open(SOURCE).convert("RGB"), dtype=np.float64)
    y, x = np.mgrid[0 : a.shape[0], 0 : a.shape[1]] / SCALE
    cx, cy, half_w, half_h, n = GLASS
    d = (np.abs((x - cx) / half_w) ** n + np.abs((y - cy) / half_h) ** n) ** (1 / n)
    # 1 inside the slab, 0 outside, over about six pixels at its edge.
    keep = np.clip((1 - d) * half_w / 6 + 0.5, 0, 1)[..., None]
    fill = blur(a * keep, BLUR) / np.maximum(blur(keep, BLUR), 1e-9)
    out = Image.fromarray(np.clip(np.rint(a * keep + fill * (1 - keep)), 0, 255).astype(np.uint8), "RGB")
    left, top, side = SQUARE
    return out.crop(tuple(round(v * SCALE) for v in (left, top, left + side, top + side)))


def blur(a, r, passes=3):
    """Sums over a Gaussian-like window (three box passes of 2r + 1 along
    each axis) of a float array whose first two axes are y and x."""
    import numpy as np

    for axis in (0, 1):
        for _ in range(passes):
            pad = [(0, 0)] * a.ndim
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(a, pad), axis=axis)
            n = c.shape[axis]
            a = np.take(c, np.arange(2 * r + 1, n), axis=axis) - np.take(c, np.arange(0, n - 2 * r - 1), axis=axis)
    return a


def scaled(img, size):
    from PIL import Image

    return img.resize((size, size), Image.LANCZOS)


def mean(img, box):
    """The average colour of a part of the picture."""
    from PIL import ImageStat

    return tuple(round(c) for c in ImageStat.Stat(img.crop(box)).mean[:3])


def write_pngs():
    from PIL import Image

    pic = picture()
    images = os.path.join(ROOT, "assets/images")
    public = os.path.join(ROOT, "public")
    scaled(pic, SIZE).save(os.path.join(images, "icon.png"), optimize=True)
    for path, size in (
        (os.path.join(images, "icon-small.png"), 264),
        (os.path.join(images, "favicon.png"), 48),
        (os.path.join(public, "icon-512.png"), 512),
        (os.path.join(public, "icon-192.png"), 192),
        (os.path.join(public, "apple-touch-icon.png"), 180),
    ):
        scaled(pic, size).save(path, optimize=True)

    # Android: the picture in the 72 dp in view, over a background of the
    # picture's top and foot meeting in the middle.
    at = (SIZE - VIEW) // 2
    fore = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    fore.paste(scaled(pic, VIEW), (at, at))
    fore.save(os.path.join(images, "adaptive-icon.png"), optimize=True)
    w, h = pic.size
    sky = mean(pic, (0, 0, w, h // 10))
    ground = mean(pic, (0, h - h // 10, w, h))
    back = Image.new("RGB", (SIZE, SIZE), sky)
    back.paste(ground, (0, SIZE // 2, SIZE, SIZE))
    back.save(os.path.join(images, "adaptive-icon-background.png"), optimize=True)


if __name__ == "__main__":
    if sys.argv[1:] and sys.argv[1]:
        sys.path.insert(0, sys.argv[1])
    write_pngs()
    print("wrote the PNG icons from scripts/icon/source.jpg")
