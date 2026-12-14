# Builds the app icon for Icon Composer (assets/icon/AppIcon.icon), as the
# video the user pointed to on 13 Dec 2026 does it ("AI Just Made My App Icon",
# Code with Beto: the icon's pieces as transparent PNG layers, stacked in
# Apple's Icon Composer, whose Liquid Glass, dark and tinted versions iOS 26
# draws, Xcode making the flat icon of older iOS from it).
#
# The layers are the user's own icon (scripts/icon/source.jpg) as
# scripts/icon/splash.py cut it for the animated splash. Since 14 Dec 2026
# the splash is drawn from the Icon Composer icon (splash.mjs) and splash.py
# and its layers are gone: to rerun this, restore them from git (the parent
# of the commit that added scripts/icon/splash.mjs) and run splash.py first.
# Each is placed on the icon's 1024 canvas, so Icon Composer needs no
# position for it:
# - the sphere (the sky, the ground and the pitch scale), opaque, no glass:
#   the picture's own; a darker one for the dark appearance;
# - the horizon bar, the aircraft symbol (the wings and the centre square),
#   the track index and the bird, each a group of glass: only their solid
#   parts, the shadows the splash bakes in left to Icon Composer;
# - the slab's light and shade (splash's glass.png) is left out: Icon
#   Composer's specular light and the system's mask take its place.
#
# Writes assets/icon/AppIcon.icon (icon.json and Assets/*.png).
#
# Usage: python3 -I scripts/icon/composer.py <dir with pillow and numpy, or "">
import json
import os
import shutil
import sys

if len(sys.argv) > 1 and sys.argv[1]:
    sys.path.insert(0, sys.argv[1])

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPLASH = os.path.join(ROOT, "assets/images/splash")
OUT = os.path.join(ROOT, "assets/icon/AppIcon.icon")
N = 1024


def rects():
    """The splash's layer rectangles, from components/splash/layers.data.ts."""
    text = open(os.path.join(ROOT, "components/splash/layers.data.ts")).read()
    body = text.split("export const RECTS = {", 1)[1].split("}", 1)[0]
    out = {}
    for line in body.strip().splitlines():
        name, nums = line.strip().rstrip(",").split(":", 1)
        out[name.strip()] = [int(v) for v in nums.strip().strip("[]").split(",")]
    return out


def on_canvas(img, rect):
    """The layer placed at its rectangle on the 1024 canvas, cut to it."""
    left, top, right, bottom = rect
    img = img.resize((right - left, bottom - top), Image.LANCZOS)
    canvas = Image.new(img.mode, (N, N), (0, 0, 0, 0) if img.mode == "RGBA" else (0, 0, 0))
    canvas.paste(img, (left, top))
    return canvas


def solid(img):
    """Only a piece's solid part: its shadow (the half-clear dark round it)
    dropped, the edge kept soft. Right for the horizon bar, whose shadow is
    faint; the other pieces' shadows are nearly opaque, so they are cut by
    their outlines (OUTLINES)."""
    a = np.asarray(img).astype(np.float32)
    alpha = a[..., 3] / 255
    a[..., 3] = np.clip((alpha - 0.55) / 0.35, 0, 1) * 255
    return Image.fromarray(a.round().astype(np.uint8), "RGBA")


# Each piece's outline, measured on assets/images/icon.png in its 1024
# pixels, gold and glass rims included: rounded boxes (left, top, right,
# bottom, radius) and, for the bird's ring, circles (x, y, radius, hole).
OUTLINES = {
    "wingL": {"boxes": [(40, 486, 283, 540, 14), (220, 486, 283, 605, 14)]},
    "wingR": {"boxes": [(750, 486, 985, 540, 14), (750, 486, 810, 605, 14)]},
    "square": {"boxes": [(466, 468, 558, 561, 21)]},
    "track": {"boxes": [(687, 249, 725, 467, 19)]},
    "bird": {
        "boxes": [(546, 665, 869, 703, 19), (690, 564, 725, 680, 17)],
        "rings": [(706, 687, 67, 37)],
    },
}
FILLET = 9  # the inner corners' radius, where a wing's arms or the bird's stubs meet
SS = 4  # supersampling of the outlines


def outline_mask(spec):
    """A piece's outline as an 8-bit mask on the 1024 canvas, its inner
    corners rounded, its edge antialiased."""
    big = Image.new("L", (N * SS, N * SS), 0)
    d = ImageDraw.Draw(big)
    for left, top, right, bottom, radius in spec.get("boxes", []):
        d.rounded_rectangle([left * SS, top * SS, right * SS, bottom * SS], radius * SS, fill=255)
    for x, y, outer, _ in spec.get("rings", []):
        d.ellipse([(x - outer) * SS, (y - outer) * SS, (x + outer) * SS, (y + outer) * SS], fill=255)
    # Blurred and cut at the half, the outline fills its inner corners with
    # a curve and pulls in its outer ones; the max with the drawn outline
    # keeps the outer ones as drawn.
    blurred = np.asarray(big.filter(ImageFilter.GaussianBlur(FILLET * SS))).astype(np.float32) / 255
    filled = np.clip((blurred - 0.5) * 4 + 0.5, 0, 1)
    m = np.maximum(np.asarray(big).astype(np.float32) / 255, (filled >= 0.5).astype(np.float32)) * 255
    m = np.asarray(Image.fromarray(m.astype(np.uint8)).resize((N, N), Image.BOX)).astype(np.float32)
    holes = Image.new("L", (N * SS, N * SS), 0)
    dh = ImageDraw.Draw(holes)
    for x, y, _, hole in spec.get("rings", []):
        dh.ellipse([(x - hole) * SS, (y - hole) * SS, (x + hole) * SS, (y + hole) * SS], fill=255)
    m = m.astype(np.float32) * (1 - np.asarray(holes.resize((N, N), Image.BOX)).astype(np.float32) / 255)
    return m.round().astype(np.uint8)


def cut(picture, spec):
    """A piece as the picture has it, inside its outline."""
    mask = outline_mask(spec)
    rgb = np.asarray(picture) * (mask[..., None] > 0)  # nothing kept where it is clear
    rgba = np.dstack([rgb.astype(np.uint8), mask])
    return Image.fromarray(rgba, "RGBA")


def darker(img):
    """The sphere for the dark appearance: as the old Icon Composer icon's dark
    fills were to its light ones (the sky about 0.55, the ground about 0.65 of
    the light), a little more saturated."""
    a = np.asarray(img.convert("RGB")).astype(np.float32) / 255
    grey = a.mean(axis=2, keepdims=True)
    a = grey + (a - grey) * 1.15
    a = np.clip(a * 0.6, 0, 1)
    return Image.fromarray((a * 255).round().astype(np.uint8), "RGB")


def group(name, layers, shadow, opacity, glass=True, translucency=None):
    return {
        "layers": [
            dict({"image-name": f"{layer}.png", "name": layer}, **({"glass": True} if glass else {}))
            for layer in layers
        ],
        "name": name,
        "shadow": {"kind": shadow, "opacity": opacity},
        "specular": glass,
        "translucency": {"enabled": translucency is not None, "value": translucency or 0.5},
    }


# The black and white version (13 Dec 2026, the user: "a version of the icon
# in black and white with transparencies"; the app's own look since 11 Dec,
# INK in components/flightgame/theme.ts): on black, the sky clear, the ground
# a faint white veil, the pitch scale and every piece white glass, each
# pixel as opaque as the picture is light there (the gold rims bright, the
# wings' black cores and the bird's ring see-through), and Icon Composer's
# translucency on the glass. The same day the user asked for the green bird
# and the blue track index in their own colours, as the colour icon has them
# ("add the green bird symbol and the blue track vertical line with the
# original colors"); it was the app's icon until their sketch, drawn over
# the minimal icon, made that one it (scripts/icon/minimal.py).
IN_COLOUR = ("bird", "track")
OUT_MONO = os.path.join(ROOT, "assets/icon/AppIconMono.icon")
GROUND_VEIL = 0.13  # the ground's white
MARKS = 0.7  # the pitch scale's white
GLASS_FLOOR = 0.12  # a piece's least opacity (where the picture is black)
BAR = 0.32  # the horizon bar's share: it is the picture's lightest piece and
# lies under the wings, whose rims must read over it
TRANSLUCENCY = 0.3


def luminance(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def white(alpha):
    a = np.clip(alpha, 0, 1) * 255
    return Image.fromarray(np.dstack([np.full(a.shape + (3,), 255, np.uint8), a.round().astype(np.uint8)]), "RGBA")


def mono_sphere(sphere):
    """The sphere in white on clear: the ground a veil (told from the sky by
    its hue: red over blue), the pitch scale's marks and figures (light and
    nearly grey) brighter."""
    px = np.asarray(sphere).astype(np.float32) / 255
    r, b = px[..., 0], px[..., 2]
    ground = np.clip((r - b + 0.1) / 0.2, 0, 1)
    sat = px.max(axis=2) - px.min(axis=2)
    marks = np.clip((px.max(axis=2) - 0.72) / 0.12, 0, 1) * np.clip((0.3 - sat) / 0.12, 0, 1)
    return white(np.maximum(ground * GROUND_VEIL, marks * MARKS))


def mono_piece(img, share=1.0):
    """A piece in white glass: its opacity its own, times the picture's light."""
    a = np.asarray(img).astype(np.float32) / 255
    return white(share * a[..., 3] * (GLASS_FLOOR + (1 - GLASS_FLOOR) * luminance(a[..., :3])))


def build_mono(r, sphere, pieces):
    if os.path.exists(OUT_MONO):
        shutil.rmtree(OUT_MONO)
    assets = os.path.join(OUT_MONO, "Assets")
    os.makedirs(assets)
    mono_sphere(sphere).save(os.path.join(assets, "sphere.png"), optimize=True)
    for name, img in pieces.items():
        if name in IN_COLOUR:
            img.save(os.path.join(assets, f"{name}.png"), optimize=True)
        else:
            mono_piece(img, BAR if name == "bar" else 1.0).save(os.path.join(assets, f"{name}.png"), optimize=True)
    black = {"solid": "srgb:0.00000,0.00000,0.00000,1.00000"}
    icon = {
        "fill-specializations": [{"value": black}, {"appearance": "dark", "value": black}],
        "groups": [
            # In colour, solid: the flight path the one thing that is not white.
            group("flight path", ["bird", "track"], "layer-color", 0.5),
            group("aircraft symbol", ["square", "wingL", "wingR"], "neutral", 0.5, translucency=TRANSLUCENCY),
            group("horizon", ["bar"], "neutral", 0.3, translucency=TRANSLUCENCY),
            group("sphere", ["sphere"], "none", 0.5, glass=False),
        ],
        "supported-platforms": {"circles": ["watchOS"], "squares": "shared"},
    }
    with open(os.path.join(OUT_MONO, "icon.json"), "w") as f:
        json.dump(icon, f, indent=2)
        f.write("\n")
    print("wrote", os.path.relpath(OUT_MONO, ROOT))


def main():
    r = rects()
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    assets = os.path.join(OUT, "Assets")
    os.makedirs(assets)
    pieces = {}

    sphere = on_canvas(Image.open(os.path.join(SPLASH, "sphere.jpg")).convert("RGB"), r["sphere"])
    sphere.save(os.path.join(assets, "sphere.png"), optimize=True)
    darker(sphere).save(os.path.join(assets, "sphere-dark.png"), optimize=True)
    bar = Image.open(os.path.join(SPLASH, "bar.png")).convert("RGBA")
    pieces["bar"] = on_canvas(solid(bar), r["bar"])
    picture = Image.open(os.path.join(ROOT, "assets/images/icon.png")).convert("RGB")
    for name, spec in OUTLINES.items():
        pieces[name] = cut(picture, spec)
    for name, img in pieces.items():
        img.save(os.path.join(assets, f"{name}.png"), optimize=True)

    # The sky's and the ground's mean colours, the fill under the sphere
    # wherever a platform shows more of the square than the sphere covers.
    px = np.asarray(sphere).astype(np.float32) / 255
    sky, ground = px[60:200, 200:824].mean(axis=(0, 1)), px[860:980, 200:824].mean(axis=(0, 1))
    srgb = lambda c, k=1.0: "srgb:" + ",".join(f"{v * k:.5f}" for v in c) + ",1.00000"
    gradient = lambda k: {
        "linear-gradient": [srgb(sky, k), srgb(ground, k)],
        "orientation": {"start": {"x": 0.5, "y": 0}, "stop": {"x": 0.5, "y": 1}},
    }

    sphere_group = group("sphere", ["sphere"], "none", 0.5, glass=False)
    sphere_group["layers"][0]["image-name-specializations"] = [
        {"value": "sphere.png"},
        {"appearance": "dark", "value": "sphere-dark.png"},
    ]
    del sphere_group["layers"][0]["image-name"]

    icon = {
        "fill-specializations": [
            {"value": gradient(1.0)},
            {"appearance": "dark", "value": gradient(0.6)},
        ],
        # Front to back, as Icon Composer lists them.
        "groups": [
            group("flight path", ["bird", "track"], "layer-color", 0.5),
            group("aircraft symbol", ["square", "wingL", "wingR"], "neutral", 0.5),
            group("horizon", ["bar"], "neutral", 0.3),
            sphere_group,
        ],
        "supported-platforms": {"circles": ["watchOS"], "squares": "shared"},
    }
    with open(os.path.join(OUT, "icon.json"), "w") as f:
        json.dump(icon, f, indent=2)
        f.write("\n")
    print("wrote", os.path.relpath(OUT, ROOT))
    build_mono(r, sphere, pieces)


if __name__ == "__main__":
    main()
