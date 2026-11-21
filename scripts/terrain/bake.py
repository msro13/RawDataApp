# Bakes the flight game's terrain round Malé's Velana airport (the plan's
# "Flight game world on Metal" row; Gatwick's until 21 Nov 2026): the
# ground's colour, its height and what covers it, in tiles the windshield
# draws (assets/terrain/vrmm), and a grid of heights for the simulation's
# radio altimeter (sim/world/vrmmTerrain.data.ts).
#
# Sources, all open data read from AWS's open data buckets (no account):
# - colour: Sentinel-2 L2A true-colour images (TCI, 10 m), the clearest
#   scenes of 24 February and 6 March 2025 first, clouds and their shadows masked out by
#   the scene classification (SCL) and filled from the next clearest of the
#   dry season; "Contains modified Copernicus Sentinel data 2024-2025".
# - height: Copernicus DEM GLO-30 (30 m, heights above the EGM2008 geoid,
#   about mean sea level; a surface model: woods and buildings stand on it);
#   "Copernicus DEM, (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space
#   GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA".
# - cover: ESA WorldCover 2021 v200 (10 m, CC BY 4.0); "(c) ESA WorldCover
#   project 2021 / Contains modified Copernicus Sentinel data (2021)
#   processed by ESA WorldCover consortium".
#
# The frame: metres east (x) and north (y) of runway 36's threshold, on a
# transverse Mercator centred there (the simulation's flat world, the scale
# true to a few parts in a million over the area). The threshold: OurAirports'
# 36 runway end (public domain) moved its 952 ft displaced threshold along
# the runway; the runway's true bearing from its two ends, 360.
#
# The tiles: a quadtree from the threshold. Level 0, 10 m a pixel, tiles
# 10.24 km square, over the approaches (30.7 km west and east, 30.7 km south
# to 10.2 km north: every Setup start, 15 NM at most from the threshold on
# the approach side); level 1, 20 m, tiles 20.48 km, and level 2, 40 m, tiles
# 40.96 km, over 81.92 km square; the far tile, 160 m, 163.84 km square, to
# the haze. Each tile: `<level>_<i>_<j>.jpg` (the colour, 1024 px), and
# `<level>_<i>_<j>.h.png` (its heights on a grid of corners, 257 a side at
# level 0, 129 above, as (h + 100) * 10 in red * 256 + green); level 0 also
# `<i>_<j>.c.png` (512 px, 20 m: the share of woods in red, of fields in green,
# of buildings in blue; the rest water). Under the runway and its approach
# the heights are the threshold's, flat, as the simulation's ground is.
#
# Usage: <python with rasterio, pyproj, numpy, scipy, pillow> -I scripts/terrain/bake.py <repo root> [only]
# (only: a tile's name to bake it alone; "far" for the far tile, the radio
# altimeter's grid, the manifest and the index; "index" for the index alone)
import json
import math
import os
import sys
import base64

import numpy as np
import rasterio
from PIL import Image
from pyproj import Geod
from rasterio.crs import CRS
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject, transform as warp_transform
from scipy import ndimage

os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
os.environ.setdefault("CPL_VSIL_CURL_ALLOWED_EXTENSIONS", ".tif")
os.environ.setdefault("GDAL_HTTP_MULTIRANGE", "YES")
os.environ.setdefault("GDAL_HTTP_MERGE_CONSECUTIVE_RANGES", "YES")
os.environ.setdefault("GDAL_CACHEMAX", "1024")

ROOT = sys.argv[1]
ONLY = sys.argv[2] if len(sys.argv) > 2 else None
OUT = os.path.join(ROOT, "assets/terrain/vrmm")
SIM_OUT = os.path.join(ROOT, "sim/world/vrmmTerrain.data.ts")
INDEX_OUT = os.path.join(ROOT, "components/flightgame/outside/three/vrmmTiles.ts")

# ---- The threshold and the frame ----
# Malé's Velana (VRMM), runway 36 (decided 21 Nov 2026, the user: Malé in
# Gatwick's place, landing north over the sea). The approach end (36's) and
# the far end (18's), its 952 ft displaced threshold, 5 ft high (OurAirports).
END_APPROACH = (4.181859, 73.531036)  # lat, lon
END_FAR = (4.212572, 73.531006)
DISPLACED_M = 952 * 0.3048
THR_ELEV_M = 5 * 0.3048
geod = Geod(ellps="WGS84")
BEARING = geod.inv(END_FAR[1], END_FAR[0], END_APPROACH[1], END_APPROACH[0])[0]  # toward the approach end
lon0, lat0, _ = geod.fwd(END_APPROACH[1], END_APPROACH[0], BEARING + 180, DISPLACED_M)
LOCAL = CRS.from_proj4(f"+proj=tmerc +lat_0={lat0:.9f} +lon_0={lon0:.9f} +k=1 +x_0=0 +y_0=0 +ellps=WGS84 +units=m +no_defs")
RWY_LEN = geod.inv(END_FAR[1], END_FAR[0], END_APPROACH[1], END_APPROACH[0])[2]
# Along the runway from the threshold toward 08R (the landing direction):
# the unit vector in the frame (x east, y north), course 257.62.
COURSE = math.radians(BEARING + 180)
ALONG = (math.sin(COURSE), math.cos(COURSE))

TILE_PX = 1024
LEVELS = [
    # The approaches to 36 come from the south (up to 15 NM, any side).
    {"level": 0, "res": 10, "i": range(-3, 3), "j": range(-3, 1), "hn": 257},
    {"level": 1, "res": 20, "i": range(-2, 2), "j": range(-2, 2), "hn": 129},
    {"level": 2, "res": 40, "i": range(-1, 1), "j": range(-1, 1), "hn": 129},
]
FAR = {"level": 3, "res": 160, "half": 81_920, "hn": 129}

# ---- Sources ----
S2 = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs"
# The scenes, clearest and greenest first: (MGRS tile, scene id, its lon/lat box).
SCENES = [
    # 24 February 2025: the clearest over the airport itself; 6 March:
    # 0.7 % cloud over Malé's tile.
    ("43/N/CE", "S2C_43NCE_20250224_0_L2A"),
    ("43/N/CE", "S2C_43NCE_20250306_0_L2A"),
    ("43/N/BE", "S2C_43NBE_20250306_0_L2A"),
    ("43/N/CD", "S2C_43NCD_20250306_0_L2A"),
    ("43/N/CF", "S2C_43NCF_20250306_0_L2A"),
    # The dry season's next clearest, for what the clouds hid.
    ("43/N/CE", "S2C_43NCE_20250316_0_L2A"),
    ("43/N/CF", "S2B_43NCF_20250219_0_L2A"),
    ("43/N/CD", "S2C_43NCD_20250204_0_L2A"),
    ("43/N/DE", "S2C_43NDE_20250204_0_L2A"),
    ("43/N/CE", "S2A_43NCE_20240311_0_L2A"),
    ("43/N/CE", "S2B_43NCE_20241101_0_L2A"),
    ("43/N/CE", "S2C_43NCE_20251101_0_L2A"),
    ("43/N/CE", "S2A_43NCE_20230225_0_L2A"),
]
SCL_BAD = [0, 1, 3, 8, 9, 10]  # no data, defective, cloud shadow, clouds, cirrus


def scene_url(tile, sid, band):
    y, m = sid.split("_")[2][:4], int(sid.split("_")[2][4:6])
    return f"/vsicurl/{S2}/{tile}/{y}/{m}/{sid}/{band}.tif"


def dem_urls():
    for lat in (3, 4):
        for lon in (72, 73, 74):
            ew = f"W{-lon:03d}" if lon < 0 else f"E{lon:03d}"
            n = f"Copernicus_DSM_COG_10_N{lat:02d}_00_{ew}_00_DEM"
            yield f"/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif"


def cover_urls():
    for lat in (3,):
        for lon in (72,):
            ew = f"W{-lon:03d}" if lon < 0 else f"E{lon:03d}"
            yield f"/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N{lat:02d}{ew}_Map.tif"


def lonlat_box(x0, y0, x1, y1):
    xs = [x0, x1, x0, x1, (x0 + x1) / 2]
    ys = [y0, y0, y1, y1, (y0 + y1) / 2]
    lons, lats = warp_transform(LOCAL, "EPSG:4326", xs, ys)
    return min(lons), min(lats), max(lons), max(lats)


def overlaps(a, b):
    return a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]


_bounds = {}


def src_box(url):
    if url not in _bounds:
        try:
            with rasterio.open(url) as s:
                b = s.bounds
                if s.crs.to_epsg() == 4326:
                    _bounds[url] = (b.left, b.bottom, b.right, b.top)
                else:
                    lons, lats = warp_transform(s.crs, "EPSG:4326", [b.left, b.right, b.left, b.right], [b.bottom, b.bottom, b.top, b.top])
                    _bounds[url] = (min(lons), min(lats), max(lons), max(lats))
        except rasterio.errors.RasterioIOError:
            _bounds[url] = None
    return _bounds[url]


def warp(url, bands, transform, shape, resampling, ov=None, dtype=np.float32, nodata=None):
    kw = {"overview_level": ov} if ov is not None and ov >= 0 else {}
    with rasterio.open(url, **kw) as s:
        out = np.zeros((len(bands),) + shape, dtype)
        if nodata is not None:
            out[:] = nodata
        for k, b in enumerate(bands):
            reproject(
                rasterio.band(s, b),
                out[k],
                dst_transform=transform,
                dst_crs=LOCAL,
                resampling=resampling,
                src_nodata=s.nodata if s.nodata is not None else nodata,
                dst_nodata=nodata,
            )
    return out


# ---- Colour ----
def colour(x0, y0, size_m, res):
    n = int(round(size_m / res))
    t = from_origin(x0, y0 + size_m, res, res)
    box = lonlat_box(x0, y0, x0 + size_m, y0 + size_m)
    rgb = np.zeros((3, n, n), np.uint8)
    need = np.ones((n, n), bool)
    ov_tci = int(round(math.log2(res / 10))) - 1  # TCI's overviews: 2, 4, 8, 16
    ov_scl = int(round(math.log2(res / 20))) - 1 if res > 20 else None
    for tile, sid in SCENES:
        if not need.any():
            break
        tci_url = scene_url(tile, sid, "TCI")
        sb = src_box(tci_url)
        if sb is None or not overlaps(sb, box):
            continue
        tci = warp(tci_url, [1, 2, 3], t, (n, n), Resampling.bilinear if res <= 10 else Resampling.average, ov_tci, np.uint8, 0)
        scl = warp(scene_url(tile, sid, "SCL"), [1], t, (n, n), Resampling.nearest, ov_scl, np.uint8, 0)[0]
        bad = np.isin(scl, SCL_BAD) | (tci.min(0) == 0)
        # Clear of the clouds' soft edges by 60 m.
        bad = ndimage.binary_dilation(bad, iterations=max(1, int(60 / res)))
        ok = need & ~bad
        rgb[:, ok] = tci[:, ok]
        need &= ~ok
        print(f"    {sid}: {ok.mean() * 100:5.1f}% (left {need.mean() * 100:.2f}%)", flush=True)
    if need.any():
        # Beyond every clear scene (the sea's edge, the far tile's corners):
        # the mean colour round it.
        mean = rgb[:, ~need].mean(1) if (~need).any() else np.array([60, 70, 50])
        idx = ndimage.distance_transform_edt(need, return_distances=False, return_indices=True)
        for c in range(3):
            rgb[c] = rgb[c][tuple(idx)] if (~need).any() else mean[c]
    return rgb


# ---- Heights ----
def heights(x0, y0, size_m, hn):
    s = size_m / (hn - 1)
    t = from_origin(x0 - s / 2, y0 + size_m + s / 2, s, s)
    box = lonlat_box(x0 - s, y0 - s, x0 + size_m + s, y0 + size_m + s)
    h = np.full((hn, hn), np.nan, np.float32)
    ov = None
    for k, f in enumerate((2, 4, 8)):  # GLO-30's overviews
        if s >= 30 * f * 1.5:
            ov = k
    for url in dem_urls():
        sb = src_box(url)
        if sb is None or not overlaps(sb, box):
            continue
        part = warp(url, [1], t, (hn, hn), Resampling.bilinear if s < 60 else Resampling.average, ov, np.float32, np.nan)[0]
        h = np.where(np.isnan(h), part, h)
    h = np.nan_to_num(h, nan=0.0)  # no tile: the sea
    # The runway and its approach flat at the threshold's height.
    ys, xs = np.mgrid[0:hn, 0:hn]
    gx = x0 + xs * s
    gy = y0 + size_m - ys * s
    along = gx * ALONG[0] + gy * ALONG[1]
    across = -gx * ALONG[1] + gy * ALONG[0]
    da = np.maximum(np.maximum(-1000 - along, along - (RWY_LEN - DISPLACED_M) - 300), 0)
    dc = np.maximum(np.abs(across) - 160, 0)
    d = np.hypot(da, dc)
    w = np.clip(1 - d / 150, 0, 1)
    w = w * w * (3 - 2 * w)
    return h * (1 - w) + THR_ELEV_M * w


def height_png(h, path):
    v = np.clip(np.round((h + 100) * 10), 0, 65535).astype(np.uint16)
    img = np.zeros(h.shape + (3,), np.uint8)
    img[..., 0] = v >> 8
    img[..., 1] = v & 255
    Image.fromarray(img).save(path, optimize=True)


# ---- Cover ----
# WorldCover's classes: woods (trees, mangroves), fields (shrubs, grass,
# crops, bare ground, wetland, moss, snow), buildings, water.
WOODS = [10, 95]
FIELDS = [20, 30, 40, 60, 70, 90, 100]
BUILT = [50]


def cover(x0, y0, size_m, res=20):
    n = int(round(size_m / res))
    fine = 10
    nf = n * 2
    t = from_origin(x0, y0 + size_m, fine, fine)
    box = lonlat_box(x0, y0, x0 + size_m, y0 + size_m)
    cls = np.zeros((nf, nf), np.uint8)
    for url in cover_urls():
        sb = src_box(url)
        if sb is None or not overlaps(sb, box):
            continue
        part = warp(url, [1], t, (nf, nf), Resampling.nearest, None, np.uint8, 0)[0]
        cls = np.where(cls == 0, part, cls)
    cls[cls == 0] = 80  # no data: water (the sea)
    out = np.zeros((n, n, 3), np.float32)
    for c, group in enumerate((WOODS, FIELDS, BUILT)):
        m = np.isin(cls, group).astype(np.float32)
        out[..., c] = m.reshape(n, 2, n, 2).mean((1, 3))
    return np.round(out * 255).astype(np.uint8)


# ---- The tiles ----
def bake_tile(level, i, j, res, hn, size_m=None, corner=None, name=None):
    size = size_m or TILE_PX * res
    x0, y0 = corner or (i * size, j * size)
    name = name or f"{level}_{i}_{j}"
    print(f"  {name}: x {x0 / 1000:+.2f} km, y {y0 / 1000:+.2f} km, {res} m", flush=True)
    rgb = colour(x0, y0, size, res)
    Image.fromarray(rgb.transpose(1, 2, 0)).save(os.path.join(OUT, f"{name}.jpg"), quality=84, optimize=True, progressive=False)
    height_png(heights(x0, y0, size, hn), os.path.join(OUT, f"{name}.h.png"))
    if level == 0:
        Image.fromarray(cover(x0, y0, size)).save(os.path.join(OUT, f"{i}_{j}.c.png"), optimize=True)


def sim_grid():
    # The radio altimeter's ground: 100 m round the runway and its approach,
    # 400 m over level 0's area; Int16 decimetres, rows from the south.
    grids = []
    for name, (x0, y0, x1, y1, s) in {
        "near": (-10000, -14000, 10000, 6000, 100),
        "wide": (-30800, -30800, 20400, 10400, 400),
    }.items():
        nx = int(round((x1 - x0) / s)) + 1
        ny = int(round((y1 - y0) / s)) + 1
        n = max(nx, ny)
        # A square grid from (x0, y0), rows from the north: turned to run
        # from the south, cut to nx by ny.
        h = heights(x0, y0, (n - 1) * s, n)[::-1][:ny, :nx]
        grids.append((name, x0, y0, s, nx, ny, np.round(h * 10).astype("<i2")))
    lines = [
        "// Generated by scripts/terrain/bake.py: the ground's height round Malé for",
        "// the radio altimeter (Copernicus DEM GLO-30; see sim/world/terrain.ts). Do not edit.",
        "// Heights in decimetres above mean sea level, Int16 little-endian, base64,",
        "// rows from the south; x metres east and y north of runway 36's threshold.",
        "export const VRMM_TERRAIN = [",
    ]
    for name, x0, y0, s, nx, ny, h in grids:
        b64 = base64.b64encode(h.tobytes()).decode()
        lines.append(f'  {{ name: "{name}", x0: {x0}, y0: {y0}, step: {s}, nx: {nx}, ny: {ny}, dm: "{b64}" }},')
    lines.append("] as const;")
    open(SIM_OUT, "w").write("\n".join(lines) + "\n")


def write_index():
    # The windshield's files, required so the bundler ships them (and an
    # over-the-air update carries them).
    names = sorted(f for f in os.listdir(OUT) if f.endswith((".jpg", ".png")))
    lines = [
        "// Generated by scripts/terrain/bake.py: Malé's terrain files for the",
        "// windshield (assets/terrain/vrmm), by name. Do not edit. (Each the",
        "// bundler's asset: an id on the web, a file's relative URL in the app's",
        "// web view; expo-asset's Asset.fromModule takes either.)",
        "export const VRMM_FILES: Record<string, unknown> = {",
    ]
    lines += [f'  "{n}": require("@/assets/terrain/vrmm/{n}"),' for n in names]
    lines.append("};")
    open(INDEX_OUT, "w").write("\n".join(lines) + "\n")


def main():
    os.makedirs(OUT, exist_ok=True)
    if ONLY == "index":
        write_index()
        return
    print(f"threshold 36 {lat0:.7f} {lon0:.7f}, runway {RWY_LEN:.0f} m on {BEARING:.2f}/{BEARING + 180:.2f}")
    # `far`: only the far tile, the radio altimeter's grid and the manifest.
    tiles = []
    for L in LEVELS:
        for i in L["i"]:
            for j in L["j"]:
                name = f"{L['level']}_{i}_{j}"
                if not ONLY or (ONLY != "far" and ONLY in name):
                    bake_tile(L["level"], i, j, L["res"], L["hn"])
                tiles.append([L["level"], i, j])
    if ONLY and ONLY != "far":
        return
    # The far tile is centred on the threshold: its corner at (-half, -half).
    h = FAR["half"]
    bake_tile(FAR["level"], 0, 0, FAR["res"], FAR["hn"], 2 * h, (-h, -h), "far")
    sim_grid()
    manifest = {
        "about": "Malé's terrain for the flight game's windshield: scripts/terrain/bake.py",
        "threshold": {"runway": "36", "lat": round(lat0, 8), "lon": round(lon0, 8), "elevationM": round(THR_ELEV_M, 2)},
        "runway": {"courseDeg": round(BEARING + 180, 3), "lengthM": round(RWY_LEN, 1), "displacedM": round(DISPLACED_M, 1)},
        "frame": "metres east (x) and north (y) of the threshold, transverse Mercator centred there",
        "tilePx": TILE_PX,
        "levels": [{"level": L["level"], "res": L["res"], "tileM": TILE_PX * L["res"], "heightN": L["hn"]} for L in LEVELS],
        "tiles": tiles,
        "far": {"res": FAR["res"], "x0": -FAR["half"], "y0": -FAR["half"], "sizeM": 2 * FAR["half"], "heightN": FAR["hn"]},
        "heightEncoding": "h = (red * 256 + green) / 10 - 100 m, on a grid of corners, rows from the north",
        "cover": "level 0 only, 512 px: red woods, green fields, blue buildings, the rest water",
        "attribution": [
            "Contains modified Copernicus Sentinel data 2024-2025",
            "Copernicus DEM, (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA",
            "(c) ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
            "Runway ends: OurAirports (public domain)",
        ],
    }
    json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
    write_index()


main()
