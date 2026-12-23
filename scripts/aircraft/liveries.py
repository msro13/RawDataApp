"""python3 scripts/aircraft/liveries.py [vueling|iberia]

Paints the extra liveries of the replay's aircraft (23 Dec 2026, the user, from
their two side views: Vueling's A319 and Iberia's A350 EC-MLD in its older
colours). Needs numpy, scipy, opencv-python-headless and Pillow (with WebP).

The geometry and the textures already in a320.data.ts and a350.data.ts are read
back; each texel of a texture is placed on the aircraft (metres right, up and
aft of the flight CG), its airline's paint is taken off, leaving the doors,
windows and panel lines, and the new paint goes under them. The lettering and
the crown in liveries/ are the pictures' own shapes; everything else is drawn
here, measured from the pictures. Writes three/liveries/<name>.data.ts.
"""
import base64
import io
import json
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.interpolate import PchipInterpolator
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

HERE = Path(__file__).resolve().parent
THREE = HERE.parents[1] / "components/flightgame/outside/three"
SS = 2  # samples a texel's side

rgb = lambda *c: np.array(c, np.float32)
smooth = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)


# ---- The baked aircraft ----

def meshes(name, pattern, units):
    out = {}
    for part, text in re.findall(pattern, (THREE / name).read_text(), re.M):
        o = json.loads(text)
        raw = lambda k, t: np.frombuffer(base64.b64decode(o[k]), t)
        out[part] = {
            "pos": raw("pos", "<i2").reshape(-1, 3) / units,
            "nor": raw("nor", "i1").reshape(-1, 3) / 127,
            "uv": raw("uv", "<u2").reshape(-1, 2) / 65535,
            "index": raw("index", "<u2").reshape(-1, 3).astype(int),
        }
    return out


def texture(name, key):
    data = re.search(rf'\b{key}(?::| =) "data:image/jpeg;base64,([^"]+)"', (THREE / name).read_text())[1]
    return np.array(Image.open(io.BytesIO(base64.b64decode(data))).convert("RGB")).astype(np.float32)


def islands(mesh):
    """Each triangle's piece of the texture, as (left, top, right, bottom)."""
    keys = np.round(mesh["uv"] * 8192).astype(np.int64)
    _, weld = np.unique(keys[:, 0] * 100000 + keys[:, 1], return_inverse=True)
    t = weld[mesh["index"]]
    n = weld.max() + 1
    edges = coo_matrix((np.ones(2 * len(t)), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(n, n))
    label = connected_components(edges, False)[1][t[:, 0]]
    box = np.zeros((len(t), 4))
    for piece in np.unique(label):
        uv = mesh["uv"][mesh["index"][label == piece]].reshape(-1, 2)
        box[label == piece] = [uv[:, 0].min(), 1 - uv[:, 1].max(), uv[:, 0].max(), 1 - uv[:, 1].min()]
    return box


def raster(xy, index, attr, width, height):
    out = np.zeros((height, width, attr.shape[1]), np.float32)
    hit = np.zeros((height, width), bool)
    for t in index:
        a, b, c = xy[t]
        x0, y0 = np.maximum(np.floor(xy[t].min(0)).astype(int), 0)
        x1, y1 = np.minimum(np.ceil(xy[t].max(0)).astype(int), (width, height))
        area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if x1 <= x0 or y1 <= y0 or abs(area) < 1e-9:
            continue
        Y, X = np.mgrid[y0:y1, x0:x1] + 0.5
        w1 = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / area
        w2 = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / area
        w0 = 1 - w1 - w2
        inside = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
        value = w0[..., None] * attr[t[0]] + w1[..., None] * attr[t[1]] + w2[..., None] * attr[t[2]]
        out[y0:y1, x0:x1][inside] = value[inside]
        hit[y0:y1, x0:x1] |= inside
    return out, hit


class Skin:
    """The texels of some triangles, each with its place on the aircraft."""

    def __init__(self, mesh, chosen, size):
        self.size = n = size * SS
        uv = mesh["uv"]
        place, self.hit = raster(np.c_[uv[:, 0] * n, (1 - uv[:, 1]) * n], mesh["index"][chosen], np.c_[mesh["pos"], mesh["nor"]], n, n)
        self.x, self.y, self.z, self.nx = (place[self.hit][:, k] for k in range(4))
        self.view = np.where(self.x < 0, 1.0, -1.0)  # seen from the left, aft is to the right
        self.count = len(self.x)

    def lay(self, base, colour, cover, detail=None):
        """The colour on the base texture where it covers, with the skin's own detail kept over it."""
        size = base.shape[0]
        full = np.zeros((self.size, self.size, 4), np.float32)
        full[self.hit] = np.c_[colour * cover[:, None], cover]
        weight = self.hit.reshape(size, SS, size, SS).mean((1, 3))
        paint = full.reshape(size, SS, size, SS, 4).mean((1, 3))
        paint /= np.maximum(weight, 1e-6)[..., None]
        # Past the pieces' edges too, for the texture's filtering.
        inside = weight > 0
        near = cv2.distanceTransformWithLabels((~inside).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        where = np.zeros(near[1].max() + 1, int)
        where[near[1][inside]] = np.flatnonzero(inside)
        paint = paint.reshape(-1, 4)[where[near[1]]]
        reach = near[0] < 6
        light, keep = detail if detail else (np.ones((size, size), np.float32), np.zeros((size, size), np.float32))
        cov = paint[..., 3:]
        new = base * (1 - cov) + paint[..., :3] * light[..., None]
        new = new * (1 - (keep * cov[..., 0])[..., None]) + base * (keep * cov[..., 0])[..., None]
        base[reach] = new[reach]


def over(colour, new, cover):
    return colour * (1 - cover[:, None]) + new * cover[:, None]


def decal(name, u, v, width):
    """A shape's cover at u, v (metres right and up of its lower left corner), as wide as asked."""
    m = np.array(Image.open(HERE / "liveries" / name) if isinstance(name, str) else name).astype(np.float32) / 255
    k = m.shape[1] / width
    px = (u * k).astype(np.float32)
    py = (m.shape[0] - v * k).astype(np.float32)
    m = cv2.GaussianBlur(m, (0, 0), max(0.01, k / 220))  # about a texel's blur, against jagged edges
    out = np.zeros(len(px), np.float32)
    inside = np.flatnonzero((px > -1) & (px < m.shape[1]) & (py > -1) & (py < m.shape[0]))
    for i in range(0, len(inside), 30000):
        part = inside[i:i + 30000]
        out[part] = cv2.remap(m, px[part][None], py[part][None], cv2.INTER_LINEAR, borderValue=0)[0]
    return out


def lettering(text, height=120):
    font = ImageFont.truetype("LiberationSans-Regular.ttf", height)
    box = font.getbbox(text)
    image = Image.new("L", (box[2] - box[0] + 8, box[3] - box[1] + 8))
    ImageDraw.Draw(image).text((4 - box[0], 4 - box[1]), text, 255, font)
    return image


def flag(skin, colour, side, z, y, width, height):
    u = (skin.z - z) * skin.view + width / 2
    v = skin.y - y + height / 2
    on = side & (u > 0) & (u < width) & (v > 0) & (v < height)
    colour[on] = rgb(200, 16, 46)
    colour[on & (abs(v - height / 2) < height / 4)] = rgb(255, 196, 0)


def write(name, note, textures):
    out = THREE / "liveries" / f"{name}.data.ts"
    with out.open("w") as f:
        print(f"// {note} Generated by scripts/aircraft/liveries.py.", file=f)
        for key, image in textures.items():
            data = io.BytesIO()
            Image.fromarray(np.clip(image + 0.5, 0, 255).astype(np.uint8)).save(data, "WEBP", quality=90, method=6)
            print(f'export const {key} = "data:image/webp;base64,{base64.b64encode(data.getvalue()).decode()}";', file=f)
            print(out.name, key, len(data.getvalue()) // 1024, "KB")


# ---- Vueling, on the A320 ----

# The picture is an A319's: ahead of the wing it is measured from the nose, the
# dots from the tail, which the A320 has the same.
GREY, YELLOW, WHITE = rgb(116, 118, 121), rgb(253, 191, 4), rgb(255, 255, 255)
NAVY = rgb(5, 22, 77)


def fin_dots(z, y):
    """The fin's pattern: a grid of dots (metres aft and up), growing until they meet."""
    grey = np.zeros(len(z), np.float32)
    yellow = np.zeros(len(z), np.float32)
    for i in range(-9, 18):
        for j in range(-9, 13):
            r = 0.2199 - 0.013 * i + 0.0204 * j + 0.0001 * i * i - 0.0003 * i * j + 0.0012 * j * j
            cz, cy = 17.6929 - 0.3466 * i + 0.4074 * j, 6.9947 - 0.4034 * i - 0.3448 * j
            on = smooth(max(r, 0.08) - np.hypot(z - cz, y - cy), -0.008, 0.008)
            if (i, j) == (0, 1):
                yellow = on
            else:
                grey = np.maximum(grey, on)
    return grey, yellow


BODY_GRID = np.array([
    [14.1703, 0.4316], [3.1328, -1.6161], [0.182, 0.5192], [0.091, -0.2391], [-1.9792, -2.2576],
    [-0.586, 0.19], [0.7418, -0.7739], [-0.5492, 0.123], [1.1803, -0.9018], [0.6195, -0.3518],
])


def body_dots(z, s):
    """The rear fuselage's, on its unrolled skin (metres aft, and up round it from mid-height)."""
    grey = np.zeros(len(z), np.float32)
    for i in range(-7, 12):
        for j in range(-2, 9):
            a, b = i / 6, j / 6
            cz, cs = np.array([a**m * b**n for m in range(4) for n in range(4 - m)]) @ BODY_GRID
            r = 0.1281 - 0.0016 * i + 0.0143 * j + 0.0013 * j * j
            grey = np.maximum(grey, smooth(r - np.hypot(z - cz, s - cs), -0.008, 0.008))
    return grey


def vueling():
    parts = meshes("a320.data.ts", r"^  (\w+): (\{.*?\}),$", 1000)
    skin, engine = texture("a320.data.ts", "body"), texture("a320.data.ts", "engine")

    # Lufthansa's blue off, through its soft edges; then what is not blue.
    blue = smooth(skin[..., 2] - skin[..., 0], 4, NAVY[2] - NAVY[0])
    skin += blue[..., None] * (WHITE - NAVY)
    coloured = cv2.dilate(((skin.max(2) - skin.min(2)) > 22).astype(np.uint8), np.ones((3, 3))) > 0
    skin[1290:1960, 1600:][coloured[1290:1960, 1600:]] = WHITE  # the tail's red lettering
    by_door = skin[1822:1876, 300:330]
    by_door[cv2.dilate((by_door[..., 0] - by_door[..., 2] > 40).astype(np.uint8), np.ones((3, 3))) > 0] = WHITE
    # The edges of what was large and blue, where the lines are not the skin's.
    large = cv2.morphologyEx((blue > 0.5).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((15, 15)))
    large = cv2.morphologyEx(large, cv2.MORPH_OPEN, np.ones((41, 41)))
    skin[cv2.morphologyEx(large, cv2.MORPH_GRADIENT, np.ones((9, 9))) > 0] = WHITE
    for x0, y0, x1, y1 in [(325, 1288, 670, 1358), (325, 1852, 670, 1922), (150, 1386, 196, 1432), (150, 1778, 196, 1824),
                           (318, 1386, 464, 1416), (318, 1794, 464, 1822), (226, 568, 274, 614), (1642, 568, 1692, 614), (205, 1334, 245, 1372), (205, 1838, 245, 1872), (1935, 2024, 1985, 2048), (1310, 1374, 1456, 1406),
                           (1310, 1800, 1456, 1832), (284, 1575, 320, 1632)]:
        skin[y0:y1, x0:x1] = WHITE
    skin = np.clip(skin, 0, 255)

    body = parts["body"]
    box = islands(body)
    small = (box[:, 2] - box[:, 0] < 0.99)
    centre = body["pos"][body["index"]].mean(1)

    # The fin and the rudder, their leading edge too.
    fin = small & (abs(centre[:, 0]) < 0.45) & (centre[:, 1] > 2.95) & (centre[:, 2] > 11.5) & (box[:, 0] > 0.75) & (box[:, 1] > 0.35) & (box[:, 3] < 0.6)
    f = Skin(body, fin, 2048)
    grey, yellow = fin_dots(f.z, f.y)
    colour = over(over(np.tile(WHITE, (f.count, 1)), GREY, grey), YELLOW, yellow)
    f.lay(skin, colour, np.ones(f.count, np.float32))

    # The fuselage: its sides, the crown and the belly, unrolled.
    hull = small & (box[:, 0] < 0.06) & (box[:, 2] > 0.98) & (box[:, 1] > 0.56)
    h = Skin(body, hull, 2048)
    stations = np.arange(4, 21.15, 0.05)
    lo, hi, wide = [], [], []
    for z in stations:
        # The section from the triangles that cross it.
        p = body["pos"][body["index"][hull]]
        p = p[(p[..., 2].min(1) <= z) & (p[..., 2].max(1) >= z)]
        cut = []
        for a, b in ((0, 1), (1, 2), (2, 0)):
            dz = p[:, b, 2] - p[:, a, 2]
            t = np.divide(z - p[:, a, 2], dz, out=np.full(len(p), -1.0), where=abs(dz) > 1e-6)
            ok = (t >= 0) & (t <= 1)
            cut.append((p[:, a] + t[:, None] * (p[:, b] - p[:, a]))[ok])
        cut = np.concatenate(cut)
        lo.append(cut[:, 1].min()), hi.append(cut[:, 1].max()), wide.append(abs(cut[:, 0]).max())
    lo, hi, wide = (np.interp(h.z, stations, cv2.blur(np.array(v)[None], (9, 1))[0]) for v in (lo, hi, wide))
    half = (hi - lo) / 2
    around = np.arctan2((h.y - (hi + lo) / 2) / half, abs(h.x) / wide) * half
    colour = np.tile(WHITE, (h.count, 1))
    aft = h.z > 9.5
    grey = np.zeros(h.count, np.float32)
    grey[aft] = np.maximum(body_dots(h.z[aft], around[aft]), smooth(h.z[aft], 18.6, 18.62))
    colour = over(colour, GREY, grey)
    flank = abs(h.nx) > 0.3
    # The name, the maker's line and the flags.
    start = np.where(h.x < 0, h.z + 9.815, -4.49 - h.z)
    colour = over(colour, GREY, decal("vueling-word.png", start, h.y - 2.115, 3.24) * flank)
    colour = over(colour, YELLOW, decal("vueling-com.png", start - 3.26, h.y - 2.352, 2.05) * flank)
    plate = lettering("AIRBUS A320")
    colour = over(colour, GREY, decal(plate, np.where(h.x < 0, h.z + 10.325, -9.005 - h.z), h.y - 1.18, 1.32) * flank)
    flag(h, colour, flank, 10.88, 1.28, 0.42, 0.28)
    eu = (h.z - 11.41) * h.view
    on = flank & (abs(eu) < 0.21) & (abs(h.y - 1.28) < 0.14)
    colour[on] = rgb(0, 51, 153)
    for k in range(12):
        a = k * np.pi / 6
        colour[on & (np.hypot(eu - 0.085 * np.cos(a), h.y - 1.28 - 0.085 * np.sin(a)) < 0.016)] = rgb(255, 204, 0)
    luma = skin.mean(2)
    plates = cv2.morphologyEx(((luma > 200) & (luma < 225)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((15, 15)))  # at the tailplane's roots
    h.lay(skin, colour, np.ones(h.count, np.float32), (np.ones_like(luma), np.maximum(smooth(255 - luma, 8, 90), plates)))

    # The sharklets, both faces.
    tips = small & (abs(centre[:, 0]) > 16.2) & (centre[:, 1] > 1.75)
    t = Skin(body, tips, 2048)
    colour = np.tile(YELLOW, (t.count, 1))
    view = np.where(t.nx < 0, 1.0, -1.0)
    slope = np.radians(61)
    u, v = (t.z - 6.3) * view, t.y - 2.88
    along = u * np.cos(slope) + v * np.sin(slope) * view
    up = -u * np.sin(slope) * view + v * np.cos(slope)
    colour = over(colour, GREY, decal("vueling-word.png", along + 0.5, up + 0.14, 1.0) * (abs(t.nx) > 0.5))
    t.lay(skin, colour, smooth(t.y, 1.98, 2.0).astype(np.float32), (luma / 255, np.zeros_like(luma)))

    # The nacelles and the reversers' sleeves: LEAP's badge off, then yellow.
    for y0 in (80, 268, 722, 908):
        engine[y0:y0 + 34, 152:240] = WHITE
    luma = engine.mean(2)
    for name in ("engines", "reversers"):
        mesh = parts[name]
        box = islands(mesh)
        cowl = (box[:, 0] > 0.105) & (box[:, 0] < 0.21) & (box[:, 2] > 0.24) & (box[:, 2] < 0.29) & (box[:, 3] - box[:, 1] > 0.3)
        at = mesh["pos"][mesh["index"]].mean(1)
        cowl |= (abs(box[:, 2] - box[:, 0] - 0.14) < 0.004) & (at[:, 1] > -0.05) & (at[:, 2] > -3.6) & (at[:, 2] < -2.7)  # the strakes
        c = Skin(mesh, cowl, 1024)
        view = np.where(c.nx < 0, 1.0, -1.0)
        u = (c.z + np.where(view > 0, 2.98, 2.46)) * view + 1.15  # the cowls' joint falls after the g
        colour = np.tile(YELLOW, (c.count, 1))
        face = abs(c.nx) > 0.35
        colour = over(colour, GREY, decal("vueling-word.png", u, c.y + 1.02, 1.41) * face)
        colour = over(colour, WHITE, decal("vueling-com.png", u - 1.42, c.y + 0.916, 0.892) * face)
        c.lay(engine, colour, np.ones(c.count, np.float32), (luma / 255, smooth(255 - luma, 60, 160)))

    write("vueling", "Vueling's colours for a320.data.ts.", {"BODY": skin, "ENGINE": engine})


# ---- Iberia, on the A350 ----

CRIMSON, CORAL, GOLD = rgb(172, 24, 62), rgb(216, 70, 76), rgb(221, 160, 30)
PX = 38.3  # the picture's pixels a metre
across = lambda z: (z + 30.19) * PX + 1
upward = lambda y: 323 - (y - 6.07) * 39

# Where each band begins behind the nose, by the height in the picture, up to
# the crown they sweep over; below its last height it does not reach.
SWEEP = [
    (GOLD, 425.5, [(318, 262), (332, 270), (340, 274), (348, 280), (356, 286), (364, 294), (372, 302), (380, 312), (388, 323), (396, 336), (404, 352), (412, 374), (418, 394), (422, 412), (425.5, 442)]),
    (CORAL, 403.3, [(318, 346), (332, 354), (340, 360), (348, 367), (356, 376), (364, 386), (372, 398), (380, 413), (388, 433), (396, 461), (400, 484), (403.3, 522)]),
    (CRIMSON, 381, [(318, 411), (332, 420), (340, 428), (348, 438), (356, 451), (364, 468), (372, 493), (376, 509), (379, 532), (381, 562)]),
    (None, 359.3, [(318, 462), (324, 465), (332, 470), (340, 479), (348, 493), (352, 503), (356, 517), (358, 531), (359.3, 552)]),
]


def iberia():
    parts = meshes("a350.data.ts", r"^export const (\w+) = (\{.*?\});$", 500)
    mesh = parts["BODY"]
    skin = texture("a350.data.ts", "PAINT")
    white = rgb(222, 225, 223)

    # Delta's name off, each row as it is just past it, on both sides.
    for x0, y0, x1, y1 in [(350, 172, 768, 238), (350, 388, 768, 452)]:
        patch = skin[y0:y1, x0:x1]
        sat = patch.max(2) - patch.min(2)
        ink = cv2.dilate((sat > 26).astype(np.uint8), np.ones((7, 7)))
        clean = np.repeat(np.median(skin[y0:y1, 772:790], 1)[:, None], x1 - x0, 1)
        patch[ink > 0] = clean[ink > 0]
    # Its blue off the belly and the nacelles, their lines left, to the shade
    # of the skin beside it.
    belly, cowls = np.zeros(skin.shape[:2], bool), np.zeros(skin.shape[:2], bool)
    belly[:72], belly[555:940] = True, True
    belly[555:680, 100:950] &= skin[555:680, 100:950, 0] > 45
    cowls[1630:, 1575:] = True
    for zone, was, shade in ((belly, rgb(57, 73, 114), rgb(192, 195, 193)), (cowls, rgb(66, 83, 126), rgb(214, 217, 215))):
        blue = smooth(skin[..., 2] - skin[..., 0], 7, was[2] - was[0]) * zone
        skin += blue[..., None] * (shade - was)
    skin = np.clip(skin, 0, 255)

    box = islands(mesh)
    near = lambda l, t, r, b: (abs(box - [l, t, r, b]) < 0.012).all(1)

    # The fin: plain, its rudder's hinge line, the emblem and the letters.
    fin = near(0.007, 0.61, 0.266, 0.806) | near(0.014, 0.417, 0.273, 0.614)
    f = Skin(mesh, fin, 2048)
    ahead = 0.8  # the model's fin stands this much ahead of the picture's
    colour = np.tile(white, (f.count, 1))
    px, py = across(f.z + ahead), upward(f.y)
    hinge = abs((px - 2513) + (py - 24) * 0.6135) / 1.17
    colour = over(colour, white * 0.62, (smooth(-hinge, -1.0, -0.4) * (py < 345)).astype(np.float32))
    # The emblem leans with the fin on the left. On the right it leans against
    # it, and is smaller to stay on it.
    view = np.where(f.nx < 0, 1.0, -1.0)
    ex = np.where(view > 0, px, 2270 + (2427 - px) / 0.8)
    ey = np.where(view > 0, py, 285.5 - (290 - py) / 0.8)
    lean = lambda x0: x0 - (ey - 155.5) * 0.448  # the I's edges, at the emblem's top
    inside = lambda *d: np.clip(np.minimum.reduce(d) * 1.2 + 0.5, 0, 1)
    top, low = (ey - 155.5, 209 - ey), (ey - 213.5, 285.5 - ey)
    for band, middle, radius in ((top, 182.25, 26.75), (low, 249.5, 36)):
        colour = over(colour, CRIMSON, inside(*band, ex - lean(2328.5), lean(2392.5) - ex))
        centre = 2445.5 - radius
        round_end = np.where(ex > centre, radius - np.hypot(ex - centre, ey - middle), 99)
        colour = over(colour, GOLD, inside(*band, ex - lean(2396.5), round_end))
    crown = decal("iberia-crown.png", ex - 2323 + 0.3, 196.5 - ey + 0.3, 42.1)
    colour = over(colour, GOLD, crown)
    letters = lettering("MLD")
    colour = over(colour, rgb(30, 30, 32), decal(letters, np.where(view > 0, px - 2428, 2469 - px), 110.5 - py, 41))
    f.lay(skin, colour, np.ones(f.count, np.float32))

    # The winglets, as the wings.
    centre = mesh["pos"][mesh["index"]].mean(1)
    tips = (abs(centre[:, 0]) > 28) & (box[:, 1] > 0.88)
    t = Skin(mesh, tips, 2048)
    t.lay(skin, np.tile(white, (t.count, 1)), np.ones(t.count, np.float32))

    # The fuselage: the bands, the name, the registration.
    hull = near(0.001, 0.002, 0.995, 0.305) | near(0.601, 0.452, 0.995, 0.807)
    hull |= near(0.013, 0.564, 0.041, 0.57) | near(0.013, 0.57, 0.041, 0.579)  # over and under the tailplane's root
    h = Skin(mesh, hull, 2048)
    px, py = across(h.z), upward(h.y)
    colour = np.tile(white, (h.count, 1))
    cover = np.zeros(h.count, np.float32)
    for band, foot, edge in SWEEP:
        rows, starts = np.array(edge).T
        behind = px - PchipInterpolator(rows, starts, extrapolate=True)(np.clip(py, 312, foot))
        on = (np.clip(behind * 0.7 + 0.5, 0, 1) * np.clip((foot - py) * 1.2 + 0.5, 0, 1)).astype(np.float32)
        if band is None:
            cover *= 1 - on
        else:
            colour = over(colour, band, on)
            cover = np.maximum(cover, on)
    flank = abs(h.nx) > 0.3
    u = np.where(h.x < 0, px - 781, 995.3 - px)
    name = decal("iberia-word.png", u, 399.8 - py, 214.3) * flank
    colour = over(colour, white * 1.04, name)
    cover = np.maximum(cover, name)
    u = np.where(h.x < 0, px - 1893, 1953 - px)
    colour, cover = mark(colour, cover, rgb(30, 30, 32), decal(lettering("EC-MLD"), u, 449.5 - py, 58) * flank)
    before = colour.copy()
    flag(h, colour, flank, (1876 - 1) / PX - 30.19, 6.07 - (444 - 323) / 39, 16 / PX, 11 / 39)
    cover = np.maximum(cover, (before != colour).any(1))
    ball = np.clip((7.5 - np.hypot(px - 300.5, py - 387.5)) + 0.5, 0, 1) * flank
    colour, cover = mark(colour, cover, rgb(74, 78, 160), ball)

    # The windows and the doors' frames stay over the paint, whole.
    luma = skin.mean(2)
    light = np.clip(luma / 222, 0.8, 1.06)
    keep = smooth(205 - luma, 6, 70)
    for y0, y1, x0, x1 in [(140, 176, 350, 2048), (450, 486, 350, 2048), (1022, 1058, 1204, 1424), (1332, 1368, 1204, 1424)]:
        dark = (luma[y0:y1, x0:x1] < 203).astype(np.uint8)
        found, _ = cv2.findContours(dark, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        whole = np.zeros_like(dark)
        for c in found:
            _, _, w, t = cv2.boundingRect(c)
            if 9 <= w <= 22 and 14 <= t <= 32:
                cv2.drawContours(whole, [c], -1, 1, -1)
        keep[y0:y1, x0:x1] = np.maximum(keep[y0:y1, x0:x1], whole)
    h.lay(skin, colour, cover, (light, keep))

    # The name on the nacelles.
    cowl = near(0.771, 0.812, 0.881, 0.99) | near(0.887, 0.813, 0.996, 0.991)
    c = Skin(mesh, cowl, 2048)
    u = np.where(c.nx < 0, c.z + 6.55, -3.75 - c.z)
    name = decal("iberia-word.png", u, c.y + 0.2, 2.8) * (abs(c.nx) > 0.35)
    c.lay(skin, np.tile(CRIMSON, (c.count, 1)), name)

    write("iberia", "Iberia's older colours for a350.data.ts.", {"PAINT": skin})


def mark(colour, cover, new, on):
    """Something small on bare or painted skin."""
    under = np.where(cover[:, None] > 0, colour, new)
    return over(under, new, on), np.maximum(cover, on)


for livery in sys.argv[1:] or ["vueling", "iberia"]:
    {"vueling": vueling, "iberia": iberia}[livery]()
