# Makes Fly the Bus's app icons from the user's picture (decided 8 Dec 2026,
# the user: "change the icon to the one I will attach", then "the picture
# itself" over Liquid Glass layers redrawn from it). The picture is the
# attitude sphere the icon has shown since 28 Nov 2026, rendered as glass:
# a light blue sky over a terracotta ground, the white horizon, the golden
# aircraft symbol above it (pitch +2.5°), the cyan track index and the green
# bird under it (FPA -3°, drift to the right).
#
# Until then this script drew the icon in vectors and wrote an Icon Composer
# file for iOS 26 (assets/icon/AppIcon.icon, with Xcode's previews in
# scripts/icon/previews/); both are in git history.
#
# The picture, scripts/icon/source.jpg (1680 x 1644, Display P3), is the
# icon as a glass slab on white: the slab's front face, a 1548-pixel square
# at (66, 46), is the icon. It is cropped 18 pixels inside the face's edge,
# so the slab's rim is left out and iOS's own rounded mask frames it (the
# wings and the horizon run off the sides, as they do past the slab in the
# picture). Its corners, where the slab's own rounded corners and the white
# beyond them would show, are painted over in the sky's and the ground's
# colours next to them: iOS's mask hides them anyway, but the favicon, the
# web's icons and some Android launchers show the whole square. It is also
# converted to sRGB: the PNGs carry no colour profile, and Expo's resizing
# would read P3's numbers as sRGB.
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
# from the bright edge it has on every side, and how far inside it to cut.
FACE = (66, 46, 1614, 1594)
INSET = 18
# The corners painted over: outside a rounded square of this radius (in the
# cut square's 1512 pixels; the face's own corner is about 200, iOS's mask
# about 340), with the colours within about BLUR pixels.
FILL_RADIUS = 300
BLUR = 48
SIZE = 1024
# iOS's corner, for the splash's rounded square.
CORNER = 0.224
# Android: the 72 dp in view on the 108 dp canvas.
VIEW = round(SIZE * 72 / 108)


def picture():
    """The icon's square, in sRGB, at its own size (1512 pixels)."""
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
    left, top, right, bottom = FACE
    return corners_filled(img.crop((left + INSET, top + INSET, right - INSET, bottom - INSET)))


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
