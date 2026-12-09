// Made-up low-poly trees and rocks, flat shaded, for the nature scene when
// the build has not got the low-poly pack: a conifer (three cones on a
// trunk), a broadleaf (a lumpy crown on a trunk) and a rock. Each 1 m high,
// its foot at the origin; trees have two submeshes, the trunk then the crown.
// And the nature scene's thunderstorm over the airport, in metres (Storm),
// and the fair-weather cumulus round it (Cumulus).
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

    // A cumulonimbus (round B, 9 Dec 2026, the user: "a black cloud above
    // the airport"), round its foot: its base flat and dark 650 m up, about
    // 5 km round each way, so the final passes under it (the glide slope is
    // at 600 ft where the base begins); its tower to about 9 km, narrowing;
    // its anvil spreading east at the top. Two submeshes: the dark base and
    // the tower's foot, then the tower above 4 km and the anvil, greyer.
    public const float StormBaseM = 650f;

    public static Mesh Storm()
    {
        var rnd = new System.Random(7);
        float R(float a, float b) => a + (b - a) * (float)rnd.NextDouble();
        var dark = new Flat();
        var high = new Flat();
        int seed = 100;
        // The base, flat underneath but for a few ragged puffs.
        for (int i = 0; i < 60; i++)
        {
            float ang = R(0f, Mathf.PI * 2f), rr = 3800f * Mathf.Sqrt(R(0f, 1f));
            var c = new Vector3(Mathf.Sin(ang) * rr, StormBaseM + R(250f, 500f), Mathf.Cos(ang) * rr);
            var size = new Vector3(R(700f, 1200f), R(300f, 520f), R(700f, 1200f));
            Blob(dark, c, size, seed++, StormBaseM + (i % 6 == 0 ? -R(40f, 90f) : 0f));
        }
        // The tower.
        for (int i = 0; i < 70; i++)
        {
            float h = R(900f, 8600f), t = (h - 900f) / 7700f;
            float ang = R(0f, Mathf.PI * 2f), rr = Mathf.Lerp(3000f, 2000f, t) * Mathf.Sqrt(R(0.15f, 1f));
            var c = new Vector3(Mathf.Sin(ang) * rr, h, Mathf.Cos(ang) * rr);
            float s = Mathf.Lerp(1500f, 1100f, t) * R(0.8f, 1.2f);
            Blob(h < 4000f ? dark : high, c, new Vector3(s, s * R(0.75f, 1f), s), seed++, StormBaseM);
        }
        // The anvil, flat, drawn out downwind.
        for (int i = 0; i < 50; i++)
        {
            float ang = R(0f, Mathf.PI * 2f), rr = Mathf.Sqrt(R(0f, 1f));
            var c = new Vector3(Mathf.Sin(ang) * rr * 9000f + 3000f, R(9000f, 10400f), Mathf.Cos(ang) * rr * 6000f);
            Blob(high, c, new Vector3(R(1800f, 2800f), R(350f, 600f), R(1500f, 2400f)), seed++, float.NegativeInfinity);
        }
        return Flat.Build("Storm", dark, high);
    }

    // Fair-weather cumulus round the storm (round C, 9 Dec 2026: a sky with
    // depth): 40 clouds 8 to 24 km from the runway's middle, their flat
    // bases 1,300 to 1,800 m up, each four to eight puffs; in metres from
    // the threshold, so its object stands at the origin.
    public static Mesh Cumulus()
    {
        var rnd = new System.Random(19);
        float R(float a, float b) => a + (b - a) * (float)rnd.NextDouble();
        var white = new Flat();
        int seed = 500;
        for (int i = 0; i < 40; i++)
        {
            float ang = R(0f, Mathf.PI * 2f), rr = R(8000f, 24000f);
            float baseM = R(1300f, 1800f);
            float size = R(500f, 1100f);
            var c0 = new Vector3(Mathf.Sin(ang) * rr, baseM, 1500f + Mathf.Cos(ang) * rr);
            int puffs = 4 + rnd.Next(5);
            for (int p = 0; p < puffs; p++)
            {
                var off = new Vector3(R(-1.2f, 1.2f) * size, R(0.2f, 0.9f) * size, R(-0.8f, 0.8f) * size);
                float s = size * R(0.5f, 0.85f);
                Blob(white, c0 + off, new Vector3(s, s * R(0.6f, 0.85f), s), seed++, baseM);
            }
        }
        return Flat.Build("Cumulus", white);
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
