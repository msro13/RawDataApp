"""Bake the approved Flight-deck.glb for the Expo DOM cockpit.

Run python scripts/aircraft/bake-a350.py /path/to/Flight-deck.glb
with numpy, scipy and Pillow. No model URL or filesystem access is needed
in WKWebView. The output is the only asset needed to build the app.
"""
import base64
from collections import defaultdict
import gzip
import io
import json
from pathlib import Path
import struct
import sys

import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation


def encode(data):
    return base64.b64encode(data).decode('ascii')


def texture(raw):
    image = Image.open(io.BytesIO(raw)).convert('RGB')
    # Preserve the small legends while limiting GPU memory use on phones.
    image.thumbnail((3072, 3072), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    image.quantize(256, method=Image.Quantize.FASTOCTREE).save(buf, "PNG", optimize=True)
    return encode(buf.getvalue())


def moving_parts(name, pos, triangles):
    # The source merges all switches of a given material. Isolate complete
    # triangles in each lever's envelope in the original poster coordinates.
    parts = np.full(len(triangles), "", dtype="U10")
    if name.startswith('04 Pedestal'):
        x, y, z = (pos - [0, .594, .279]).T / .00108
        def select(cx, cz, w, h):
            return ((abs(x-cx) < w) & (abs(z-cz) < h) & (y > -1.1))[triangles].all(axis=1)
        parts[select(0, 139, 57, 48) & (y[triangles].max(1) > 4)] = 'thrust'
        # Include the bottom of the metal stems as well.
        parts[select(0, 128, 21, 19)] = 'thrust'
        parts[select(119, 456, 21, 13)] = 'flaps'
        parts[select(-119, 456, 14, 13)] = 'speedbrake'
    if name.startswith('01 Main panel'):
        x, y, z = Rotation.from_euler('x', 13, degrees=True).apply(pos - [0, 1.239, -.095]).T / .00122
        parts[((abs(x-190) < 6) & (abs(y+393) < 13) & (z > -.1))[triangles].all(1)] = 'gear'
    return parts


# The thrust and flap levers are made in a350Levers.ts: the source's boxes
# are found, so as not to be left on the pedestal, and dropped.
REMADE = {'thrust', 'flaps'}


# The two new side assemblies (sides.ts) sit on the original console
# supports. Leave out their Blender counterparts before material batching.
SIDE_FITTINGS = {
    'Cockpit sill', 'Side pocket', 'Sidestick rest', 'Bellows', 'Sidestick',
    'Grip', 'Priority', 'Radio trigger', 'Tiller surround', 'Steering sector',
    'Index', 'Disconnect button', 'Cap', 'Tiller grip', 'Horn', 'Document rail',
    'Side console vent', 'Cup recess', 'Insert',
}


def replaced_fitting(node):
    # Blender numbers duplicates, e.g. Bellows.001. Restrict the replacement
    # to the outboard consoles so identically named panel controls survive.
    return (abs(node.get('translation', [0])[0]) > 1
            and node['name'].split('.')[0] in SIDE_FITTINGS)


def bake(path):
    raw = path.read_bytes()
    end = 20 + struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:end])
    data = raw[end+8:]

    def view(i):
        v = doc['bufferViews'][i]
        start = v.get('byteOffset', 0)
        assert 'byteStride' not in v
        return data[start:start+v['byteLength']]

    def acc(i):
        a = doc['accessors'][i]
        dtype = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]
        return np.frombuffer(view(a['bufferView']), dtype, offset=a.get('byteOffset', 0)).reshape(a['count'], -1)

    groups = defaultdict(list)
    for node in doc['nodes']:
        assert not any(key in node for key in ('children', 'scale', 'matrix'))
        if 'mesh' not in node or replaced_fitting(node):
            continue
        rot = Rotation.from_quat(node.get('rotation', [0, 0, 0, 1]))
        for p in doc['meshes'][node['mesh']]['primitives']:
            a = p['attributes']
            pos = rot.apply(acc(a['POSITION'])) + node.get('translation', [0, 0, 0])
            normal = rot.apply(acc(a['NORMAL']))
            uv = acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else np.zeros((len(pos), 2))
            indices = acc(p['indices']).reshape(-1, 3)
            parts = moving_parts(node['name'], pos, indices)
            for part in set(np.unique(parts)) - REMADE:
                ids, ix = np.unique(indices[parts == part].ravel(), return_inverse=True)
                groups[p['material'], part].append((pos[ids], normal[ids], uv[ids], ix.ravel()))

    materials = []
    for m in doc['materials']:
        p = m['pbrMetallicRoughness']
        tex = p.get('baseColorTexture')
        materials.append(dict(name=m['name'], color=p.get('baseColorFactor', [1, 1, 1, 1])[:3],
                              metal=p.get('metallicFactor', 1), rough=p.get('roughnessFactor', 1),
                              glow=m.get('emissiveFactor', [0, 0, 0]),
                              image=doc['textures'][tex['index']]['source'] if tex else -1))

    parts = []
    for (mat, motion), items in groups.items():
        offset, indices = 0, []
        for pos, _, _, ix in items:
            indices.append(ix + offset)
            offset += len(pos)
        pos, normal, uv = [np.concatenate(a) for a in list(zip(*items))[:3]]
        if motion:
            print(motion, materials[mat]['name'], len(pos), pos.min(0).round(4), pos.max(0).round(4))
        assert np.max(abs(pos)) < 3.27
        # Positions in tenths of mm. Store indices first for 4-byte alignment.
        packed = np.concatenate(indices).astype('<u4').tobytes() + np.rint(pos*10000).astype('<i2').tobytes()
        if materials[mat]['image'] >= 0:
            assert uv.min() >= -.001 and uv.max() <= 1.001
            packed += np.rint(uv.clip(0, 1)*65535).astype('<u2').tobytes()
        packed += np.rint(normal*127).astype('i1').tobytes()
        parts.append(dict(material=mat, motion=motion, count=offset, indices=sum(map(len, indices)),
                          data=encode(gzip.compress(packed, mtime=0))))

    images = [texture(view(v['bufferView'])) for v in doc['images']]
    output = Path(__file__).resolve().parents[2] / 'components/flightgame/cockpit/a350.data.json'
    output.write_text(json.dumps(dict(parts=parts, materials=materials, images=images), separators=(',', ':')) + '\n')
    print(len(parts), 'batches,', sum(p['indices'] for p in parts)//3, 'triangles,', output.stat().st_size, 'bytes')


if __name__ == '__main__':
    bake(Path(sys.argv[1]))
