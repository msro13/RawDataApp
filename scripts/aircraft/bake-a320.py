"""blender -b -P scripts/aircraft/bake-a320.py -- /path/to/a320_new.glb

A320 Cockpit 2 by davidmarton1987, CC BY 4.0. See README credits.
Bake the exterior only. Object numbers refer to the meshes in the supplied GLB.
"""
import base64
import json
import struct
import sys
import tempfile
from pathlib import Path

import bpy

source = Path(sys.argv[-1]).resolve()
output = Path(__file__).resolve().parents[2] / "components/flightgame/outside/three/a320.data.ts"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))

# The source looks along +Y. Match the replay's wheel heights and place
# the main axle at the A320 flight model's ground contact point.
SCALE = 4.12
parts = {}
panels = {
    108: "flapRI", 112: "flapLI", 109: "flapLO", 110: "flapRO",
    132: "spoilerRI", 134: "spoilerLI", 97: "spoilerRO", 133: "spoilerLO",
    128: "slatLI", 129: "slatLO", 130: "slatRI", 131: "slatRO",
}


def group(n):
    if n in panels:
        return panels[n]
    if n in (0, 2, 68):
        return "glass"
    if n == 1:
        return "engines"
    if n in (3, 4):
        return "reversers"
    if n in (5, 6):
        return "fanL" if n == 5 else "fanR"
    if n in (77, 78, 79):
        return "nose"
    if 69 <= n <= 82:
        return "main"
    if n == 83:
        return "detail"
    if 84 <= n <= 91:
        return "doors"
    if 115 <= n <= 123:
        return "covers"
    if n == 92 or 97 <= n <= 134:
        return "body"
    return None


def point(x, y, z, nose=False):
    return (x * SCALE, (z + 0.9936) * SCALE - 2.996 + (0.152 if nose else 0),
            (-y - 4.2843) * SCALE + 1.405)


for obj in bpy.context.scene.objects:
    if obj.type != "MESH":
        continue
    name = group(int(obj.data.name.split("_")[1]))
    if not name:
        continue
    indices, vertices = parts.setdefault(name, ([], {}))
    mesh = obj.data
    world = obj.matrix_world
    normal = world.to_3x3().inverted().transposed()
    mesh.calc_loop_triangles()
    uv_layer = mesh.uv_layers.active
    for tri in mesh.loop_triangles:
        for i, corner in zip(tri.vertices, tri.loops):
            v = point(*(world @ mesh.vertices[i].co), nose=name == "nose")
            pos = tuple(round(x * 1000) for x in v)
            nx, ny, nz = (normal @ mesh.corner_normals[corner].vector).normalized()
            nor = tuple(round(x * 127) for x in (nx, nz, -ny))
            uv = tuple(round(max(0, min(1, x)) * 65535) for x in uv_layer.data[corner].uv)
            indices.append(vertices.setdefault((pos, nor, uv), len(vertices)))


def encode(data):
    return base64.b64encode(data).decode("ascii")


def pack(fmt, rows):
    return encode(b"".join(struct.pack("<" + fmt, *row) for row in rows))


with tempfile.TemporaryDirectory() as tmp, output.open("w") as out:
    print("// Generated from a320_new.glb by scripts/aircraft/bake-a320.py. See README credits.", file=out)
    print("export const parts = {", file=out)
    for name, (indices, vertices) in parts.items():
        assert vertices and len(vertices) < 65536
        pos, nor, uv = zip(*vertices)
        part = dict(pos=pack("hhh", pos), nor=pack("bbb", nor), uv=pack("HH", uv),
                    index=pack("H", zip(indices)))
        print(f"  {name}: {json.dumps(part)},", file=out)
    print("};", file=out)
    print("export const maps = {", file=out)
    for name, index, size in (("body", 0, 2048), ("engine", 1, 1024), ("gear", 9, 512), ("detail", 10, 1024)):
        image = bpy.data.images[f"Image_{index}"]
        path = Path(tmp) / (name + ".jpg")
        image.scale(size, size)
        image.file_format = "JPEG"
        image.save(filepath=str(path))
        print(f'  {name}: "data:image/jpeg;base64,{encode(path.read_bytes())}",', file=out)
    print("};", file=out)
