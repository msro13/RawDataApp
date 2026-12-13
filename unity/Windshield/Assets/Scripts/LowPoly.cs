// Made-up low-poly trees and rocks, flat shaded, for the nature scene when
// the build has not got the low-poly pack: a conifer (three cones on a
// trunk), a broadleaf (a lumpy crown on a trunk) and a rock. Each 1 m high,
// its foot at the origin; trees have two submeshes, the trunk then the crown.
// (The clouds, faceted here until round D, are Clouds.cs's since.)
using System.Collections.Generic;
using UnityEngine;

public static class LowPoly
{
    public static Mesh Conifer()
    {
        var trunk = new Flat();
        var crown = new Flat();
        Prism(trunk, 0f, 0.25f, 0.035f, 5);
        Cone(crown, 0.15f, 0.55f, 0.24f, 7, 0f);
        Cone(crown, 0.38f, 0.78f, 0.19f, 7, 0.4f);
        Cone(crown, 0.6f, 1f, 0.13f, 7, 0.8f);
        return Flat.Build("Conifer", trunk, crown);
    }

    public static Mesh Broadleaf()
    {
        var trunk = new Flat();
        var crown = new Flat();
        Prism(trunk, 0f, 0.45f, 0.04f, 5);
        Blob(crown, new Vector3(0f, 0.68f, 0f), new Vector3(0.36f, 0.32f, 0.36f), 11);
        return Flat.Build("Broadleaf", trunk, crown);
    }

    public static Mesh Rock()
    {
        var rock = new Flat();
        Blob(rock, new Vector3(0f, 0.4f, 0f), new Vector3(0.75f, 0.6f, 0.65f), 23);
        return Flat.Build("Rock", rock);
    }

    static void Prism(Flat f, float y0, float y1, float r, int sides)
    {
        for (int i = 0; i < sides; i++)
        {
            float a0 = i * Mathf.PI * 2f / sides, a1 = (i + 1) * Mathf.PI * 2f / sides;
            var p0 = new Vector3(Mathf.Sin(a0) * r, y0, Mathf.Cos(a0) * r);
            var p1 = new Vector3(Mathf.Sin(a1) * r, y0, Mathf.Cos(a1) * r);
            var q0 = new Vector3(p0.x, y1, p0.z);
            var q1 = new Vector3(p1.x, y1, p1.z);
            f.Tri(p0, q1, q0);
            f.Tri(p0, p1, q1);
        }
    }

    static void Cone(Flat f, float y0, float y1, float r, int sides, float twist)
    {
        var tip = new Vector3(0f, y1, 0f);
        var bottom = new Vector3(0f, y0, 0f);
        for (int i = 0; i < sides; i++)
        {
            float a0 = twist + i * Mathf.PI * 2f / sides, a1 = twist + (i + 1) * Mathf.PI * 2f / sides;
            var p0 = new Vector3(Mathf.Sin(a0) * r, y0, Mathf.Cos(a0) * r);
            var p1 = new Vector3(Mathf.Sin(a1) * r, y0, Mathf.Cos(a1) * r);
            f.Tri(p0, p1, tip);
            f.Tri(p0, bottom, p1);
        }
    }

    // An octahedron split once and its corners pushed about: a lumpy ball;
    // none of it below floor (a cloud's flat base).
    static void Blob(Flat f, Vector3 c, Vector3 size, int seed, float floor = float.NegativeInfinity)
    {
        var rnd = new System.Random(seed);
        Vector3[] o = { Vector3.up, Vector3.down, Vector3.left, Vector3.right, Vector3.forward, Vector3.back };
        int[] faces = { 0, 4, 3, 0, 3, 5, 0, 5, 2, 0, 2, 4, 1, 3, 4, 1, 5, 3, 1, 2, 5, 1, 4, 2 };
        var jitter = new Dictionary<Vector3, Vector3>();
        Vector3 Corner(Vector3 d)
        {
            d = d.normalized;
            var key = new Vector3(Mathf.Round(d.x * 1000f), Mathf.Round(d.y * 1000f), Mathf.Round(d.z * 1000f));
            if (!jitter.TryGetValue(key, out var p))
            {
                float k = 0.82f + 0.3f * (float)rnd.NextDouble();
                p = c + Vector3.Scale(d * k, size);
                p.y = Mathf.Max(p.y, floor);
                jitter[key] = p;
            }
            return p;
        }
        for (int i = 0; i < faces.Length; i += 3)
        {
            Vector3 a = o[faces[i]], b = o[faces[i + 1]], d = o[faces[i + 2]];
            Vector3 ab = (a + b) * 0.5f, bd = (b + d) * 0.5f, da = (d + a) * 0.5f;
            f.Tri(Corner(a), Corner(ab), Corner(da));
            f.Tri(Corner(ab), Corner(b), Corner(bd));
            f.Tri(Corner(da), Corner(bd), Corner(d));
            f.Tri(Corner(ab), Corner(bd), Corner(da));
        }
    }

    // Triangles each with their own corners, so each is lit flat.
    class Flat
    {
        public readonly List<Vector3> v = new List<Vector3>();
        public readonly List<Vector3> n = new List<Vector3>();

        // Clockwise seen from outside (Unity's front face).
        public void Tri(Vector3 a, Vector3 b, Vector3 c)
        {
            var nrm = Vector3.Cross(b - a, c - a).normalized;
            v.Add(a); v.Add(b); v.Add(c);
            n.Add(nrm); n.Add(nrm); n.Add(nrm);
        }

        public static Mesh Build(string name, params Flat[] parts)
        {
            var m = new Mesh { name = name };
            var verts = new List<Vector3>();
            var norms = new List<Vector3>();
            foreach (var p in parts) { verts.AddRange(p.v); norms.AddRange(p.n); }
            if (verts.Count > 65000) m.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
            m.SetVertices(verts);
            m.SetNormals(norms);
            m.subMeshCount = parts.Length;
            int start = 0;
            for (int s = 0; s < parts.Length; s++)
            {
                var idx = new int[parts[s].v.Count];
                for (int i = 0; i < idx.Length; i++) idx[i] = start + i;
                m.SetTriangles(idx, s);
                start += idx.Length;
            }
            m.RecalculateBounds();
            return m;
        }
    }
}
