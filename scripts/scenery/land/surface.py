"""What the land wears: the rain's gullies down its slopes, moss, bare rock,
scree and snow, and on the valley's floor the braided river and its creeks."""
import math

import numpy as np
from numba import njit, prange

import relief
from relief import _hash, fbm, noise, smooth

FAR = 64.0  # the water's distance is kept to this either way, m


@njit(parallel=True, cache=True)
def _stripes(gx, gz, cell, step, seed):
    """Ribs and gullies running the way the slope does (gx, gz), a cell across:
    waves laid across the slope about points in each cell, blended."""
    n, m = gx.shape
    out = np.zeros((n, m), np.float32)
    for r in prange(n):
        for c in range(m):
            a, b = gx[r, c], gz[r, c]
            g = math.sqrt(a * a + b * b)
            if g < 0.02:
                continue
            dx, dz = -b / g, a / g
            x, z = c * step / cell, r * step / cell
            i, j = int(math.floor(x)), int(math.floor(z))
            total = weight = 0.0
            for q in range(j - 1, j + 2):
                for p in range(i - 1, i + 2):
                    ox = x - p - _hash(p, q, seed)
                    oz = z - q - _hash(p, q, seed + 1)
                    w = math.exp(-2.2 * (ox * ox + oz * oz))
                    total += w * math.cos(6.2831853 * (1.15 * (ox * dx + oz * dz) + _hash(p, q, seed + 2)))
                    weight += w
            out[r, c] = total / weight
    return out


def gullies(h, step):
    """The slopes cut by rain, each size of gully branching from the last."""
    from scipy.ndimage import gaussian_filter

    for k, cell in enumerate((1500.0, 800.0, 430.0, 230.0, 125.0, 68.0, 38.0)):
        soft = gaussian_filter(h, 0.3 * cell / step)
        gz, gx = np.gradient(soft, step)
        slope = np.hypot(gx, gz)
        s = _stripes(gx, gz, cell, step, 300 + 10 * k)
        # Sharp ribs, broad gullies between.
        s = 1 - 2 * np.sqrt(np.clip(0.5 - 0.5 * s, 0, 1))
        h = h + s * cell * 0.105 * smooth(0.10, 0.62, slope) * smooth(3, 60, h)
    return h


def _line(x, z, seed, lump, width, octaves=3):
    """Metres outside a channel that wanders along a noise's middle level."""
    e = 4.0
    n = fbm(x / lump, z / lump, seed, octaves) - 0.5
    gx = (fbm((x + e) / lump, z / lump, seed, octaves) - 0.5 - n) / e
    gz = (fbm(x / lump, (z + e) / lump, seed, octaves) - 0.5 - n) / e
    return np.abs(n) / np.maximum(np.hypot(gx, gz), 0.12 / lump) - width


def river(z):
    """The belt's middle, m east: round the airport's east side, over the
    final beyond 3 NM, and back."""
    return np.interp(z, [-31000, -24000, -18500, -13500, -9500, -6200, -3000, 1500, 6000, 9500, 13000],
                     [-600, 1500, -1500, 1300, -1300, 700, 3300, 4000, 3500, 900, -1500])


def water(x, z, out):
    """Metres outside the water on the valley's floor (inside, less than 0),
    and how near the belt is, 1 to 0. `out`: metres outside the floor."""
    from scipy.ndimage import gaussian_filter1d

    zs = np.linspace(z.min(), z.max(), 2048)
    mid = np.interp(z, zs, gaussian_filter1d(river(zs), 60))
    belt = np.abs(x - mid + 500 * (fbm(x / 2500, z / 2500, 510, 3) - 0.5))
    reach = 1 - smooth(500, 1500, belt)
    # Threads parting and joining, drawn out along the valley.
    wx = x + 260 * (fbm(x / 900, z / 900, 520, 3) - 0.5)
    d = np.minimum(_line(wx, z * 0.45, 530, 520, 15), _line(wx, z * 0.5, 540, 330, 7))
    d = d + 90 * smooth(500, 1150, belt)
    # The stem, and pools where it slows.
    stem = np.abs(x - mid + 420 * (fbm(x / 1300, z / 1300, 550, 3) - 0.5)) - 30
    d = np.minimum(d, stem)
    pool = (0.31 - fbm(x / 1500, z / 1900, 560, 4)) * 1100 * -1
    pool = pool + 160 * smooth(400, 1600, belt)
    d = np.minimum(d, pool)
    # The lake ahead, under the mountains, and one out on the approach.
    for lx, lz, r in ((300, 10600, 1050), (-1700, -12300, 650), (1500, -21500, 800)):
        w = 900 * (fbm(x / 900, z / 900, 570, 4) - 0.5)
        d = np.minimum(d, np.hypot((x - lx) * 1.0, (z - lz) * 0.8) - r + w)
    # The side valleys' streams.
    bx, bz = (q + 900 * (fbm(x / 1500, z / 1500, e, 3) - 0.5) for q, e in ((x, 580), (z, 581)))
    for line, w in relief.BRANCHES:
        for (x0, z0), (x1, z1) in zip(line, line[1:]):
            dx, dz = x1 - x0, z1 - z0
            t = np.clip(((bx - x0) * dx + (bz - z0) * dz) / (dx * dx + dz * dz), 0, 1)
            d = np.minimum(d, np.hypot(bx - x0 - t * dx, bz - z0 - t * dz) - 20)
    # None up the hills, on the airport's own land, nor over the road.
    d = np.maximum(d, out + 40)
    d = np.maximum(d, 1500 - relief.home(x, z) + 600 * (fbm(x / 1200, z / 1200, 590, 3) - 0.5))
    road = np.full(x.shape, 1e9, np.float32)
    line = np.array(relief.ROAD, np.float32)
    for (x0, z0), (x1, z1) in zip(line, line[1:]):
        dx, dz = x1 - x0, z1 - z0
        t = np.clip(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0, 1)
        road = np.minimum(road, np.hypot(x - x0 - t * dx, z - z0 - t * dz))
    return np.maximum(d, 45 - road), reach


def mix(a, b, t):
    return a + (b - a) * t[..., None]


def srgb(*c):
    v = np.array(c, np.float32) / 255
    return np.where(v < 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def bake(h1, n=4096, log=print):
    """The maps at n x n: height, normal, openness, water and colour (linear)."""
    from scipy.ndimage import gaussian_filter, zoom

    step = relief.SIZE / n
    s = (np.arange(n, dtype=np.float32) + 0.5) * step
    x, z = np.meshgrid(relief.X0 + s, relief.Z0 + s)
    from scipy.ndimage import map_coordinates

    k = (s / relief.SIZE * (h1.shape[0] - 1)).astype(np.float32)
    h = map_coordinates(h1, np.meshgrid(k, k, indexing="ij"), order=3, mode="nearest", output=np.float32)
    h = np.maximum(h, 0)
    out = relief.valley(x, z)
    h = gullies(h, step)
    h *= smooth(-150, 250, out)
    h = np.maximum(h, 0)
    log("gullies")
    gz, gx = np.gradient(h, step)
    slope = np.hypot(gx, gz)
    inv = 1 / np.sqrt(1 + slope**2)
    normal = np.stack([-gx * inv, -gz * inv], -1)
    # How open to the sky: hollows dark, ribs light, at three sizes.
    hollow = sum(np.clip((h - gaussian_filter(h, r / step)) / (r * q), -1, 1) for r, q in ((45, 0.13), (150, 0.17), (600, 0.26)))
    open_ = np.clip(0.72 + 0.27 * hollow, 0.12, 1)
    log("light")
    d, belt = water(x, z, out)
    log("water")
    big = fbm(x / 2600, z / 2600, 600, 5)
    mid = fbm(x / 420, z / 420, 610, 4)
    fine = noise(x / 45, z / 45, 620)
    # The hills: moss from green to ochre, bare rock, scree, snow.
    moss = mix(srgb(76, 92, 36), srgb(146, 116, 42), smooth(0.35, 0.66, 0.6 * big + 0.4 * mid + 0.00022 * h))
    rock = mix(srgb(66, 60, 56), srgb(104, 94, 86), smooth(0.3, 0.75, mid))
    bare = np.clip(smooth(0.62, 1.05, slope) + smooth(520, 1050, h + 500 * (mid - 0.5)) + smooth(0.0, 0.75, -hollow) * smooth(0.22, 0.5, slope), 0, 1)
    c = mix(moss, rock, bare)
    c = mix(c, np.broadcast_to(srgb(52, 42, 34), c.shape), 0.65 * smooth(0.35, 1.3, -hollow) * smooth(0.12, 0.4, slope))
    lie = h + 420 * (mid - 0.5) + 520 * (big - 0.5) - 260 * hollow
    snow = smooth(1150, 1330, lie) * (1 - smooth(0.62, 0.95, slope - 0.12 * fine))
    # Lower, only what the gullies keep.
    snow = np.maximum(snow, 0.9 * smooth(820, 1020, lie) * smooth(0.75, 1.15, -hollow))
    c = mix(c, np.broadcast_to(srgb(236, 240, 247), c.shape), snow)
    # The floor: turf, drier rises, silt and gravel by the water.
    turf = mix(srgb(72, 90, 38), srgb(114, 104, 48), smooth(0.42, 0.68, 0.5 * big + 0.5 * mid))
    turf = mix(turf, np.broadcast_to(srgb(92, 72, 46), turf.shape), 0.75 * smooth(0.55, 0.72, fbm(x / 900, z / 900, 630, 4)))
    # Pasture on the airport's own land, as its fields are (Landscape.cs).
    near = 1 - smooth(900, 1700, relief.home(x, z) + 700 * (mid - 0.5))
    turf = mix(turf, mix(srgb(98, 110, 62), srgb(112, 122, 70), mid), near)
    silt = srgb(166, 156, 142)
    bars = smooth(0.47, 0.6, fbm(x / 700, z / 1100, 640, 4))
    shore = (1 - smooth(3, 14 + 95 * bars, d)) * smooth(0.1, 0.7, belt + 0.4 * mid) * (0.45 + 0.55 * bars)
    turf = mix(turf, np.broadcast_to(silt, turf.shape), 0.8 * shore)
    floor = 1 - smooth(-60, 130, out + 160 * (mid - 0.5))
    c = mix(c, turf, floor)
    return dict(h=h, normal=normal, open=open_, water=np.clip(d, -FAR, FAR), colour=np.clip(c, 0, 1), floor=floor, out=out)


def creeks(n=2048, tile=2400.0):
    """The floor's repeating detail over `tile` m: metres outside a creek
    (red), the turf's lumps (green) and, on a tile of their own scale, the
    clouds (blue)."""
    s = (np.arange(n, dtype=np.float32) + 0.5) / n
    u, v = np.meshgrid(s, s)

    def level(cells, seed, width, octaves, warp):
        cu, cv = cells
        def f(a, b):
            w1 = fbm(a * 5, b * 5, seed + 1, 3, 5) - 0.5
            w2 = fbm(a * 5, b * 5, seed + 2, 3, 5) - 0.5
            return _torus(a * cu + warp * w1, b * cv + warp * w2, seed, cu, cv, octaves) - 0.5
        e = 0.5 / n
        q = f(u, v)
        g = np.hypot((f(u + e, v) - q) / e, (f(u, v + e) - q) / e) / tile
        return np.abs(q) / np.maximum(g, 0.15 * max(cells) / tile) - width

    d = np.minimum(level((5, 14), 700, 2.6, 3, 1.5), level((9, 26), 720, 1.2, 2, 1.8))
    return d, fbm(u * 60, v * 60, 740, 4, 60), fbm(u * 4, v * 4, 750, 5, 4)


def _torus(x, z, seed, wu, wv, octaves):
    out, amp, total = np.zeros(x.shape, np.float32), 1.0, 0.0
    for o in range(octaves):
        f = 2**o
        out += amp * _noise2(x * f, z * f, seed + 17 * o, wu * f, wv * f)
        total += amp
        amp *= 0.45
    return out / total


@njit(parallel=True, cache=True)
def _noise2(x, z, seed, wu, wv):
    out = np.empty(x.shape, np.float32)
    for r in prange(x.shape[0]):
        for c in range(x.shape[1]):
            px, pz = x[r, c], z[r, c]
            i, j = int(math.floor(px)), int(math.floor(pz))
            u, v = px - i, pz - j
            i1, j1 = (i + 1) % wu, (j + 1) % wv
            i, j = i % wu, j % wv
            a = u * u * u * (u * (u * 6 - 15) + 10)
            b = v * v * v * (v * (v * 6 - 15) + 10)
            y0 = relief._slope(i, j, seed, u, v) * (1 - a) + relief._slope(i1, j, seed, u - 1, v) * a
            y1 = relief._slope(i, j1, seed, u, v - 1) * (1 - a) + relief._slope(i1, j1, seed, u - 1, v - 1) * a
            out[r, c] = 0.5 + 0.72 * (y0 * (1 - b) + y1 * b)
    return out
