"""The cabin round the A320's panels, and the soft shade over all of it.

Run python scripts/aircraft/bake-a320-cabin.py with numpy, scipy, trimesh
and embreex, after bake-a320-cockpit.py. The user's A320 model is panels
alone, so its windows, lining, ceiling, seats and pedals are those of the
A350's deck (a350.data.json), drawn in to the narrower cockpit: the two
decks then look alike. Every corner's share of open air is worked out by
casting rays, for the cabin and for the A320's own panels, since a phone
cannot afford it live.

Writes components/flightgame/cockpit/a320Cabin.data.json: the cabin's
parts by material, the shade of a320.data.json's vertices in their order,
which of its fixed part's triangles can be seen at all, and a coarse map of it over each panel for the fittings on it.
"""
import base64
import gzip
import json
from collections import defaultdict
from pathlib import Path

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import trimesh

HERE = Path(__file__).resolve().parents[2] / 'components/flightgame/cockpit'

# From the A350's frame to the A320's: down and aft until the glareshields
# meet, so that the pilots' eyes stand as they do in the A350.
MOVE = np.array([0, -.17, .02])
NARROW = .88  # the A320's cockpit across, to the A350's
SEAT_IN = .09  # the seats' and pedals' way inboard, m

# What the A350's own panels take up: x from the middle, y and z.
PANELS = (
    ((0, 1.24), (.58, 1.2), (-.2, .13)),  # the displays and the glareshield's face
    ((0, .34), (-.02, .85), (-.1, 1.4)),  # the pedestal
    ((0, .385), (1.7, 2.4), (.2, 1.6)),  # the overhead panel
    ((0, 1.24), (.92, 1.17), (-.47, .03)),  # the glareshield's hood
    ((0, 1.24), (.1, .72), (-.34, .02)),  # the wall under the displays
)
SEATS = ('Upholstery', 'Sheepskin')


def raw(part):
    return gzip.decompress(base64.b64decode(part['data']))


def read(part, uv=False):
    b = raw(part)
    n, m = part['count'], part['indices']
    idx = np.frombuffer(b, '<u4', m).reshape(-1, 3).astype(int)
    pos = np.frombuffer(b, '<i2', n * 3, m * 4).reshape(-1, 3) / 10000
    nor = np.frombuffer(b, 'i1', n * 3, m * 4 + n * (10 if uv else 6)).reshape(-1, 3) / 127
    return idx, pos, nor


def pieces(idx, pos):
    """Each vertex's connected piece."""
    key = np.unique(np.round(pos * 2000).astype(int), axis=0, return_inverse=True)[1].ravel()
    n = key.max() + 1
    e = key[idx]
    a, b = np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]]
    return connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n)), directed=False)[1][key]


def inside(lo, hi, box):
    (x0, x1), (y0, y1), (z0, z1) = box
    across = max(abs(lo[0]), abs(hi[0]))
    return across <= x1 and lo[1] >= y0 and hi[1] <= y1 and lo[2] >= z0 and hi[2] <= z1


def cabin():
    data = json.loads((HERE / 'a350.data.json').read_text())
    parts = defaultdict(list)
    for part in data['parts']:
        m = data['materials'][part['material']]
        if part['motion'] or m['image'] >= 0:
            continue
        idx, pos, nor = read(part)
        of = pieces(idx, pos)
        face = of[idx[:, 0]]
        for k in np.unique(of):
            p = pos[of == k]
            lo, hi = p.min(0), p.max(0)
            if any(inside(lo, hi, box) for box in PANELS):
                continue
            q, n = pos.copy(), nor.copy()
            # Seats and pedals keep their width and move inboard whole.
            whole = m['name'] in SEATS or (.3 < abs(lo[0] + hi[0]) / 2 < 1.12 and hi[1] < 1.5 and hi[0] - lo[0] < .7)
            if whole:
                q[:, 0] -= np.sign(lo[0] + hi[0]) * SEAT_IN
            else:
                q[:, 0] *= NARROW
                n[:, 0] /= NARROW
                n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
            parts[part['material']].append((q + MOVE, n, idx[face == k]))
    return data['materials'], parts


def weld(items):
    pos, nor, idx, at = [], [], [], 0
    for p, n, t in items:
        used, inv = np.unique(t.ravel(), return_inverse=True)
        pos.append(p[used])
        nor.append(n[used])
        idx.append(inv.reshape(-1, 3) + at)
        at += len(used)
    return np.concatenate(pos), np.concatenate(nor), np.concatenate(idx)


# The longest edges, m: shorter in the ceiling's lining round the overhead
# panel, whose shade there is sharp.
LONGEST, CEILING = .13, .045


def split(pos, nor, idx, longest, ceiling):
    """Halve the long edges, the same on both their faces, until the shade
    has corners enough to fall softly."""
    while True:
        e = np.sort(np.stack([idx, np.roll(idx, -1, 1)], -1), -1).reshape(-1, 2)
        u, inv = np.unique(e, axis=0, return_inverse=True)
        x, y, _ = np.abs(pos[u].mean(1)).T
        most = np.where((x < .5) & (y > 1.5), ceiling, longest)
        cut = np.linalg.norm(pos[u[:, 0]] - pos[u[:, 1]], axis=1) > most
        if not cut.any():
            return pos, nor, idx
        mid = np.full(len(u), -1)
        mid[cut] = len(pos) + np.arange(cut.sum())
        pos = np.r_[pos, pos[u[cut]].mean(1)]
        half = nor[u[cut]].sum(1)
        nor = np.r_[nor, half / np.maximum(np.linalg.norm(half, axis=1), 1e-9)[:, None]]
        out = []
        for t, m in zip(idx, mid[inv.ravel()].reshape(-1, 3)):
            k = (m >= 0).sum()
            if not k:
                out.append(t)
                continue
            if k == 3:
                out += [(t[0], m[0], m[2]), (m[0], t[1], m[1]), (m[2], m[1], t[2]), (m[0], m[1], m[2])]
                continue
            r = int(np.argmax(m >= 0)) if k == 1 else (int(np.argmin(m >= 0)) + 1) % 3
            a, b, c = np.roll(t, -r)
            p, q, _ = np.roll(m, -r)
            out += [(a, p, c), (p, b, c)] if k == 1 else [(p, b, q), (a, p, q), (a, q, c)]
        idx = np.array(out)


def rays(n):
    """Directions over a hemisphere, most toward its top."""
    k = np.arange(n) + .5
    r, a = np.sqrt(k / n), k * np.pi * (1 + 5 ** .5)
    return np.c_[r * np.cos(a), r * np.sin(a), np.sqrt(1 - k / n)]


# Where the deck is looked at from (a320Layout.ts), and a little round it:
# what none of these can see is left out.
EYES = np.array([(s * x, y, z) for s in (-1, 1) for x, y, z in (
    (.555, 1.31, .9), (.62, 1.36, .97), (.49, 1.2, .8), (0, 1.33, 1.74), (.1, 1.25, 1.6), (0, .72, 1.15), (0, 1.47, 1.02), (0, 1.1, .5), (.95, 1.25, 1.02))])


def seen(scene, pos, idx):
    p = pos[idx]
    n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    out = np.zeros(len(idx), bool)
    for w in ((1, 1, 1), (8, 1, 1), (1, 8, 1), (1, 1, 8), (1, 5, 5), (5, 1, 5), (5, 5, 1)):
        q = np.einsum('i,nij->nj', np.array(w) / sum(w), p)
        for eye in EYES:
            k = np.flatnonzero(~out)
            d = eye - q[k]
            far = np.linalg.norm(d, axis=1)
            d /= far[:, None]
            side = np.sign((d * n[k]).sum(1))[:, None]
            o = q[k] + n[k] * side * .0015 + d * .0015
            _, ray, at = scene.intersects_id(o, d, return_locations=True, multiple_hits=False)
            t = np.full(len(k), np.inf)
            t[ray] = np.linalg.norm(at - o[ray], axis=1)
            out[k[t > far - .004]] = True
    return out


REACH = .75  # m: what is further shades nothing


def openness(scene, pos, nor, near, count=96):
    up = np.where(np.abs(nor[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]])
    a = np.cross(up, nor)
    a /= np.maximum(np.linalg.norm(a, axis=1), 1e-9)[:, None]
    b = np.cross(nor, a)
    out = np.zeros(len(pos))
    for x, y, z in rays(count):
        d = a * x + b * y + nor * z
        o = pos + nor * .0015 + d * near
        tri, ray, at = scene.intersects_id(o, d, return_locations=True, multiple_hits=False)
        t = np.full(len(pos), REACH)
        t[ray] = np.minimum(REACH, np.linalg.norm(at - o[ray], axis=1))
        out += t / REACH
    return out / count


def box(lo, hi):
    lo, hi = np.array(lo, float), np.array(hi, float)
    return trimesh.creation.box(hi - lo, trimesh.transformations.translation_matrix((lo + hi) / 2))


def consoles():
    """Stand-ins for the side consoles and the seats' neighbours that
    a320Shell.ts builds."""
    for s in (-1, 1):
        x = sorted((s * .875, s * 1.28))
        yield box((x[0], -.17, .14), (x[1], .70, 1.5))
        yield box((x[0], .70, .15), (x[1], .77, .42))


def encode(b):
    return base64.b64encode(gzip.compress(b, mtime=0)).decode('ascii')


def bake():
    materials, parts = cabin()
    own = json.loads((HERE / 'a320.data.json').read_text())
    cab = {m: split(*weld(items), LONGEST, CEILING if materials[m]['name'] == 'Interior trim' else LONGEST) for m, items in parts.items()}
    kit = [read(p) for p in own['parts']]
    solids = [trimesh.Trimesh(p, t, process=False) for p, _, t in cab.values()]
    solids += [trimesh.Trimesh(p, t, process=False) for t, p, _ in kit] + list(consoles())
    scene = trimesh.util.concatenate(solids).ray
    out = []
    for m, (pos, nor, idx) in sorted(cab.items()):
        # Two-sided paper-thin faces: shade the side the crew sees.
        idx = idx[seen(scene, pos, idx)]
        used, inv = np.unique(idx.ravel(), return_inverse=True)
        pos, nor, idx = pos[used], nor[used], inv.reshape(-1, 3)
        shade = openness(scene, pos, nor, .004)
        rows = np.c_[np.rint(pos * 10000), np.rint(nor * 127), np.rint(shade * 255)].astype(int)
        rows, again = np.unique(rows, axis=0, return_inverse=True)
        index = again.ravel()[idx]
        index = index[(index[:, 0] != index[:, 1]) & (index[:, 1] != index[:, 2]) & (index[:, 0] != index[:, 2])]
        packed = (index.astype('<u4').tobytes() + rows[:, :3].astype('<i2').tobytes()
                  + rows[:, 3:6].astype('i1').tobytes() + rows[:, 6].astype('u1').tobytes())
        k = materials[m]
        out.append(dict(name=k['name'], color=[round(c, 4) for c in k['color']], metal=round(k['metal'], 2), rough=round(k['rough'], 2),
                        count=len(rows), indices=index.size, data=encode(packed)))
        print(k['name'], len(rows), 'vertices', index.size // 3, 'triangles', round(float(shade.mean()), 2))
    shades = [encode(np.rint(openness(scene, p, n, .012) * 255).astype('u1').tobytes()) for _, p, n in kit]
    t, p, _ = kit[0]
    see = seen(scene, p, t)
    print('model', see.sum(), 'of', len(t), 'triangles seen')
    # Over each panel, a grid of it for the knobs and buttons it carries.
    maps = {}
    for name, p in own['panels'].items():
        u, v, n = (np.array(p[k]) for k in 'uvn')
        x0, y0, x1, y1 = p['box']
        w, h = max(2, round((x1 - x0) / 40) + 1), max(2, round((y1 - y0) / 25) + 1)
        x, y = np.meshgrid(np.linspace(x0, x1, w), np.linspace(y0, y1, h))
        at = (x.reshape(-1, 1) * u + y.reshape(-1, 1) * v + (p['d'] + 12) * n) / 1000
        s = openness(scene, at, np.repeat(n[None], len(at), 0), .012)
        maps[name] = dict(w=w, h=h, open=[round(float(k), 2) for k in s])
    path = HERE / 'a320Cabin.data.json'
    path.write_text(json.dumps(dict(parts=out, shades=shades, seen=encode(np.packbits(see).tobytes()), maps=maps), separators=(',', ':')) + '\n')
    print(path.stat().st_size, 'bytes')


if __name__ == '__main__':
    bake()
