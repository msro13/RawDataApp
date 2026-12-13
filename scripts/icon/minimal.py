# The minimal app icon for Icon Composer (assets/icon/AppIconMinimal.icon).
#
# 13 Dec 2026, the user, with a reference picture (two soft black slabs on
# white, a laptop): "can you make it more modern, classy and minimalistic
# like this one". The attitude sphere is brought down to what says Airbus:
# the aircraft symbol (the two L wings and the centre square) on a fine
# horizon line, black on a white field, with room round them. Nothing is
# shaded here: the layers are flat vectors and Icon Composer's glass gives
# them the soft shadow and the edge's sheen, as the reference has them. In
# the dark appearance the field goes black and the symbol white.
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

# The symbol, in the canvas's 1024 points: as the PFD draws it (each wing an
# L, its arm dropping on the inside; the square in the middle), bold, as the
# reference's slabs are, so that it holds at a home screen's size; the
# whole of it centred in the square, the horizon through the bars' middle.
MID = 512
BAR = 100  # the bars' thickness
WING_OUT = 112  # a wing's outer end, from the canvas's edge
WING_IN = 424  # a wing's inner end (the arm's inner side + BAR), from the edge
ARM = 236  # the arm's drop below the bar's top
SQUARE = 104
RADIUS = 30  # the outer corners
FILLET = 24  # the inner corner, where the bar meets the arm
TOP = MID - ARM / 2  # the bars' top
LEVEL = TOP + BAR / 2  # the horizon, and the square's middle
HORIZON = 10  # the horizon line's thickness
HORIZON_END = 76  # its ends, from the canvas's edges

BLACK = "srgb:0.00000,0.00000,0.00000,1.00000"
WHITE = "srgb:1.00000,1.00000,1.00000,1.00000"
LINE_LIGHT = "srgb:0.80000,0.80000,0.81000,1.00000"  # the horizon, on white
LINE_DARK = "srgb:0.26000,0.26000,0.27000,1.00000"  # on black


def n(v):
    return f"{v:g}"


def wing_path():
    """The left wing, clockwise from its top-left corner."""
    x0, x1 = WING_OUT, WING_IN
    y0, yb, y2 = TOP, TOP + BAR, TOP + ARM
    r, f, t = RADIUS, FILLET, BAR
    return " ".join(
        [
            f"M{n(x0 + r)},{n(y0)}",
            f"H{n(x1 - r)}",
            f"A{r},{r} 0 0 1 {n(x1)},{n(y0 + r)}",
            f"V{n(y2 - r)}",
            f"A{r},{r} 0 0 1 {n(x1 - r)},{n(y2)}",
            f"H{n(x1 - t + r)}",
            f"A{r},{r} 0 0 1 {n(x1 - t)},{n(y2 - r)}",
            f"V{n(yb + f)}",
            f"A{f},{f} 0 0 0 {n(x1 - t - f)},{n(yb)}",
            f"H{n(x0 + r)}",
            f"A{r},{r} 0 0 1 {n(x0)},{n(yb - r)}",
            f"V{n(y0 + r)}",
            f"A{r},{r} 0 0 1 {n(x0 + r)},{n(y0)}",
            "Z",
        ]
    )


def svg(body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{N}" height="{N}" viewBox="0 0 {N} {N}">{body}</svg>\n'


def layers():
    wing = wing_path()
    half = SQUARE / 2
    return {
        "wings": svg(
            f'<path d="{wing}" fill="#000"/>'
            f'<path d="{wing}" fill="#000" transform="matrix(-1 0 0 1 {N} 0)"/>'
        ),
        "square": svg(
            f'<rect x="{n(MID - half)}" y="{n(LEVEL - half)}" width="{SQUARE}" height="{SQUARE}" '
            f'rx="{RADIUS}" fill="#000"/>'
        ),
        "horizon": svg(
            f'<rect x="{HORIZON_END}" y="{n(LEVEL - HORIZON / 2)}" width="{N - 2 * HORIZON_END}" '
            f'height="{HORIZON}" rx="{n(HORIZON / 2)}" fill="#000"/>'
        ),
    }


def ink(light, dark):
    """A layer's fill: light on the white field, dark on the black one."""
    return [{"value": {"solid": light}}, {"appearance": "dark", "value": {"solid": dark}}]


def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    assets = os.path.join(OUT, "Assets")
    os.makedirs(assets)
    for name, body in layers().items():
        with open(os.path.join(assets, f"{name}.svg"), "w") as f:
            f.write(body)

    def group(name, layer_names, fill, shadow):
        return {
            "layers": [
                {"glass": True, "image-name": f"{l}.svg", "name": l, "fill-specializations": fill}
                for l in layer_names
            ],
            "name": name,
            "shadow": {"kind": "neutral", "opacity": shadow},
            "specular": True,
            "translucency": {"enabled": False, "value": 0.5},
        }

    icon = {
        "fill-specializations": [
            {"value": {"solid": WHITE}},
            {"appearance": "dark", "value": {"solid": BLACK}},
        ],
        # Front to back, as Icon Composer lists them.
        "groups": [
            group("aircraft symbol", ["square", "wings"], ink(BLACK, WHITE), 0.5),
            # The horizon: a fine grey line, the symbol's ground.
            group("horizon", ["horizon"], ink(LINE_LIGHT, LINE_DARK), 0.2),
        ],
        "supported-platforms": {"circles": ["watchOS"], "squares": "shared"},
    }
    with open(os.path.join(OUT, "icon.json"), "w") as f:
        json.dump(icon, f, indent=2)
        f.write("\n")
    print("wrote", os.path.relpath(OUT, ROOT))


if __name__ == "__main__":
    main()
