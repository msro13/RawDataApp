"""Bake the user's "A320 Part Cockpit" for the A320's live 3D cockpit.

Run python scripts/aircraft/bake-a320-cockpit.py /path/to/scene.usdc
(or the .usdz) with usd-core, numpy, scipy and Pillow. The model, by
CloudHub on Sketchfab (CC BY 4.0), is a panel kit: every cutout is empty.
This writes components/flightgame/cockpit/a320.data.json: the panels and
levers at true scale in the app's cockpit frame, and every cutout's place
on its panel, which a320Fittings.ts fills with its instrument.

The frame: metres, x to the right, y up from the floor, z aft. The kit
is drawn at 1.92 times life size (an MCDU is 146 mm across).
"""
import base64
from collections import defaultdict
import gzip
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageDraw
from pxr import Usd, UsdGeom
from scipy import ndimage

SCALE = 0.52 / 100
CENTRE = -52.25  # the kit's middle, across
# The kit hangs its overhead panel low, 0.3 m over the glareshield: set it
# where the A350's deck has it, over the pilots' heads and the eyes' level.
OVERHEAD = np.array([0, .25, .07])

# The trolley under the kit, its electronics, wiring and wooden cores:
# nothing a pilot sees.
HIDDEN = (
    'roulette', 'Group4/', 'Group5/', 'Group34/', 'Group35/', 'Group66/', 'Group73/', 'Group413/',
    'Group322/', 'Group391/', 'Group339/', 'Group360/', 'Group364/', 'Group389/', 'Group362/', 'Group387/',
    'Group80/', 'Group82/', 'Spectrol', 'G_15D',
    'Group131/Group132', 'Group131/Group139', 'Group131/Group169', 'Group131/Group197', 'Group131/Group229',
    'Group131/Group234', 'Group131/Group260', 'Group131/Group161', 'Group131/Group163', 'Group131/Group165',
    'Group131/Group167', 'Group131/Group195', 'Group131/Group227',
)
# The thrust levers' sensor lamps, by their materials.
LAMPS = {'Color_A01', 'Color_I01'}

DARK = 'Color_I19 Stone_Vein_Gray Color_008 Color_009_1 FrontColor Color_M08 Color_007_1 Blinds_Vertical_Stripe_Gray ' \
       'Sketchy_Lines_Wavy_Vertical Color_I25 Color_006 Color_000 Color_007'.split()
WOOD = 'Wood_OSB_1 Wood_OSB_2 Birch_Plywood2 Metal_Corrogated_Shiny'.split()
STEEL = 'Metal_Corrogated_Shiny_1 Metal_Aluminum_Anodized_1 Screw_Threads1'.split()


def paint(mat):
    """The paint of a material: its index in PAINTS."""
    if mat in DARK:
        return 1
    if mat in WOOD:
        return 2
    if mat in STEEL:
        return 3
    if mat == 'Color_A06':
        return 4
    if mat in ('Color_000_3', 'Color_001'):
        return 5
    return 6 if mat == 'Color_I20' else 0


PAINTS = ['panel', 'black', 'core', 'steel', 'red', 'white', 'frame']

MAIN, PEDESTAL, FLAT = (0, .334, .943), (0, .986, .166), (0, 1, 0)
CEILING, CEILING_L, CEILING_R = (0, -.939, .343), (.087, -.936, .342), (-.087, -.936, .342)
PANELS = {
    'main': (('Group33/', 'Group32/', 'Group37/'), MAIN),
    'ventL': (('Group30/',), MAIN), 'ventR': (('Group31/',), MAIN),
    'fcu': (('Group64/',), MAIN), 'efisL': (('Group67/',), MAIN), 'efisR': (('Group65/',), MAIN),
    'wingL': (('Group70/',), MAIN), 'wingR': (('Group69/',), MAIN),
    'mcduL': (('Group427/',), PEDESTAL), 'mcduR': (('Group409/',), PEDESTAL),
    'rmpL': (('Group416/',), PEDESTAL), 'rmpR': (('Group404/',), PEDESTAL),
    'acpL': (('ACP_1_2/',), PEDESTAL), 'acpR': (('ACP_1_1/',), PEDESTAL),
    'lightL': (('Group432/',), PEDESTAL), 'lightR': (('Group424/',), PEDESTAL),
    'radar': (('Radar_1_1/',), PEDESTAL), 'atc': (('Group420/',), PEDESTAL),
    'switching': (('Group438/',), PEDESTAL), 'ecam': (('Group400/',), PEDESTAL),
    'engine': (('Group131/Panel_Engine_1_1',), PEDESTAL),
    'aft': (('Group268/',), FLAT),
    'fuelHyd': (('Group85/Group89/',), CEILING), 'fire': (('Group85/Group98/',), CEILING),
    'elec': (('Group85/Group110/',), CEILING), 'air': (('Group85/Group116/',), CEILING),
    'lights': (('Group85/Group113/',), CEILING), 'blankC': (('Group85/Group95/',), CEILING),
    'blankL': (('Group85/Group101/',), CEILING_L), 'leftOps': (('Group85/Group104/',), CEILING_L),
    'adirs': (('Group85/Group119/',), CEILING_L), 'fltL': (('Group85/Group122/',), CEILING_L),
    'blankR': (('Group85/Group92/',), CEILING_R), 'rightOps': (('Group85/Group107/',), CEILING_R),
    'fltR': (('Group85/Group86/',), CEILING_R),
    'acp3': (('Group85/ACP1/',), CEILING_R), 'rmp3': (('Group85/Radio1/',), CEILING_R),
}


# The trim wheels' two white bands, as angles forward of the top round the
# rim's own centre (y, z).
WHEELS, RIM = ('Group320/', 'Group396/'), (.3732, .3267)
BANDS = ((.62, .9), (-.78, -.5))


def banded(pos, nor, tri):
    """A trim wheel cut across at its bands' edges, and which of its
    triangles lie in them."""
    pos, nor, tri = list(map(tuple, pos)), list(map(tuple, nor)), [tuple(t) for t in tri]
    for edge in (k for band in BANDS for k in band):
        n = np.array([0, np.sin(edge), np.cos(edge)])  # across the rim there
        side = [float(np.array(p) @ n - np.array([0, *RIM]) @ n) for p in pos]
        new, out = {}, []

        def cut(a, b):
            key = min(a, b), max(a, b)
            if key not in new:
                k = side[a] / (side[a] - side[b])
                new[key] = len(pos)
                pos.append(tuple(np.array(pos[a]) * (1 - k) + np.array(pos[b]) * k))
                m = np.array(nor[a]) * (1 - k) + np.array(nor[b]) * k
                nor.append(tuple(m / max(np.linalg.norm(m), 1e-9)))
            return new[key]
        for t in tri:
            above = [side[i] > 0 for i in t]
            if all(above) or not any(above):
                out.append(t)
                continue
            lone = above.index(sum(above) == 1)
            a, b, c = t[lone], t[(lone + 1) % 3], t[(lone + 2) % 3]
            p, q = cut(a, b), cut(a, c)
            out += [(a, p, q), (p, b, c), (p, c, q)]
        tri = out
    pos, nor, tri = np.array(pos), np.array(nor), np.array(tri)
    mid = pos[tri].mean(1) - [0, *RIM]
    a = np.arctan2(-mid[:, 2], mid[:, 1])
    return pos, nor, tri, np.any([(a > lo) & (a < hi) for lo, hi in BANDS], axis=0)


def encode(data):
    return base64.b64encode(gzip.compress(data, mtime=0)).decode('ascii')


def read(path):
    stage = Usd.Stage.Open(str(path))
    cache = UsdGeom.XformCache()
    meshes = []
    for prim in stage.Traverse():
        if not prim.IsA(UsdGeom.Mesh):
            continue
        name = str(prim.GetPath()).split('RootNode/')[1].replace('Model/', '')
        mat = prim.GetRelationship('material:binding').GetTargets()[0].name
        if name.startswith(HIDDEN) or '/roulette' in name or mat in LAMPS or (name.startswith('Mesh418') and mat == 'FrontColor'):
            continue
        mesh = UsdGeom.Mesh(prim)
        m = np.array(cache.GetLocalToWorldTransform(prim))
        pos = np.array(mesh.GetPointsAttr().Get(), float) @ m[:3, :3] + m[3, :3]
        nor = np.array(mesh.GetNormalsAttr().Get(), float) @ np.linalg.inv(m[:3, :3]).T
        nor /= np.maximum(np.linalg.norm(nor, axis=1), 1e-9)[:, None]
        tri = np.array(mesh.GetFaceVertexIndicesAttr().Get()).reshape(-1, 3)
        assert set(mesh.GetFaceVertexCountsAttr().Get()) == {3}
        # The kit faces along its x axis: turn it to look along -z.
        turn = lambda v: np.c_[-v[:, 2], v[:, 1], v[:, 0]]
        pos = turn(pos - [0, 0, CENTRE]) * SCALE
        nor = turn(nor)
        if name.startswith('Group131/'):
            # The engine panel hangs exploded over the pedestal: set it
            # down behind the thrust quadrant, on the pedestal's slope.
            a = np.arctan2(.166, .986)
            r = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
            up, aft = np.array([0, .986, .166]), np.array([0, -.166, .986])
            pos = (pos - [-.020, .762, .482]) @ r.T + [-.0025, 0, 0] + .4445 * up + .410 * aft
            nor = nor @ r.T
        elif name.startswith('Group85/'):
            pos = pos + OVERHEAD
        meshes.append((name, mat, pos, nor, tri))
    return meshes


def bare(pos):
    """The kit's two boxes for side consoles: a320Shell.ts has the real ones."""
    return len(pos) and np.abs(pos[:, 0]).min() > .77 and pos[:, 1].max() < .49


def motion(name, pos):
    if name.startswith(('Group340/', 'Group366/')):
        return 'thrust'
    if name.startswith('Group268/Speed_Brake') and pos[:, 1].max() > .368:
        return 'speedbrake'
    return ''


STEP = .00025


def cutouts(meshes, prefixes, normal):
    """The openings through a panel's plates, from a drawing of them at a
    quarter of a millimetre: [x, y, width, height, round] in mm on the
    panel, and the panel's frame."""
    n = np.array(normal, float)
    n /= np.linalg.norm(n)
    u = np.array([1., 0, 0]) - n[0] * n
    u /= np.linalg.norm(u)
    v = np.cross(n, u)
    faces = []
    for name, _, pos, _, tri in meshes:
        if not name.startswith(prefixes):
            continue
        p = pos[tri]
        c = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
        a = np.linalg.norm(c, axis=1)
        k = (a > 1e-12) & (c @ n > .995 * a)
        faces.append((p[k], a[k] / 2))
    p = np.concatenate([f[0] for f in faces])
    area = np.concatenate([f[1] for f in faces])
    depth = p.mean(1) @ n
    layers = defaultdict(float)
    for d, a in zip(np.round(depth * 2000) / 2000, area):
        layers[d] += a
    front = max(d for d, a in layers.items() if a > .25 * max(layers.values()))
    p = p[(depth < front + .0006) & (depth > front - .006)]
    q = np.stack([p @ u, p @ v], -1)
    lo, hi = q.min((0, 1)), q.max((0, 1))
    w, h = (np.ceil((hi - lo) / STEP) + 3).astype(int)
    image = Image.new('1', (int(w), int(h)))
    draw = ImageDraw.Draw(image)
    for t in (q - lo) / STEP + 1:
        draw.polygon([tuple(c) for c in t], fill=1, outline=1)
    label, _ = ndimage.label(~np.array(image))
    outside = set(np.r_[label[0], label[-1], label[:, 0], label[:, -1]])
    holes = []
    for i, s in enumerate(ndimage.find_objects(label), 1):
        size = (label[s] == i).sum() * STEP * STEP
        if i in outside or size < 6e-6:
            continue
        a, b = [(k.stop - k.start) * STEP for k in s][::-1]
        x, y = [(k.start + k.stop) / 2 * STEP - STEP + o for k, o in zip(s[::-1], lo)]
        holes.append([x * 1000, y * 1000, a * 1000, b * 1000, int(size / a / b < .9)])
    # Rows from the top, each from the left.
    holes.sort(key=lambda c: -c[1])
    rows = []
    for c in holes:
        if rows and rows[-1][0][1] - c[1] < 3:
            rows[-1].append(c)
        else:
            rows.append([c])
    holes = [[round(k, 1) for k in c] for row in rows for c in sorted(row)]
    # Points on a panel: x u + y v + d n.
    return dict(u=u.round(5).tolist(), v=v.round(5).tolist(), n=n.round(5).tolist(), d=round(float(front) * 1000, 2),
                box=[round(float(k) * 1000, 1) for k in (*lo, *hi)], holes=holes)


def bake(path):
    meshes = read(path)
    panels = {k: cutouts(meshes, *spec) for k, spec in PANELS.items()}
    backs = [(prefixes, np.array(n) / np.linalg.norm(n)) for prefixes, n in PANELS.values()]
    groups = defaultdict(list)
    for name, mat, pos, nor, tri in meshes:
        # A panel's back never shows: leave it out.
        p = pos[tri]
        c = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
        keep = np.linalg.norm(c, axis=1) > 1e-10
        for prefixes, n in backs:
            if name.startswith(prefixes) and not motion(name, pos):
                keep &= c @ n > -.9 * np.linalg.norm(c, axis=1)
        if keep.any() and not bare(pos):
            tri, ink = tri[keep], paint(mat)
            if name.startswith('Group131/Mesh238/'):
                ink = PAINTS.index('white')  # the engines' mode selector
            if name.startswith(WHEELS):
                pos, nor, tri, band = banded(pos, nor, tri)
                groups[motion(name, pos)].append((pos, nor, tri[band], PAINTS.index('white')))
                tri = tri[~band]
            groups[motion(name, pos)].append((pos, nor, tri, ink))
    parts = []
    for part, items in sorted(groups.items()):
        pos, nor, idx, ink, at = [], [], [], [], 0
        for p, n, t, k in items:
            pos.append(p)
            nor.append(n)
            idx.append(t + at)
            ink.append(np.full(len(p), k))
            at += len(p)
        rows = np.c_[np.rint(np.concatenate(pos) * 10000), np.rint(np.concatenate(nor) * 127), np.concatenate(ink)].astype(int)
        used, inverse = np.unique(np.concatenate(idx).ravel(), return_inverse=True)
        rows, again = np.unique(rows[used], axis=0, return_inverse=True)
        index = again.ravel()[inverse.ravel()].reshape(-1, 3)
        index = index[(index[:, 0] != index[:, 1]) & (index[:, 1] != index[:, 2]) & (index[:, 0] != index[:, 2])]
        packed = (index.astype('<u4').tobytes() + rows[:, :3].astype('<i2').tobytes()
                  + rows[:, 3:6].astype('i1').tobytes() + rows[:, 6].astype('u1').tobytes())
        parts.append(dict(motion=part, count=len(rows), indices=index.size, data=encode(packed)))
        lo, hi = rows[:, :3].min(0) / 10000, rows[:, :3].max(0) / 10000
        print(part or 'fixed', len(rows), 'vertices', index.size // 3, 'triangles', lo, hi)
    out = Path(__file__).resolve().parents[2] / 'components/flightgame/cockpit/a320.data.json'
    out.write_text(json.dumps(dict(paints=PAINTS, parts=parts, panels=panels), separators=(',', ':')) + '\n')
    print(sum(len(p['holes']) for p in panels.values()), 'cutouts,', out.stat().st_size, 'bytes')
    return panels


if __name__ == '__main__':
    bake(Path(sys.argv[1]))
