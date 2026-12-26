"""The terminal, its pier, jet bridges, roof plant and the apron's light masts,
as polygons in the runway's own frame: x across (right of the approach
positive), y along from the threshold, z up, metres. No Blender here:
bake.py bakes it and writes what Unity reads. The layout (where the walls,
the stands and the doors are) is Airport.cs's: change both together."""
import math

import numpy as np

FRONT, BACK = -522.0, -584.0
Y0, Y1 = 1080.0, 1920.0
PIER_Y, PIER_HALF, PIER_END = 1500.0, 12.0, -340.0
NOSE_X = -497.0
FRONT_STANDS = [(1140, 1), (1200, 1), (1272, 1.45), (1350, 1), (1410, 1),
                (1590, 1), (1650, 1), (1728, 1.45), (1800, 1), (1860, 1)]
PIER_STANDS = [-455.0, -395.0]
REMOTE_STANDS = [(2090, 1), (2165, 1.45), (2245, 1)]
REMOTE_NOSE_X = -470.0
APRON_EAST = -212.5
MASTS = [(-512, y) for y in (1170, 1380, 1620, 1830, 2055, 2205)] + [(APRON_EAST - 28, y) for y in (1100, 1500, 1900, 2210)]

# facade.py's rows in the glass texture: (v0, v1), and metres across a repeat.
BAY = 48.0
ROWS = {"hall": (0.0, 0.40), "pier": (0.42, 0.66), "ground": (0.68, 0.90)}

WHITE = (0.90, 0.90, 0.88)
WARM = (0.80, 0.78, 0.73)
GREY = (0.55, 0.56, 0.57)
DARK = (0.16, 0.17, 0.18)
STEEL = (0.70, 0.71, 0.72)
YELLOW = (0.92, 0.70, 0.12)
SIGN = (1.0, 0.80, 0.25)
LAMP = (1.0, 0.94, 0.82)


class Model:
    """Polygons by material. big ones get room of their own in the baked map
    (uv1); small ones their shade in the vertex colour."""

    def __init__(self):
        self.polys = []  # material, points, normals, uvs, colour, glow, big

    def poly(self, mat, pts, hint, uv, col, big=False, glow=0.0, normals=None):
        p = np.array(pts, float)
        n = np.cross(p[1] - p[0], p[2] - p[0])
        if np.linalg.norm(n) < 1e-9 and len(p) > 3:
            n = np.cross(p[2] - p[0], p[3] - p[0])
        n = n / (np.linalg.norm(n) or 1)
        uv = np.array(uv, float)
        ns = np.array(normals, float) if normals is not None else None
        if n @ np.array(hint, float) < 0:
            p, uv, n = p[::-1], uv[::-1], -n
            ns = ns[::-1] if ns is not None else None
        if ns is None:
            ns = np.repeat(n[None], len(p), 0)
        self.polys.append((mat, p, ns, uv, col, glow, big))

    def quad(self, mat, a, b, c, d, hint, col, tile=6.0, **k):
        """Its texture by the metre along a-b and a-d."""
        a, b, c, d = (np.array(q, float) for q in (a, b, c, d))
        e = (b - a) / (np.linalg.norm(b - a) or 1)
        f = d - a - ((d - a) @ e) * e
        f = f / (np.linalg.norm(f) or 1)
        o = np.array([a @ e, a @ f])
        self.poly(mat, [a, b, c, d], hint, [((q - a) @ e / tile + o[0] / tile, (q - a) @ f / tile + o[1] / tile) for q in (a, b, c, d)], col, **k)

    def box(self, c, s, col, mat="Wall", rot=None, skip="", tile=6.0, **k):
        c = np.array(c, float)
        h = np.array(s, float) / 2
        R = np.eye(3) if rot is None else rot
        P = lambda x, y, z: c + R @ (np.array([x, y, z]) * h)
        for key, n, q in (
            ("e", (1, 0, 0), [(1, -1, -1), (1, 1, -1), (1, 1, 1), (1, -1, 1)]),
            ("w", (-1, 0, 0), [(-1, 1, -1), (-1, -1, -1), (-1, -1, 1), (-1, 1, 1)]),
            ("n", (0, 1, 0), [(1, 1, -1), (-1, 1, -1), (-1, 1, 1), (1, 1, 1)]),
            ("s", (0, -1, 0), [(-1, -1, -1), (1, -1, -1), (1, -1, 1), (-1, -1, 1)]),
            ("t", (0, 0, 1), [(-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]),
            ("b", (0, 0, -1), [(-1, 1, -1), (1, 1, -1), (1, -1, -1), (-1, -1, -1)]),
        ):
            if key in skip:
                continue
            shade = 1.0 if k.get("big") else {"t": 1.0, "b": 0.45}.get(key, 0.85)
            self.quad(mat, *[P(*v) for v in q], R @ np.array(n, float), tuple(x * shade for x in col), tile, **k)

    def tube(self, a, b, r0, col, r1=None, n=8, caps=True, mat="Wall", glow=0.0):
        a, b = np.array(a, float), np.array(b, float)
        r1 = r0 if r1 is None else r1
        d = (b - a) / np.linalg.norm(b - a)
        u = np.cross(d, (0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0))
        u /= np.linalg.norm(u)
        w = np.cross(d, u)
        ring = [math.cos(t) * u + math.sin(t) * w for t in (2 * math.pi * i / n for i in range(n))]
        for i in range(n):
            p, q = ring[i], ring[(i + 1) % n]
            self.poly(mat, [a + p * r0, a + q * r0, b + q * r1, b + p * r1], p + q, [(0, 0), (0.1, 0), (0.1, 0.5), (0, 0.5)], col, glow=glow, normals=[p, q, q, p])
        if caps:
            for e, r, s in ((a, r0, -1), (b, r1, 1)):
                if r > 0.05:
                    self.poly(mat, [e + p * r for p in ring], d * s, [(0.05, 0.05)] * n, col, glow=glow)

    def sweep(self, mat, pts, y0, y1, col, up, tile=8.0, smooth=True, step=None, big=True, axis="y"):
        """A profile [(across, z)] drawn out from y0 to y1 (or along x), facing `up`."""
        pts = [np.array(p, float) for p in pts]
        S = lambda p, t: (p[0], t, p[1]) if axis == "y" else (t, p[0], p[1])
        ns = []
        for a, b in zip(pts, pts[1:]):
            e = b - a
            m = np.array([-e[1], e[0]]) / (np.linalg.norm(e) or 1)
            ns.append(m if m @ np.array(up, float) >= 0 else -m)
        vn = [ns[0]] + [(p + q) / np.linalg.norm(p + q) for p, q in zip(ns, ns[1:])] + [ns[-1]]
        cuts = np.arange(y0, y1, step or (y1 - y0) + 1).tolist() + [y1]
        l = 0.0
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            m = np.linalg.norm(b - a)
            n0, n1 = (vn[i], vn[i + 1]) if smooth else (ns[i], ns[i])
            for s, t in zip(cuts, cuts[1:]):
                self.poly(mat, [S(a, s), S(a, t), S(b, t), S(b, s)], S(ns[i], 0),
                          [(s / tile, l / tile), (t / tile, l / tile), (t / tile, (l + m) / tile), (s / tile, (l + m) / tile)],
                          col, big=big, normals=[S(n0, 0), S(n0, 0), S(n1, 0), S(n1, 0)])
            l += m

    def glass(self, row, a, b, up, shift=0.0, dim=1.0):
        """facade.py's row on the wall from a to b (its foot), up to `up` over a."""
        a, b, up = (np.array(q, float) for q in (a, b, up))
        v0, v1 = ROWS[row]
        L = np.linalg.norm(b - a)
        cuts = np.arange(0, L, BAY / 2).tolist() + [L]
        e = (b - a) / L
        hint = np.cross(e, up)
        out = hint / np.linalg.norm(hint)
        rnd = np.random.default_rng(int(abs(a.sum()) * 7) % 2**31)
        for s, t in zip(cuts, cuts[1:]):
            if t - s < 0.01:
                continue
            g = dim * rnd.choice([1.0, 0.92, 0.75, 0.5], p=[0.45, 0.25, 0.2, 0.1])
            self.poly("Glass", [a + e * s, a + e * t, a + e * t + up, a + e * s + up], out,
                      [(s / BAY + shift, v0), (t / BAY + shift, v0), (t / BAY + shift, v1), (s / BAY + shift, v1)], (g, g, g), big=True)


def turn(deg):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])


def look(d):
    """A frame whose y runs along d, its z up."""
    y = np.array(d, float) / np.linalg.norm(d)
    x = np.cross(y, (0, 0, 1.0))
    x /= np.linalg.norm(x)
    return np.stack([x, y, np.cross(x, y)], 1)


def curve(keys, n):
    """A smooth line through the key points (Catmull-Rom), n steps a span."""
    k = [np.array(p, float) for p in keys]
    k = [2 * k[0] - k[1]] + k + [2 * k[-1] - k[-2]]
    out = []
    for i in range(1, len(k) - 2):
        for t in np.arange(n) / n:
            a, b, c, d = k[i - 1:i + 3]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return [tuple(p) for p in out] + [tuple(k[-2])]


def halls(m):
    # The roofs: the two wings, and the middle hall 8 m higher.
    for y0, y1, lift, out, back in ((Y0 - 6, 1421, 0, 0, 0), (1579, Y1 + 6, 0, 0, 0), (1414, 1586, 8, 4, 3)):
        e, w = -513 + out, -590 - back
        top = curve([(e, 15.3 + lift), (-530, 18.9 + lift), (-553, 20.6 + lift), (-574, 18.6 + lift), (w, 16.0 + lift)], 4)
        m.sweep("Roof", top, y0, y1, (0.80, 0.81, 0.82), (0, 1), step=60)
        m.sweep("Wall", [(e, 14.1 + lift), (e, 15.3 + lift)], y0, y1, WHITE, (1, 0), big=False)
        m.sweep("Wall", [(w, 14.9 + lift), (w, 16.0 + lift)], y0, y1, WHITE, (-1, 0), big=False)
        # The soffits, their downlights.
        m.sweep("Wall", [(-519.5, 13.5 + lift), (e, 14.1 + lift)], y0, y1, (0.78, 0.74, 0.68), (0, -1), step=60)
        m.sweep("Wall", [(BACK, 14.3 + lift), (w, 14.9 + lift)], y0, y1, (0.78, 0.74, 0.68), (0, -1), step=60)
        for y in np.arange(y0 + 6, y1, 12):
            m.box((e - 3.2, y, 13.78 + lift), (1.6, 0.5, 0.12), LAMP, skip="t", glow=0.9)
        # The gables.
        for y, s in ((y0, -1), (y1, 1)):
            for a, b in zip(top, top[1:]):
                m.poly("Wall", [(a[0], y, 13.5 + lift), (b[0], y, 13.5 + lift), (b[0], y, b[1]), (a[0], y, a[1])], (0, s, 0),
                       [(a[0] / 6, 2.2), (b[0] / 6, 2.2), (b[0] / 6, b[1] / 6), (a[0] / 6, a[1] / 6)], WARM, big=True)
    # The airside glass, leaning out over the ramp, in the wings and the hall.
    for y0, y1, top in ((Y0, 1420, 13.5), (1580, Y1, 13.5)):
        m.glass("hall", (-521.4, y0, 4.9), (-521.4, y1, 4.9), (1.9, 0, top - 4.9))
        for y in np.arange(y0, y1 + 1, 12):
            m.box((-519.9, y, 9.3), (0.9, 0.3, 9.2), WHITE, rot=lean(12.5), skip="tb")
            m.tube((-520.6, y, 5.1), (-513.8, y, 14.1), 0.17, WHITE, n=5, caps=False)
    m.glass("hall", (-519.5, 1420, 4.9), (-519.5, 1580, 4.9), (0.6, 0, 8.4))
    m.glass("hall", (-518.9, 1420, 13.3), (-518.9, 1580, 13.3), (0.6, 0, 8.4), shift=0.3)
    for y in np.arange(1420, 1581, 10):
        if abs(y - PIER_Y) > 12:
            m.box((-518.2, y, 13.4), (0.9, 0.35, 17), WHITE, skip="tb")
    m.box((-518.9, 1500, 13.3), (1.2, 160, 0.7), WHITE)
    for y, s in ((1420, -1), (1580, 1)):  # the hall's shoulders over the wings
        m.quad("Wall", (-519, y, 13.4), (-584, y, 13.4), (-584, y, 22.5), (-519, y, 22.5), (0, s, 0), WARM, big=True)
    # The floor's edge, the ramp level set back under it on columns.
    m.sweep("Wall", [(-520.2, 4.1), (-520.2, 5.0)], Y0, Y1, WHITE, (1, 0), big=False)
    m.sweep("Wall", [(-520.2, 5.0), (-521.6, 5.0)], Y0, Y1, GREY, (0, 1), big=False)
    m.sweep("Wall", [(-525.5, 4.1), (-520.2, 4.1)], Y0, Y1, GREY, (0, -1), step=60)
    m.glass("ground", (-525.5, Y0, 0), (-525.5, Y1, 0), (0, 0, 4.1))
    for y in np.arange(Y0, Y1 + 1, 12):
        m.box((-521.0, y, 2.05), (0.8, 0.8, 4.1), (0.74, 0.73, 0.70), skip="tb")
        m.box((-521.0, y, 0.55), (0.86, 0.86, 1.1), YELLOW, skip="b")
    # The ends and the landside.
    for y, s in ((Y0, -1), (Y1, 1)):
        m.quad("Wall", (-521.4, y, 0), (BACK, y, 0), (BACK, y, 13.6), (-519.5, y, 13.6), (0, s, 0), WARM, big=True)
        for x in (-532, -544, -556, -568):
            m.box((x, y + 0.1 * s, 9), (7, 0.3, 4.4), (0.12, 0.15, 0.18), skip="nb" if s < 0 else "sb")
    m.glass("hall", (BACK, 1420, 4.9), (BACK, 1080, 4.9), (0, 0, 9.5), shift=0.5)
    m.glass("hall", (BACK, 1920, 4.9), (BACK, 1580, 4.9), (0, 0, 9.5), shift=0.2)
    m.glass("hall", (-586, 1580, 4.9), (-586, 1420, 4.9), (0, 0, 8.7))
    m.glass("hall", (-586, 1580, 13.6), (-586, 1420, 13.6), (0, 0, 8.7), shift=0.6)
    m.glass("ground", (BACK, 1920, 0), (BACK, 1080, 0), (0, 0, 4.9), shift=0.4)
    # The gates' numbers, lit.
    for y, s in FRONT_STANDS:
        m.box((-519.4, y + 6 * s, 6.6), (0.5, 3.2, 1.7), DARK)
        m.box((-519.1, y + 6 * s, 6.6), (0.1, 2.7, 1.2), SIGN, skip="wtbns", glow=0.8)


def lean(deg):
    """Leaning out toward +x, about y."""
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return np.array([[c, 0, s], [0, 1.0, 0], [-s, 0, c]])


def plant(m):
    """The roofs' plant: air handlers with their fans, ducts, skylights."""
    rnd = np.random.default_rng(4)
    for y in np.arange(1100, 1910, 34.0):
        lift = 8 if 1414 < y < 1586 else 0
        if abs(y - 1420) < 12 or abs(y - 1580) < 12:
            continue
        z = 19.6 + lift
        for k in range(rnd.integers(1, 4)):
            c = np.array([-566 + rnd.uniform(-2, 2), y + k * 8.0 - 6, z + 0.6])
            m.box(c, (5.5, 6.2, 2.8), (0.72, 0.73, 0.73), skip="b")
            m.box(c + (2.8, 0, -0.1), (0.12, 5.2, 1.8), DARK, skip="wb")
            for f in (-1.5, 1.5):
                m.tube(c + (0, f, 1.4), c + (0, f, 1.95), 1.15, GREY, n=10)
                m.tube(c + (0, f, 1.96), c + (0, f, 2.0), 0.95, DARK, n=10)
        m.box((-559, y, 20.9 + lift), (1.1, 24, 0.9), STEEL, skip="b")
        for x in (-546.0, -537.0):
            m.box((x, y, (20.9 if x < -540 else 20.0) + lift), (5.0, 9.0, 1.1), (0.22, 0.28, 0.33), rot=lean(8 if x < -540 else 13), skip="b")
    # The pier's.
    for x in np.arange(-500, -350, 22.0):
        m.box((x, PIER_Y + rnd.uniform(-3, 3), 14.6), (4.5, 3.2, 1.9), (0.7, 0.71, 0.71), skip="b")
        m.tube((x, PIER_Y, 15.5), (x, PIER_Y, 16.0), 1.0, DARK, n=8)
        m.box((x + 10, PIER_Y, 14.0), (9, 0.8, 0.7), STEEL, skip="b")


def pier(m):
    a, b = FRONT + 2.5, PIER_END
    top = curve([(-15, 10.7), (-8, 12.9), (0, 13.7), (8, 12.9), (15, 10.7)], 3)
    top = [(PIER_Y + p[0], p[1]) for p in top]
    m.sweep("Roof", top, a + 4, b + 2, (0.80, 0.81, 0.82), (0, 1), step=60, axis="x")
    for s in (-1, 1):
        y = PIER_Y + s * 15
        m.sweep("Wall", [(y, 9.9), (y, 10.7)], a + 4, b + 2, WHITE, (s, 0), big=False, axis="x")
        m.sweep("Wall", [(PIER_Y + s * PIER_HALF, 9.9), (y, 9.9)], a + 4, b + 2, (0.78, 0.74, 0.68), (0, -1), step=60, axis="x")
        w = PIER_Y + s * PIER_HALF
        ends = ((a, w, 4.9), (b, w, 4.9)) if s < 0 else ((b, w, 4.9), (a, w, 4.9))
        m.glass("pier", *ends, (0, 0, 5.0))
        m.sweep("Wall", [(w + 0.6 * s, 4.1), (w + 0.6 * s, 5.0)], a, b, WHITE, (s, 0), big=False, axis="x")
        g = PIER_Y + s * 9
        ends = ((-500, g, 0), (b, g, 0)) if s < 0 else ((b, g, 0), (-500, g, 0))
        m.glass("ground", *ends, (0, 0, 4.1), shift=0.25)
        m.sweep("Wall", [(g, 4.1), (w + 0.6 * s, 4.1)], a, b, GREY, (0, -1), step=60, axis="x")
        for x in np.arange(-500, b + 1, 12.0):
            m.box((x, w - 0.4 * s, 2.05), (0.7, 0.7, 4.1), (0.74, 0.73, 0.70), skip="tb")
            m.box((x, w + 0.35 * s, 7.4), (0.25, 0.7, 5.0), WHITE, skip="tb")
            m.box((x + 6, PIER_Y + s * 13.6, 9.82), (0.5, 1.4, 0.12), LAMP, skip="t", glow=0.9)
    m.quad("Wall", (a, PIER_Y - 12, 4.1), (-500, PIER_Y - 12, 4.1), (-500, PIER_Y + 12, 4.1), (a, PIER_Y + 12, 4.1), (0, 0, -1), GREY)
    m.quad("Wall", (-500, PIER_Y - 9, 0), (-500, PIER_Y + 9, 0), (-500, PIER_Y + 9, 4.1), (-500, PIER_Y - 9, 4.1), (-1, 0, 0), GREY)
    # Its end, glass over a wall, under the roof's gable.
    m.glass("pier", (b, PIER_Y - 12, 4.9), (b, PIER_Y + 12, 4.9), (0, 0, 5.0), shift=0.5)
    m.quad("Wall", (b, PIER_Y - 12, 0), (b, PIER_Y + 12, 0), (b, PIER_Y + 12, 4.9), (b, PIER_Y - 12, 4.9), (1, 0, 0), WARM, big=True)
    for p, q in zip(top, top[1:]):
        m.poly("Wall", [(b + 2, p[0], 9.9), (b + 2, q[0], 9.9), (b + 2, q[0], q[1]), (b + 2, p[0], p[1])], (1, 0, 0),
               [(p[0] / 6, 1.6), (q[0] / 6, 1.6), (q[0] / 6, q[1] / 6), (p[0] / 6, p[1] / 6)], WHITE)
    m.quad("Wall", (b, PIER_Y - 15, 9.9), (b + 2, PIER_Y - 15, 9.9), (b + 2, PIER_Y + 15, 9.9), (b, PIER_Y + 15, 9.9), (0, 0, -1), GREY)


def doors():
    """Each contact stand's bridge: its root on the ground, the front door, the
    way out from the fuselage (Airport.cs's Apron)."""
    for y, s in FRONT_STANDS:
        cx = NOSE_X + 19.7 * s
        yield (FRONT + 3, y - 16 * s, 0), (cx - 14.6 * s, y - 2.05 * s, 4.0 * s), (0, -1, 0)
    for x in PIER_STANDS:
        for side in (-1, 1):
            cy = PIER_Y + side * (PIER_HALF + 5 + 19.7)
            yield (x + side * 16, PIER_Y + side * (PIER_HALF + 2), 0), (x + side * 2.05, cy - side * 14.6, 4.0), (side, 0, 0)


def bridge(m, root, door, out):
    root, door, out = (np.array(q, float) for q in (root, door, out))
    sill = door[2] - 1.1
    cab = door + out * 2.4
    cab[2] = sill + 1.55
    drum = root + (0, 0, max(sill, 4.9) + 1.55)
    # The rotunda on its column.
    m.tube(root, drum - (0, 0, 1.7), 0.8, STEEL, n=8, caps=False)
    m.tube(drum - (0, 0, 1.8), drum + (0, 0, 1.8), 2.3, WHITE, n=12)
    m.tube(drum + (0, 0, 1.8), drum + (0, 0, 2.05), 2.5, GREY, n=12)
    d = cab - drum
    L = np.linalg.norm(d)
    R = look(d)
    # Two tunnels, one sliding in the other, ribbed, a band of windows each.
    for t0, t1, w, col in ((1.6 / L, 0.56, 2.7, (0.80, 0.81, 0.82)), (0.50, 1 - 1.4 / L, 3.1, WHITE)):
        c, l = drum + d * (t0 + t1) / 2, L * (t1 - t0)
        m.box(c, (w, l, w), col, rot=R)
        for k in range(int(l / 1.5) + 1):
            m.box(c + R @ (0, -l / 2 + 0.1 + k * (l - 0.2) / max(1, int(l / 1.5)), 0), (w + 0.16, 0.16, w + 0.16), col, rot=R)
        m.box(c + R @ (0, 0, 0.35), (w + 0.05, l - 1.4, 0.75), (0.30, 0.34, 0.36), rot=R, skip="tbns", glow=0.55)
    # The cab, its canopy against the door.
    F = look(-out)
    m.box(cab, (3.8, 3.0, 3.3), (0.76, 0.77, 0.78), rot=F)
    m.box(cab + F @ (0, 1.65, 0.1), (3.2, 0.9, 3.0), DARK, rot=F)
    m.box(cab + F @ (1.95, 0.2, 0.5), (0.06, 1.8, 0.9), (0.30, 0.34, 0.36), rot=F, glow=0.5)
    m.box(cab + (0, 0, 1.85), (4.1, 3.3, 0.25), GREY, rot=F)
    # The drive under its outer end, the service stairs.
    v = drum + d * 0.74
    side = R[:, 0]
    for s in (-1.25, 1.25):
        p = v + side * s
        m.box((p[0], p[1], (v[2] - 1.5) / 2 + 0.4), (0.38, 0.38, v[2] - 2.3), STEEL, rot=turn(math.degrees(math.atan2(side[1], side[0]))))
        m.tube((p[0], p[1], 0.55) - side * 0.25, (p[0], p[1], 0.55) + side * 0.25, 0.55, DARK, n=10)
    m.box((v[0], v[1], 1.25), (3.4, 0.7, 0.5), YELLOW, rot=turn(math.degrees(math.atan2(side[1], side[0]))))
    s0, s1 = cab + F @ (2.4, -0.6, -1.5), cab + F @ (2.4, -0.6, -1.5) + F @ (0, -1, 0) * (sill * 1.25)
    s1[2] = 0.15
    m.box((s0 + s1) / 2, (0.9, np.linalg.norm(s1 - s0), 0.18), GREY, rot=look(s1 - s0))
    for r in (-0.45, 0.45):
        m.box((s0 + s1) / 2 + F @ (r, 0, 0.95), (0.05, np.linalg.norm(s1 - s0), 0.07), STEEL, rot=look(s1 - s0), skip="ns")


def masts(m):
    for x, y in MASTS:
        m.tube((x, y, 0), (x, y, 29.6), 0.42, STEEL, r1=0.2, n=6, caps=False)
        m.box((x, y, 0.5), (1.6, 1.6, 1.0), (0.78, 0.77, 0.73), skip="b")
        for z in (28.6, 29.9):
            m.box((x, y, z), (0.18, 5.2, 0.18), GREY)
        toward = [1] if x < -400 else [-1, 1]
        for t in toward:
            for k in range(4):
                for z in (28.6, 29.9):
                    c = np.array([x + 0.45 * t, y - 2.1 + 1.4 * k, z])
                    m.box(c, (0.5, 1.0, 0.75), DARK)
                    m.box(c + (0.27 * t, 0, -0.05), (0.06, 0.85, 0.6), LAMP, skip="wtbns" if t > 0 else "etbns", glow=1.0)


def jets():
    """Where the parked airliners stand, (x, y, the nose's way, scale): their
    shade is baked into the ground, the aircraft themselves are Airport.cs's."""
    for y, s in FRONT_STANDS:
        yield NOSE_X + 19.7 * s, y, (-1, 0), s
    for x in PIER_STANDS:
        for side in (-1, 1):
            yield x, PIER_Y + side * (PIER_HALF + 24.7), (0, -side), 1
    for y, s in REMOTE_STANDS:
        yield REMOTE_NOSE_X + 19.7 * s, y, (-1, 0), s


def terminal():
    m = Model()
    halls(m)
    pier(m)
    plant(m)
    for d in doors():
        bridge(m, *d)
    masts(m)
    return m


if __name__ == "__main__":
    m = terminal()
    tris = {}
    for p in m.polys:
        tris[p[0]] = tris.get(p[0], 0) + len(p[1]) - 2
    print(tris, sum(tris.values()), sum(p[6] for p in m.polys))
