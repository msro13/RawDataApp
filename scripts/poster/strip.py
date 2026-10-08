# Cuts a moving part out of the A350 cockpit poster's main form (xref 5):
# finds the operator range that draws it (bisecting with probe pixels), then
# renders the plate without it and the part alone, over black and over white,
# for an exact alpha channel. Used by build.py.
import re, sys, json
import numpy as np
import pymupdf

TOK = re.compile(rb"\s+|%[^\r\n]*|\((?:\\.|[^\\()])*\)|<<|>>|<[0-9A-Fa-f\s]*>|\[|\]|/[^\s/\[\]()<>{}%]*|[+-]?(?:\d+\.?\d*|\.\d+)|([A-Za-z'\"*][A-Za-z0-9'\"*]*)|.", re.S)
H = 3300.02

class Poster:
    def __init__(self, path):
        self.path = path
        self.doc = pymupdf.open(path)
        self.src = self.doc.xref_stream(5)
        self.ops = []  # (name, start, end, depth_before)
        depth = 0
        prev_end = 0
        for m in TOK.finditer(self.src):
            if m.group(1):
                op = m.group(1)
                self.ops.append((op, m.start(), m.end(), depth))
                if op == b"q": depth += 1
                elif op == b"Q": depth -= 1
        self.n = len(self.ops)

    def _render(self, data, rect, zoom):
        self.doc.update_stream(5, data)
        return self.doc[0].get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), clip=pymupdf.Rect(rect), alpha=False)

    def trunc(self, i):  # stream drawn up to (excluding) op i
        op, s, e, d = self.ops[i]
        return self.src[:s] + b" Q" * d

    def mean(self, data, pt):
        pix = self._render(data, (pt[0] - 1, pt[1] - 1, pt[0] + 1, pt[1] + 1), 2)
        return float(np.frombuffer(pix.samples, np.uint8).mean())

    def first(self, pred, lo=0, hi=None):
        hi = self.n - 1 if hi is None else hi
        while lo < hi:
            mid = (lo + hi) // 2
            if pred(mid): hi = mid
            else: lo = mid + 1
        return lo

    def segment(self, probes_first, probes_all, dark=70):
        dark = getattr(self, "dark", dark)
        isdark = lambda i, pts: all(self.mean(self.trunc(i), p) < dark for p in pts)
        p1 = self.first(lambda i: any(self.mean(self.trunc(i), p) < dark for p in probes_first))
        p2 = self.first(lambda i: isdark(i, probes_all), lo=p1)
        D = min(o[3] for o in self.ops[p1 - 1:p2])
        if not hasattr(self, "match"):
            self.match, st = {}, []
            for i, o in enumerate(self.ops):
                if o[0] == b"q": st.append(i)
                elif o[0] == b"Q" and st: self.match[st.pop()] = i
        # The innermost q...Q block that encloses every probe's drawing, then
        # `up` levels further out.
        encl = [i for i in range(p1 - 1, -1, -1) if self.ops[i][0] == b"q" and self.match.get(i, -1) >= p2]
        up = getattr(self, "up", 0)
        if len(encl) > up:
            a = encl[up]; b = self.match[a]
        else:
            a = max(i for i in range(p1) if self.ops[i][0] == b"q" and self.ops[i][3] == D)
            b = min(j for j in range(p2, self.n) if self.ops[j][0] == b"Q" and self.ops[j][3] == D + 1)
        return a, b, p1, p2, D

    def ctm_at(self, i):
        st, m = [], pymupdf.Matrix(1, 1)
        nums = []
        for k in range(i):
            op, s, e, d = self.ops[k]
            if op == b"q": st.append(pymupdf.Matrix(m))
            elif op == b"Q": m = st.pop()
            elif op == b"cm":
                prev = self.src[self.ops[k - 1][2] if k else 0:s].split()
                v = [float(x) for x in prev[-6:]]
                m = pymupdf.Matrix(*v) * m
        return m

    def extract(self, a, b, rect, zoom, out):
        sa, sb = self.ops[a][1], self.ops[b][2]
        bg = self._render(self.src[:sa] + self.src[sb:], rect, zoom)
        bg.save(f"{out}_bg.png")
        inv = ~self.ctm_at(a)
        x0, y0, x1, y1 = rect
        corners = [pymupdf.Point(x, H - y) * inv for x in (x0, x1) for y in (y0, y1)]
        xs, ys = [c.x for c in corners], [c.y for c in corners]
        box = f"{min(xs)-5:.2f} {min(ys)-5:.2f} {max(xs)-min(xs)+10:.2f} {max(ys)-min(ys)+10:.2f} re f"
        imgs = []
        for g in (b"0 g ", b"1 g "):
            data = self.src[:sa] + b" q " + g + box.encode() + b" Q " + self.src[sa:sb] + b" Q" * self.ops[a][3]
            p = self._render(data, rect, zoom)
            imgs.append(np.frombuffer(p.samples, np.uint8).reshape(p.height, p.width, 3).astype(np.float32))
        k, w = imgs
        alpha = np.clip(1 - (w - k).mean(axis=2) / 255.0, 0, 1)
        rgb = np.where(alpha[..., None] > 0.004, k / np.maximum(alpha[..., None], 0.004), 0)
        rgba = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
        pymupdf.Pixmap(pymupdf.csRGB, rgba.shape[1], rgba.shape[0], rgba.tobytes(), 1).save(f"{out}_part.png")
        self.doc.update_stream(5, self.src)
        return bg.width, bg.height

    def save_without(self, a, b, path):
        doc = pymupdf.open(self.path)
        doc.update_stream(5, self.src[:self.ops[a][1]] + self.src[self.ops[b][2]:])
        doc.save(path, garbage=0, deflate=True)

