# Cuts the app icon into the layers the animated splash moves
# (components/splash; decided 8 Dec 2026, the user: "when the user opens the
# app and sees the splash image, this one gets alive and the components that
# form the icon start"; "Assemble + roll-out", "Cut from your picture", with a
# colourful halo on the backdrop).
#
# The icon is the user's picture (scripts/icon/build.py): an attitude sphere
# under a glass slab. It is cut into:
# - the sphere: the sky and the ground as smooth fields through the
#   picture's middle (clear of the pieces and of the slab's rim), the sky
#   meeting the ground under the middle of the horizon bar, carried on past
#   the icon's edges so the sphere can bank and pitch behind the rounded
#   square, with the pitch scale's marks (the lines and the 10s and 20s) as
#   the picture has them under the glass, so they roll and pitch with it
#   (a JPEG: it is opaque);
# - the horizon bar and its shadow on the ground under it: the bar's rows
#   across the picture's middle, each carried on along its own length under
#   the pieces and past the edges, and the shadow as the sphere's ground
#   darkened row by row as it is between the pieces;
# - the glass: the slab's light and shade (its rim, its sheen, the
#   vignette) as white and black of some opacity, which turns the sphere
#   and the bar at rest into the picture, and stays put while they move;
# - the aircraft symbol (the two wings and the centre square), the track
#   index and the bird: what differs from the picture painted out under
#   each, with its shadow; its glass, gold and black solid, its shadow the
#   least shade that gives the picture over what lies behind it
#   (I = a F + (1 - a) B), so that it darkens whatever it moves over rather
#   than carrying a patch of the ground. Where two boxes meet, what is
#   solid goes to the piece it is joined to and the rest to the nearer one.
#   The sky, the bar's rows and the ground are painted out each on its own
#   (the bar's rows along their length), so that none runs into the others
#   round a piece, and with the planes their gradients make, so that a
#   piece's shadow is told from the ground's own shading.
# At rest the layers come back to the picture closely but not exactly (the
# glass is soft, light and shade only): the splash starts on the picture
# itself and fades it into them as they start to move.
# Then the light the animation adds: each piece's glow in its own colour,
# the halo round the icon on the dark backdrop, and the glint that sweeps
# across the glass.
#
# Writes assets/images/splash/*.png and sphere.jpg, and
# components/splash/layers.data.ts (where each layer sits, in the icon's
# 1024 units).
#
# Usage: python3 -I scripts/icon/splash.py <dir with pillow and numpy, or "">
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "assets/images/splash")
DATA = os.path.join(ROOT, "components/splash/layers.data.ts")
N = 1024

# Boxes round each piece and its shadow (left, top, right, bottom), in the
# icon's 1024 pixels, measured on assets/images/icon.png; where two meet
# (the centre square's and the right wing's with the bird's, the track
# index's with the right wing's), a solid pixel is the piece's it is joined
# to, and any other the piece's whose solid part is nearer.
PIECES = {
    "wingL": (24, 472, 350, 700),
    "wingR": (730, 472, 1010, 700),
    "square": (452, 454, 612, 632),
    "track": (676, 234, 800, 488),
    "bird": (528, 546, 930, 830),
}
# A piece fades out over this many pixels inside its box's edges (but the
# icon's own edges).
FEATHER = 12
# The horizon bar's rows, with its shadow on the ground under it (from
# BAR_SHADOW): opaque but for BAR_FEATHER at each end, into the sky above
# and the ground below; the sky meets the ground at HORIZON. Its light is
# the white glass's (lighter than BAR_LIGHT), not the shadow's.
BAR = (486, 590)
BAR_SHADOW = 537
BAR_FEATHER = 4
HORIZON = 513
BAR_LIGHT = 190
# The pitch scale: boxes round its marks (left, top, right, bottom; the
# sky's, then the ground's, row by row clear of the bird), where they are
# found as what is lighter than the picture round it by more than
# LADDER_STEP levels.
LADDER = (
    (330, 130, 681, 462),
    (330, 592, 582, 632),
    (330, 632, 550, 661),
    (330, 661, 538, 716),
    (330, 716, 550, 762),
    (330, 762, 582, 842),
    (330, 842, 700, 912),
)
LADDER_STEP = 5
# A piece is what differs from the picture painted out under it by CUT
# (from nothing to all of it, 0-255 levels), joined to its solid part (by
# more than CORE's middle: its glass, its gold rims on the ground, the
# thick of its shadow); the sphere and the bar are drawn through the picture RIM pixels
# inside its rounded square (iOS's corner, ICON_CORNER pixels), the slab's
# rim being the glass's.
CUT = (4, 32)
CORE = (24, 48)
# A piece's shadow: where the picture is darker than the layers at rest in
# every channel (but by SHADE[0] levels), from SHADE[1] of their light up
# (SHADE[2] wholly; darker is the wings' black).
SHADE = (4, 0.25, 0.45)
RIM = 56
ICON_CORNER = 229
# The sphere banks about the aircraft symbol (the centre square's middle).
PIVOT = (512, 514)
# The most the animation banks the sphere (degrees, either way) and moves
# it up and down (icon units): the sphere and the bar cover the rounded
# square whatever it does within these (components/splash/timeline.ts).
MAX_BANK = 18
MAX_PITCH = 0.08
# The halo: its width in icons, the splash's backdrop (app.json, HOME's
# backdrop), and its lights (x, y and radius in icon units, the colour, the
# strength): the sky's blue above, the ground's terracotta below, the
# wings' gold at their sides, the bird's green, the sky's azure at the top
# right, and the lagoon's aqua and pink (the dashboard's palette) in the far
# corners; softer and wider since 8 Dec 2026 (the user: "make the halo a bit
# softer").
HALO_SPAN = 2.3
BACKDROP = (4, 18, 26)
HALO = [
    (0.50, 0.10, 0.68, (56, 176, 255), 0.60),
    (0.50, 0.92, 0.66, (255, 116, 52), 0.56),
    (0.00, 0.48, 0.35, (255, 196, 40), 0.50),
    (1.00, 0.48, 0.35, (255, 196, 40), 0.50),
    (0.80, 0.74, 0.35, (70, 255, 110), 0.36),
    (0.74, 0.22, 0.30, (110, 236, 255), 0.36),
    (0.06, 0.06, 0.40, (61, 218, 208), 0.30),
    (0.10, 0.96, 0.40, (255, 112, 184), 0.30),
]
# The glows' blur (icon pixels) and colours.
GLOW_R = 16
GLOW = {
    "wingL": (255, 196, 56),
    "wingR": (255, 196, 56),
    "square": (255, 204, 64),
    "track": (200, 238, 255),
    "bird": (84, 255, 112),
    "bar": (235, 250, 255),
}


def blur(a, r, axes=(0, 1), passes=3):
    """Sums over a Gaussian-like window (three box passes of 2r + 1) along
    the given axes of a float array whose first two axes are y and x."""
    import numpy as np

    for axis in axes:
        for _ in range(passes):
            pad = [(0, 0)] * a.ndim
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(a, pad), axis=axis)
            n = c.shape[axis]
            a = np.take(c, np.arange(2 * r + 1, n), axis=axis) - np.take(c, np.arange(0, n - 2 * r - 1), axis=axis)
    return a


def fill(a, keep, radii=(256, 128, 64, 32, 16, 8), axes=(0, 1), plane=True):
    """The array with the pixels outside `keep` (0 to 1) painted from the
    kept ones round them: over windows from the largest to the smallest,
    each one taking over where it has enough kept pixels, the plane (along
    `axes`) that fits the kept pixels in the window best, so that the sky's
    and the ground's gradients carry on through a hole (or, not `plane`,
    their mean)."""
    import numpy as np

    h, w = keep.shape
    # The coordinates along each axis, in icon widths from the middle.
    us = [
        ((np.arange(h)[:, None] - h / 2) * np.ones((1, w))) / N if ax == 0 else ((np.arange(w)[None, :] - w / 2) * np.ones((h, 1))) / N
        for ax in axes
    ]
    k = keep[..., None]
    out = None
    for r in radii:
        def mean(x):
            return blur(x, r, axes)

        n = np.maximum(mean(k)[..., 0], 1e-9)
        mu = [mean(k * u[..., None])[..., 0] / n for u in us] if plane else []
        mv = mean(a * k) / n[..., None]
        # The kept pixels' spread about their middle and how the values go
        # with it; a little more spread (ridge) where they lie in a line.
        ridge = 0.01 * (r / N) ** 2
        cov = [[mean(k * (us[i] * us[j])[..., None])[..., 0] / n - mu[i] * mu[j] for j in range(len(mu))] for i in range(len(mu))]
        cv = [mean(a * k * u[..., None]) / n[..., None] - mu[i][..., None] * mv for i, u in enumerate(us[: len(mu)])]
        if not plane:
            slope = []
        elif len(us) == 1:
            slope = [cv[0] / (cov[0][0] + ridge)[..., None]]
        else:
            p, q, t = cov[0][0] + ridge, cov[0][1], cov[1][1] + ridge
            det = (p * t - q * q)[..., None]
            slope = [(t[..., None] * cv[0] - q[..., None] * cv[1]) / det, (p[..., None] * cv[1] - q[..., None] * cv[0]) / det]
        f = mv + sum((g * (u - m)[..., None] for g, u, m in zip(slope, us, mu)), np.zeros_like(mv))
        share = n / np.maximum(mean(np.ones_like(k))[..., 0], 1e-9)
        if out is None:
            out = f
        else:
            t_ = np.clip(share * 4, 0, 1)[..., None]
            out = t_ * f + (1 - t_) * out
    return a * k + out * (1 - k)


def smoothstep(e0, e1, x):
    import numpy as np

    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def world_rect():
    """The part of the sphere's plane the icon's square can show while the
    sphere banks up to MAX_BANK about PIVOT and moves up to MAX_PITCH: the
    sphere and the bar are painted over all of it (left, top, right,
    bottom, in icon pixels, whole numbers)."""
    import math

    px, py = PIVOT
    xs, ys = [], []
    for deg in range(-MAX_BANK, MAX_BANK + 1):
        th = math.radians(deg)
        for dy in (-MAX_PITCH * N, MAX_PITCH * N):
            for cx, cy in ((0, 0), (N, 0), (0, N), (N, N)):
                # The corner in the sphere's frame: undo the move, then the bank.
                x, y = cx - px, cy - py - dy
                xs.append(px + x * math.cos(th) + y * math.sin(th))
                ys.append(py - x * math.sin(th) + y * math.cos(th))
    m = 8
    return (math.floor(min(xs)) - m, math.floor(min(ys)) - m, math.ceil(max(xs)) + m, math.ceil(max(ys)) + m)


def feather(x0, y0, x1, y1):
    """1 inside a piece's box, down to 0 over FEATHER pixels at its edges
    (not at the icon's own edges)."""
    import numpy as np

    h, w = y1 - y0, x1 - x0
    y = np.arange(h)[:, None]
    x = np.arange(w)[None, :]
    out = smoothstep(0, FEATHER, y) * smoothstep(0, FEATHER, h - 1 - y)
    if x0 > 0:
        out = out * smoothstep(0, FEATHER, x)
    if x1 < N:
        out = out * smoothstep(0, FEATHER, w - 1 - x)
    return out


def boxes_mask(shape, offset=(0, 0)):
    import numpy as np

    m = np.zeros(shape, dtype=bool)
    ox, oy = offset
    for x0, y0, x1, y1 in PIECES.values():
        m[y0 + oy : y1 + oy, x0 + ox : x1 + ox] = True
    return m


def inside(inset, radius):
    """1 inside the icon's rounded square brought in by `inset` pixels, its
    corners rounded by `radius`, else 0."""
    import numpy as np

    c = np.arange(N) + 0.5
    lo, hi = inset + radius, N - inset - radius
    d = np.maximum(np.maximum(lo - c, c - hi), 0)
    return (d[None, :] ** 2 + d[:, None] ** 2 <= radius**2).astype(np.float64)


def smooth(a, keep, radii=(256, 128, 64, 32)):
    """The weighted mean of the kept pixels (0 to 1) round every pixel,
    from the largest window to the smallest, each taking over where it has
    enough of them: a smooth field through the kept pixels, carried on past
    them."""
    import numpy as np

    k = keep[..., None]
    ones = np.ones_like(k)
    out = None
    for r in radii:
        w = blur(k, r)
        f = blur(a * k, r) / np.maximum(w, 1e-9)
        share = w / np.maximum(blur(ones, r), 1e-9)
        out = f if out is None else np.clip(share * 4, 0, 1) * f + (1 - np.clip(share * 4, 0, 1)) * out
    return out


def dilate(m, r):
    """A soft mask grown by about r pixels."""
    import numpy as np

    h = max(r // 2, 1)
    k = blur(m[..., None].astype(np.float64), h, passes=2)[..., 0] / (2 * h + 1) ** 4
    return smoothstep(0.02, 0.2, k)


def grow(m):
    """A boolean mask grown by one pixel (its eight neighbours)."""
    out = m.copy()
    out[1:] |= m[:-1]
    out[:-1] |= m[1:]
    wide = out.copy()
    wide[:, 1:] |= out[:, :-1]
    wide[:, :-1] |= out[:, 1:]
    return wide


def joined(solid, rects):
    """Each piece's solid part: what is solid in its box and joined to the
    thick of it in the part of its box no other box shares, grown from
    there a pixel at a time (the nearer piece first where two boxes meet),
    so that a piece keeps what is joined to it in another's box (the right
    wing's foot in the bird's) and not specks apart from it."""
    import numpy as np

    n = len(solid)
    boxes = []
    for x0, y0, x1, y1 in rects:
        m = np.zeros(solid[0].shape, dtype=bool)
        m[y0:y1, x0:x1] = True
        boxes.append(m)
    own, taken = [], np.zeros(solid[0].shape, dtype=bool)
    for i in range(n):
        alone = solid[i] & ~np.logical_or.reduce([boxes[j] for j in range(n) if j != i])
        thick = blur(alone[..., None].astype(np.float64), 8)[..., 0]
        y, x = np.unravel_index(thick.argmax(), thick.shape)
        seed = np.zeros_like(alone)
        seed[max(y - 4, 0) : y + 5, max(x - 4, 0) : x + 5] = True
        own.append(seed & alone)
        taken |= own[-1]
    while True:
        grown = False
        for i, (x0, y0, x1, y1) in enumerate(rects):
            box = (slice(y0, y1), slice(x0, x1))
            g = grow(own[i][box]) & solid[i][box] & ~taken[box]
            if g.any():
                own[i][box] |= g
                taken[box] |= g
                grown = True
        if not grown:
            return own


def nearest(cores, radii=(1, 2, 4, 8, 16, 32, 64)):
    """Which of the cores each pixel is nearest to (its index): the
    smallest window round it that holds any of them decides, by which holds
    the most there."""
    import numpy as np

    owner = np.full(cores[0].shape, -1)
    for r in radii:
        w = np.stack([blur(c[..., None].astype(np.float64), r)[..., 0] for c in cores])
        hit = (owner < 0) & (w.max(axis=0) > 0.5)
        owner[hit] = w.argmax(axis=0)[hit]
    owner[owner < 0] = w.argmax(axis=0)[owner < 0]
    return owner


def need(img, bg):
    """The least alpha a layer over `bg` needs to make `img` (per pixel)."""
    import numpy as np

    up = (img - bg) / np.maximum(255 - bg, 1e-6)
    down = (bg - img) / np.maximum(bg, 1e-6)
    return np.clip(np.where(img > bg, up, down).max(axis=2), 0, 1)


def colour(img, bg, a):
    """The layer's colour for alpha a over bg to make img."""
    import numpy as np

    a3 = a[..., None]
    return np.clip(np.where(a3 > 1e-4, (img - (1 - a3) * bg) / np.maximum(a3, 1e-4), img), 0, 255)


def banded_fill(a, keep):
    """fill(), with the sky, the horizon bar's rows and the ground each on
    its own (the bar's rows along their length only), so that none of them
    is painted into the others."""
    import numpy as np

    b0, b1 = BAR
    out = np.empty_like(a)
    out[:b0] = fill(a[:b0], keep[:b0])
    out[b0:b1] = fill(a[b0:b1], keep[b0:b1], radii=(512, 256, 128, 64, 32, 16), axes=(1,))
    out[b1:] = fill(a[b1:], keep[b1:])
    return out


def ladder_marks(icon):
    """Where the pitch scale's marks are (0 to 1): in LADDER's boxes, what
    is lighter than the picture round it (a window of 17 pixels) by more
    than LADDER_STEP levels, grown by a few pixels to take in the marks'
    soft edges and shadows."""
    import numpy as np

    lum = icon @ np.array([0.2126, 0.7152, 0.0722])
    r = 8
    local = blur(lum[..., None], r)[..., 0] / (2 * r + 1) ** 6
    zone = np.zeros(lum.shape, dtype=bool)
    for x0, y0, x1, y1 in LADDER:
        zone[y0:y1, x0:x1] = True
    return dilate((lum - local > LADDER_STEP) & zone, 8) * zone


def layers():
    import numpy as np
    from PIL import Image

    sys.dont_write_bytecode = True
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import build

    icon = np.asarray(build.scaled(build.picture(), N), dtype=np.float64)
    wx0, wy0, wx1, wy1 = world_rect()
    W, H = wx1 - wx0, wy1 - wy0
    ox, oy = -wx0, -wy0

    # 0. The pitch scale's marks: the sphere's, not the pieces' or the
    # glass's.
    ladder = ladder_marks(icon)

    # 1. The pieces' footprints: what differs from the picture painted out
    # under the pieces' boxes.
    boxes = boxes_mask((N, N))
    rough = banded_fill(icon, (~boxes).astype(np.float64) * (ladder < 0.02))
    diff = np.abs(icon - rough).max(axis=2) * (1 - ladder)
    in_box = []
    for x0, y0, x1, y1 in PIECES.values():
        m = np.zeros((N, N), dtype=bool)
        m[y0:y1, x0:x1] = True
        in_box.append(m)
    solid = [(smoothstep(CORE[0], CORE[1], diff) > 0.5) & m for m in in_box]
    # Where two boxes meet, a solid pixel is the piece's it is joined to,
    # and any other the piece's whose solid part is nearer.
    parts = joined(solid, list(PIECES.values()))
    owner = nearest(parts)
    foot, regions = {}, {}
    for i, (name, (x0, y0, x1, y1)) in enumerate(PIECES.items()):
        mine = owner == i
        f = np.zeros((N, N))
        f[y0:y1, x0:x1] = smoothstep(CUT[0], CUT[1], diff[y0:y1, x0:x1]) * feather(x0, y0, x1, y1)
        # Specks of sky left in a box are not the piece: only what is joined
        # to its solid part counts (the footprint grown from it).
        f *= dilate(parts[i], 64) * mine
        box = np.zeros((N, N))
        box[y0:y1, x0:x1] = 1
        foot[name] = f
        regions[name] = np.maximum(dilate(f > 0.02, 4), f) * box * mine * (ladder < 0.02)
    region = np.max(np.stack(list(regions.values())), axis=0)
    # 2. Behind the pieces: the picture with only their footprints painted out.
    behind = banded_fill(icon, 1 - region)

    # 3. The sphere and the bar: smooth fields through the picture's middle
    # (its edges have the glass slab's rim), carried on past the icon.
    plane = np.zeros((H, W, 3))
    plane[oy : oy + N, ox : ox + N] = behind
    middle = np.zeros((H, W))
    middle[oy : oy + N, ox : ox + N] = inside(RIM, ICON_CORNER - RIM)
    # Nor under the pieces' boxes (their shadows' faint ends would turn
    # with the sphere) or on the pitch scale's marks.
    middle[oy : oy + N, ox : ox + N] *= (1 - np.maximum(dilate(boxes, 8), boxes)) * (1 - dilate(ladder > 0.02, 6))
    rows = np.arange(H)[:, None] - oy
    sky = smooth(plane, middle * (rows < BAR[0]))
    ground = smooth(plane, middle * (rows >= BAR[1]))
    sphere = np.where((rows < HORIZON)[..., None], sky, ground)

    # The bar's glass: its rows carried on along their length from round the
    # pieces. Its shadow under it: the ground as the sphere has it, darkened
    # row by row as it is between the pieces (the same all along the bar).
    b0, b1 = BAR
    band = plane[oy + b0 : oy + b1]
    bar = fill(band, middle[oy + b0 : oy + b1], radii=(512, 256, 128, 64, 32, 16), axes=(1,), plane=False)
    s0 = BAR_SHADOW - b0
    base = sphere[oy + BAR_SHADOW : oy + b1]
    free = middle[oy + BAR_SHADOW : oy + b1] > 0.99
    ratio = np.stack([np.median(band[s0 + i][free[i]] / np.maximum(base[i][free[i]], 1), axis=0) for i in range(b1 - BAR_SHADOW)])
    bar[s0:] = np.clip(base * ratio[:, None, :], 0, 255)
    y = np.arange(b0, b1)
    bar_a = np.minimum(smoothstep(b0, b0 + BAR_FEATHER, y), 1 - smoothstep(b1 - BAR_FEATHER, b1, y))
    bar_a = np.repeat(bar_a[:, None], W, axis=1)

    def at_rest(sphere):
        """The sphere with the bar over it, on the icon."""
        out = sphere.copy()
        out[oy + b0 : oy + b1] = bar * bar_a[..., None] + sphere[oy + b0 : oy + b1] * (1 - bar_a[..., None])
        return out[oy : oy + N, ox : ox + N]

    rest = at_rest(sphere)

    # 4. The glass: the light and shade that turn the sphere and the bar at
    # rest into the picture (the slab's rim, its sheen, the vignette), as
    # white and black of some opacity, fixed while the sphere moves under
    # it; at half size, as it is soft. Only the slab's: under the pieces
    # (and a little round them), the bar and the pitch scale's marks it is
    # drawn through from round them, or the glass would keep a ghost of each
    # where it was; the pieces' shadows' faint ends (under CUT) stay in it.
    lum = np.array([0.2126, 0.7152, 0.0722])
    lb, lr = behind @ lum, rest @ lum
    # The opacity is reckoned on the sphere alone: on the bright bar the
    # same light would want far more white.
    ls = sphere[oy : oy + N, ox : ox + N] @ lum
    hole = (region > 0.02).astype(np.float64)
    hole[BAR[0] - BAR_FEATHER : BAR[1] + BAR_FEATHER] = 1
    # (The marks' own soft edges are wide enough.)
    hole = np.maximum(np.maximum(dilate(hole > 0.5, 16), hole), ladder > 0.02)
    d = fill((lb - lr)[..., None], 1 - hole)[..., 0]
    glass_a = np.where(d > 0, d / np.maximum(255 - ls, 1e-6), -d / np.maximum(ls, 1e-6))
    glass_a = np.clip(glass_a, 0, 1)
    glass = np.where((d > 0)[..., None], 255.0, 0.0) * np.ones(3)
    half = rgba(glass, glass_a).resize((N // 2, N // 2), Image.LANCZOS)
    # Back at full size, as the app stretches it.
    up = np.asarray(half.resize((N, N), Image.BILINEAR), dtype=np.float64)
    glass, glass_a = up[..., :3], up[..., 3] / 255

    # 5. The pitch scale's marks on the sphere: the picture as it is under
    # the glass where they are.
    a3 = glass_a[..., None]
    under_glass = np.clip((behind - glass * a3) / np.maximum(1 - a3, 1e-3), 0, 255)
    inner = sphere[oy : oy + N, ox : ox + N]
    sphere[oy : oy + N, ox : ox + N] = inner + ladder[..., None] * (under_glass - inner)
    rest = at_rest(sphere)

    os.makedirs(OUT, exist_ok=True)
    Image.fromarray(np.clip(np.rint(sphere), 0, 255).astype(np.uint8), "RGB").save(
        os.path.join(OUT, "sphere.jpg"), quality=92, subsampling=0, optimize=True
    )
    rgba(bar, bar_a).save(os.path.join(OUT, "bar.png"), optimize=True)
    half.save(os.path.join(OUT, "glass.png"), optimize=True)
    rects = {
        "sphere": (wx0, wy0, wx1, wy1),
        "bar": (wx0, b0, wx1, b1),
        "glass": (0, 0, N, N),
    }
    cores = {"bar": ((bar_a[:, ox : ox + N] > 0.99) & (bar[:, ox : ox + N] @ lum > BAR_LIGHT)).astype(np.float64)}
    core_rects = {"bar": (0, b0, N, b1)}

    # 6. The pieces, over what is behind them: the sphere, the bar and the
    # glass at rest.
    composite = glass * a3 + rest * (1 - a3)
    under = composite.copy()
    for name, (x0, y0, x1, y1) in PIECES.items():
        img = icon[y0:y1, x0:x1]
        bg = under[y0:y1, x0:x1]
        r = regions[name][y0:y1, x0:x1]
        # Its shadow (the picture darker than the layers at rest in every
        # channel, but not as dark as the black) as little of a shade as
        # gives the picture, not a patch of the ground it fell on (which
        # would show over the sky as the sphere banks); its glass, gold and
        # black as its footprint has them, solid, and not what the layers at
        # rest miss round it (a channel near its end), which would go with it
        # as a smudge.
        f = foot[name][y0:y1, x0:x1]
        lum_img, lum_bg = img @ lum, np.maximum(bg @ lum, 1)
        shade = np.all(img <= bg + SHADE[0], axis=2) * smoothstep(SHADE[1], SHADE[2], lum_img / lum_bg)
        a = (f * (1 - shade) + need(img, bg) * shade) * (r > 0.01) * feather(x0, y0, x1, y1)
        f = colour(img, bg, a)
        composite[y0:y1, x0:x1] = f * a[..., None] + composite[y0:y1, x0:x1] * (1 - a[..., None])
        # The glow follows the piece's own glass, not its shadow or the
        # background in it: the gold's, the green's, the track index's white.
        rgba(f, a).save(os.path.join(OUT, f"{name}.png"), optimize=True)
        rects[name] = (x0, y0, x1, y1)
        cores[name] = smoothstep(0.3, 0.6, a) * lit(name, img)
        core_rects[name] = (x0, y0, x1, y1)

    err = np.abs(composite - icon)
    psnr = 10 * np.log10(255**2 / max(np.mean(err**2), 1e-12))
    print(f"the layers at rest against the icon: PSNR {psnr:.1f} dB, worst {err.max():.0f}")

    glows = {name: glow(name, c, core_rects[name]) for name, c in cores.items()}
    halo_rect = halo()
    glint()
    write_data(rects, glows, halo_rect, (wx0, wy0, wx1, wy1))
    preview(composite, sphere[oy : oy + N, ox : ox + N], ladder)


def lit(name, img):
    """How much each pixel of a piece's box is its own glass (0 to 1), by
    its colour in the picture."""
    import numpy as np

    if name == "track":
        return smoothstep(95, 150, img[..., 0])  # its rims are whiter than the sky round it (red 0-40)
    own = {"bird": (70, 190, 30)}.get(name, (250, 192, 64))
    dist = np.sqrt(((img - np.array(own, dtype=np.float64)) ** 2).sum(axis=2))
    return 1 - smoothstep(55, 115, dist)


def rgba(rgb, a):
    import numpy as np
    from PIL import Image

    out = np.dstack([np.clip(np.rint(rgb), 0, 255), np.clip(np.rint(a * 255), 0, 255)]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def dithered(x):
    """0..255 floats to bytes with a little noise, so soft gradients on the
    dark backdrop do not band."""
    import numpy as np

    rng = np.random.default_rng(8122026)
    return np.clip(np.rint(x + rng.uniform(-0.5, 0.5, x.shape)), 0, 255).astype(np.uint8)


def glow(name, core, rect):
    """A piece's light: its solid part blurred, in its colour, at half
    size, with room round it for the blur. Returns its rect."""
    import numpy as np
    from PIL import Image

    pad = GLOW_R * 3
    x0, y0, x1, y1 = rect
    big = np.pad(core, pad)
    # At half size: blur there.
    h, w = big.shape
    small = np.asarray(Image.fromarray((big * 255).astype(np.uint8)).resize((w // 2, h // 2), Image.LANCZOS), dtype=np.float64) / 255
    r = max(GLOW_R // 2 // 2, 1)
    s = blur(small[..., None], r)[..., 0]
    s = s / max(blur(np.ones((r * 6 + 1, r * 6 + 1, 1)), r)[r * 3, r * 3, 0], 1e-9)
    a = np.clip(s / max(s.max(), 1e-6) * 1.15, 0, 1)  # as bright for a thin piece as a thick one
    col = np.array(GLOW[name], dtype=np.float64)
    rgb = np.broadcast_to(col, a.shape + (3,))
    out = np.dstack([rgb, a * 255])
    Image.fromarray(dithered(out), "RGBA").save(os.path.join(OUT, f"glow-{name}.png"), optimize=True)
    return (x0 - pad, y0 - pad, x0 - pad + (w // 2) * 2, y0 - pad + (h // 2) * 2)


def halo():
    """The light round the icon on the dark backdrop: soft blobs in the
    icon's colours, each lighting the backdrop as a screen does (so they
    stay bright where they meet rather than mixing to grey), kept as the
    least opacity of colour that gives that over the backdrop, nothing at
    the image's edges. Returns its rect."""
    import numpy as np
    from PIL import Image

    S = 512
    u = (np.arange(S) + 0.5) / S * HALO_SPAN - (HALO_SPAN - 1) / 2  # icon units, 0..1 over the icon
    X, Y = np.meshgrid(u, u)
    lit = np.zeros((S, S, 3))  # 0..1 of the light each channel takes
    for bx, by, r, col, k in HALO:
        d2 = ((X - bx) ** 2 + (Y - by) ** 2) / (r * r)
        w = k * np.exp(-2.0 * d2)
        lit = 1 - (1 - lit) * (1 - w[..., None] * np.array(col, dtype=np.float64) / 255)
    # Nothing at the image's edges.
    edge = np.minimum.reduce([X - u[0], u[-1] - X, Y - u[0], u[-1] - Y]) / (HALO_SPAN * 0.1)
    lit *= smoothstep(0, 1, edge)[..., None]
    bg = np.array(BACKDROP, dtype=np.float64)
    target = 255 - (255 - bg) * (1 - lit)
    a = need(target, np.broadcast_to(bg, target.shape))
    rgb = colour(target, np.broadcast_to(bg, target.shape), a)
    Image.fromarray(dithered(np.dstack([rgb, a * 255])), "RGBA").save(os.path.join(OUT, "halo.png"), optimize=True)
    lo = -(HALO_SPAN - 1) / 2 * N
    return (round(lo), round(lo), round(lo + HALO_SPAN * N), round(lo + HALO_SPAN * N))


def glint():
    """The light that sweeps across the glass: a soft white band with a
    brighter core, across its width (stretched along its length)."""
    import numpy as np
    from PIL import Image

    w = 256
    x = (np.arange(w) + 0.5) / w * 2 - 1
    a = 0.55 * np.exp(-((x / 0.42) ** 2) * 2.5) + 0.45 * np.exp(-((x / 0.08) ** 2) * 2.5)
    out = np.zeros((8, w, 4))
    out[..., :3] = 255
    out[..., 3] = a[None, :] * 255
    Image.fromarray(dithered(out), "RGBA").save(os.path.join(OUT, "glint.png"), optimize=True)


def write_data(rects, glows, halo_rect, world):
    lines = [
        "// Made by scripts/icon/splash.py: where each of the splash's layers",
        "// sits, in the icon's 1024 units (left, top, right, bottom). Do not",
        "// edit: run the script.",
        "",
        f"export const ICON_UNITS = {N};",
        f"export const PIVOT = {{ x: {PIVOT[0]}, y: {PIVOT[1]} }};",
        f"export const MAX_BANK_DEG = {MAX_BANK};",
        f"export const MAX_PITCH = {MAX_PITCH};",
        f"export const WORLD = {list(world)} as const;",
        "",
        "export const RECTS = {",
    ]
    for name, r in rects.items():
        lines.append(f"  {name}: {list(r)},")
    lines.append("} as const;")
    lines.append("")
    lines.append("export const GLOW_RECTS = {")
    for name, r in glows.items():
        lines.append(f"  {name}: {list(r)},")
    lines.append("} as const;")
    lines.append("")
    lines.append(f"export const HALO_RECT = {list(halo_rect)} as const;")
    os.makedirs(os.path.dirname(DATA), exist_ok=True)
    with open(DATA, "w") as fh:
        fh.write("\n".join(lines) + "\n")


def preview(composite, sphere, ladder):
    """The layers put back together, the sphere on the icon and the pitch
    scale's marks found (checks, written to the directory SPLASH_PREVIEW
    names, if it does)."""
    import numpy as np
    from PIL import Image

    path = os.environ.get("SPLASH_PREVIEW")
    if not path:
        return
    for name, img in (("composite", composite), ("sphere", sphere), ("ladder", ladder[..., None] * np.ones(3) * 255)):
        Image.fromarray(np.clip(np.rint(img), 0, 255).astype(np.uint8), "RGB").save(os.path.join(path, f"{name}.png"))


if __name__ == "__main__":
    if sys.argv[1:] and sys.argv[1]:
        sys.path.insert(0, sys.argv[1])
    layers()
    print("wrote the splash's layers from scripts/icon/source.jpg")
