# The minimal app icon for Icon Composer (assets/icon/AppIconMinimal.icon).
#
# 13 Dec 2026, the user, with a reference picture (two soft black slabs on
# white, a laptop): "can you make it more modern, classy and minimalistic
# like this one"; then, the same day, with a sketch drawn over it: "Try to
# make it something more along this line". As the sketch has it, on a white
# field:
# - the aircraft symbol (the two L wings and the centre square), black with
#   a yellow rim, as the PFD draws it;
# - the bird (the flight path vector), green, above the right wing;
# - the blue track index, a vertical line coming down to the bird's tail;
# - a fine grey horizon line through the wings' bars.
# Nothing is shaded here: the layers are flat vectors and Icon Composer's
# glass gives them the soft shadow and the edge's sheen. In the dark
# appearance the field goes black: the symbol is its yellow rim, as on the
# PFD.
#
# Writes assets/icon/AppIconMinimal.icon (icon.json and Assets/*.svg).
#
# Usage: python3 -I scripts/icon/minimal.py
import json
import os
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "assets/icon/AppIconMinimal.icon")
N = 1024

# The drawing, in its own units: x from the symbol's middle, y down from the
# wings' bars' top. It is scaled and centred onto the canvas (FIT).
#
# The aircraft symbol: each wing an L, its arm dropping on the inside; the
# square in the middle, on the bars' level.
WING_OUT = 400  # a wing's outer end
WING_IN = 88  # its inner end (the arm's inner side)
BAR = 100  # the bars' thickness, and the arms' width
ARM = 236  # the arms' drop below the bars' top
SQUARE = 104
RADIUS = 30  # the outer corners
FILLET = 24  # the inner corner, where the bar meets the arm
RIM = 15  # the yellow rim, inside the outline
LEVEL = BAR / 2  # the horizon, and the square's middle

# The bird, as the sketch places it: over the right wing's middle, clear of
# it; its tail up, under the track index.
BIRD_X = 250
BIRD_Y = -105
RING = 60  # the ring's outer radius
HOLE = 31  # its inner radius
STROKE = 30  # the wings' and the tail's thickness
SPAN = 170  # a wing's tip, from the ring's middle
TAIL = 60  # the tail, above the ring
# The track index: a line as thick as the bird's, on its axis, stopping just
# short of its tail.
TRACK_TOP = -390
TRACK_GAP = 22

# Where the drawing goes: its box scaled to fit FIT_W by FIT_H and centred
# on (MID, FIT_Y), a little above the middle as the heavy wings sit low.
FIT_W = 780
FIT_H = 640
MID = 512
FIT_Y = 492
HORIZON = 10  # the horizon line's thickness, in canvas points
HORIZON_END = 76  # its ends, from the canvas's edges

# Colours: the PFD's, a little deeper so that they hold on white.
BLACK_HEX = "#000000"
YELLOW_HEX = "#FFC21A"
GREEN_HEX = "#2FC24C"
BLUE_HEX = "#1A9BEF"
WHITE = "srgb:1.00000,1.00000,1.00000,1.00000"
BLACK = "srgb:0.00000,0.00000,0.00000,1.00000"
LINE_LIGHT = "srgb:0.80000,0.80000,0.81000,1.00000"  # the horizon, on white
LINE_DARK = "srgb:0.26000,0.26000,0.27000,1.00000"  # on black


def n(v):
    return f"{round(v, 3):g}"


def wing_path(inset=0.0):
    """The left wing, clockwise from its top-left corner, drawn `inset` in
    from its outline (the rim's inner edge)."""
    w = inset
    x0, x1 = -WING_OUT + w, -WING_IN - w
    xa = -WING_IN - BAR + w  # the arm's inner side
    y0, yb, y2 = w, BAR - w, ARM - w
    r, f = max(RADIUS - w, 0), FILLET + w
    return " ".join(
        [
            f"M{n(x0 + r)},{n(y0)}",
            f"H{n(x1 - r)}",
            f"A{n(r)},{n(r)} 0 0 1 {n(x1)},{n(y0 + r)}",
            f"V{n(y2 - r)}",
            f"A{n(r)},{n(r)} 0 0 1 {n(x1 - r)},{n(y2)}",
            f"H{n(xa + r)}",
            f"A{n(r)},{n(r)} 0 0 1 {n(xa)},{n(y2 - r)}",
            f"V{n(yb + f)}",
            f"A{n(f)},{n(f)} 0 0 0 {n(xa - f)},{n(yb)}",
            f"H{n(x0 + r)}",
            f"A{n(r)},{n(r)} 0 0 1 {n(x0)},{n(yb - r)}",
            f"V{n(y0 + r)}",
            f"A{n(r)},{n(r)} 0 0 1 {n(x0 + r)},{n(y0)}",
            "Z",
        ]
    )


def symbol(inset, colour):
    """Both wings and the square, `inset` in from their outlines."""
    wing = wing_path(inset)
    half = SQUARE / 2 - inset
    r = max(RADIUS - inset, 0)
    return (
        f'<path d="{wing}" fill="{colour}"/>'
        f'<path d="{wing}" fill="{colour}" transform="scale(-1 1)"/>'
        f'<rect x="{n(-half)}" y="{n(LEVEL - half)}" width="{n(2 * half)}" height="{n(2 * half)}" '
        f'rx="{n(r)}" fill="{colour}"/>'
    )


def bird():
    x, y, s = BIRD_X, BIRD_Y, STROKE
    ring = (
        f'<path fill-rule="evenodd" fill="{GREEN_HEX}" d="'
        f"M{n(x - RING)},{n(y)} a{RING},{RING} 0 1 0 {2 * RING},0 a{RING},{RING} 0 1 0 {-2 * RING},0 Z "
        f'M{n(x - HOLE)},{n(y)} a{HOLE},{HOLE} 0 1 0 {2 * HOLE},0 a{HOLE},{HOLE} 0 1 0 {-2 * HOLE},0 Z"/>'
    )
    root = (HOLE + RING) / 2  # where a wing or the tail starts, inside the ring's body
    wings = "".join(
        f'<rect x="{n(x0)}" y="{n(y - s / 2)}" width="{n(SPAN - root)}" height="{s}" rx="{n(s / 2)}" fill="{GREEN_HEX}"/>'
        for x0 in (x + root, x - SPAN)
    )
    tail = (
        f'<rect x="{n(x - s / 2)}" y="{n(y - RING - TAIL)}" width="{s}" height="{n(RING + TAIL - root)}" '
        f'rx="{n(s / 2)}" fill="{GREEN_HEX}"/>'
    )
    return ring + wings + tail


def track():
    bottom = BIRD_Y - RING - TAIL - TRACK_GAP
    return (
        f'<rect x="{n(BIRD_X - STROKE / 2)}" y="{TRACK_TOP}" width="{STROKE}" height="{n(bottom - TRACK_TOP)}" '
        f'rx="{n(STROKE / 2)}" fill="{BLUE_HEX}"/>'
    )


def fit():
    """The drawing's scale and offset onto the canvas."""
    left = -WING_OUT
    right = max(WING_OUT, BIRD_X + SPAN)
    top, bottom = TRACK_TOP, ARM
    s = min(FIT_W / (right - left), FIT_H / (bottom - top))
    return s, MID - s * (left + right) / 2, FIT_Y - s * (top + bottom) / 2


def svg(body, placed=True):
    if placed:
        s, tx, ty = fit()
        body = f'<g transform="matrix({n(s)} 0 0 {n(s)} {n(tx)} {n(ty)})">{body}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{N}" height="{N}" viewBox="0 0 {N} {N}">{body}</svg>\n'


def layers():
    s, _, ty = fit()
    level = ty + s * LEVEL
    return {
        "bird": svg(bird()),
        "track": svg(track()),
        "core": svg(symbol(RIM, BLACK_HEX)),
        "rim": svg(symbol(0, YELLOW_HEX)),
        "horizon": svg(
            f'<rect x="{HORIZON_END}" y="{n(level - HORIZON / 2)}" width="{N - 2 * HORIZON_END}" '
            f'height="{HORIZON}" rx="{n(HORIZON / 2)}" fill="#000"/>',
            placed=False,
        ),
    }


def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    assets = os.path.join(OUT, "Assets")
    os.makedirs(assets)
    for name, body in layers().items():
        with open(os.path.join(assets, f"{name}.svg"), "w") as f:
            f.write(body)

    def group(name, layer_names, shadow, opacity, fill=None):
        def layer(l):
            out = {"glass": True, "image-name": f"{l}.svg", "name": l}
            if fill:
                out["fill-specializations"] = fill
            return out

        return {
            "layers": [layer(l) for l in layer_names],
            "name": name,
            "shadow": {"kind": shadow, "opacity": opacity},
            "specular": True,
            "translucency": {"enabled": False, "value": 0.5},
        }

    icon = {
        "fill-specializations": [
            {"value": {"solid": WHITE}},
            {"appearance": "dark", "value": {"solid": BLACK}},
        ],
        # Front to back, as Icon Composer lists them. The layers keep their
        # own colours (no fill), but for the horizon's grey.
        "groups": [
            group("flight path", ["bird", "track"], "layer-color", 0.5),
            group("aircraft symbol", ["core", "rim"], "neutral", 0.5),
            group(
                "horizon",
                ["horizon"],
                "neutral",
                0.2,
                fill=[
                    {"value": {"solid": LINE_LIGHT}},
                    {"appearance": "dark", "value": {"solid": LINE_DARK}},
                ],
            ),
        ],
        "supported-platforms": {"circles": ["watchOS"], "squares": "shared"},
    }
    with open(os.path.join(OUT, "icon.json"), "w") as f:
        json.dump(icon, f, indent=2)
        f.write("\n")
    print("wrote", os.path.relpath(OUT, ROOT))


if __name__ == "__main__":
    main()
