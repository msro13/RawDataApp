"""python3 scripts/aircraft/cut-a320-cockpit.py /path/to/a320_new.glb [out.glb]

A320 Cockpit 2 by davidmarton1987, CC BY 4.0. See README credits.

Cuts the whole aircraft down to its flight deck: every mesh that lies inside
the cockpit's box (the panels, pedestal, overhead, glareshield, seats, side
consoles, walls, floor, windows and wipers) is kept with its node, material
and texture; the fuselage, wings, engines, gear and doors, and the textures
only they use, are dropped. Nothing is moved, merged or recompressed: the
kept parts are byte for byte the source's, in its own axes and units (y up,
the nose towards -z; one unit is about 4.12 m, as in bake-a320.py), so the
coordinates of cockpit/deckLayout.ts still apply.

Standard library only. Writes a320-cockpit.glb beside the source unless an
output path is given.
"""
import json
import struct
import sys
from pathlib import Path

# The flight deck in the source's units, with a little room: x across,
# y up, z aft from the windshield. The source's own cockpit meshes all lie
# within it; the fuselage, the nose gear and its doors reach outside it.
COCKPIT = ((-0.45, 0.45), (-0.12, 0.45), (0.30, 1.00))

COMPONENTS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
FORMATS = {5126: "f", 5125: "I", 5123: "H", 5122: "h", 5121: "B", 5120: "b"}


def read_glb(path):
    data = Path(path).read_bytes()
    magic, version, _ = struct.unpack_from("<III", data)
    assert magic == 0x46546C67 and version == 2, "not a glTF 2 binary"
    offset, gltf, binary = 12, None, b""
    while offset < len(data):
        length, kind = struct.unpack_from("<II", data, offset)
        chunk = data[offset + 8:offset + 8 + length]
        if kind == 0x4E4F534A:
            gltf = json.loads(chunk)
        elif kind == 0x004E4942:
            binary = chunk
        offset += 8 + length
    return gltf, binary


def multiply(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]


def local_matrix(node):
    if "matrix" in node:
        m = node["matrix"]
        return [[m[c * 4 + r] for c in range(4)] for r in range(4)]
    tx, ty, tz = node.get("translation", (0, 0, 0))
    x, y, z, w = node.get("rotation", (0, 0, 0, 1))
    sx, sy, sz = node.get("scale", (1, 1, 1))
    return [
        [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y - z * w) * sy, 2 * (x * z + y * w) * sz, tx],
        [2 * (x * y + z * w) * sx, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z - x * w) * sz, ty],
        [2 * (x * z - y * w) * sx, 2 * (y * z + x * w) * sy, (1 - 2 * (x * x + y * y)) * sz, tz],
        [0, 0, 0, 1],
    ]


def positions(gltf, binary, index):
    accessor = gltf["accessors"][index]
    view = gltf["bufferViews"][accessor["bufferView"]]
    size = COMPONENTS[accessor["type"]]
    fmt = "<" + FORMATS[accessor["componentType"]] * size
    stride = view.get("byteStride") or struct.calcsize(fmt)
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    return [struct.unpack_from(fmt, binary, start + i * stride) for i in range(accessor["count"])]


def inside(gltf, binary, mesh, world):
    for primitive in gltf["meshes"][mesh]["primitives"]:
        for p in positions(gltf, binary, primitive["attributes"]["POSITION"]):
            q = [sum(world[r][c] * (p[c] if c < 3 else 1) for c in range(4)) for r in range(3)]
            if any(not lo <= v <= hi for v, (lo, hi) in zip(q, COCKPIT)):
                return False
    return True


def cut(gltf, binary):
    nodes = gltf["nodes"]
    keep_mesh, keep_node = set(), set()

    def walk(index, parent, chain):
        node = nodes[index]
        world = multiply(parent, local_matrix(node))
        if "mesh" in node and inside(gltf, binary, node["mesh"], world):
            keep_mesh.add(index)
            keep_node.update(chain + [index])
        for child in node.get("children", []):
            walk(child, world, chain + [index])

    identity = [[float(r == c) for c in range(4)] for r in range(4)]
    scene = gltf["scenes"][gltf.get("scene", 0)]
    for root in scene["nodes"]:
        walk(root, identity, [])

    # Renumber everything that is still referenced, in its original order.
    def renumber(used):
        return {old: new for new, old in enumerate(sorted(set(used)))}

    node_map = renumber(keep_node)
    meshes = renumber(nodes[n]["mesh"] for n in keep_mesh)
    prims = [p for m in meshes for p in gltf["meshes"][m]["primitives"]]
    materials = renumber(p["material"] for p in prims if "material" in p)

    # A texture slot is a key ending in "Texture" (baseColorTexture,
    # normalTexture, an extension's transmissionTexture...) holding an index.
    def slots(value, found):
        if isinstance(value, dict):
            for k, v in value.items():
                if k.endswith("Texture") and isinstance(v, dict) and "index" in v:
                    found.append(v)
                slots(v, found)
        elif isinstance(value, list):
            for v in value:
                slots(v, found)
        return found

    def textures_of(material):
        return [slot["index"] for slot in slots(material, [])]

    textures = renumber(t for m in materials for t in textures_of(gltf["materials"][m]))
    images = renumber(gltf["textures"][t]["source"] for t in textures if "source" in gltf["textures"][t])
    samplers = renumber(gltf["textures"][t]["sampler"] for t in textures if "sampler" in gltf["textures"][t])
    accessors = renumber(
        a for p in prims for a in list(p["attributes"].values()) + ([p["indices"]] if "indices" in p else [])
    )
    # One new buffer, packed tight: each kept accessor's own bytes (the
    # source shares a few big views between every mesh, the aircraft's
    # included) and each kept image's, on 4-byte boundaries.
    out = bytearray()
    new_views = []

    def add_view(chunk, extra):
        nonlocal out
        out += b"\0" * (-len(out) % 4)
        new_views.append({"buffer": 0, "byteOffset": len(out), "byteLength": len(chunk), **extra})
        out += chunk
        return len(new_views) - 1

    new_accessors = []
    for a in accessors:
        accessor = dict(gltf["accessors"][a])
        view = gltf["bufferViews"][accessor["bufferView"]]
        size = struct.calcsize("<" + FORMATS[accessor["componentType"]] * COMPONENTS[accessor["type"]])
        stride = view.get("byteStride") or size
        start = view.get("byteOffset", 0) + accessor.pop("byteOffset", 0)
        chunk = b"".join(binary[start + i * stride:start + i * stride + size] for i in range(accessor["count"]))
        extra = {"target": view["target"]} if "target" in view else {}
        accessor["bufferView"] = add_view(chunk, extra)
        new_accessors.append(accessor)
    new_images = []
    for i in images:
        image = dict(gltf["images"][i])
        if "bufferView" in image:
            view = gltf["bufferViews"][image["bufferView"]]
            start = view.get("byteOffset", 0)
            image["bufferView"] = add_view(binary[start:start + view["byteLength"]], {})
        new_images.append(image)
    out += b"\0" * (-len(out) % 4)

    def remap_textures(material):
        material = json.loads(json.dumps(material))
        for slot in slots(material, []):
            slot["index"] = textures[slot["index"]]
        return material

    result = {k: v for k, v in gltf.items() if k not in (
        "nodes", "meshes", "materials", "textures", "images", "samplers", "accessors", "bufferViews", "buffers",
        "scenes", "scene", "animations", "skins", "cameras")}
    result["scene"] = 0
    result["scenes"] = [dict(scene, nodes=[node_map[n] for n in scene["nodes"] if n in node_map])]
    result["nodes"] = []
    for old in node_map:
        node = dict(nodes[old])
        if "children" in node:
            node["children"] = [node_map[c] for c in node["children"] if c in node_map]
            if not node["children"]:
                del node["children"]
        if "mesh" in node:
            if old in keep_mesh:
                node["mesh"] = meshes[node["mesh"]]
            else:
                del node["mesh"]
        result["nodes"].append(node)
    result["meshes"] = []
    for old in meshes:
        mesh = dict(gltf["meshes"][old])
        mesh["primitives"] = []
        for p in gltf["meshes"][old]["primitives"]:
            p = dict(p, attributes={k: accessors[v] for k, v in p["attributes"].items()})
            if "indices" in p:
                p["indices"] = accessors[p["indices"]]
            if "material" in p:
                p["material"] = materials[p["material"]]
            mesh["primitives"].append(p)
        result["meshes"].append(mesh)
    result["materials"] = [remap_textures(gltf["materials"][m]) for m in materials]
    result["textures"] = [
        {**gltf["textures"][t], **({"source": images[gltf["textures"][t]["source"]]} if "source" in gltf["textures"][t] else {}),
         **({"sampler": samplers[gltf["textures"][t]["sampler"]]} if "sampler" in gltf["textures"][t] else {})}
        for t in textures
    ]
    result["images"] = new_images
    result["samplers"] = [gltf["samplers"][s] for s in samplers]
    result["accessors"] = new_accessors
    result["bufferViews"] = new_views
    result["buffers"] = [{"byteLength": len(out)}]
    used = json.dumps(result["materials"])
    for key in ("extensionsUsed", "extensionsRequired"):
        if key in result:
            result[key] = [e for e in result[key] if e in used]
            if not result[key]:
                del result[key]
    for key in [k for k, v in result.items() if v == []]:
        del result[key]
    asset = result.setdefault("asset", {"version": "2.0"})
    asset.setdefault("extras", {})["title"] = "A320 Cockpit 2 (flight deck only)"
    asset["generator"] = "scripts/aircraft/cut-a320-cockpit.py from " + gltf.get("asset", {}).get("generator", "?")
    return result, bytes(out), len(keep_mesh)


def write_glb(path, gltf, binary):
    text = json.dumps(gltf, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    total = 12 + 8 + len(text) + 8 + len(binary)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(text), 0x4E4F534A) + text)
        f.write(struct.pack("<II", len(binary), 0x004E4942) + binary)


if __name__ == "__main__":
    source = Path(sys.argv[1]).resolve()
    target = Path(sys.argv[2]) if len(sys.argv) > 2 else source.with_name("a320-cockpit.glb")
    gltf, binary = read_glb(source)
    result, out, kept = cut(gltf, binary)
    write_glb(target, result, out)
    triangles = sum(
        result["accessors"][p["indices"]]["count"] // 3 for m in result["meshes"] for p in m["primitives"] if "indices" in p
    )
    print(f"{target}: {kept} of {sum('mesh' in n for n in gltf['nodes'])} meshes, {triangles:,} triangles, "
          f"{len(result.get('materials', []))} materials, {len(result.get('images', []))} images, "
          f"{target.stat().st_size / 1e6:.1f} MB (from {source.stat().st_size / 1e6:.1f} MB)")
