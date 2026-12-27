"""The land's shape: where it may rise, then rain and rivers at work on it.

A valley along the final: its floor flat under the approach, the airport on it,
mountains either side and across its far end. x is east and z north of the
threshold, m, as in the Unity scene."""
import heapq
import math

import numpy as np
from numba import njit, prange

SIZE = 51200.0  # the land's side, m
X0, Z0 = -25600.0, -30000.0  # its south-west corner
NM = 1852.0
TOP = 2100.0  # the highest peaks, about


def grid(n):
    """x and z at the n x n samples, corner to corner."""
    s = np.arange(n, dtype=np.float32) / (n - 1) * SIZE
    return np.meshgrid(X0 + s, Z0 + s)


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


# ---- Noise ----


@njit(cache=True)
def _hash(i, j, s):
    h = (i * 374761393 + j * 668265263 + s * 1442695041) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFFFF) / 16777216.0


@njit(cache=True)
def _slope(i, j, s, u, v):
    a = 6.2831853 * _hash(i, j, s)
    return math.cos(a) * u + math.sin(a) * v


@njit(parallel=True, cache=True)
def noise(x, z, seed, wrap=0):
    """Gradient noise, 0..1 about a half, a lump or so a unit, repeating every
    `wrap` units if not 0."""
    out = np.empty(x.shape, np.float32)
    for r in prange(x.shape[0]):
        for c in range(x.shape[1]):
            px, pz = x[r, c], z[r, c]
            i, j = int(math.floor(px)), int(math.floor(pz))
            u, v = px - i, pz - j
            i1, j1 = i + 1, j + 1
            if wrap:
                i, j, i1, j1 = i % wrap, j % wrap, i1 % wrap, j1 % wrap
            a = u * u * u * (u * (u * 6 - 15) + 10)
            b = v * v * v * (v * (v * 6 - 15) + 10)
            y0 = _slope(i, j, seed, u, v) * (1 - a) + _slope(i1, j, seed, u - 1, v) * a
            y1 = _slope(i, j1, seed, u, v - 1) * (1 - a) + _slope(i1, j1, seed, u - 1, v - 1) * a
            out[r, c] = min(1.0, max(0.0, 0.5 + 0.72 * (y0 * (1 - b) + y1 * b)))
    return out


def fbm(x, z, seed, octaves=5, wrap=0, gain=0.5):
    """Octaves of it, each turned from the last so no direction shows."""
    out, amp, total = np.zeros(x.shape, np.float32), 1.0, 0.0
    for o in range(octaves):
        f = 2**o
        c, s = (1, 0) if wrap else (math.cos(1.1 * o), math.sin(1.1 * o))
        out += amp * noise((x * c - z * s) * f + 0.37 * o, (x * s + z * c) * f + 0.71 * o, seed + 17 * o, wrap * f)
        total += amp
        amp *= gain
    return out / total


# ---- Where it may rise ----


def approaches():
    """Every approach Setup offers, as (x, z, height) points: the starts of
    interceptGeometry (sim/headless/scenarios.ts), level at 3,000 ft or the
    glideslope's height where they join, then down the glideslope."""
    pts = []
    for dist in np.arange(2, 15.01, 0.5):
        for angle in range(0, 91, 10):
            th = math.radians(angle)
            lead = min(3.0, 0.4 * dist) if angle else 0.0
            off = lead * math.sin(th)
            along = math.sqrt(dist * dist - off * off)
            join = along - lead * math.cos(th)
            level = min(914.0, (join * NM - 700 + 300) * math.tan(math.radians(3)))
            for t in np.linspace(0, 1, 13):
                a = along + (join - along) * t
                for side in (-1, 1):
                    pts.append((side * off * (1 - t) * NM, -a * NM, level))
    for a in np.arange(0, 28000, 250.0):
        pts.append((0.0, -a, min(914.0, (a + 300) * math.tan(math.radians(3)))))
    return np.array(pts, np.float32)


def ceiling(n):
    """How high the land may be at each sample, m: well under the ways onto
    the final, low under a go-around, and otherwise free."""
    x, z = grid(n)
    cap = np.full(x.shape, 9999, np.float32)
    step = SIZE / (n - 1)
    r = int(1500 / step) + 1
    for px, pz, h in approaches():
        c, w = round((px - X0) / step), round((pz - Z0) / step)
        s = np.s_[max(0, w - r):max(0, w + r + 1), max(0, c - r):max(0, c + r + 1)]
        near = (x[s] - px) ** 2 + (z[s] - pz) ** 2 < 1500**2
        cap[s] = np.where(near, np.minimum(cap[s], max(0.0, 0.62 * h - 60)), cap[s])
    # A go-around climbs to 3,000 ft and is over 14 km on.
    ahead = (np.abs(x) < 2600 + 0.1 * np.maximum(z, 0)) & (z > 0) & (z < 16500)
    return np.where(ahead, np.minimum(cap, 420), cap)


# The side valleys, the ice's old ways in: their middle lines, half widths.
BRANCHES = [
    ([(-2500, -7600), (-8000, -5200), (-15500, -7400)], 650),
    ([(2500, -14500), (9000, -17600), (17000, -15200)], 750),
    ([(3500, 7600), (8500, 9200), (13500, 15500)], 700),
    ([(-2500, 10500), (-6800, 15000), (-7600, 21500)], 600),
]


# The airport's own country (Landscape.cs's Home, the same figures): fields,
# towns and roads, with nothing wild on it.
def home(x, z):
    """Metres outside its middle."""
    return np.hypot(np.maximum(np.abs(x + 150) - 1700, 0), np.maximum(np.maximum(-2900 - z, z - 5200), 0))


# The road through the valley (Landscape.cs's Motorway), kept dry.
ROAD = [(-9800, -5700), (-8000, -5200), (-5200, -6300), (-2900, -6300), (-1500, -4600), (-1300, 0), (-1300, 6000), (-2000, 9300), (-4200, 12300), (-6800, 15000), (-7600, 21500)]


def valley(x, z):
    """How far outside the valley's flat floor, m (under 0 on it): round the
    airport and all along the final, with bays and spurs, closing under the
    mountains ahead."""
    wob = (fbm(x / 4200, z / 4200, 5, 5) - 0.5) * 2
    half = 2500 + 2100 * smooth(-10500, -4500, z) * (1 - smooth(5500, 13500, z)) + 700 * smooth(-14000, -20000, z)
    side = np.abs(x + 500 * np.sin(z / 4300)) - half
    end = z - 12500 + 0.16 * np.abs(x)
    out = np.maximum(side, end)
    for line, w in BRANCHES:
        for (x0, z0), (x1, z1) in zip(line, line[1:]):
            dx, dz = x1 - x0, z1 - z0
            t = np.clip(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0, 1)
            out = np.minimum(out, np.hypot(x - x0 - t * dx, z - z0 - t * dz) - w)
    return out - 2400 * wob


def uplift(n):
    """How fast each sample rises, 0..1 or so, and the flat ground."""
    from scipy.ndimage import gaussian_filter, minimum_filter

    x, z = grid(n)
    step = SIZE / (n - 1)
    wx = x + 1500 * (fbm(x / 2600, z / 2600, 21, 3) - 0.5)
    wz = z + 1500 * (fbm(x / 2600, z / 2600, 22, 3) - 0.5)
    out = valley(x, z)
    cap = minimum_filter(np.minimum(ceiling(n), TOP * 1.3), 2 * int(900 / step) + 1)
    cap = gaussian_filter(cap, 600 / step)
    i = np.clip((wz - Z0) / step, 0, n - 1).astype(int)
    j = np.clip((wx - X0) / step, 0, n - 1).astype(int)
    massif = fbm(x / 7000 + 3.1, z / 7000 + 8.2, 40, 4)
    cap = np.minimum(cap, cap[i, j])
    up = cap / TOP * (0.5 + 1.1 * smooth(0.3, 0.7, massif))
    # The low ground beside the final: hills and hollows, not a shelf.
    ridge = 1 - 2 * np.abs(fbm(x / 3300, z / 3300, 41, 3) - 0.5)
    up = up * (1 + (1 - smooth(500, 1200, cap)) * (0.1 + 2.1 * smooth(0.55, 0.97, ridge) - 1))
    return (up * (0.25 + 0.75 * smooth(0, 5000, out))).astype(np.float32), out <= 0


# ---- Rain and rivers ----


@njit(cache=True)
def _fill(h, base, eps):
    """Every hollow filled to where it spills (Barnes's priority flood)."""
    n, m = h.shape
    done = base.copy()
    heap = [(0.0, 0, 0)]
    heap.pop()
    for i in range(n):
        for j in range(m):
            if done[i, j]:
                heapq.heappush(heap, (np.float64(h[i, j]), i, j))
    while heap:
        y, i, j = heapq.heappop(heap)
        for di in range(-1, 2):
            for dj in range(-1, 2):
                a, b = i + di, j + dj
                if 0 <= a < n and 0 <= b < m and not done[a, b]:
                    done[a, b] = True
                    if h[a, b] < y + eps:
                        h[a, b] = y + eps * (1 + 0.6 * _hash(a, b, 3))
                    heapq.heappush(heap, (np.float64(h[a, b]), a, b))


@njit(cache=True)
def _off(i, j, s):
    return 0.86 * (_hash(i, j, 900 + s) - 0.5)


@njit(parallel=True, cache=True)
def _regrid(h):
    """The heights at the grid's own points, from the samples about them."""
    n, m = h.shape
    out = h.copy()
    for i in prange(1, n - 1):
        for j in range(1, m - 1):
            total = weight = 0.0
            for a in range(i - 1, i + 2):
                for b in range(j - 1, j + 2):
                    d = (a + _off(a, b, 1) - i) ** 2 + (b + _off(a, b, 2) - j) ** 2
                    w = math.exp(-d * 2.6)
                    total += w * h[a, b]
                    weight += w
            out[i, j] = total / weight
    return out


@njit(cache=True)
def _route(h, base, seed):
    """Each sample's way down, and the samples from the lowest up. The samples
    stand off the grid's points by chance (_off), or its eight ways would show
    in the rivers."""
    n, m = h.shape
    rec = np.empty(n * m, np.int64)
    length = np.ones(n * m, np.float32)
    for i in range(n):
        for j in range(m):
            k = i * m + j
            rec[k] = k
            if base[i, j]:
                continue
            best = 0.0
            for di in range(-1, 2):
                for dj in range(-1, 2):
                    a, b = i + di, j + dj
                    if (di or dj) and 0 <= a < n and 0 <= b < m:
                        l = math.hypot(di + _off(a, b, 1) - _off(i, j, 1), dj + _off(a, b, 2) - _off(i, j, 2))
                        s = (h[i, j] - h[a, b]) / l * (0.85 + 0.3 * _hash(a * 7 + i, b * 5 + j, seed))
                        if s > best:
                            best, rec[k], length[k] = s, a * m + b, l
    return rec, length, np.argsort(h.ravel())


@njit(cache=True)
def _wear(h, rec, length, order, up, k, dt, step, m):
    """One step of uplift against the rivers' wear (Braun and Willett's
    implicit scheme for the stream power law)."""
    flat = h.ravel()
    area = np.ones(flat.size, np.float32) * step * step
    for q in order[::-1]:
        if rec[q] != q:
            area[rec[q]] += area[q]
    u, kk = up.ravel(), k.ravel()
    for q in order:
        if rec[q] == q:
            continue
        f = kk[q] * dt * area[q] ** m / (length[q] * step)
        flat[q] = (flat[q] + dt * u[q] + f * flat[rec[q]]) / (1 + f)
    return area.reshape(h.shape)


@njit(cache=True)
def _slump(h, base, talus, step, rounds):
    """Scree: what is steeper than it can stand falls to its foot."""
    n, m = h.shape
    for r in range(rounds):
        for i in range(1, n - 1):
            for j in range(1, m - 1):
                if base[i, j]:
                    continue
                low, a, b, l = h[i, j], i, j, 1.0
                for di in range(-1, 2):
                    for dj in range(-1, 2):
                        q = 1.41421356 if di and dj else 1.0
                        if h[i, j] - h[i + di, j + dj] > talus[i, j] * step * q and h[i + di, j + dj] < low:
                            low, a, b, l = h[i + di, j + dj], i + di, j + dj, q
                if low < h[i, j]:
                    over = (h[i, j] - low - talus[i, j] * step * l) * 0.25
                    h[i, j] -= over
                    if not base[a, b]:
                        h[a, b] += over


def erode(levels=((257, 260), (513, 70), (1025, 18)), log=print):
    """The mountains at 50 m, and the catchment above each sample, m2."""
    from scipy.ndimage import zoom

    h = None
    for n, rounds in levels:
        x, z = grid(n)
        step = SIZE / (n - 1)
        up, base = uplift(n)
        k = 0.55 + 0.9 * fbm(x / 2300, z / 2300, 60, 4)
        if h is None:
            h = up * 40 + 8 * fbm(x / 700, z / 700, 80, 3)
        else:
            h = _regrid(h)
            h = zoom(h, n / h.shape[0], order=1)[:n, :n].astype(np.float32)
            h += 14 * (fbm(x / (step * 5), z / (step * 5), 90 + n, 2) - 0.5) * np.clip(h / 100, 0, 1)
        h = np.where(base, 0, np.maximum(h, 0.1)).astype(np.float32)
        h, base = np.ascontiguousarray(h), np.ascontiguousarray(base)
        talus = (0.8 + 0.5 * fbm(x / 1500, z / 1500, 70, 3)).astype(np.float32)
        for t in range(rounds):
            _fill(h, base, 0.02)
            rec, length, order = _route(h, base, t)
            area = _wear(h, rec, length, order, (up * 4.2).astype(np.float32), (k * 0.024).astype(np.float32), 1.0, step, 0.45)
            if t % 4 == 3:
                _slump(h, base, talus, step, 2)
        log(f"{n}: {h.max():.0f} m, median of the hills {np.median(h[~base]):.0f}")
    # Whatever still stands too high for the aircraft, brought under.
    h, cap = _regrid(h), ceiling(levels[-1][0])
    h = np.where(h > 0.7 * cap, cap * (0.7 + 0.28 * np.tanh((h / np.maximum(cap, 1) - 0.7) / 0.28)), h)
    return h.astype(np.float32), _regrid(area)
