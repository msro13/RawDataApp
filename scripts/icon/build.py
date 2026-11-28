# Makes Raw Data Flight's app icon: an Airbus attitude sphere with the flight
# directors off and the flight path vector ("bird") on, its tail on the blue
# selected track index, as an aircraft looks on a raw data final.
#
# The picture (the user's request of 28 Nov 2026): wings level, pitch +2.5°,
# flight path angle -3°, 6° of drift to the right with the selected track
# set to the track flown, so the bird sits right of the aircraft symbol and
# under the blue index. The symbols' shapes, sizes and colours are the
# app's PFD (components/flightgame/pfd/AttitudeIndicator.tsx and its theme),
# all enlarged by the same factor; the pitch scale stops at 10°, without its
# figures.
#
# Writes:
# - assets/icon/AppIcon.icon: the Icon Composer file for iOS (icon.json and
#   one SVG per layer). Its four groups, front to back: the bird and the
#   track index, the aircraft symbol, the scales (horizon line, heading
#   marks, pitch scale), the ground; the sky is the icon's fill. Dark has a
#   deeper sky and ground; the pitch scale is translucent glass. Needs
#   Icon Composer 27 (Xcode 27) for the *-specializations keys.
# - assets/images/icon.png (1024, flat), adaptive-icon.png and
#   adaptive-icon-background.png (Android, 1024 on the 108 dp canvas),
#   splash-icon.png (the icon's rounded square), favicon.png (48) and the
#   web's public/apple-touch-icon.png, icon-192.png and icon-512.png.
#
# Usage: python3 -I scripts/icon/build.py <dir with cairosvg and pillow, or "">
# (cairosvg and pillow only render the PNGs; the .icon needs neither)
import json
import math
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# --- The PFD (components/flightgame/pfd/theme.ts, AttitudeIndicator.tsx) ---
PITCH_U_PER_DEG = 10.9
HDG_U_PER_DEG = 8.9
SKY = "#0b7be6"
GROUND = "#6e2a1e"
WHITE = "#ffffff"
GREEN = "#3fe05c"
CYAN = "#45d3f7"
YELLOW = "#f7e03c"
BLACK = "#000000"

# --- The picture ---
PITCH_DEG = 2.5
FPA_DEG = -3.0
DRIFT_DEG = 6.0
# Just past 000, so no heading mark hides under the wings or the bird.
HEADING_DEG = 1.1
TRACK_DEG = HEADING_DEG + DRIFT_DEG  # the FCU's selected track: on track
PITCH_SCALE_TO_DEG = 10.0

# PFD units to icon pixels (1024 canvas), and the aircraft symbol's place.
SCALE = 3.2
SIZE = 1024

# Lines a little heavier than the PFD's, so they hold at Home Screen sizes.
STROKE = 1.25


def u(v):
    return v * SCALE


class Frame:
    """PFD units (origin at the aircraft symbol, y down) to canvas pixels."""

    def __init__(self, size, cx, cy, zoom=1.0):
        self.size = size
        self.cx = cx
        self.cy = cy
        self.k = SCALE * zoom

    def x(self, ux):
        return self.cx + ux * self.k

    def y(self, uy):
        return self.cy + uy * self.k

    def w(self, uw):
        return uw * self.k * STROKE


HORIZON_U = PITCH_DEG * PITCH_U_PER_DEG  # below the aircraft symbol
BIRD = (DRIFT_DEG * HDG_U_PER_DEG, HORIZON_U - FPA_DEG * PITCH_U_PER_DEG)
TRACK_X_U = (TRACK_DEG - HEADING_DEG) * HDG_U_PER_DEG
TRACK_INDEX_H_U = 60
BIRD_R_U, BIRD_WING_U, BIRD_TAIL_U = 12, 36, 27

# The aircraft symbol's left wing (an L, black with a yellow outline) and
# centre square, relative to the symbol (AttitudeIndicator: CX 441, CY 500).
LEFT_WING_U = [(217, 491), (318, 491), (318, 537), (300, 537), (300, 509), (217, 509)]
LEFT_WING_U = [(x - 441, y - 500) for x, y in LEFT_WING_U]
SQUARE_HALF_U = 9

# Centred on the canvas: from the track index's top to the bird's bottom.
_top = HORIZON_U - TRACK_INDEX_H_U
_bottom = BIRD[1] + BIRD_R_U
ICON_CY = SIZE / 2 - u((_top + _bottom) / 2)


def svg(f, body, defs=""):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{f.size}" height="{f.size}" '
        f'viewBox="0 0 {f.size} {f.size}">'
        + (f"<defs>{defs}</defs>" if defs else "")
        + body
        + "</svg>\n"
    )


def line(f, x1, y1, x2, y2, w, color, cap="butt"):
    return (
        f'<line x1="{f.x(x1):.2f}" y1="{f.y(y1):.2f}" x2="{f.x(x2):.2f}" y2="{f.y(y2):.2f}" '
        f'stroke="{color}" stroke-width="{f.w(w):.2f}" stroke-linecap="{cap}"/>'
    )


def sky_svg(f):
    # The sky down to the horizon and on under the ground (the .icon's fill).
    defs = (
        '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">'
        '<stop offset="0" stop-color="#0a5ec4"/><stop offset="1" stop-color="#1a92f2"/>'
        "</linearGradient>"
    )
    hy = f.y(HORIZON_U)
    return svg(f, f'<rect x="0" y="0" width="{f.size}" height="{hy:.2f}" fill="url(#sky)"/>'
               f'<rect x="0" y="{hy:.2f}" width="{f.size}" height="{f.size - hy:.2f}" fill="#1a92f2"/>', defs)


def ground_svg(f):
    hy = f.y(HORIZON_U)
    defs = (
        f'<linearGradient id="ground" x1="0" y1="{hy:.2f}" x2="0" y2="{f.size}" gradientUnits="userSpaceOnUse">'
        f'<stop offset="0" stop-color="#84341f"/><stop offset="1" stop-color="{GROUND}"/>'
        "</linearGradient>"
    )
    return svg(f, f'<rect x="0" y="{hy:.2f}" width="{f.size}" height="{f.size - hy:.2f}" fill="url(#ground)"/>', defs)


def scales_svg(f):
    h = HORIZON_U
    half_width_u = f.size / 2 / f.k + 20
    parts = [line(f, -half_width_u, h, half_width_u, h, 4, WHITE)]
    # Heading marks under the horizon every 10°.
    first = math.ceil((HEADING_DEG - 90) / 10) * 10
    for hd in range(int(first), int(HEADING_DEG + 90) + 1, 10):
        x = (hd - HEADING_DEG) * HDG_U_PER_DEG
        if abs(x) > half_width_u:
            continue
        parts.append(line(f, x, h, x, h + 14, 3, WHITE))
    # Pitch scale: 2.5° graduations, half lengths 16, 30 and 56 units.
    steps = int(PITCH_SCALE_TO_DEG / 2.5)
    for i in range(-steps, steps + 1):
        if i == 0:
            continue
        d = i * 2.5
        y = h - d * PITCH_U_PER_DEG
        half = 56 if abs(d) % 10 == 0 else 30 if abs(d) % 5 == 0 else 16
        parts.append(line(f, -half, y, half, y, 4, WHITE))
    return svg(f, "".join(parts))


def symbol_svg(f):
    def poly(pts):
        return " ".join(f"{f.x(x):.2f},{f.y(y):.2f}" for x, y in pts)

    right = [(-x, y) for x, y in LEFT_WING_U]
    s = SQUARE_HALF_U
    sq = [(-s, -s), (s, -s), (s, s), (-s, s)]
    sw = f.w(4)
    body = "".join(
        f'<polygon points="{poly(p)}" fill="{BLACK}" stroke="{YELLOW}" stroke-width="{sw:.2f}" stroke-linejoin="miter"/>'
        for p in (LEFT_WING_U, right, sq)
    )
    return svg(f, body)


def track_svg(f):
    h = HORIZON_U
    return svg(f, line(f, TRACK_X_U, h - TRACK_INDEX_H_U, TRACK_X_U, h, 5, CYAN))


def bird_svg(f):
    bx, by = BIRD
    sw = f.w(4)
    body = (
        f'<circle cx="{f.x(bx):.2f}" cy="{f.y(by):.2f}" r="{BIRD_R_U * f.k:.2f}" fill="none" '
        f'stroke="{GREEN}" stroke-width="{sw:.2f}"/>'
        + line(f, bx - BIRD_WING_U, by, bx - BIRD_R_U, by, 4, GREEN)
        + line(f, bx + BIRD_R_U, by, bx + BIRD_WING_U, by, 4, GREEN)
        + line(f, bx, by - BIRD_R_U, bx, by - BIRD_TAIL_U, 4, GREEN)
    )
    return svg(f, body)


LAYERS = {
    "sky": sky_svg,
    "ground": ground_svg,
    "scales": scales_svg,
    "symbol": symbol_svg,
    "track": track_svg,
    "bird": bird_svg,
}


def p3(hex_color, alpha=1.0):
    r, g, b = (int(hex_color[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return f"srgb:{r:.5f},{g:.5f},{b:.5f},{alpha:.5f}"


def sky_fill(top, horizon):
    hy = (ICON_CY + u(HORIZON_U)) / SIZE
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
        # The sky: the PFD's blue at the horizon, deeper above, darker in
        # the dark look. (An automatic gradient renders too pale a blue.)
        "fill-specializations": [
            {"value": sky_fill("#0a5ec4", SKY)},
            {"appearance": "dark", "value": sky_fill("#06387a", "#0a55a8")},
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
                "scales",
                [layer("scales")],
                {"kind": "neutral", "opacity": 0.3},
                translucency={"enabled": True, "value": 0.4},
            ),
            group(
                "ground",
                # Brown, darker in dark (the SVG keeps its gradient for the PNGs).
                [
                    layer(
                        "ground",
                        **{
                            "fill-specializations": [
                                {"value": {"solid": p3("#7a2f1f")}},
                                {"appearance": "dark", "value": {"solid": p3("#4e1d14")}},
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
    f = Frame(SIZE, SIZE / 2, ICON_CY)
    for name in ("ground", "scales", "symbol", "track", "bird"):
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
    ALL = ["sky", "ground", "scales", "track", "symbol", "bird"]
    f = Frame(SIZE, SIZE / 2, ICON_CY)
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
    a = Frame(SIZE, SIZE / 2, SIZE / 2 + (ICON_CY - SIZE / 2) * 2 / 3, zoom=2 / 3)
    composite(a, ["sky", "ground"], os.path.join(images, "adaptive-icon-background.png"), 1024)
    composite(a, ["scales", "track", "symbol", "bird"], os.path.join(images, "adaptive-icon.png"), 1024, transparent=True)


if __name__ == "__main__":
    if sys.argv[1:] and sys.argv[1]:
        sys.path.insert(0, sys.argv[1])
    write_icon_bundle()
    write_pngs()
    print("wrote assets/icon/AppIcon.icon and the PNG icons")
