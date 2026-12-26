"""Makes the airport's art for the Unity windshield (unity/Windshield/Assets/Art):
the terminal's mesh with its baked shade and night light, the pavement's map,
the ground's and the walls' textures from Poly Haven's scans (CC0) and the
evening's clouds. WindshieldBuild.cs imports what it writes; run it again
after a change to model.py or to Airport.cs's layout. On Linux or a Mac:

  python3.13 -m venv v && v/bin/pip install bpy==5.3.1 pillow scipy opencv-python-headless
  v/bin/python scripts/scenery/airport/bake.py            # all of it, some 10 minutes on 4 cores
  v/bin/python scripts/scenery/airport/bake.py mesh       # or: glass, ground, textures, sky

The scans are downloaded into a cache folder in the system's temporary one."""
import json
import struct
import sys
import tempfile
import urllib.request
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import model  # noqa: E402

OUT = HERE.parents[2] / "unity/Windshield/Assets/Art"
CACHE = Path(tempfile.gettempdir()) / "airport-art"
BAKE = 2048  # the terminal's map, px
# The pavement's map: x0, y0, metres across and along; px. WindshieldLit's
# kApron is the same.
GROUND = (-600.0, -160.0, 768.0, 3584.0)
GROUND_PX = (1024, 4096)


def scan(name, kind="Diffuse", res="1k", ext="jpg"):
    """One of Poly Haven's maps, linear RGB, 0..1."""
    import cv2

    p = CACHE / f"{name}-{kind}-{res}.{ext}"
    head = {"User-Agent": "scenery-bake"}
    if not p.exists():
        with urllib.request.urlopen(urllib.request.Request(f"https://api.polyhaven.com/files/{name}", headers=head)) as r:
            url = json.load(r)[kind][res][ext]["url"]
        with urllib.request.urlopen(urllib.request.Request(url, headers=head)) as r:
            p.write_bytes(r.read())
    a = cv2.imread(str(p), cv2.IMREAD_UNCHANGED).astype(np.float32)[..., 2::-1]
    if ext == "jpg":
        a = a / 255
        a = np.where(a < 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    return a


def save(name, a):
    from PIL import Image

    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(OUT / name)


def noise(shape, cells, seed, octaves=4):
    """Smooth noise 0..1 on a torus, `cells` lumps (down, across)."""
    from scipy.ndimage import zoom

    rnd = np.random.default_rng(seed)
    out = np.zeros(shape, np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        c = [max(2, int(n * 2**o)) for n in cells]
        if c[0] > shape[0] or c[1] > shape[1]:
            break
        g = np.pad(rnd.random(c).astype(np.float32), 2, mode="wrap")
        z = zoom(g, [(s * (n + 4) / n) / (n + 4) for s, n in zip(shape, c)], order=1 if o > 2 else 3)
        i, j = (round(2 * s / n) for s, n in zip(shape, c))
        z = np.pad(z, [(0, max(0, i + shape[0] - z.shape[0])), (0, max(0, j + shape[1] - z.shape[1]))], mode="edge")
        out += amp * z[i:i + shape[0], j:j + shape[1]]
        total += amp
        amp *= 0.5
    return np.clip(out / total, 0, 1)


# ---- Blender ----


def scene(samples):
    import bpy

    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = samples
    s.cycles.max_bounces = 3
    s.world = s.world or bpy.data.worlds.new("w")
    s.world.light_settings.distance = 14.0
    return s


def add_mesh(name, polys, uvs=None):
    import bpy

    pts, faces = [], []
    for p in polys:
        faces.append(range(len(pts), len(pts) + len(p)))
        pts += [tuple(q) for q in p]
    me = bpy.data.meshes.new(name)
    me.from_pydata(pts, [], [list(f) for f in faces])
    if uvs is not None:
        l = me.uv_layers.new(name="bake")
        l.data.foreach_set("uv", np.concatenate(uvs).astype(np.float32).ravel())
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def jets_shape():
    """The parked airliners, roughly: enough for their shade on the ground."""
    m = model.Model()
    for x, y, (dx, dy), s in model.jets():
        f, r, o = np.array([dx, dy, 0.0]), np.array([dy, -dx, 0.0]), np.array([x, y, 0.0])
        P = lambda a, b, z: o + (f * a + r * b) * s + np.array([0, 0, z * s])
        m.tube(P(-14, 0, 3.7), P(17, 0, 3.4), 2.0 * s, (1, 1, 1), n=10)
        m.tube(P(-20, 0, 4.6), P(-14, 0, 3.7), 0.6 * s, (1, 1, 1), r1=2 * s, n=8)
        for t in (-1, 1):
            m.poly("j", [P(4.3, 1.7 * t, 2.3), P(-3.6, 17.2 * t, 3.6), P(-5.3, 17.2 * t, 3.6), P(-2.3, 1.7 * t, 2.3)], (0, 0, 1), [(0, 0)] * 4, (1, 1, 1))
            m.tube(P(4.8, 5.9 * t, 1.45), P(1.0, 5.9 * t, 1.45), 1.1 * s, (1, 1, 1), n=8)
            m.poly("j", [P(-15.7, 0.6 * t, 4.4), P(-18.9, 6.3 * t, 4.7), P(-20.1, 6.3 * t, 4.7), P(-19.6, 0.6 * t, 4.4)], (0, 0, 1), [(0, 0)] * 4, (1, 1, 1))
            m.box(P(-1.2, 3.8 * t, 0.6), (1.2 * s,) * 3, (1, 1, 1))
        m.box(P(13, 0, 0.5), (0.8 * s, 0.8 * s, s), (1, 1, 1))
    return [p[1] for p in m.polys]


def night_lights():
    """The masts' floods and the light the halls' glass sheds."""
    import bpy
    from mathutils import Vector

    def lamp(kind, at, to, watts, **k):
        d = bpy.data.lights.new(kind, kind)
        d.energy = watts
        for a, b in k.items():
            setattr(d, a, b)
        o = bpy.data.objects.new(kind, d)
        o.location = at
        o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(o)

    for x, y in model.MASTS:
        for t in [1] if x < -400 else [-1, 1]:
            for side in (-1, 1):
                lamp("SPOT", (x + 1.2 * t, y + side * 2, 28.8), (x + 34 * t, y + side * 26, 0), 260000, spot_size=1.75, spot_blend=0.9, shadow_soft_size=0.6)
    glow = dict(shape="RECTANGLE")
    for y in np.arange(1100, 1920, 40.0):
        lamp("AREA", (-516.0, y, 12.5), (-500, y, 0), 9000, size=30, size_y=2, **glow)
    for s in (-1, 1):
        for x in np.arange(-480, -340, 40.0):
            lamp("AREA", (x, model.PIER_Y + 15.5 * s, 9), (x, model.PIER_Y + 32 * s, 0), 6000, size=30, size_y=2, **glow)
    for y in np.arange(1100, 1920, 60.0):
        lamp("AREA", (-590, y, 12), (-604, y, 0), 7000, size=40, size_y=2, **glow)


def baked(o, px, kind, samples):
    """o's bake into a new picture: (rows from the bottom, columns), 0.."""
    import bpy

    im = bpy.data.images.new(kind, px[0], px[1], float_buffer=True)
    im.colorspace_settings.name = "Non-Color"
    m = bpy.data.materials.new("bake")
    m.use_nodes = True
    n = m.node_tree.nodes.new("ShaderNodeTexImage")
    n.image = im
    m.node_tree.nodes.active = n
    o.data.materials.clear()
    o.data.materials.append(m)
    for q in bpy.context.scene.objects:
        q.select_set(q == o)
    bpy.context.view_layer.objects.active = o
    s = scene(samples)
    s.render.bake.margin = 6
    if kind == "AO":
        bpy.ops.object.bake(type="AO")
    else:
        s.render.bake.use_pass_color = False
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
    a = np.zeros(px[0] * px[1] * 4, np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(px[1], px[0], 4)[..., :3].mean(2)


def mesh_and_ground(ground=True, mesh=True):
    import bpy
    from scipy.ndimage import gaussian_filter

    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = model.terminal()
    big = [p for p in m.polys if p[6]]
    small = [p for p in m.polys if not p[6] and p[0] != "Glass"]
    shell = add_mesh("shell", [p[1] for p in big])
    add_mesh("detail", [p[1] for p in small])
    add_mesh("jets", jets_shape())
    s = scene(16)
    if mesh:
        bpy.context.view_layer.objects.active = shell
        shell.select_set(True)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=1.0, island_margin=0.0015, area_weight=0.0, correct_aspect=False, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode="OBJECT")
        uv = np.zeros(len(shell.data.loops) * 2, np.float32)
        shell.data.uv_layers.active.data.foreach_get("uv", uv)
        uv = uv.reshape(-1, 2) * 0.985 + 0.0145  # the corner is the small parts'
    if not ground:
        x0, y0, w, h = GROUND
        add_mesh("floor", [[(x0, y0, 0), (x0 + w, y0, 0), (x0 + w, y0 + h, 0), (x0, y0 + h, 0)]])
    if mesh:
        shell.data.uv_layers.active.data.foreach_set("uv", uv.ravel())
        ao = baked(shell, (BAKE, BAKE), "AO", 48)
        night_lights()
        lit = baked(shell, (BAKE, BAKE), "NIGHT", 48)
        ao, lit = (gaussian_filter(a, 0.8) for a in (ao, lit))
        # The soffits stay readable, the lamps' own hot spots do not burn.
        out = np.stack([np.clip(0.12 + 0.88 * ao, 0, 1), np.sqrt(np.clip(lit / NIGHT, 0, 1)), np.zeros_like(ao)], 2)
        c = round(0.012 * BAKE)
        out[:c, :c] = (0.95, 0.5, 0)
        save("TerminalBake.png", out[::-1])
        write_mesh(m, uv)
    if ground:
        # Only the ramp's stretch has anything standing on it.
        x0, _, w, _ = GROUND
        y0, h = 860.0, 1568.0
        px = (GROUND_PX[0], round(h / GROUND[3] * GROUND_PX[1]))
        floor = add_mesh("floor", [[(x0, y0, 0), (x0 + w, y0, 0), (x0 + w, y0 + h, 0), (x0, y0 + h, 0)]], [np.array([(0, 0), (1, 0), (1, 1), (0, 1)])])
        ao = baked(floor, px, "AO", 40)
        night_lights()
        lit = baked(floor, px, "NIGHT", 40)
        np.savez_compressed(CACHE / "ground.npz", ao=gaussian_filter(ao, 0.7), lit=gaussian_filter(lit, 0.8), y0=y0, h=h)
        print("ground light, percentiles", np.percentile(lit, [50, 90, 99, 100]))


NIGHT = 2.5  # the bake's light that the maps call 1


def write_mesh(m, uv1):
    """Terminal.bytes: for each material its name, then its vertices (position,
    normal, uv, baked uv, colour with 1 - glow in alpha) and its triangles, in
    Unity's left-handed frame, y up."""
    parts = {}
    at = 0
    for mat, p, ns, uv, col, glow, big in m.polys:
        v, t = parts.setdefault(mat, ([], []))
        first = sum(len(a) for a in v)
        k = len(p)
        if big:
            b = uv1[at:at + k]
            at += k
        else:
            b = np.full((k, 2), 0.005)
        c = np.repeat([[*col, 1 - glow]], k, 0)
        v.append(np.concatenate([p[:, [0, 2, 1]], ns[:, [0, 2, 1]], uv, b, c], 1))
        # Anticlockwise in Blender's frame is clockwise in Unity's: its front.
        t += [i for j in range(1, k - 1) for i in (first, first + j, first + j + 1)]
    with open(OUT / "Terminal.bytes", "wb") as f:
        f.write(struct.pack("<i", len(parts)))
        for mat, (v, t) in parts.items():
            v = np.concatenate(v).astype("<f4")
            f.write(struct.pack("<8sii", mat.encode().ljust(8), len(v), len(t)))
            f.write(v.tobytes())
            f.write(np.array(t, "<i4").tobytes())
            print(mat, len(v), "vertices", len(t) // 3, "triangles")


# ---- The textures ----


def even(a, sigma=0.12, tint=0.35):
    """A scan as a multiplier round 0.5: its slow light and dark taken out, so
    it repeats without a pattern, a third of its colour kept."""
    from scipy.ndimage import gaussian_filter

    k = sigma * a.shape[0]
    a = a / np.maximum(1e-3, np.stack([gaussian_filter(a[..., i], k, mode="wrap") for i in range(3)], 2))
    g = a.mean(2, keepdims=True)
    return np.clip(0.5 * (g + (a - g) * tint), 0, 1)


def textures():
    # Each is a multiplier (0.5 leaves the material's colour as it is).
    save("Asphalt.png", even(scan("aerial_asphalt_01"), 0.2))
    a = even(scan("concrete_floor_worn_001")) * 0.5 + even(scan("dirty_concrete"), 0.3) * 0.5
    save("Concrete.png", a)
    save("Grass.png", even(scan("aerial_grass_rock"), 0.25, 0.08) * 0.45 + even(scan("leafy_grass"), 0.25, 0.15) * 0.55)
    n = 512
    y, x = np.mgrid[0:n, 0:n] / n
    dirt = even(scan("dirty_concrete"), 0.3)[::2, ::2].mean(2)
    # The walls: panels 3 m by 1.5 on 6 m, streaked under their joints.
    def joint(t, k, w):
        d = np.abs((t * k + 0.5) % 1 - 0.5) / k
        return np.clip(1 - d / w, 0, 1)
    wall = 0.5 + 0.10 * (dirt - 0.5) - 0.05 * noise((n, n), (2, 24), 5)
    wall -= 0.13 * np.maximum(joint(x, 2, 0.004), joint(y, 4, 0.004))
    save("Wall.png", np.repeat(wall[..., None], 3, 2))
    # The roof: standing seams every 0.5 m on 8 (they run up the slope: the
    # sweep's v), sheets' ends, rain's dirt down them.
    k = 16
    seam = joint(x, k, 0.010)
    roof = 0.5 + 0.16 * (dirt - 0.5) - 0.07 * noise((n, n), (3, 40), 6) + 0.05 * (noise((k, k), (k, k), 7, 1)[(y * 2).astype(int), (x * k).astype(int)] - 0.5)
    roof = roof - 0.16 * np.roll(seam, 4, 1) + 0.10 * seam - 0.05 * joint(y, 1, 0.004)
    save("Roof.png", np.repeat(roof[..., None], 3, 2))


def pavement():
    """Pavement.png: red the ground's wear (0.5: none), green its shade under
    the buildings and aircraft, blue the night's floodlight (its root)."""
    from scipy.ndimage import gaussian_filter

    w, h = GROUND_PX
    x0, y0, mw, mh = GROUND
    x = x0 + (np.arange(w) + 0.5) / w * mw
    y = y0 + (np.arange(h) + 0.5) / h * mh
    X, Y = np.meshgrid(x, y)
    rnd = np.random.default_rng(35)
    S = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((t - a) / (b - a), 0, 1))
    G = lambda d, s: np.exp(-(d / s) ** 2)
    tone = 1 + 0.22 * (noise((h, w), (40, 9), 1) - 0.5) + 0.28 * (noise((h, w), (240, 50), 2) - 0.5)
    runway = (np.abs(X) < 45) & (Y > -60) & (Y < 3060)
    # The runway: rubber in the touchdown zone, two broad tracks and strokes,
    # thinner to the far end; its laid lanes; the edges paler, unused.
    zone = S(130, 330, Y) * (1 - 0.72 * S(700, 1250, Y)) + 0.35 * S(2300, 2700, Y) * (1 - S(2850, 2950, Y))
    streak = noise((h, w), (14, 180), 11, 3)
    rubber = zone * (G(np.abs(X) - 7.5, 6.0) + 0.55 * G(X, 9)) * (0.35 + 0.9 * streak)
    lane = noise((8, 12), (8, 12), 9, 1)[(np.clip((Y + 60) / 520, 0, 7.9)).astype(int), np.clip((X + 45) / 7.5, 0, 11.9).astype(int)]
    r = tone * (0.90 + 0.2 * lane) * (1 + 0.25 * S(26, 42, np.abs(X)))
    r *= 1 - 0.72 * np.clip(rubber, 0, 1)
    # Patches, cut out and laid again.
    out = np.where(runway, r, tone)
    def patch(cx, cy, a, b, k):
        out[(np.abs(X - cx) < a / 2) & (np.abs(Y - cy) < b / 2)] *= k
    for _ in range(26):
        patch(rnd.uniform(-40, 40), rnd.uniform(0, 3000), rnd.uniform(5, 18), rnd.uniform(8, 60), rnd.choice([0.78, 0.86, 1.18]))
    # The parallel taxiway's and the taxilane's oil and tyre trails, the lead-ins'.
    taxi = (np.abs(X + 190) < 15) & (Y < 3060) & (Y > -60)
    trail = G(X + 190, 1.6) * 0.30 + (G(np.abs(X + 190) - 4.0, 1.2)) * 0.18
    out = np.where(taxi, out * (1 - trail * (0.6 + 0.8 * noise((h, w), (160, 40), 14, 3))), out)
    ramp = (X > -522) & (X < -212.5) & (Y > 1000) & (Y < 2300)
    lane2 = (G(X + 300, 1.8) * 0.26 + G(np.abs(X + 300) - 4.2, 1.3) * 0.16) * (Y > 1040) * (Y < 2260)
    ramp_tone = tone * (1 - lane2)
    for sx, sy, (dx, dy), s in model.jets():
        a = (X - sx) * dx + (Y - sy) * dy
        b = (X - sx) * dy - (Y - sy) * dx
        near = (np.abs(a) < 120) & (np.abs(b) < 40)
        wear = 0.28 * G(b, 1.5) * (a < 18) * S(-110, -30, a)  # the nose wheel's line in
        wear = np.maximum(wear, 0.24 * G(np.abs(b) - 3.8 * s, 1.0) * (a < 2 * s) * S(-100, -30, a))
        for ob, oa, sz in ((3.8, -1.2, 2.6), (-3.8, -1.2, 2.6), (5.9, -1.5, 3.2), (-5.9, -1.5, 3.2), (3, -9, 4.5)):
            wear = np.maximum(wear, rnd.uniform(0.25, 0.5) * np.exp(-(((a - oa * s) / sz) ** 2 + ((b - ob * s) / (sz * 0.7)) ** 2)))
        ramp_tone = np.where(near, ramp_tone * (1 - wear), ramp_tone)
    for _ in range(420):  # drips and spills
        cx, cy, q = rnd.uniform(-520, -215), rnd.uniform(1005, 2295), rnd.uniform(0.8, 3.4)
        i, j = np.searchsorted(y, cy), np.searchsorted(x, cx)
        k = slice(max(0, i - 14), i + 14), slice(max(0, j - 14), j + 14)
        ramp_tone[k] *= 1 - rnd.uniform(0.1, 0.45) * np.exp(-(((X[k] - cx) / q) ** 2 + ((Y[k] - cy) / (q * rnd.uniform(0.6, 2.2))) ** 2))
    # The head-of-stand road, dark with tyres.
    ramp_tone *= 1 - 0.22 * (G(np.abs(X + 508) - 3, 1.6))
    out = np.where(ramp, ramp_tone, out)
    for _ in range(34):
        cx, cy = -515 + 7.5 * rnd.integers(0, 40), 1002 + 7.5 * rnd.integers(0, 172)
        patch(cx, cy, 7.5 * rnd.integers(1, 4), 7.5 * rnd.integers(1, 6), rnd.choice([0.84, 0.9, 1.12, 1.18]))
    # The grass: worn and dusty by the pavement, dry in patches.
    paved = runway | taxi | ramp
    near = gaussian_filter(paved.astype(np.float32), 9)
    dry = S(0.45, 0.7, noise((h, w), (30, 7), 21))
    grass = tone * (1 + 0.35 * dry) * (1 + 0.22 * np.clip(near * 2, 0, 1) * (0.3 + noise((h, w), (300, 64), 22, 3)))
    out = np.where(paved, out, grass)
    b = np.load(CACHE / "ground.npz")
    shade, lit = np.ones((h, w), np.float32), np.zeros((h, w), np.float32)
    i = round((float(b["y0"]) - y0) / mh * h)
    n = b["ao"].shape[0]
    # The masts' pools of light, softened at their edges and their hot middles.
    pools = gaussian_filter(b["lit"].astype(np.float32), 5)
    shade[i:i + n], lit[i:i + n] = b["ao"], pools / (1 + 0.3 * pools)
    # Neutral at the rim, where the map's edge is repeated outward.
    rim = np.minimum.reduce([S(0, 12, X - x0), S(0, 12, x0 + mw - X), S(0, 20, Y - y0), S(0, 20, y0 + mh - Y)])
    out = 1 + (out - 1) * rim
    save("Pavement.png", np.stack([out * 0.5, 1 + (shade - 1) * rim, np.sqrt(np.clip(lit / NIGHT, 0, 1)) * rim], 2)[::-1])


def sky():
    """Clouds.png: the clouds of a photographed evening (Industrial Sunset, pure
    sky) as how much darker or brighter than the sky behind they are (0.5: as
    bright; two stops either way), the horizon at the foot, for any sky's colours."""
    from scipy.ndimage import gaussian_filter

    a = scan("industrial_sunset_puresky", "hdri", "2k", "hdr")[:512]
    l = np.log2(a.mean(2) + 1e-4)
    d = l - gaussian_filter(l, (30, 60), mode=("nearest", "wrap"))
    save("Clouds.png", np.repeat((0.5 + np.clip(d, -2, 1.2) / 4)[..., None], 3, 2))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    what = sys.argv[1:] or ["glass", "mesh", "ground", "textures", "sky"]
    if "glass" in what:
        import facade

        facade.render(str(OUT / "Glass.png"))
    if "mesh" in what:
        mesh_and_ground(ground=False)
    if "ground" in what:
        mesh_and_ground(mesh=False)
        pavement()
    if "pavement" in what:
        pavement()
    if "textures" in what:
        textures()
    if "sky" in what:
        sky()
