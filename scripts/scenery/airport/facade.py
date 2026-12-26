"""What stands behind the terminal's glass: real rooms, lit, rendered straight
on by Blender into one texture whose rows repeat every 48 m (model.py's ROWS):
the departures hall, the pier's lounge and the ramp level's baggage hall. Its
alpha is the window frames. Run by bake.py."""
import math
import tempfile

import bpy
import numpy as np

from model import BAY, ROWS

W, H = 2048, 1024
ROOMS = {"hall": 8.6, "pier": 5.0, "ground": 4.1}  # metres high


def material(name, col, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = 0.6
    if emit:
        b.inputs["Emission Color"].default_value = (*col, 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


def box(c, s, mat, spin=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=(0, 0, spin))
    o = bpy.context.object
    o.scale = s
    o.data.materials.append(mat)
    return o


def room(kind, h):
    """x across (0..48, its things repeated either side), y inward, z up."""
    rnd = np.random.default_rng({"hall": 3, "pier": 8, "ground": 12}[kind])
    M = lambda n, c, e=0.0: material(f"{kind}-{n}", c, e)
    wall, floor, ceil = M("wall", (0.62, 0.58, 0.52)), M("floor", (0.42, 0.40, 0.38)), M("ceil", (0.78, 0.77, 0.74))
    dark, seat, wood = M("dark", (0.05, 0.05, 0.06)), M("seat", (0.05, 0.09, 0.16)), M("wood", (0.36, 0.20, 0.10))
    white, steel = M("white", (0.8, 0.8, 0.78)), M("steel", (0.45, 0.46, 0.48))
    warm, cool = M("warm", (1.0, 0.80, 0.55), 9.0), M("cool", (0.85, 0.93, 1.0), 9.0)
    screen, yellow = M("screen", (0.25, 0.5, 0.9), 2.5), M("yellow", (1.0, 0.72, 0.12), 2.2)
    shop = [M(f"shop{i}", c, 0.7) for i, c in enumerate([(0.55, 0.24, 0.10), (0.62, 0.48, 0.28), (0.16, 0.26, 0.30), (0.70, 0.62, 0.50)])]
    deep = {"hall": 26.0, "pier": 24.0, "ground": 14.0}[kind]
    box((24, deep / 2, -0.1), (200, deep, 0.2), floor)
    box((24, deep / 2, h + 0.1), (200, deep, 0.2), ceil)
    box((24, deep + 0.1, h / 2), (200, 0.2, h), wall if kind != "ground" else M("grey", (0.3, 0.3, 0.31)))
    people = [M(f"p{i}", c) for i, c in enumerate([(0.03, 0.03, 0.05), (0.25, 0.05, 0.05), (0.1, 0.15, 0.3), (0.5, 0.48, 0.42), (0.08, 0.12, 0.08)])]
    for rep in (-1, 0, 1):
        r = np.random.default_rng(int(rnd.integers(1)) + 5)  # the same in each repeat: the picture tiles
        o = rep * BAY
        if kind == "ground":
            for x in np.arange(3, 48, 6):
                box((o + x, 4, h - 0.25), (0.25, 5, 0.08), cool)
            for x in (6, 30):  # belts, their carts, dollies
                box((o + x + 5, 7, 1.0), (13, 1.2, 0.5), steel)
                for k in range(7):
                    box((o + x + k * 1.9, 7, 1.5), (r.uniform(0.6, 1.1), 0.6, r.uniform(0.4, 0.7)), people[r.integers(5)])
            for x in (19, 22.4, 44):
                box((o + x, 2.4, 1.0), (2.6, 1.5, 1.5), M("cart", (0.1, 0.2, 0.36)))
            for x in (15.5, 27, 41):  # roller doors, shut
                box((o + x, 0.3, h / 2), (3.8, 0.2, h), white)
            box((o + 1.5, 0.3, h / 2), (3, 0.2, h), M("block", (0.42, 0.41, 0.39)))
            continue
        for y in (2.5, 7, 12, 18):
            for x in np.arange(4, 48, 8):
                box((o + x, y, h - 0.12), (5.0, 0.28, 0.08), warm if y > 5 else cool)
        for x in np.arange(6, 48, 12):
            for y in (4.5, 14):
                bpy.ops.mesh.primitive_cylinder_add(radius=0.42, depth=h, location=(o + x, y, h / 2), vertices=20)
                bpy.context.object.data.materials.append(white)
        # The shops along the back, their fronts lit.
        x = 0.0
        while x < 47:
            w = min(48 - x, r.uniform(5, 10))
            s = shop[r.integers(4)]
            box((o + x + w / 2, deep - 1.2, 1.7), (w - 0.8, 0.2, 3.0), s)
            box((o + x + w / 2, deep - 1.6, 3.6), (w - 0.6, 0.3, 0.6), shop[r.integers(4)])
            x += w
        # Gate desks and their screens, rows of seats, people.
        for x in (10, 34):
            box((o + x, 3.4, 0.6), (2.6, 0.7, 1.2), wood)
            box((o + x, 3.8, 2.6), (2.2, 0.1, 0.9), screen)
            box((o + x + 2.4, 3.8, 2.6), (1.4, 0.1, 0.9), yellow)
        for x in np.arange(15, 31, 1.0):
            for y in (2.0, 6.0):
                if r.random() < 0.9:
                    box((o + x, y, 0.45), (0.8, 0.6, 0.12), seat)
                    box((o + x, y + 0.3, 0.8), (0.8, 0.08, 0.7), seat)
        for _ in range(26):
            x, y, t = r.uniform(0.5, 47.5), r.uniform(0.8, 12), r.uniform(1.55, 1.9)
            p = people[r.integers(5)]
            box((o + x, y, t * 0.42), (0.42, 0.28, t * 0.84), p, r.uniform(0, 3))
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.12, location=(o + x, y, t * 0.92), segments=10, ring_count=6)
            bpy.context.object.data.materials.append(M("skin", (0.45, 0.28, 0.2)))
        if kind == "hall":  # a mezzanine at the back
            box((o + 24, deep - 5, 4.9), (48, 8, 0.4), white)
            box((o + 24, deep - 8.8, 5.6), (48, 0.06, 1.0), steel)
            for x in np.arange(3, 48, 6):
                box((o + x, deep - 1.3, 6.7), (4.6, 0.2, 2.2), shop[r.integers(4)])


def render(path, samples=48):
    sheet = np.zeros((H, W, 4), np.float32)
    for kind, h in ROOMS.items():
        bpy.ops.wm.read_factory_settings(use_empty=True)
        room(kind, h)
        s = bpy.context.scene
        s.render.engine = "CYCLES"
        s.cycles.samples = samples
        s.cycles.use_denoising = True
        s.world = bpy.data.worlds.new("w")
        cam = bpy.data.cameras.new("c")
        cam.type = "ORTHO"
        cam.ortho_scale = BAY
        c = bpy.data.objects.new("c", cam)
        # A little above: how the glass is seen from the final.
        c.location = (24, -30, h / 2)
        c.rotation_euler = (math.radians(90), 0, 0)
        s.collection.objects.link(c)
        s.camera = c
        v0, v1 = ROWS[kind]
        rows = round((v1 - v0) * H)
        s.render.resolution_x, s.render.resolution_y = W, round(W * h / BAY)
        s.render.image_settings.file_format = "OPEN_EXR"
        s.render.filepath = f"{tempfile.gettempdir()}/airport-art/room-{kind}.exr"
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(s.render.filepath)
        a = np.array(im.pixels[:], np.float32).reshape(s.render.resolution_y, W, 4)[..., :3]
        # Up or down to the row's height, by averaging along v.
        at = (np.arange(rows * 4) + 0.5) / (rows * 4) * len(a)
        a = a[np.clip(at.astype(int), 0, len(a) - 1)].reshape(rows, 4, W, 3).mean(1)
        a = 1 - np.exp(-a * 1.1)  # lamps roll off instead of clipping
        frame = np.zeros((rows, W), np.float32)
        px, py = W / BAY, rows / h
        for x in np.arange(0, BAY, 2.0 if kind != "ground" else 6.0):
            w = 0.05 if x % 6 else 0.09
            i0, i1 = round((x - w) * px), round((x + w) * px)
            for i in range(i0, max(i1, i0 + 1)):
                frame[:, i % W] = 1
        for z in {"hall": (0, 1.1, 4.3, h), "pier": (0, 1.1, h), "ground": (0, h)}[kind]:
            frame[max(0, round((z - 0.06) * py)):max(2, round((z + 0.06) * py)), :] = 1
        r0 = round(v0 * H)
        sheet[r0:r0 + rows, :, :3] = a
        sheet[r0:r0 + rows, :, 3] = frame
    # The gaps between the rows take their neighbours', against bleeding.
    for a, b in ((0.40, 0.42), (0.66, 0.68), (0.90, 1.0)):
        i, j = round(a * H), round(b * H)
        sheet[i:j] = sheet[i - 1]
    # sRGB, bottom row first, as Blender's images are.
    rgb = sheet[..., :3]
    sheet[..., :3] = np.where(rgb < 0.0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - 0.055)
    save(path, sheet)


def save(path, a):
    """a: rows from the bottom, 0..1, as it should lie in the file."""
    from PIL import Image

    Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + 0.5).astype(np.uint8)).save(path)
