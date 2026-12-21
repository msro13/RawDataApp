"""python3 scripts/aircraft/bake-a320-cockpit.py /path/to/a320-cockpit.glb

A320 Cockpit 2 by davidmarton1987, CC BY 4.0. See README credits.

Bakes the whole flight deck, cut from a320_new.glb by cut-a320-cockpit.py,
into components/flightgame/cockpit/a320Look.data.json for the A321's free
look (a320Look.ts): every mesh but the windows' glass (the windshield's
view is drawn behind the cabin), in the frame of a320.data.json, the fixed
deck's (the source's axes and units, y up, the nose towards -z, z less
0.5), so deckLayout.ts's coordinates apply to both.

Simplified to the A350 deck's detail (a350.data.json, about 220,000
triangles and 3 MB), which an iPhone's web view draws; the source's
422,000 triangles and 10 MB did not load there (build 3.2 (85)). Each
mesh is welded by position and texture coordinate, then simplified by
meshoptimizer (simplify-mesh.mjs, run with node) to within ERROR, the
breakers behind the pilots to within COARSE; its normals are made again,
smooth across edges under CREASE degrees. The two materials on the
livery's texture (a few white fittings, a few black) become its mean
colour under them; the other textures are scaled to at most their SIZE
and saved as JPEG.

Each part is at most 65,535 corners, packed and gzipped:

  uint16 indices, int16 positions (1/50,000 of a unit), uint16 UVs
  (textured materials only, over the part's range, `uv`: u0, v0, u1,
  v1), int8 normals (1/127)

the gear lever a part of its own. Needs numpy, Pillow and node (with
npm install's node_modules).
"""
import base64
import gzip
import io
import json
import math
import struct
import subprocess
import sys
from pathlib import Path

import importlib.util

import numpy as np
from PIL import Image

sys.dont_write_bytecode = True  # no __pycache__ beside the scripts

here = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("cut", here / "cut-a320-cockpit.py")
cut = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cut)

OUTPUT = here.parents[1] / "components/flightgame/cockpit/a320Look.data.json"
UNITS = 50000  # per unit of the source, as a320.data.json
Z_SHIFT = -0.5  # a320.data.json's origin, half a unit aft of the source's
LIMIT = 65535
# Parts that move: the gear lever (as a320.data.json's, about its pivot).
MOTION = {"Object_65": "gear"}
ERROR = 0.00025  # units of the source (4.12 m): 1 mm
COARSE = {"Object_40": 0.002, "Object_41": 0.002}  # the breakers behind the pilots: 8 mm
CREASE = 40  # degrees
FLAT = {"m0mat", "m0mat_010"}  # on the livery's texture
SIZE = {"m0mat_004": 2048}  # the panels' legends; the others DEFAULT_SIZE at most
DEFAULT_SIZE = 1024
QUALITY = 80


def simplify(jobs):
    """[(positions (n, 3), triangles (m, 3), error)] -> [triangles]"""
    blob = b"".join(
        struct.pack("<IIf", len(p), t.size, e) + p.astype("<f4").tobytes() + t.astype("<u4").tobytes()
        for p, t, e in jobs)
    out = subprocess.run(["node", str(here / "simplify-mesh.mjs")], input=blob, capture_output=True,
                         check=True, cwd=here.parents[1]).stdout
    result, at = [], 0
    for _ in jobs:
        (count,) = struct.unpack_from("<I", out, at)
        result.append(np.frombuffer(out, "<u4", count, at + 4).reshape(-1, 3).astype(np.int64))
        at += 4 + count * 4
    return result


def face_normals(p, t):
    n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    return n, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-30)


def creased(p, t):
    """Corner normals, smooth across edges whose faces meet under CREASE:
    corners linked over such edges share their faces' (area-weighted)
    normal. Returns each corner's group and the groups' normals."""
    _, pid = np.unique(np.rint(p * 1e6).astype(np.int64), axis=0, return_inverse=True)
    pid = pid.ravel()
    area, unit = face_normals(p, t)
    corners = np.arange(t.size)
    nxt = 3 * (corners // 3) + (corners % 3 + 1) % 3  # each edge: from a corner to the next
    a, b = pid[t.ravel()], pid[t.ravel()[nxt]]
    lo, hi = np.minimum(a, b), np.maximum(a, b)
    order = np.lexsort((hi, lo))
    same = (lo[order][1:] == lo[order][:-1]) & (hi[order][1:] == hi[order][:-1])
    e1, e2 = order[:-1][same], order[1:][same]
    smooth = (unit[e1 // 3] * unit[e2 // 3]).sum(1) >= math.cos(math.radians(CREASE))
    e1, e2 = e1[smooth], e2[smooth]
    straight = a[e1] == a[e2]  # both edges run the same way
    links = np.concatenate([
        np.stack([e1, np.where(straight, e2, nxt[e2])], 1),
        np.stack([nxt[e1], np.where(straight, nxt[e2], e2)], 1),
    ])
    label = corners.copy()
    while True:
        low = np.minimum(label[links[:, 0]], label[links[:, 1]])
        before = label.copy()
        np.minimum.at(label, links[:, 0], low)
        np.minimum.at(label, links[:, 1], low)
        label = label[label]
        if np.array_equal(label, before):
            break
    _, group = np.unique(label, return_inverse=True)
    group = group.ravel()
    sums = np.stack([np.bincount(group, area[corners // 3, k], group.max() + 1) for k in range(3)], 1)
    length = np.linalg.norm(sums, axis=1, keepdims=True)
    normals = np.where(length > 0, sums / np.maximum(length, 1e-30), [0, 1, 0])
    return group, normals


def srgb_to_linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def bake(source):
    gltf, binary = cut.read_glb(source)

    def image_bytes(index):
        view = gltf["bufferViews"][gltf["images"][index]["bufferView"]]
        return binary[view["byteOffset"]:view["byteOffset"] + view["byteLength"]]

    materials = []
    by_material = {}
    for index, material in enumerate(gltf["materials"]):
        pbr = material.get("pbrMetallicRoughness", {})
        if material.get("alphaMode") == "BLEND":
            continue  # the windows' glass
        texture = pbr.get("baseColorTexture", {}).get("index")
        by_material[index] = len(materials)
        materials.append({
            "name": material.get("name", ""),
            "image": gltf["textures"][texture]["source"] if texture is not None else -1,
            "color": pbr.get("baseColorFactor", [1, 1, 1, 1])[:3],
            "metal": round(pbr.get("metallicFactor", 1), 3),
            "rough": round(pbr.get("roughnessFactor", 1), 3),
        })
    flat = {i for i, m in enumerate(materials) if m["name"] in FLAT and m["image"] >= 0}
    texels = {}  # a flat material's texture, linear, for its mean colour
    mean = {i: [np.zeros(3), 0.0] for i in flat}

    # Each mesh: positions in the deck's frame, welded, to simplify.
    meshes = []

    def walk(index, parent):
        node = gltf["nodes"][index]
        world = cut.multiply(parent, cut.local_matrix(node))
        if "mesh" in node:
            name = gltf["meshes"][node["mesh"]].get("name")
            m4 = np.array(world)
            for primitive in gltf["meshes"][node["mesh"]]["primitives"]:
                material = by_material.get(primitive.get("material"))
                if material is None:
                    continue
                attributes = primitive["attributes"]
                p = np.array(cut.positions(gltf, binary, attributes["POSITION"])) @ m4[:3, :3].T + m4[:3, 3]
                p[:, 2] += Z_SHIFT
                uv = np.array(cut.positions(gltf, binary, attributes["TEXCOORD_0"]))
                t = np.array(cut.positions(gltf, binary, primitive["indices"])).reshape(-1, 3)
                if material in flat:
                    image = materials[material]["image"]
                    if image not in texels:
                        rgb = Image.open(io.BytesIO(image_bytes(image))).convert("RGB")
                        texels[image] = srgb_to_linear(np.asarray(rgb, float) / 255)
                    tex = texels[image]
                    centre = uv[t].mean(1) % 1
                    rows = (centre[:, 1] * tex.shape[0]).astype(int).clip(0, tex.shape[0] - 1)
                    cols = (centre[:, 0] * tex.shape[1]).astype(int).clip(0, tex.shape[1] - 1)
                    area = np.linalg.norm(face_normals(p, t)[0], axis=1)
                    mean[material][0] += (tex[rows, cols] * area[:, None]).sum(0)
                    mean[material][1] += area.sum()
                    key = np.rint(p * 1e5)
                else:
                    key = np.column_stack([np.rint(p * 1e5), np.rint(uv * 8192)])
                _, first, weld = np.unique(key.astype(np.int64), axis=0, return_index=True, return_inverse=True)
                t = weld.ravel()[t]
                t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])]
                meshes.append({"name": name, "material": material, "motion": MOTION.get(name),
                               "p": p[first], "uv": uv[first], "t": t})
        for child in node.get("children", []):
            walk(child, world)

    identity = [[float(r == c) for c in range(4)] for r in range(4)]
    scene = gltf["scenes"][gltf.get("scene", 0)]
    for root in scene["nodes"]:
        walk(root, identity)
    for i, (total, area) in mean.items():
        color = np.array(materials[i]["color"]) * total / max(area, 1e-30)
        materials[i]["color"], materials[i]["image"] = color.tolist(), -1
    for m in materials:
        m["color"] = [round(c, 4) for c in m["color"]]

    simplified = simplify([(m["p"], m["t"], COARSE.get(m["name"], ERROR)) for m in meshes])

    # Normals made again; corners welded by vertex and normal; grouped by
    # material and motion.
    groups = {}
    for mesh, t in zip(meshes, simplified):
        if not len(t):
            continue
        used, t = np.unique(t, return_inverse=True)
        t = t.reshape(-1, 3)
        p, uv = mesh["p"][used], mesh["uv"][used]
        group, normals = creased(p, t)
        corner_vertex = t.ravel()
        _, first, corner = np.unique(np.stack([corner_vertex, group], 1), axis=0, return_index=True,
                                     return_inverse=True)
        v = corner_vertex[first]
        groups.setdefault((mesh["material"], mesh["motion"]), []).append(
            (p[v], uv[v], normals[group[first]], corner.reshape(-1, 3)))

    packed = []
    for (material, motion), items in groups.items():
        offset, tris = 0, []
        for p, _, _, t in items:
            tris.append(t + offset)
            offset += len(p)
        p, uv, n = (np.concatenate([item[k] for item in items]) for k in range(3))
        t = np.concatenate(tris)
        textured = materials[material]["image"] >= 0
        start = 0
        while start < len(t):
            # As many triangles as keep the part within LIMIT corners.
            end = len(t)
            while len(np.unique(t[start:end])) > LIMIT:
                end = start + (end - start) * 3 // 4
            used, local = np.unique(t[start:end], return_inverse=True)
            blob = [local.astype("<u2").tobytes(), np.rint(p[used] * UNITS).astype("<i2").tobytes()]
            extra = {}
            if textured:
                # The texture coordinates over the part's own range (the
                # dash's plain colour and the floor tile theirs).
                part_uv = uv[used]
                u0, v0 = part_uv.min(0)
                u1, v1 = np.maximum(part_uv.max(0), [u0 + 1e-6, v0 + 1e-6])
                if 0 <= u0 and 0 <= v0 and u1 <= 1 and v1 <= 1:
                    u0, v0, u1, v1 = 0, 0, 1, 1
                scaled = (part_uv - [u0, v0]) / [u1 - u0, v1 - v0]
                blob.append(np.rint(scaled * 65535).astype("<u2").tobytes())
                extra["uv"] = [round(float(x), 5) for x in (u0, v0, u1, v1)]
            blob.append(np.rint(n[used] * 127).astype("i1").tobytes())
            packed.append({
                **({"motion": motion} if motion else {}), **extra,
                "material": material, "count": len(used), "indices": int(local.size),
                "data": base64.b64encode(gzip.compress(b"".join(blob), 9, mtime=0)).decode("ascii"),
            })
            start = end

    used = sorted({m["image"] for m in materials if m["image"] >= 0})
    renumber = {old: new for new, old in enumerate(used)}
    sizes = {}
    for m in materials:
        if m["image"] >= 0:
            sizes[m["image"]] = max(sizes.get(m["image"], 0), SIZE.get(m["name"], DEFAULT_SIZE))
        m["image"] = renumber.get(m["image"], -1)
    images = []
    for old in used:
        image = Image.open(io.BytesIO(image_bytes(old))).convert("RGB")
        image.thumbnail((sizes[old], sizes[old]), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        image.save(buf, "JPEG", quality=QUALITY, optimize=True)
        images.append("data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii"))
    return {
        "credit": "A320 Cockpit 2 by davidmarton1987, CC BY 4.0; baked by scripts/aircraft/bake-a320-cockpit.py",
        "units": UNITS, "materials": materials, "images": images, "parts": packed,
    }


if __name__ == "__main__":
    data = bake(Path(sys.argv[1]))
    OUTPUT.write_text(json.dumps(data, separators=(",", ":")))
    triangles = sum(p["indices"] for p in data["parts"]) // 3
    corners = sum(p["count"] for p in data["parts"])
    images = sum(len(i) for i in data["images"])
    print(f"{OUTPUT}: {len(data['parts'])} parts, {triangles:,} triangles, {corners:,} corners, "
          f"{len(data['images'])} images ({images / 1e6:.1f} MB), {OUTPUT.stat().st_size / 1e6:.1f} MB")
