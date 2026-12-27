"""The land as triangles: many where it is rough and near where aircraft fly,
few elsewhere, with no seams between (a right-triangulated irregular network,
Evans and others 2001, as Mapbox's Martini builds it)."""
import math

import numpy as np
from numba import njit

import relief


@njit(cache=True)
def _errors(h, scale):
    """How far off each split point's height is without it, a share of what
    may pass there, and never less than its children's."""
    size = h.shape[0]
    tile = size - 1
    err = np.zeros((size, size), np.float32)
    small = tile * tile * 2 - 2
    parents = small - tile * tile
    for i in range(small - 1, -1, -1):
        k = i + 2
        ax = ay = bx = by = cx = cy = 0
        if k & 1:
            bx = by = cx = tile
        else:
            ax = ay = cy = tile
        while (k >> 1) > 1:
            k >>= 1
            mx, my = (ax + bx) >> 1, (ay + by) >> 1
            if k & 1:
                bx, by, ax, ay = ax, ay, cx, cy
            else:
                ax, ay, bx, by = bx, by, cx, cy
            cx, cy = mx, my
        mx, my = (ax + bx) >> 1, (ay + by) >> 1
        ex, ey = mx + my - ay, my + ax - mx
        e = abs((h[ay, ax] + h[by, bx]) / 2 - h[my, mx]) * scale[my, mx]
        e = max(e, err[my, mx])
        if i < parents:
            e = max(e, err[(ay + ey) >> 1, (ax + ex) >> 1], err[(by + ey) >> 1, (bx + ex) >> 1])
        err[my, mx] = e
    return err


@njit(cache=True)
def _triangles(err, limit):
    tile = err.shape[0] - 1
    out = [(0, 0, 0, 0, 0, 0)]
    out.pop()
    stack = [(0, 0, tile, tile, tile, 0), (tile, tile, 0, 0, 0, tile)]
    while stack:
        ax, ay, bx, by, cx, cy = stack.pop()
        mx, my = (ax + bx) >> 1, (ay + by) >> 1
        if abs(ax - cx) + abs(ay - cy) > 1 and err[my, mx] > limit:
            stack.append((cx, cy, ax, ay, mx, my))
            stack.append((bx, by, cx, cy, mx, my))
        else:
            out.append((ax, ay, bx, by, cx, cy))
    return out


def build(h, sink, target=90000, cell=6400.0, log=print):
    """The land's meshes by cells `cell` m square: [(vertices, triangles)].
    `h`: heights at 2^k + 1 samples a side; `sink`: how far to lower each."""
    n = h.shape[0]
    x, z = relief.grid(n)
    # The nearest an aircraft comes: over the final and the go-around.
    away = np.hypot(np.maximum(np.abs(x) - 2500, 0), np.maximum(np.maximum(-28000 - z, z - 9000), 0))
    err = _errors(h.astype(np.float32), (1 / np.maximum(away, 1200)).astype(np.float32))
    lo, hi = 1e-5, 1.0
    while hi / lo > 1.02:
        mid = math.sqrt(lo * hi)
        if len(_triangles(err, mid)) > target:
            lo = mid
        else:
            hi = mid
    t = np.array(_triangles(err, hi), np.int32).reshape(-1, 3, 2)
    log(f"{len(t)} triangles, off by {hi * 1000:.1f} m a km away")
    y = h - sink
    at = t.reshape(-1, 2)
    p = np.stack([x[at[:, 1], at[:, 0]], y[at[:, 1], at[:, 0]], z[at[:, 1], at[:, 0]]], -1).astype(np.float32).reshape(-1, 3, 3)
    up = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])[:, 1]
    p[up < 0] = p[up < 0][:, ::-1]  # clockwise from above, as Unity has them
    which = np.floor(p.mean(1)[:, [0, 2]] / cell).astype(int)
    out = []
    for c in np.unique(which, axis=0):
        q = p[(which == c).all(1)].reshape(-1, 3)
        v, i = np.unique(q, axis=0, return_inverse=True)
        out.append((v, i.reshape(-1).astype(np.int32)))
    return out
