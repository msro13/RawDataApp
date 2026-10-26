# Run after build.py. The flaps lever's handle on its own, from
# flaps_knob.png: the black head without the stem, the shadow and the bits of
# gate frame the poster cut drew beside it, so the lever can sit it on any
# gate mark. And the plate without the left FULL mark, which the panel's edge
# cuts in half (FlapsLever draws it whole).
#
#   PYTHONPATH=.pylib python3 scripts/poster/flaps_extra.py
import os
import numpy as np, pymupdf

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "pedestal")
p = pymupdf.Pixmap(f"{OUT}/flaps_knob.png")
k = np.frombuffer(p.samples, np.uint8).reshape(p.height, p.width, p.n).astype(np.float32)
x0, y0, x1, y1 = 34, 108, 183, 251   # the head below its stem, above its shadow
head = k[y0:y1, x0:x1].copy()
# Not the colour fringes the poster cut left on its edge.
sat = head[..., :3].max(axis=2) - head[..., :3].min(axis=2)
sil = head[..., 3] > 0
grey = head[..., :3].min(axis=2, keepdims=True)
head[..., :3] = np.where((sat > 12)[..., None], grey, head[..., :3])
ys, xs = np.where(sil)
head = head[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
print("handle", head.shape[1], "x", head.shape[0], "centre", x0 + (xs.min() + xs.max() + 1) / 2, y0 + (ys.min() + ys.max() + 1) / 2)
a = np.clip(np.round(head), 0, 255).astype(np.uint8)
pymupdf.Pixmap(pymupdf.csRGB, a.shape[1], a.shape[0], a.tobytes(), 1).save(f"{OUT}/flaps_handle.png")

p = pymupdf.Pixmap(f"{OUT}/flaps_plate.png")
plate = np.frombuffer(p.samples, np.uint8).reshape(p.height, p.width, p.n).copy()
plate[296:310, 24:84] = plate[282:296, 24:84]   # the gate face just above it
pymupdf.Pixmap(pymupdf.csRGB, p.width, p.height, plate[..., :3].tobytes(), 0).save(f"{OUT}/flaps_plate.png")
