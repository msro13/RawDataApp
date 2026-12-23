import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Vector3 } from "three";

// Millimetres outboard, aft and up, before reflecting the left assembly.
export type Point = [number, number];
type Ring = [height: number, outline: Point[]];
// `sides`: a circle's corners.
function rounded(w: number, d: number, r: number, sides = 20): Point[] {
  const points: Point[] = [];
  if (w === d && w === r * 2) {
    for (let i = 0; i < sides; i++) points.push([r * Math.cos((i * 2 * Math.PI) / sides), r * Math.sin((i * 2 * Math.PI) / sides)]);
    return points;
  }
  r = Math.min(r, w * 0.499, d * 0.499);
  const n = r > 4 ? 5 : r < 1 ? 1 : 2;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j <= n; j++) {
      const t = ((i + j / n) * Math.PI) / 2;
      points.push([
        (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r) + r * Math.cos(t),
        (i < 2 ? 1 : -1) * (d / 2 - r) + r * Math.sin(t),
      ]);
    }
  }
  return points;
}

// Loft, bevel and cap convex outlines directly into one indexed buffer.
// Keep separate vertices on the caps for sharp edges and decal registration.
// `flat`: what stands on a panel, its undersides never seen, left open.
export function hardware(flat = false) {
  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const point = new Vector3(),
    color = new Color();
  let frame = new Matrix4();
  function at(x: number, y: number, z: number, axis: "X" | "Y" | "Z", angle: number, build: () => void) {
    const saved = frame;
    const local = new Matrix4()[`makeRotation${axis}`](angle);
    frame = saved.clone().multiply(local.setPosition(x, y, z));
    build();
    frame = saved;
  }
  function vertex(x: number, y: number, z: number, ink: number) {
    point.set(x, y, z).applyMatrix4(frame);
    // Convert to Three's right-handed coordinates, with the origin on the deck.
    positions.push(point.x, -point.y, point.z);
    color.setHex(ink);
    colors.push(color.r, color.g, color.b);
    uv.push(0.05, 0.04); // Blank paint swatch in the side atlas.
    return positions.length / 3 - 1;
  }
  function loft(x: number, y: number, rings: Ring[], ink: number) {
    const n = rings[0][1].length;
    let previous = 0;
    for (let i = 0; i < rings.length; i++) {
      const [z, path] = rings[i];
      if (path.length !== n) throw new Error("Unequal console loft rings");
      const start = positions.length / 3;
      for (const [u, v] of path) vertex(x + u, y + v, z, ink);
      for (let j = 0; i > 0 && j < n; j++) {
        const a = start + j,
          b = start + ((j + 1) % n);
        const u = previous + j,
          v = previous + ((j + 1) % n);
        indices.push(u, a, v, v, a, b);
      }
      previous = start;
      if ((i === 0 && !flat) || i === rings.length - 1) {
        const cap = positions.length / 3;
        for (const [u, v] of path) vertex(x + u, y + v, z, ink);
        for (let j = 1; j < n - 1; j++) {
          if (i === 0) indices.push(cap, cap + j, cap + j + 1);
          else indices.push(cap, cap + j + 1, cap + j);
        }
      }
    }
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    r: number,
    ink: number,
    bevel = 0.7,
  ) {
    r = Math.min(r, w / 2, d / 2);
    const b = Math.min(bevel, r * 0.85, h * 0.48);
    const base = rounded(w, d, r);
    const rings: Ring[] = [
      [z, base],
      [z + h - b, base],
    ];
    if (b) rings.push([z + h, base.map(([u, v]) => [u * (1 - (2 * b) / w), v * (1 - (2 * b) / d)])]);
    loft(x, y, rings, ink);
  }
  // `sides` 20 unless a small thing can do with fewer.
  function disc(x: number, y: number, z: number, r: number, h: number, ink: number, b = 0.5, sides = 20) {
    if (sides === 20) return block(x, y, z, 2 * r, 2 * r, h, r, ink, b);
    const k = Math.min(b, r * 0.85, h * 0.48);
    spindle(x, y, z, k ? [[0, r], [h - k, r], [h, r - k]] : [[0, r], [h, r]], ink, sides);
  }
  function spindle(x: number, y: number, z: number, profile: Point[], ink: number, sides = 20) {
    loft(
      x,
      y,
      profile.map(([h, r]) => [z + h, rounded(2 * r, 2 * r, r, sides)]),
      ink,
    );
  }
  function axle(x: number, y: number, z: number, length: number, r: number, ink: number) {
    at(x - length / 2, y, z, "Y", Math.PI / 2, () => disc(0, 0, 0, r, length, ink));
  }
  // Add curved tubes or cut-out profiles in the same local millimetre frame.
  function append(source: BufferGeometry, ink: number) {
    const start = positions.length / 3;
    const p = source.getAttribute("position");
    for (let i = 0; i < p.count; i++) vertex(p.getX(i), p.getY(i), p.getZ(i), ink);
    const index = source.getIndex();
    for (let i = 0; i < (index?.count ?? p.count); i += 3) {
      // The local aft axis is reversed in vertex().
      indices.push(
        start + (index?.getX(i) ?? i),
        start + (index?.getX(i + 2) ?? i + 2),
        start + (index?.getX(i + 1) ?? i + 1),
      );
    }
    source.dispose();
  }
  function decal(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    rect: [number, number, number, number],
    mirror: boolean,
  ) {
    const [u, v, width, height] = rect;
    const a = positions.length / 3;
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      vertex(x + (i - 0.5) * w, y + (j - 0.5) * d, z, 0xffffff);
      uv[uv.length - 2] = u + (mirror ? 1 - i : i) * width;
      uv[uv.length - 1] = 1 - v - j * height;
    }
    indices.push(a, a + 2, a + 1, a, a + 3, a + 2);
  }
  function geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    // Three has copied the data. Start the next moving part in a fresh batch.
    positions.length = colors.length = uv.length = indices.length = 0;
    return g;
  }
  return { append, decal, at, loft, block, disc, spindle, axle, geometry, rounded };
}

export type Hardware = ReturnType<typeof hardware>;
