# Draws the EFIS control panel's knob for the flight game's ND (decided
# 15 Nov 2026, the user: the selectors as on the A320's EFIS panel): a light
# grey round skirt with a raised grip across it, pointed at its index end,
# and the index groove along that half. Drawn pointing up, centred, so the
# app turns it about its centre to the position selected. Supersampled.
#
# Usage: python3 -I scripts/efis/knob.py assets/efis/knob.png
import sys

from PIL import Image, ImageDraw, ImageFilter

OUT = 192  # px; the knob shows at most about 40 pt, 3x
SS = 4
S = OUT * SS
C = S / 2


def lerp(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def shaded_disc(r, light, dark):
    # A disc lit from the top left: a radial-ish blend by position.
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px = im.load()
    for y in range(S):
        for x in range(S):
            dx, dy = x - C, y - C
            if dx * dx + dy * dy <= r * r:
                t = max(0.0, min(1.0, 0.5 + (dx + dy) / (2.8 * r)))
                px[x, y] = lerp(light, dark, t) + (255,)
    return im


def grip_polygon(half_w, tip, tail, chamfer):
    # Pointing up: a pointed tip at -tip, a chamfered tail at +tail.
    return [
        (C, C - tip),
        (C + half_w, C - tip + half_w * 1.1),
        (C + half_w, C + tail - chamfer),
        (C + half_w - chamfer, C + tail),
        (C - half_w + chamfer, C + tail),
        (C - half_w, C + tail - chamfer),
        (C - half_w, C - tip + half_w * 1.1),
    ]


def main():
    out = sys.argv[1]
    r = S * 0.49
    knob = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    # The skirt's shadow on the panel, then the skirt and its rim.
    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse([C - r + S * 0.015, C - r + S * 0.03, C + r + S * 0.015, C + r + S * 0.03], fill=(0, 0, 0, 110))
    knob.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(S * 0.012)))
    knob.alpha_composite(shaded_disc(r, (236, 239, 241), (176, 182, 189)))
    ImageDraw.Draw(knob).ellipse([C - r, C - r, C + r, C + r], outline=(128, 136, 145, 255), width=round(S * 0.012))

    # The grip: its shadow on the skirt, its body, a lit left face.
    hw, tip, tail, ch = S * 0.2, S * 0.47, S * 0.4, S * 0.09
    g_shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(g_shadow).polygon([(x + S * 0.03, y + S * 0.035) for x, y in grip_polygon(hw, tip, tail, ch)], fill=(60, 66, 74, 120))
    knob.alpha_composite(g_shadow.filter(ImageFilter.GaussianBlur(S * 0.015)))
    grip = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grip)
    gd.polygon(grip_polygon(hw, tip, tail, ch), fill=(222, 226, 230, 255))
    # The left, lit bevel and the right, shaded one.
    gd.polygon([(C, C - tip), (C - hw, C - tip + hw * 1.1), (C - hw, C + tail - ch), (C - hw * 0.72, C + tail - ch * 0.8), (C - hw * 0.72, C - tip + hw * 1.25)], fill=(246, 247, 248, 255))
    gd.polygon([(C, C - tip), (C + hw, C - tip + hw * 1.1), (C + hw, C + tail - ch), (C + hw * 0.72, C + tail - ch * 0.8), (C + hw * 0.72, C - tip + hw * 1.25)], fill=(196, 202, 208, 255))
    gd.line(grip_polygon(hw, tip, tail, ch) + [grip_polygon(hw, tip, tail, ch)[0]], fill=(150, 158, 167, 255), width=round(S * 0.008))
    knob.alpha_composite(grip)

    # The index groove: centre to near the tip.
    d = ImageDraw.Draw(knob)
    w = S * 0.022
    d.rectangle([C - w - S * 0.006, C - tip + S * 0.07, C + w + S * 0.006, C], fill=(150, 158, 168, 255))
    d.rectangle([C - w, C - tip + S * 0.075, C + w, C - S * 0.005], fill=(250, 251, 252, 255))

    knob.resize((OUT, OUT), Image.LANCZOS).save(out)
    print(out, OUT, "px")


if __name__ == "__main__":
    main()
