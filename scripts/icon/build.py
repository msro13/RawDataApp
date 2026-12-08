# Makes Fly the Bus's app icons from the user's picture (decided 8 Dec 2026,
# the user: "change the icon to the one I will attach", then "the picture
# itself" over Liquid Glass layers redrawn from it; replaced the same day by
# a new picture, "Replace the current icon with this one": its face only,
# with the speck in its sky removed). The picture is the attitude sphere the
# icon has shown since 28 Nov 2026, rendered as glass: a light blue sky over
# a terracotta ground with the pitch scale's 10° and 20° marks, the white
# horizon bar, the aircraft symbol (two black wings and the centre square,
# rimmed in gold) on it, the clear glass track index above it and the green
# bird under it (FPA -3°, drift to the right).
#
# Until then this script drew the icon in vectors and wrote an Icon Composer
# file for iOS 26 (assets/icon/AppIcon.icon, with Xcode's previews in
# scripts/icon/previews/); both are in git history, with the first picture.
#
# The picture, scripts/icon/source.jpg (2048 x 2012, sRGB; the user's PNG,
# its transparent background left black), is the icon as a glass slab: the
# slab's front face, 1895 x 1907 pixels at (76, 47), is the icon. Its middle
# square is cut 20 pixels inside the face's edge, so the slab's rim and the
# bright line round the face are left out and iOS's own rounded mask frames
# it. Its corners, where the face's own rounded corners and the rim beyond
# them would show, are painted over in the colours next to them: iOS's mask
# hides them anyway, but the favicon, the web's icons and some Android
# launchers show the whole square. A dark speck in the sky (SPECK) is
# painted over from the sky round it.
#
# Writes:
# - assets/images/icon.png (1024, opaque): the icon for iOS, where iOS
#   rounds the corners and makes the dark and tinted versions itself, and
#   for everything else that takes `icon` in app.json.
# - assets/images/splash-icon.png (1024): the icon's rounded square, with
#   iOS's corner (22.4%), on the splash's dark background.
# - assets/images/adaptive-icon.png and adaptive-icon-background.png
#   (Android, 1024 on the 108 dp canvas): the picture fills the 72 dp in
#   view; behind it the sky and the ground, for the launcher's parallax.
# - assets/images/favicon.png (48) and the web's public/apple-touch-icon.png
#   (180), icon-192.png and icon-512.png, all opaque squares.
#
# Usage: python3 -I scripts/icon/build.py <dir with pillow and numpy, or "">
import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SOURCE = os.path.join(ROOT, "scripts/icon/source.jpg")

# The slab's front face in the picture (left, top, right, bottom), measured
# from the bright line it has on every side, and how far inside it to cut
# its middle square (1855 pixels).
FACE = (76, 47, 1971, 1954)
INSET = 20
# The speck in the sky (left, top, right, bottom, with a margin round it).
SPECK = (912, 183, 954, 230)
# The corners painted over: outside a rounded square of this radius (in the
# cut square's pixels; the face's own corner is about 380, iOS's mask about
# 415), with the colours within about BLUR pixels.
FILL_RADIUS = 380
BLUR = 48
SIZE = 1024
# iOS's corner, for the splash's rounded square.
CORNER = 0.224
# Android: the 72 dp in view on the 108 dp canvas.
VIEW = round(SIZE * 72 / 108)


def picture():
    """The icon's square, in sRGB, at its own size (1855 pixels)."""
    from PIL import Image, ImageCms

    img = Image.open(SOURCE)
    icc = img.info.get("icc_profile")
    if icc:
        img = ImageCms.profileToProfile(
            img,
            ImageCms.ImageCmsProfile(io.BytesIO(icc)),
            ImageCms.createProfile("sRGB"),
            renderingIntent=ImageCms.Intent.PERCEPTUAL,
            outputMode="RGB",
        )
    else:
        img = img.convert("RGB")
    img = speck_removed(img)
    left, top, right, bottom = FACE
    side = min(right - left, bottom - top) - 2 * INSET
    x0, y0 = round((left + right - side) / 2), round((top + bottom - side) / 2)
    return corners_filled(img.crop((x0, y0, x0 + side, y0 + side)))


def speck_removed(img):
    """The picture with SPECK painted over: a smooth patch through the sky
    along the box's four sides (a Coons patch, which carries the sky's
    gradient on through it), with the picture's own grain."""
    import numpy as np
    from PIL import Image

    x0, y0, x1, y1 = SPECK
    a = np.asarray(img, dtype=np.float64).copy()
    m = 3  # each side: the mean of the m pixels just outside the box
    top = a[y0 - m : y0, x0:x1].mean(axis=0)
    bottom = a[y1 : y1 + m, x0:x1].mean(axis=0)
    left = a[y0:y1, x0 - m : x0].mean(axis=1)
    right = a[y0:y1, x1 : x1 + m].mean(axis=1)
    u = np.linspace(0, 1, x1 - x0)[None, :, None]
    v = np.linspace(0, 1, y1 - y0)[:, None, None]
    corners = (1 - u) * (1 - v) * top[0] + u * (1 - v) * top[-1] + (1 - u) * v * bottom[0] + u * v * bottom[-1]
    patch = (1 - v) * top[None] + v * bottom[None] + (1 - u) * left[:, None] + u * right[:, None] - corners
    grain = np.random.default_rng(8122026).normal(0, 1.75, patch.shape[:2])[..., None]
    a[y0:y1, x0:x1] = patch + grain
    return Image.fromarray(np.clip(np.rint(a), 0, 255).astype(np.uint8), "RGB")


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


def corners_filled(img):
    """The square with its corners outside FILL_RADIUS painted in the
    average colours of the picture next to them (each pixel the weighted
    mean of the kept pixels around it)."""
    import numpy as np
    from PIL import Image, ImageDraw

    w, h = img.size
    big = Image.new("L", (w * 4, h * 4), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, big.width - 1, big.height - 1), radius=FILL_RADIUS * 4, fill=255)
    keep = np.asarray(big.resize((w, h), Image.LANCZOS), dtype=np.float64)[..., None] / 255.0
    a = np.asarray(img, dtype=np.float64)
    fill = blur(a * keep, BLUR) / np.maximum(blur(keep, BLUR), 1e-300)
    out = a * keep + fill * (1 - keep)
    return Image.fromarray(np.clip(np.rint(out), 0, 255).astype(np.uint8), "RGB")


def scaled(img, size):
    from PIL import Image

    return img.resize((size, size), Image.LANCZOS)


def rounded(img, radius):
    """The square with its corners rounded, smooth (drawn at four times the
    size, then reduced)."""
    from PIL import Image, ImageDraw

    big = Image.new("L", (img.width * 4, img.height * 4), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, big.width - 1, big.height - 1), radius=radius * 4, fill=255)
    out = img.convert("RGBA")
    out.putalpha(big.resize(img.size, Image.LANCZOS))
    return out


def mean(img, box):
    """The average colour of a part of the picture."""
    from PIL import ImageStat

    return tuple(round(c) for c in ImageStat.Stat(img.crop(box)).mean[:3])


def write_pngs():
    from PIL import Image

    pic = picture()
    images = os.path.join(ROOT, "assets/images")
    public = os.path.join(ROOT, "public")
    icon = scaled(pic, SIZE)
    icon.save(os.path.join(images, "icon.png"), optimize=True)
    for path, size in (
        (os.path.join(images, "favicon.png"), 48),
        (os.path.join(public, "icon-512.png"), 512),
        (os.path.join(public, "icon-192.png"), 192),
        (os.path.join(public, "apple-touch-icon.png"), 180),
    ):
        scaled(pic, size).save(path, optimize=True)
    rounded(icon, CORNER * SIZE).save(os.path.join(images, "splash-icon.png"), optimize=True)

    # Android: the picture in the 72 dp in view, over a background of the
    # picture's sky and ground meeting at its horizon (the middle).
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
