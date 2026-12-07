# Makes Land A320's app icon (Raw Data Flight's until 7 Dec 2026): an Airbus
# attitude sphere pared down to its horizon, the aircraft symbol and the
# flight path vector ("bird") under the selected track index, as an aircraft
# looks on a raw data final.
#
# The colours since 7 Dec 2026 (the user, with the new name, from a picture
# of the same icon recoloured): a light blue sky turning cyan at the
# horizon, a terracotta ground, a golden aircraft symbol, a cyan track index
# and a green bird. Before, the Tropical lagoon colours below.
#
# The picture (the user's choice of 28 Nov 2026, from three palettes drawn
# in Figma): the icon of that morning (wings level, pitch +2.5°, flight
# path angle -3°, 6° of drift to the right, the bird under the track index)
# without its pitch scale and heading marks; the aircraft symbol solid
# yellow with rounded corners, heavier lines with round ends; an aqua sky
# deepening to azure at the horizon, a coral ground, a white bird and a
# pink track index. These are the icon's own colours: the app's PFD keeps
# the Airbus ones (components/flightgame/theme.ts, COLORS).
#
# Writes:
# - assets/icon/AppIcon.icon: the Icon Composer file for iOS (icon.json and
#   one SVG per layer). Its four groups, front to back: the bird and the
#   track index, the aircraft symbol, the horizon line, the ground; the sky
#   is the icon's fill. Dark has a deeper sky and ground. Needs Icon
#   Composer 27 (Xcode 27) for the *-specializations keys.
# - assets/images/icon.png (1024, flat), adaptive-icon.png and
#   adaptive-icon-background.png (Android, 1024 on the 108 dp canvas),
#   splash-icon.png (the icon's rounded square), favicon.png (48) and the
#   web's public/apple-touch-icon.png, icon-192.png and icon-512.png.
#
# Usage: python3 -I scripts/icon/build.py <dir with cairosvg and pillow, or "">
# (cairosvg and pillow only render the PNGs; the .icon needs neither)
import json
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# --- The colours (7 Dec 2026; Tropical lagoon's in git history) ---
SKY_TOP = "#5cc3fa"
SKY_HORIZON = "#6fe2f3"
GROUND_TOP = "#cc7d57"
GROUND_BOTTOM = "#a24c32"
WHITE = "#ffffff"  # the horizon
BIRD = "#55d840"  # the flight path vector, green
YELLOW = "#e8b43a"  # the aircraft symbol, golden
TRACK = "#33c7ee"  # the track index, cyan
# Dark appearance (the .icon only).
DARK_SKY_TOP = "#2a7fb0"
DARK_SKY_HORIZON = "#2c97a8"
GROUND_SOLID = "#b8603f"
DARK_GROUND_SOLID = "#7a3a26"

# --- The picture, in pixels of the 1024 canvas ---
SIZE = 1024
HORIZON_Y = 536
HORIZON_W = 24
BIRD_X, BIRD_Y, BIRD_R, BIRD_W = 683, 655, 40, 24
TRACK_TOP, TRACK_BOTTOM, TRACK_W = 350, 496, 26
# How far the sky, ground, horizon and wings run past the canvas, for the
# Android icon, which shows the picture smaller inside a larger one.
BLEED = 600


class Frame:
    """The picture on a canvas: as drawn, or zoomed about the canvas's centre."""

    def __init__(self, size, zoom=1.0):
        self.size = size
        self.zoom = zoom

    def wrap(self, body):
        if self.zoom == 1.0:
            return body
        t = self.size / 2 * (1 - self.zoom)
        return f'<g transform="translate({t:.2f} {t:.2f}) scale({self.zoom:.5f})">{body}</g>'


def svg(f, body, defs=""):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{f.size}" height="{f.size}" '
        f'viewBox="0 0 {f.size} {f.size}" fill="none">'
        + (f"<defs>{defs}</defs>" if defs else "")
        + f.wrap(body)
        + "</svg>\n"
    )


def sky_svg(f):
    defs = (
        f'<linearGradient id="sky" x1="0" y1="0" x2="0" y2="{HORIZON_Y}" gradientUnits="userSpaceOnUse">'
        f'<stop offset="0" stop-color="{SKY_TOP}"/><stop offset="1" stop-color="{SKY_HORIZON}"/>'
        "</linearGradient>"
    )
    return svg(f, f'<rect x="{-BLEED}" y="{-BLEED}" width="{SIZE + 2 * BLEED}" height="{HORIZON_Y + BLEED}" fill="url(#sky)"/>', defs)


def ground_svg(f):
    defs = (
        f'<linearGradient id="ground" x1="0" y1="{HORIZON_Y}" x2="0" y2="{SIZE}" gradientUnits="userSpaceOnUse">'
        f'<stop offset="0" stop-color="{GROUND_TOP}"/><stop offset="1" stop-color="{GROUND_BOTTOM}"/>'
        "</linearGradient>"
    )
    return svg(f, f'<rect x="{-BLEED}" y="{HORIZON_Y}" width="{SIZE + 2 * BLEED}" height="{SIZE - HORIZON_Y + BLEED}" fill="url(#ground)"/>', defs)


def horizon_svg(f):
    return svg(f, f'<rect x="{-BLEED}" y="{HORIZON_Y - HORIZON_W / 2:g}" width="{SIZE + 2 * BLEED}" height="{HORIZON_W}" fill="{WHITE}"/>')


def symbol_svg(f):
    # The aircraft symbol: two L-shaped wings and the centre square, 64 px
    # thick with 16 px corners, where the PFD's black-and-yellow ones were.
    b = BLEED
    left = f"M{-b} 417H106a16 16 0 0 1 16 16V556a16 16 0 0 1-16 16H74a16 16 0 0 1-16-16V497a16 16 0 0 0-16-16H{-b}Z"
    right = f"M{SIZE + b} 417H918a16 16 0 0 0-16 16V556a16 16 0 0 0 16 16H950a16 16 0 0 0 16-16V497a16 16 0 0 1 16-16H{SIZE + b}Z"
    return svg(
        f,
        f'<path d="{left}" fill="{YELLOW}"/><path d="{right}" fill="{YELLOW}"/>'
        f'<rect x="480" y="417" width="64" height="64" rx="16" fill="{YELLOW}"/>',
    )


def track_svg(f):
    return svg(f, f'<path d="M{BIRD_X} {TRACK_TOP}V{TRACK_BOTTOM}" stroke="{TRACK}" stroke-width="{TRACK_W}" stroke-linecap="round"/>')


def bird_svg(f):
    x, y, r = BIRD_X, BIRD_Y, BIRD_R
    return svg(
        f,
        f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{BIRD}" stroke-width="{BIRD_W}"/>'
        f'<path d="M{x - 117} {y}H{x - r}M{x + r} {y}H{x + 117}M{x} {y - r}V{y - 75}" '
        f'stroke="{BIRD}" stroke-width="{BIRD_W}" stroke-linecap="round"/>',
    )


LAYERS = {
    "sky": sky_svg,
    "ground": ground_svg,
    "horizon": horizon_svg,
    "symbol": symbol_svg,
    "track": track_svg,
    "bird": bird_svg,
}


def p3(hex_color, alpha=1.0):
    r, g, b = (int(hex_color[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return f"srgb:{r:.5f},{g:.5f},{b:.5f},{alpha:.5f}"


def sky_fill(top, horizon):
    hy = HORIZON_Y / SIZE
    return {
        "linear-gradient": [p3(top), p3(horizon)],
        "orientation": {"start": {"x": 0.5, "y": 0}, "stop": {"x": 0.5, "y": round(hy, 4)}},
    }


def icon_json():
    def layer(name, glass=True, **extra):
        return {"glass": glass, "image-name": f"{name}.svg", "name": name, **extra}

    def group(name, layers, shadow, specular=True, translucency=None, **extra):
        g = {
            "layers": layers,
            "name": name,
            "shadow": shadow,
            "specular": specular,
            "translucency": translucency or {"enabled": False, "value": 0.5},
        }
        g.update(extra)
        return g

    return {
        # The sky: light blue turning cyan at the horizon, darker in the
        # dark look.
        "fill-specializations": [
            {"value": sky_fill(SKY_TOP, SKY_HORIZON)},
            {"appearance": "dark", "value": sky_fill(DARK_SKY_TOP, DARK_SKY_HORIZON)},
        ],
        # Front to back, as Icon Composer lists them.
        "groups": [
            group(
                "flight path",
                [layer("bird"), layer("track")],
                {"kind": "layer-color", "opacity": 0.6},
            ),
            group(
                "aircraft symbol",
                [layer("symbol")],
                {"kind": "neutral", "opacity": 0.5},
            ),
            group(
                "horizon",
                [layer("horizon")],
                {"kind": "neutral", "opacity": 0.3},
            ),
            group(
                "ground",
                # Terracotta, darker in dark (the SVG keeps its gradient for the PNGs).
                [
                    layer(
                        "ground",
                        **{
                            "fill-specializations": [
                                {"value": {"solid": p3(GROUND_SOLID)}},
                                {"appearance": "dark", "value": {"solid": p3(DARK_GROUND_SOLID)}},
                            ]
                        },
                    )
                ],
                {"kind": "none", "opacity": 0.5},
            ),
        ],
        "supported-platforms": {"circles": ["watchOS"], "squares": "shared"},
    }


def write_icon_bundle():
    bundle = os.path.join(ROOT, "assets/icon/AppIcon.icon")
    if os.path.isdir(bundle):
        shutil.rmtree(bundle)
    os.makedirs(os.path.join(bundle, "Assets"))
    f = Frame(SIZE)
    for name in ("ground", "horizon", "symbol", "track", "bird"):
        with open(os.path.join(bundle, "Assets", f"{name}.svg"), "w") as out:
            out.write(LAYERS[name](f))
    with open(os.path.join(bundle, "icon.json"), "w") as out:
        json.dump(icon_json(), out, indent=2)
        out.write("\n")


def composite(f, names, png_path, size, mask_radius=None, transparent=False):
    import io

    import cairosvg
    from PIL import Image, ImageDraw

    img = Image.new("RGBA", (f.size, f.size), (0, 0, 0, 0))
    for name in names:
        data = cairosvg.svg2png(bytestring=LAYERS[name](f).encode())
        img.alpha_composite(Image.open(io.BytesIO(data)).convert("RGBA"))
    if mask_radius is not None:
        mask = Image.new("L", img.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, f.size - 1, f.size - 1), radius=mask_radius, fill=255)
        img.putalpha(Image.composite(img.getchannel("A"), mask, mask))
    if size != f.size:
        img = img.resize((size, size), Image.LANCZOS)
    if not transparent and mask_radius is None:
        img = img.convert("RGB")
    img.save(png_path, optimize=True)


def write_pngs():
    ALL = ["sky", "ground", "horizon", "symbol", "track", "bird"]
    f = Frame(SIZE)
    images = os.path.join(ROOT, "assets/images")
    public = os.path.join(ROOT, "public")
    composite(f, ALL, os.path.join(images, "icon.png"), 1024)
    composite(f, ALL, os.path.join(images, "favicon.png"), 48)
    composite(f, ALL, os.path.join(public, "icon-512.png"), 512)
    composite(f, ALL, os.path.join(public, "icon-192.png"), 192)
    composite(f, ALL, os.path.join(public, "apple-touch-icon.png"), 180)
    # The splash: the icon's rounded square (iOS's corner, 22.4%).
    composite(f, ALL, os.path.join(images, "splash-icon.png"), 1024, mask_radius=0.224 * SIZE)
    # Android: 108 dp canvas, the 72 dp in view showing what the iOS icon
    # shows, so everything drawn at 2/3; the sky and ground behind, the
    # rest in front.
    a = Frame(SIZE, zoom=2 / 3)
    composite(a, ["sky", "ground"], os.path.join(images, "adaptive-icon-background.png"), 1024)
    composite(a, ["horizon", "symbol", "track", "bird"], os.path.join(images, "adaptive-icon.png"), 1024, transparent=True)


if __name__ == "__main__":
    if sys.argv[1:] and sys.argv[1]:
        sys.path.insert(0, sys.argv[1])
    write_icon_bundle()
    write_pngs()
    print("wrote assets/icon/AppIcon.icon and the PNG icons")
