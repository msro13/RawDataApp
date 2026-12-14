# Builds assets/pedestal from the Airbus A350 cockpit poster (PDF, kept in
# the private sources repo, never here): each plate without its moving part,
# and the moving part on the same canvas, at 3 px per point. The geometry it
# prints goes into the lever components.
#
#   pip install --target .pylib pymupdf numpy   (ImageMagick for the placard)
#   PYTHONPATH=.pylib python3 scripts/poster/build.py <poster.pdf> <work dir>
import json, os, subprocess, sys
import numpy as np, pymupdf
from importlib.machinery import SourceFileLoader
S = SourceFileLoader("strip", os.path.join(os.path.dirname(__file__), "strip.py")).load_module()
R = SourceFileLoader("reverse_levers", os.path.join(os.path.dirname(__file__), "reverse_levers.py")).load_module()
PDF, WORK = sys.argv[1], sys.argv[2]
os.makedirs(WORK, exist_ok=True)
Z = 3
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "pedestal")
geo = {}

def render(path, rect, z=Z):
    pix = pymupdf.open(path)[0].get_pixmap(matrix=pymupdf.Matrix(z, z), clip=pymupdf.Rect(rect), alpha=False)
    return np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, 3).astype(np.float32)

def load(path):
    p = pymupdf.Pixmap(path); a = np.frombuffer(p.samples, np.uint8).reshape(p.height, p.width, p.n).astype(np.float32)
    return a if p.n == 4 else np.dstack([a, np.full(a.shape[:2], 255, np.float32)])

def save(path, a):
    a = np.clip(np.round(a), 0, 255).astype(np.uint8)
    n = a.shape[2]
    pymupdf.Pixmap(pymupdf.csRGB, a.shape[1], a.shape[0], a.tobytes(), 1 if n == 4 else 0).save(path)

def px(rect, x, y):  # poster point → pixel in a crop
    return (x - rect[0]) * Z, (y - rect[1]) * Z

def box(rect, x0, y0, x1, y1):
    a, b = px(rect, x0, y0); c, d = px(rect, x1, y1)
    return int(round(b)), int(round(d)), int(round(a)), int(round(c))

def sprite_from_plate(img, plate, region, thr=22):
    """Part over a uniform plate: soft mask from the colour distance, rows
    filled between the outermost part pixels, colour unmixed from the plate."""
    r0, r1, c0, c1 = region
    sub = img[r0:r1, c0:c1]
    d = np.sqrt(((sub - plate) ** 2).sum(axis=2))
    soft = np.clip((d - 6) / 30, 0, 1)
    hard = d > thr
    fill = np.zeros_like(hard)
    for i in range(hard.shape[0]):
        xs = np.where(hard[i])[0]
        if len(xs) > 1: fill[i, xs[0] + 1:xs[-1]] = True
    a = np.maximum(soft, fill.astype(np.float32))
    rgb = np.where(a[..., None] > 0.02, (sub - (1 - a[..., None]) * plate) / np.maximum(a[..., None], 0.02), 0)
    out = np.zeros(img.shape[:2] + (4,), np.float32)
    out[r0:r1, c0:c1, :3] = np.clip(rgb, 0, 255); out[r0:r1, c0:c1, 3] = a * 255
    return out

def largest_part(sprite):
    """Keeps the sprite's largest connected shape (drops stray fragments)."""
    on = sprite[..., 3] > 230   # the solid core; faint edges don't connect parts
    seen = np.zeros_like(on); best = None
    for y, x in zip(*np.nonzero(on)):
        if seen[y, x]: continue
        stack, comp = [(y, x)], []
        seen[y, x] = True
        while stack:
            cy, cx = stack.pop(); comp.append((cy, cx))
            for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                if 0 <= ny < on.shape[0] and 0 <= nx < on.shape[1] and on[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True; stack.append((ny, nx))
        if best is None or len(comp) > len(best): best = comp
    keep = np.zeros_like(on)
    if best:
        ys, xs = zip(*best); keep[list(ys), list(xs)] = True
    grow = keep.copy()
    for _ in range(2):   # the anti-aliased edge round the core
        g = grow.copy(); g[1:] |= grow[:-1]; g[:-1] |= grow[1:]; g[:, 1:] |= grow[:, :-1]; g[:, :-1] |= grow[:, 1:]; grow = g
    sprite[..., 3] *= grow
    return sprite

def over(dst, src):  # src (RGBA) over dst (RGB)
    a = src[..., 3:4] / 255
    return dst * (1 - a) + src[..., :3] * a

# --- Thrust levers: cut out of the vector drawing (two blocks) -------------
T = [1170, 2199, 1340, 2471]
P = S.Poster(PDF)
a, b, *_ = P.segment([(1260, 2324), (1240, 2324)], [(1260, 2324), (1240, 2324), (1225, 2219), (1275, 2219)])
P.extract(a, b, T, Z, WORK + "/z_thr1"); P.save_without(a, b, WORK + "/z1.pdf")
Q = S.Poster(WORK + "/z1.pdf")
a2, b2, *_ = Q.segment([(1213, 2219), (1240, 2219)], [(1213, 2219), (1240, 2219)])
Q.extract(a2, b2, T, Z, WORK + "/z_thr2")
bg = load(WORK + "/z_thr2_bg.png")[..., :3]
lever = load(WORK + "/z_thr1_part.png")
l2 = load(WORK + "/z_thr2_part.png"); al = l2[..., 3:4] / 255
lever = np.dstack([lever[..., :3] * (1 - al) * (lever[..., 3:4] / 255) + l2[..., :3] * al, 255 * (al[..., 0] + (lever[..., 3] / 255) * (1 - al[..., 0]))])
lever[..., :3] = np.where(lever[..., 3:4] > 0.5, lever[..., :3] / np.maximum(lever[..., 3:4] / 255, 0.002), 0)
lever = R.shorten(lever)  # the reverse levers a quarter shorter (18 Nov 2026)
save(f"{OUT}/thrust_plate.png", bg); save(f"{OUT}/thrust_levers.png", lever)
geo["thrust"] = dict(w=bg.shape[1], h=bg.shape[0], toga=(2303.8 - T[1]) * Z, idle=(2418.7 - T[1]) * Z, drawnAt=(2330.6 - T[1]) * Z)

# --- Speedbrake: knob, stem and slot collar over the plate -----------------
SB = [1092, 2652, 1166, 2808]
img = render(PDF, SB)
r0, r1, c0, c1 = box(SB, 1100, 2665, 1110, 2700); plate = np.median(img[r0:r1, c0:c1].reshape(-1, 3), axis=0)
knob = sprite_from_plate(img, plate, (38, 166, 60, 158))
for (y0, y1, x0, x1) in [(160, 206, 101, 125), (204, 238, 97, 131)]:   # stem, collar (asset px)
    knob[y0:y1, x0:x1, :3] = img[y0:y1, x0:x1]; knob[y0:y1, x0:x1, 3] = 255
knob[166:194, 101:125, :3] = img[196, 101:125]   # the stem where it crossed the placard
plate_img = img.copy()
plate_img[knob[..., 3] > 0] = plate
for r in range(204, 238): plate_img[r, 97:131] = img[r + 36, 97:131]   # slot ribs from below
x0, b0, x1, b1 = 37, 166, 186, 191                                       # GND SPLRS ARMED placard
plate_img[b0 - 3:b1 + 3, x0 - 12:x1 + 3] = plate
save(WORK + "/z_sb.png", plate_img)
pc = "#%02x%02x%02x" % tuple(int(v) for v in plate)
subprocess.run(["convert", WORK + "/z_sb.png", "-fill", pc, "-stroke", "white", "-strokewidth", "2",
                "-draw", f"rectangle {x0},{b0} {x1},{b1}", "-stroke", "none", "-fill", "white", "-font", "Liberation-Sans-Bold",
                "-pointsize", "14", "-gravity", "NorthWest", "-annotate", f"+{x0 + 7}+{b0 + 5}", "GND SPLRS ARMED",
                f"{OUT}/speedbrake_plate.png"], check=True)
knob[:43, :, 3] = 0   # above the knob's top edge
save(f"{OUT}/speedbrake_knob.png", largest_part(knob))
geo["speedbrake"] = dict(w=img.shape[1], h=img.shape[0], ret=(2728.8 - SB[1]) * Z, half=(2759.2 - SB[1]) * Z, full=(2793.2 - SB[1]) * Z, drawnAt=(2728.8 - SB[1]) * Z)

# --- Gear lever: wheel knob and shaft over the placard ----------------------
G = [1452, 1786, 1540, 1940]
img = render(PDF, G)
r0, r1, c0, c1 = box(G, 1461, 1900, 1471, 1928); plac = np.median(img[r0:r1, c0:c1].reshape(-1, 3), axis=0)
lum = img.mean(axis=2)
top = next(y for y in range(305, 120, -1) if lum[y - 6:y, 86].min() < 110)   # shaft top: ribs reappear
knob = np.zeros(img.shape[:2] + (4,), np.float32)
knob[313:417, 64:108, :3] = img[313:417, 64:108]; knob[313:417, 64:108, 3] = 255
shaft = np.zeros_like(knob)
shaft[top:314, 76:97, :3] = img[top:314, 76:97]; shaft[top:314, 76:97, 3] = 255
plate_img = img.copy()
slot_rows = [y for y in range(top - 40, top) ]
for r in range(top, 314):
    if lum[r, 70] < 140 or lum[r, 101] < 140: plate_img[r, 62:110] = img[slot_rows[(r - top) % len(slot_rows)], 62:110]
    else: plate_img[r, 76:97] = plac
plate_img[313:417, 64:108] = plac
for r in range(250, 314): plate_img[r, 62:110] = img[170 + (r - 250) % 64, 62:110]   # slot ribs, clean
save(f"{OUT}/gear_plate.png", plate_img); save(f"{OUT}/gear_knob.png", knob); save(f"{OUT}/gear_shaft.png", shaft)
geo["gear"] = dict(w=img.shape[1], h=img.shape[0], shaftTop=top, knobDown=365, knobUp=185)

# --- Flaps: the knob is drawn with its gate frame; keep the frame static ----
F = [1360, 2712, 1478, 2853]
R = S.Poster(WORK + "/z1.pdf")
fa, fb, *_ = R.segment([(1404, 2778)], [(1404, 2778), (1412, 2790), (1404, 2760)])
R.extract(fa, fb, F, Z, WORK + "/z_fl")
fbg = load(WORK + "/z_fl_bg.png")[..., :3]; fpart = load(WORK + "/z_fl_part.png")
full = render(WORK + "/z1.pdf", F)
lum = fpart[..., :3].mean(axis=2)
k0, k1, kc0, kc1 = box(F, 1368.7, 2742, 1424, 2814)   # the knob only, not the gate frame
dark = np.zeros(lum.shape, bool); sat = fpart[..., :3].max(axis=2) - fpart[..., :3].min(axis=2)
dark[k0:k1, kc0:kc1] = (lum[k0:k1, kc0:kc1] < 105) & (sat[k0:k1, kc0:kc1] < 40) & (fpart[k0:k1, kc0:kc1, 3] > 150)
sil = np.zeros_like(dark)
for i in range(k0, k1):
    xs = np.where(dark[i])[0]
    if len(xs) > 2: sil[i, xs[0]:xs[-1] + 1] = True
for j in range(kc0, kc1):
    ys = np.where(sil[:, j])[0]
    if len(ys) > 2: sil[ys[0]:ys[-1] + 1, j] = True
grow = sil.copy(); grow[1:] |= sil[:-1]; grow[:-1] |= sil[1:]; grow[:, 1:] |= sil[:, :-1]; grow[:, :-1] |= sil[:, 1:]
static = over(fbg, fpart * np.array([1, 1, 1, 0], np.float32) + np.dstack([np.zeros(lum.shape + (3,)), fpart[..., 3] * (~grow)]))
static = over(fbg, np.dstack([fpart[..., :3], fpart[..., 3] * (~grow)]))
tops = {}
for j in range(kc0, kc1):
    ys = np.where(grow[:, j])[0]
    if len(ys): static[ys[0]:ys[-1] + 1, j] = static[max(ys[0] - 3, 0), j]
kn = np.zeros(full.shape[:2] + (4,), np.float32); kn[..., :3] = full; kn[..., 3] = np.where(grow, 255, 0)
edge = grow & ~sil; kn[..., 3][edge] = 140
ext = int(48 * Z)
static = np.vstack([static, np.repeat(static[-int(6 * Z):-int(5 * Z)], ext, axis=0)])
kn = np.vstack([kn, np.zeros((ext,) + kn.shape[1:], np.float32)])
static, kn = static[:, :240], kn[:, :240]   # stop short of the FLAPS label
save(f"{OUT}/flaps_plate.png", static); save(f"{OUT}/flaps_knob.png", kn)
geo["flaps"] = dict(w=static.shape[1], h=static.shape[0], zero=(2732 - F[1]) * Z, full=(2814.2 - F[1]) * Z, drawnAt=(2732 - F[1]) * Z)
print(json.dumps({k: {kk: (round(v, 1) if isinstance(v, float) else v) for kk, v in g.items()} for k, g in geo.items()}))

# --- Clean edges -------------------------------------------------------------
# Each plate keeps only its own panel (a rounded rectangle, poster pixels);
# around it the poster's neighbouring panels fade into the plain panel
# colour, so every control sits cleanly on the app's pedestal.
PLATE = np.array([96, 113, 128], np.float32)  # #607180

def keep_panel(name, x0, y0, x1, y1, r, feather):
    path = f"{OUT}/{name}_plate.png"
    img = load(path)[..., :3]
    h, w = img.shape[:2]
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32) + 0.5
    # Signed distance to the rounded rectangle (negative inside).
    dx = np.maximum(np.maximum(x0 + r - xs, xs - (x1 - r)), 0)
    dy = np.maximum(np.maximum(y0 + r - ys, ys - (y1 - r)), 0)
    inside = np.minimum(np.maximum(np.maximum(x0 - xs, xs - x1), np.maximum(y0 - ys, ys - y1)), 0)
    d = np.sqrt(dx ** 2 + dy ** 2) - r + inside
    keep = np.clip(0.5 - d / feather, 0, 1)[..., None]
    save(path, img * keep + PLATE * (1 - keep))

keep_panel("thrust", 40, 120, 476, 786, 22, 5)
keep_panel("speedbrake", 12, 158, 206, 452, 14, 6)
keep_panel("flaps", 24, 8, 226, 330, 16, 8)
keep_panel("gear", 10, 16, 240, 406, 22, 3)

# The flaps gate is grey and white only: neutralise colour fringes left by
# the cut, keeping each pixel's brightness.
fp = load(f"{OUT}/flaps_plate.png")[..., :3]
sat = fp.max(axis=2) - fp.min(axis=2)
fringe = sat > 45
lum = fp.mean(axis=2, keepdims=True)
fp[fringe] = (lum * PLATE / PLATE.mean())[fringe]
save(f"{OUT}/flaps_plate.png", fp)

# The poster's shadow of the speedbrake lever, behind the right-hand marks:
# everything there but the white marks becomes plain panel.
sb = load(f"{OUT}/speedbrake_plate.png")[..., :3]
zone = sb[196:446, 140:212]
bright = zone.mean(axis=2) >= 170
near = bright.copy()   # the marks and their anti-aliased edge
near[1:] |= bright[:-1]; near[:-1] |= bright[1:]; near[:, 1:] |= bright[:, :-1]; near[:, :-1] |= bright[:, 1:]
zone[~near] = PLATE
save(f"{OUT}/speedbrake_plate.png", sb)


# In the cockpit's charcoal (charcoal.py; 14 Dec 2026).
C = SourceFileLoader("charcoal", os.path.join(os.path.dirname(__file__), "charcoal.py")).load_module()
for name in ("thrust", "speedbrake", "flaps", "gear"):
    path = f"{OUT}/{name}_plate.png"
    save(path, C.charcoal(load(path)[..., :3]))
