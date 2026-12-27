// Flat quads, boxes, prisms, roofs and strips into one mesh (one draw call
// each). Every vertex takes the builder's colour at the time (Windshield/Lit
// multiplies its texture by it, so one material draws things of many
// colours); a box's walls take its texture by the metre (tile), so a
// facade's windows repeat floor by floor.
using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

public class MeshBuilder
{
    readonly List<Vector3> v = new List<Vector3>();
    readonly List<Vector3> n = new List<Vector3>();
    readonly List<Vector2> uv = new List<Vector2>();
    readonly List<Color> col = new List<Color>();
    readonly List<int> t = new List<int>();

    // Where Box, Cylinder, Roof and Tri put what they make (a jet's place,
    // its heading and size); Quad and Strip ignore it.
    public Matrix4x4 place = Matrix4x4.identity;
    // The colour of what is added next.
    public Color color = Color.white;
    // A box's walls: metres across and up a repeat of their texture (zero:
    // none); its top and bottom the same, across both ways.
    public Vector2 tile = Vector2.zero;

    public int VertexCount => v.Count;
    public bool Empty => t.Count == 0;

    void Vertex(Vector3 p, Vector3 nrm, Vector2 tex)
    {
        v.Add(p);
        n.Add(nrm);
        uv.Add(tex);
        col.Add(color);
    }

    // A level quad facing up from corner a to corner c (y from a); its
    // texture repeating every uvM metres (0: stretched once).
    public void Quad(Vector3 a, Vector3 c, float uvM)
    {
        int i = v.Count;
        float y = a.y;
        float su = uvM > 0f ? (c.x - a.x) / uvM : 1f;
        float sv = uvM > 0f ? (c.z - a.z) / uvM : 1f;
        float u0 = uvM > 0f ? a.x / uvM : 0f, v0 = uvM > 0f ? a.z / uvM : 0f;
        Vertex(new Vector3(a.x, y, a.z), Vector3.up, new Vector2(u0, v0));
        Vertex(new Vector3(a.x, y, c.z), Vector3.up, new Vector2(u0, v0 + sv));
        Vertex(new Vector3(c.x, y, c.z), Vector3.up, new Vector2(u0 + su, v0 + sv));
        Vertex(new Vector3(c.x, y, a.z), Vector3.up, new Vector2(u0 + su, v0));
        if ((c.x - a.x) * (c.z - a.z) >= 0f)
        {
            t.Add(i); t.Add(i + 1); t.Add(i + 2);
            t.Add(i); t.Add(i + 2); t.Add(i + 3);
        }
        else
        {
            t.Add(i); t.Add(i + 2); t.Add(i + 1);
            t.Add(i); t.Add(i + 3); t.Add(i + 2);
        }
    }

    // The same, facing down.
    public void QuadDown(Vector3 a, Vector3 c)
    {
        int i = v.Count;
        Quad(a, c, 0f);
        for (int k = i; k < i + 4; k++) n[k] = Vector3.down;
        int last = t.Count;
        (t[last - 6 + 1], t[last - 6 + 2]) = (t[last - 6 + 2], t[last - 6 + 1]);
        (t[last - 3 + 1], t[last - 3 + 2]) = (t[last - 3 + 2], t[last - 3 + 1]);
    }

    // A flat quad facing up through four corners given anticlockwise seen
    // from above (any shape), its texture by the metre (uvM) along its
    // first side's direction, so a field's rows follow its length.
    public void Patch(Vector3 a, Vector3 b, Vector3 c, Vector3 d, float uvM)
    {
        int i = v.Count;
        Vector3 along = (b - a).normalized;
        Vector3 across = new Vector3(-along.z, 0f, along.x);
        Vector2 U(Vector3 p) => uvM > 0f ? new Vector2(Vector3.Dot(p, along), Vector3.Dot(p, across)) / uvM : Vector2.zero;
        Vertex(a, Vector3.up, U(a));
        Vertex(b, Vector3.up, U(b));
        Vertex(c, Vector3.up, U(c));
        Vertex(d, Vector3.up, U(d));
        // Anticlockwise from above is clockwise seen from below: face up.
        t.Add(i); t.Add(i + 2); t.Add(i + 1);
        t.Add(i); t.Add(i + 3); t.Add(i + 2);
    }

    // A flat polygon facing up round its first point (convex, or a star
    // round it), given anticlockwise from above.
    public void Fan(IList<Vector3> ring, float uvM)
    {
        int i = v.Count;
        foreach (var p in ring) Vertex(p, Vector3.up, uvM > 0f ? new Vector2(p.x, p.z) / uvM : Vector2.zero);
        for (int k = 1; k + 1 < ring.Count; k++)
        {
            t.Add(i); t.Add(i + k + 1); t.Add(i + k);
        }
    }

    // Flat ground facing up from triangles given three by three, either way
    // round; its texture by the metre (uvM) along `along` and across it.
    public void Ground(IList<Vector3> corners, Vector3 along, float uvM)
    {
        Vector3 across = new Vector3(-along.z, 0f, along.x);
        Vector2 U(Vector3 p) => uvM > 0f ? new Vector2(Vector3.Dot(p, across), Vector3.Dot(p, along)) / uvM : Vector2.zero;
        for (int k = 0; k + 2 < corners.Count; k += 3)
        {
            Vector3 a = corners[k], b = corners[k + 1], c = corners[k + 2];
            // Clockwise seen from above faces up (Tri's rule).
            if (Vector3.Cross(b - a, c - a).y < 0f) (b, c) = (c, b);
            int i = v.Count;
            Vertex(a, Vector3.up, U(a));
            Vertex(b, Vector3.up, U(b));
            Vertex(c, Vector3.up, U(c));
            t.Add(i); t.Add(i + 1); t.Add(i + 2);
        }
    }

    // A strip `width` wide along the line through pts, level at y (each
    // point's own y added), its texture by the metre along it.
    public void Strip(IList<Vector3> pts, float width, float uvM)
    {
        float along = 0f;
        for (int k = 0; k + 1 < pts.Count; k++)
        {
            Vector3 p0 = pts[k], p1 = pts[k + 1];
            Vector3 d = p1 - p0;
            d.y = 0f;
            float len = d.magnitude;
            if (len < 0.01f) continue;
            Vector3 side = new Vector3(d.z, 0f, -d.x) / len * (width / 2f);
            int i = v.Count;
            float u0 = uvM > 0f ? along / uvM : 0f, u1 = uvM > 0f ? (along + len) / uvM : 1f;
            Vertex(p0 - side, Vector3.up, new Vector2(0f, u0));
            Vertex(p1 - side, Vector3.up, new Vector2(0f, u1));
            Vertex(p1 + side, Vector3.up, new Vector2(1f, u1));
            Vertex(p0 + side, Vector3.up, new Vector2(1f, u0));
            t.Add(i); t.Add(i + 1); t.Add(i + 2);
            t.Add(i); t.Add(i + 2); t.Add(i + 3);
            along += len;
        }
    }

    public void Box(Vector3 c, Vector3 size) => Box(c, size, Quaternion.identity);

    // A box turned by rot about its centre c.
    public void Box(Vector3 c, Vector3 size, Quaternion rot, bool floor = true, bool top = true)
    {
        Vector3 h = size * 0.5f;
        if (top) Face(c, rot, Vector3.up, Vector3.right, Vector3.forward, h);
        if (floor) Face(c, rot, Vector3.down, Vector3.forward, Vector3.right, h);
        Face(c, rot, Vector3.right, Vector3.forward, Vector3.up, h);
        Face(c, rot, Vector3.left, Vector3.up, Vector3.forward, h);
        Face(c, rot, Vector3.forward, Vector3.up, Vector3.right, h);
        Face(c, rot, Vector3.back, Vector3.right, Vector3.up, h);
    }

    // A building's box standing on `foot` (its base's centre), turned by yaw
    // degrees, without its floor (nor its top, under a roof).
    public void Block(Vector3 foot, float w, float d, float h, float yaw, bool top = true)
    {
        Box(foot + Vector3.up * (h / 2f), new Vector3(w, h, d), Quaternion.Euler(0f, yaw, 0f), false, top);
    }

    // A box's face: normal nrm, spanned by u and w (Cross(u, w) = -nrm, so
    // each triangle's Cross(b - a, c - a) points out: Unity's front face).
    void Face(Vector3 c, Quaternion rot, Vector3 nrm, Vector3 u, Vector3 w, Vector3 h)
    {
        Vector3 centre = c + rot * Vector3.Scale(nrm, h);
        Vector3 du = rot * Vector3.Scale(u, h);
        Vector3 dw = rot * Vector3.Scale(w, h);
        Vector3 nr = rot * nrm;
        Vector3 nn = place.MultiplyVector(nr).normalized;
        var corners = new[] { centre - du - dw, centre - du + dw, centre + du + dw, centre + du - dw };
        var tex = new Vector2[4];
        if (tile.x > 0f)
        {
            if (Mathf.Abs(nr.y) > 0.5f)
            {
                for (int k = 0; k < 4; k++) tex[k] = new Vector2(corners[k].x / tile.x, corners[k].z / tile.x);
            }
            else
            {
                Vector3 across = Vector3.Cross(Vector3.up, nr).normalized;
                float min = float.MaxValue;
                for (int k = 0; k < 4; k++) min = Mathf.Min(min, Vector3.Dot(corners[k] - c, across));
                float bottom = c.y - Mathf.Abs((rot * Vector3.Scale(Vector3.up, h)).y);
                for (int k = 0; k < 4; k++)
                    tex[k] = new Vector2((Vector3.Dot(corners[k] - c, across) - min) / tile.x, (corners[k].y - bottom) / tile.y);
            }
        }
        int i = v.Count;
        for (int k = 0; k < 4; k++) Vertex(place.MultiplyPoint3x4(corners[k]), nn, tex[k]);
        t.Add(i); t.Add(i + 1); t.Add(i + 2);
        t.Add(i); t.Add(i + 2); t.Add(i + 3);
    }

    // A pitched roof over a w by d plan, its ridge along w, its eaves at y0
    // (from foot), rise m high; turned by yaw degrees round foot.
    public void Roof(Vector3 foot, float w, float d, float y0, float rise, float yaw)
    {
        var r = Quaternion.Euler(0f, yaw, 0f);
        Vector3 P(float x, float y, float z) => foot + r * new Vector3(x, y, z);
        float hw = w / 2f, hd = d / 2f, top = y0 + rise;
        Vector3 a = P(-hw, y0, -hd), b = P(hw, y0, -hd), c = P(hw, y0, hd), e = P(-hw, y0, hd);
        Vector3 r0 = P(-hw, top, 0f), r1 = P(hw, top, 0f);
        QuadTri(a, r0, r1, b);
        QuadTri(c, r1, r0, e);
        Tri(b, r1, c);
        Tri(e, r0, a);
    }

    // Two triangles a, b, c and a, c, d (each pointing out as Tri's do).
    public void QuadTri(Vector3 a, Vector3 b, Vector3 c, Vector3 d)
    {
        Tri(a, b, c);
        Tri(a, c, d);
    }

    // A prism of sides faces round an axis along rot's forward, len long,
    // centred on c, its ends capped; lit flat; r1 the far end's radius (a
    // cone's when 0; r's when negative).
    public void Cylinder(Vector3 c, float r, float len, Quaternion rot, int sides, float r1 = -1f, bool caps = true)
    {
        if (r1 < 0f) r1 = r;
        float hl = len * 0.5f;
        Vector3 P(float a, float rad, float z) => c + rot * new Vector3(Mathf.Cos(a) * rad, Mathf.Sin(a) * rad, z);
        Vector3 front = c + rot * new Vector3(0f, 0f, hl);
        Vector3 back = c + rot * new Vector3(0f, 0f, -hl);
        for (int k = 0; k < sides; k++)
        {
            float a0 = k * Mathf.PI * 2f / sides, a1 = (k + 1) * Mathf.PI * 2f / sides;
            Vector3 p00 = P(a0, r, -hl), p01 = P(a0, r1, hl), p10 = P(a1, r, -hl), p11 = P(a1, r1, hl);
            Tri(p00, p11, p01);
            Tri(p00, p10, p11);
            if (!caps) continue;
            if (r1 > 0f) Tri(front, p01, p11);
            Tri(back, p10, p00);
        }
    }

    // A smooth body of revolution along rot's forward through the rings
    // (x: z along, y: radius, z: its centre raised, m), lit smooth: a
    // fuselage, an engine's nacelle; paint gives a vertex its colour from
    // where it is (before place: a livery's belly and cheatline).
    public void Lathe(Vector3 c, Quaternion rot, IList<Vector3> rings, int sides, Func<Vector3, Color> paint = null)
    {
        int start = v.Count;
        for (int k = 0; k < rings.Count; k++)
        {
            float z = rings[k].x, rad = rings[k].y, dy = rings[k].z;
            // The surface's slope here, for a smooth normal along it.
            Vector3 prev = rings[Mathf.Max(0, k - 1)], next = rings[Mathf.Min(rings.Count - 1, k + 1)];
            float slope = (next.x - prev.x) > 1e-4f ? -(next.y - prev.y) / (next.x - prev.x) : 0f;
            for (int s = 0; s <= sides; s++)
            {
                float a = s * Mathf.PI * 2f / sides;
                var radial = new Vector3(Mathf.Cos(a), Mathf.Sin(a), 0f);
                Vector3 local = radial * rad + Vector3.forward * z + Vector3.up * dy;
                Vector3 p = c + rot * local;
                Vector3 nrm = (rot * (radial + Vector3.forward * slope)).normalized;
                Color keep = color;
                if (paint != null) color = paint(local);
                Vertex(place.MultiplyPoint3x4(p), place.MultiplyVector(nrm).normalized, Vector2.zero);
                color = keep;
            }
        }
        int row = sides + 1;
        for (int k = 0; k + 1 < rings.Count; k++)
            for (int s = 0; s < sides; s++)
            {
                int i0 = start + k * row + s, i1 = i0 + 1, j0 = i0 + row, j1 = j0 + 1;
                t.Add(i0); t.Add(j1); t.Add(j0);
                t.Add(i0); t.Add(i1); t.Add(j1);
            }
    }

    // A thin slab (a wing, a fin, a tailplane) between four corners round
    // its middle surface, in order round it either way, thick m through it
    // along n (its top's side).
    public void Slab(Vector3 a, Vector3 b, Vector3 c, Vector3 d, Vector3 n, float thick)
    {
        // Anticlockwise seen from n's side, as Patch's corners are.
        if (Vector3.Dot(Vector3.Cross(c - a, b - a), n) < 0f) (b, d) = (d, b);
        Vector3 h = n.normalized * (thick / 2f);
        Vector3 a1 = a + h, b1 = b + h, c1 = c + h, d1 = d + h;
        Vector3 a0 = a - h, b0 = b - h, c0 = c - h, d0 = d - h;
        // Seen from n's side, a b c d anticlockwise: Tri(a, c, b) faces n.
        Tri(a1, c1, b1); Tri(a1, d1, c1);
        Tri(a0, b0, c0); Tri(a0, c0, d0);
        void Side(Vector3 p0, Vector3 p1, Vector3 q1, Vector3 q0) { Tri(p0, q1, p1); Tri(p0, q0, q1); }
        Side(a0, b0, b1, a1);
        Side(b0, c0, c1, b1);
        Side(c0, d0, d1, c1);
        Side(d0, a0, a1, d1);
    }

    // One triangle, placed, lit flat; Cross(b - a, c - a) points out.
    public void Tri(Vector3 a, Vector3 b, Vector3 c)
    {
        a = place.MultiplyPoint3x4(a);
        b = place.MultiplyPoint3x4(b);
        c = place.MultiplyPoint3x4(c);
        var nrm = Vector3.Cross(b - a, c - a).normalized;
        int i = v.Count;
        Vertex(a, nrm, Vector2.zero);
        Vertex(b, nrm, Vector2.zero);
        Vertex(c, nrm, Vector2.zero);
        t.Add(i); t.Add(i + 1); t.Add(i + 2);
    }

    // For Lamp.shader: a mesh of boxes, each corner's normal its place from
    // its box's foot (its centre, or the ground under it within a metre).
    public static void Lamps(Mesh boxes)
    {
        const int Corners = 24; // Box's six faces
        var at = boxes.vertices;
        var from = new Vector3[at.Length];
        for (int i = 0; i + Corners <= at.Length; i += Corners)
        {
            Vector3 min = at[i], max = at[i];
            for (int k = 1; k < Corners; k++)
            {
                min = Vector3.Min(min, at[i + k]);
                max = Vector3.Max(max, at[i + k]);
            }
            var foot = (min + max) / 2f;
            if (foot.y < 1f) foot.y = 0f;
            for (int k = 0; k < Corners; k++) from[i + k] = at[i + k] - foot;
        }
        boxes.normals = from;
    }

    public Mesh Build()
    {
        var m = new Mesh();
        if (v.Count > 65000) m.indexFormat = IndexFormat.UInt32;
        m.SetVertices(v);
        m.SetNormals(n);
        m.SetUVs(0, uv);
        m.SetColors(col);
        m.SetTriangles(t, 0);
        m.RecalculateBounds();
        return m;
    }
}
