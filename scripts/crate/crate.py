"""Models a wooden crate in Blender and exports it as FBX for the Unity windshield.

    python crate.py [out.fbx]     (with Blender's `bpy` module: pip install bpy)

The default output is unity/Windshield/Assets/Models/Crate.fbx. The crate is a
metre cube: a frame of twelve square boards along its edges, four planks on each
face set a little behind the frame, and a diagonal brace across each side. Its
colours are in its vertices, sRGB, as Windshield/Lit reads them (no textures);
each board has its own tone of pine. The origin is at the middle of its base,
so it stands on the ground at y = 0. About 480 triangles.
"""

import math
import random
import sys
from pathlib import Path

import bpy  # first: it makes bmesh importable
import bmesh
from mathutils import Matrix, Vector

SIZE = 1.0          # the crate's side, metres
FRAME = 0.09        # the frame boards' section
PLANK_T = 0.02      # the planks' thickness
RECESS = 0.03       # how far the planks sit behind the frame's face
PLANKS = 4          # planks a face
GAP = 0.008         # between planks
BRACE_T = RECESS    # the braces come out flush with the frame

PINE = (0.72, 0.55, 0.34)     # sRGB
FRAME_PINE = (0.58, 0.42, 0.24)

rnd = random.Random(35)


def tone(base, spread=0.07):
    k = 1.0 + rnd.uniform(-spread, spread)
    warm = rnd.uniform(-0.02, 0.02)
    return (min(1, base[0] * k + warm), min(1, base[1] * k), min(1, base[2] * k - warm))


def board(bm, colour_layer, centre, size, rotation=Matrix.Identity(3), colour=PINE):
    """A box of `size` at `centre`, turned by `rotation`, in its own tone."""
    result = bmesh.ops.create_cube(bm, size=1.0)
    verts = result["verts"]
    m = Matrix.Translation(centre) @ rotation.to_4x4() @ Matrix.Diagonal(Vector((*size, 1.0)))
    bmesh.ops.transform(bm, matrix=m, verts=verts)
    c = tone(colour)
    faces = {f for v in verts for f in v.link_faces}
    for f in faces:
        for loop in f.loops:
            # A little light and shade from one end of the board to the other: the grain.
            g = 1.0 + 0.04 * math.sin(loop.vert.co.length * 23.0)
            loop[colour_layer] = (c[0] * g, c[1] * g, c[2] * g, 1.0)


def build():
    bm = bmesh.new()
    col = bm.loops.layers.float_color.new("Col")
    h = SIZE / 2

    # The frame: four boards along each axis, at the cube's edges; the
    # uprights (z) take the corners, the others fit between them, so no two
    # boards share a face.
    for axis in range(3):
        for a in (-1, 1):
            for b in (-1, 1):
                centre = [0.0, 0.0, 0.0]
                size = [FRAME, FRAME, FRAME]
                size[axis] = SIZE if axis == 2 else SIZE - 2 * FRAME
                others = [i for i in range(3) if i != axis]
                centre[others[0]] = a * (h - FRAME / 2)
                centre[others[1]] = b * (h - FRAME / 2)
                board(bm, col, Vector(centre), Vector(size), colour=FRAME_PINE)

    inner = SIZE - 2 * FRAME
    width = (inner - (PLANKS - 1) * GAP) / PLANKS
    for axis in range(3):
        for side in (-1, 1):
            face = side * (h - RECESS - PLANK_T / 2)
            u, v = [i for i in range(3) if i != axis]
            # The planks run along u on the sides, along x on the top and bottom.
            for k in range(PLANKS):
                centre = [0.0, 0.0, 0.0]
                size = [0.0, 0.0, 0.0]
                centre[axis] = face
                size[axis] = PLANK_T
                across = -inner / 2 + width / 2 + k * (width + GAP)
                centre[v] = across
                size[v] = width
                size[u] = inner + 0.01  # tucked under the frame
                board(bm, col, Vector(centre), Vector(size))
            # A diagonal brace on the four sides (not the top and bottom).
            if axis != 2:
                length = math.hypot(inner, inner) - FRAME
                centre = [0.0, 0.0, 0.0]
                centre[axis] = side * (h - BRACE_T / 2)
                # Its long side along u, turned 45° about the face's normal.
                size = [0.0, 0.0, 0.0]
                size[axis] = BRACE_T
                size[u] = length
                size[v] = FRAME * 0.9
                normal = Vector((0, 0, 0))
                normal[axis] = 1
                rot = Matrix.Rotation(math.radians(45 * side), 3, normal)
                board(bm, col, Vector(centre), Vector(size), rot)

    # The origin at the middle of the base.
    bmesh.ops.translate(bm, vec=Vector((0, 0, h)), verts=bm.verts)

    mesh = bpy.data.meshes.new("Crate")
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = False
    # As bytes, given in sRGB (color_srgb, not Blender's linear `color`): the
    # FBX exporter writes them so, Unity reads them into the mesh's colors as
    # they are, and Windshield/Lit takes its vertex colours as sRGB.
    scratch = mesh.color_attributes["Col"]
    values = [tuple(d.color) for d in scratch.data]
    mesh.color_attributes.remove(scratch)
    attr = mesh.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
    for d, c in zip(attr.data, values):
        d.color_srgb = c
    mesh.color_attributes.active_color = attr
    return mesh


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else (
        Path(__file__).resolve().parents[2] / "unity/Windshield/Assets/Models/Crate.fbx")
    out.parent.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = build()
    obj = bpy.data.objects.new("Crate", mesh)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    bpy.ops.export_scene.fbx(
        filepath=str(out),
        use_selection=True,
        object_types={"MESH"},
        apply_unit_scale=True,
        apply_scale_options="FBX_SCALE_UNITS",
        axis_forward="-Z",
        axis_up="Y",
        bake_space_transform=True,   # no -90° on the root in Unity
        use_mesh_modifiers=True,
        mesh_smooth_type="FACE",
        colors_type="SRGB",
        add_leaf_bones=False,
        bake_anim=False,
        path_mode="STRIP",
        embed_textures=False,
    )
    print(f"{out}: {len(mesh.vertices)} vertices, {tris} triangles")


if __name__ == "__main__":
    main()
