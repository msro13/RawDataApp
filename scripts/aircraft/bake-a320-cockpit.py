"""python3 scripts/aircraft/bake-a320-cockpit.py /path/to/a320-cockpit.glb

A320 Cockpit 2 by davidmarton1987, CC BY 4.0. See README credits.

Bakes the whole flight deck, cut from a320_new.glb by cut-a320-cockpit.py,
into components/flightgame/cockpit/a320Look.data.json for the A321's free
look (a320Look.ts): every mesh but the windows' glass (the windshield's
view is drawn behind the cabin), in the frame of a320.data.json, the fixed
deck's (the source's axes and units, y up, the nose towards -z, z less
0.5), so deckLayout.ts's coordinates apply to both. Corners shared by a
position, a normal and a texture coordinate are welded; each part is at
most 65,535 of them, packed and gzipped:

  uint16 indices, int16 positions (1/50,000 of a unit), uint16 UVs
  (over the part's range, `uv`: u0, v0, u1, v1), int8 normals (1/127)

with each material's texture as it is in the source (JPEG); the gear
lever a part of its own. Standard
library only.
"""
import base64
import gzip
import json
import struct
import sys
from pathlib import Path

import importlib.util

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


def transform(m, p, w):
    return [sum(m[r][c] * (p[c] if c < 3 else w) for c in range(4)) for r in range(3)]


def bake(source):
    gltf, binary = cut.read_glb(source)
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
            "color": [round(c, 4) for c in pbr.get("baseColorFactor", [1, 1, 1, 1])[:3]],
            "metal": round(pbr.get("metallicFactor", 1), 3),
            "rough": round(pbr.get("roughnessFactor", 1), 3),
        })

    # One growing list of parts per material: welded corners and triangles.
    parts = {}

    def part_for(material, motion):
        open_parts = parts.setdefault((material, motion), [])
        if not open_parts or len(open_parts[-1]["corners"]) > LIMIT - 3:
            open_parts.append({"material": material, "motion": motion, "corners": {}, "indices": []})
        return open_parts[-1]

    identity = [[float(r == c) for c in range(4)] for r in range(4)]

    def walk(index, parent):
        node = gltf["nodes"][index]
        world = cut.multiply(parent, cut.local_matrix(node))
        if "mesh" in node:
            motion = MOTION.get(gltf["meshes"][node["mesh"]].get("name"))
            for primitive in gltf["meshes"][node["mesh"]]["primitives"]:
                material = by_material.get(primitive.get("material"))
                if material is None:
                    continue
                attributes = primitive["attributes"]
                pos = cut.positions(gltf, binary, attributes["POSITION"])
                nor = cut.positions(gltf, binary, attributes["NORMAL"])
                uv = cut.positions(gltf, binary, attributes["TEXCOORD_0"])
                corners = []
                for p, n, t in zip(pos, nor, uv):
                    x, y, z = transform(world, p, 1)
                    nx, ny, nz = transform(world, n, 0)
                    length = (nx * nx + ny * ny + nz * nz) ** 0.5 or 1
                    corners.append((
                        tuple(round(v * UNITS) for v in (x, y, z + Z_SHIFT)),
                        tuple(round(v / length * 127) for v in (nx, ny, nz)),
                        tuple(round(v, 6) for v in t),
                    ))
                order = [i[0] for i in cut.positions(gltf, binary, primitive["indices"])]
                for k in range(0, len(order), 3):
                    part = part_for(material, motion)
                    for i in order[k:k + 3]:
                        key = corners[i]
                        part["indices"].append(part["corners"].setdefault(key, len(part["corners"])))
        for child in node.get("children", []):
            walk(child, world)

    scene = gltf["scenes"][gltf.get("scene", 0)]
    for root in scene["nodes"]:
        walk(root, identity)

    packed = []
    for material_parts in parts.values():
        for part in material_parts:
            corners = list(part["corners"])
            # The texture coordinates over the part's own range (two parts
            # tile theirs: the dash's plain colour and the floor).
            u0, v0 = (min(c[2][k] for c in corners) for k in (0, 1))
            u1, v1 = (max(max(c[2][k] for c in corners), low + 1e-6) for k, low in ((0, u0), (1, v0)))
            if (u0, v0, u1, v1) != (0, 0, 1, 1) and 0 <= u0 and 0 <= v0 and u1 <= 1 and v1 <= 1:
                u0, v0, u1, v1 = 0, 0, 1, 1
            uv = [(round((c[2][0] - u0) / (u1 - u0) * 65535), round((c[2][1] - v0) / (v1 - v0) * 65535)) for c in corners]
            blob = b"".join([
                struct.pack(f"<{len(part['indices'])}H", *part["indices"]),
                b"".join(struct.pack("<hhh", *c[0]) for c in corners),
                b"".join(struct.pack("<HH", *t) for t in uv),
                b"".join(struct.pack("<bbb", *c[1]) for c in corners),
            ])
            packed.append({
                **({"motion": part["motion"]} if part["motion"] else {}),
                "uv": [round(x, 5) for x in (u0, v0, u1, v1)],
                "material": part["material"], "count": len(corners), "indices": len(part["indices"]),
                "data": base64.b64encode(gzip.compress(blob, 9, mtime=0)).decode("ascii"),
            })

    used = sorted({m["image"] for m in materials if m["image"] >= 0})
    renumber = {old: new for new, old in enumerate(used)}
    for m in materials:
        m["image"] = renumber.get(m["image"], -1)
    images = []
    for old in used:
        image = gltf["images"][old]
        view = gltf["bufferViews"][image["bufferView"]]
        data = binary[view["byteOffset"]:view["byteOffset"] + view["byteLength"]]
        images.append(f"data:{image['mimeType']};base64,{base64.b64encode(data).decode('ascii')}")
    return {
        "credit": "A320 Cockpit 2 by davidmarton1987, CC BY 4.0; baked by scripts/aircraft/bake-a320-cockpit.py",
        "units": UNITS, "materials": materials, "images": images, "parts": packed,
    }


if __name__ == "__main__":
    data = bake(Path(sys.argv[1]))
    OUTPUT.write_text(json.dumps(data, separators=(",", ":")))
    triangles = sum(p["indices"] for p in data["parts"]) // 3
    corners = sum(p["count"] for p in data["parts"])
    print(f"{OUTPUT}: {len(data['parts'])} parts, {triangles:,} triangles, {corners:,} corners, "
          f"{len(data['images'])} images, {OUTPUT.stat().st_size / 1e6:.1f} MB")
