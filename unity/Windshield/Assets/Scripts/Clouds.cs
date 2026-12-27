// The sky's clouds since round D (13 Dec 2026, the user: "better clouds"):
// soft puffs (Windshield/Cloud), each a disc turned to the eye and shaded as
// a ball of vapour, heaped into clouds with flat bases: fair-weather cumulus
// 8 to 24 km out, their bases clear of the mountains, and since 27 Dec 2026
// banks of low cloud about the mountains' shoulders, as in the user's render
// (scripts/scenery/land). The thunderstorm that stood over the airport from 9
// Dec 2026 went the same day (the user: "Take the storm away"). All in one
// mesh, its puffs drawn from the farthest in, sorted again as the eye moves.
// In metres from the threshold.
using System;
using System.Collections.Generic;
using UnityEngine;

public class Clouds : MonoBehaviour
{
    public Material material;

    struct Puff
    {
        public Vector3 centre;
        public float radius;
        public Vector3 side; // which way it lies from its cloud's middle
        public float baseY, depth, fade;
        public Color tint; // and opacity
    }

    readonly List<Puff> puffs = new List<Puff>();
    Mesh mesh;
    float[] keys;
    int[] order;
    int[] triangles;
    Vector3 sortedFrom = new Vector3(float.NaN, 0f, 0f);

    void Start() => Prepare();

    // Also run in the editor by WindshieldPreview.
    public void Prepare()
    {
        if (mesh != null) return;
        Cumulus();
        Banks();
        Build();
    }

    void LateUpdate() => Sort(Camera.main);

    // From the farthest puff in, when the eye has moved.
    public void Sort(Camera cam)
    {
        if (cam == null || mesh == null) return;
        Vector3 eye = cam.transform.position;
        if ((eye - sortedFrom).sqrMagnitude < 15f * 15f) return;
        sortedFrom = eye;
        SortFrom(eye);
    }

    // ---- The clouds ----

    // Fair-weather cumulus: flat bases, heaped tops.
    void Cumulus()
    {
        var rnd = new System.Random(19);
        float R(float a, float b) => a + (b - a) * (float)rnd.NextDouble();
        for (int i = 0; i < 46; i++)
        {
            float ang = R(0f, Mathf.PI * 2f), rr = R(8000f, 24000f);
            var at = new Vector3(Mathf.Sin(ang) * rr, 0f, 1500f + Mathf.Cos(ang) * rr);
            // Clear of the mountains under it.
            float ground = Mathf.Max(Relief.Height(at.x, at.z), Relief.Height(at.x + 900f, at.z), Relief.Height(at.x - 900f, at.z));
            float baseY = Mathf.Max(R(1350f, 1750f), ground + 450f);
            float size = R(500f, 1100f); // the cloud's half width
            float depth = size * R(0.9f, 1.6f);
            var middle = at + Vector3.up * (baseY + depth * 0.45f);
            int count = 9 + rnd.Next(9);
            for (int p = 0; p < count; p++)
            {
                // Heaped: wide at the base, rounder and narrower up.
                float up = Mathf.Pow(R(0f, 1f), 1.4f);
                float spread = size * Mathf.Lerp(1f, 0.45f, up);
                var c = at + new Vector3(R(-1f, 1f) * spread, baseY + depth * (0.18f + up * 0.7f), R(-0.7f, 0.7f) * spread);
                Add(c, size * R(0.45f, 0.7f) * Mathf.Lerp(1f, 0.8f, up), middle, baseY, depth, Mathf.Max(30f, depth * 0.06f), Color.white, R(0.8f, 1f));
            }
        }
    }

    // Low cloud lying against the mountains, in long thin banks, where the
    // land stands well over it.
    void Banks()
    {
        var rnd = new System.Random(41);
        float R(float a, float b) => a + (b - a) * (float)rnd.NextDouble();
        int made = 0;
        for (int tries = 0; tries < 4000 && made < 26; tries++)
        {
            float x = R(-17000f, 17000f), z = R(-20000f, 20500f);
            float ground = Relief.Height(x, z);
            if (ground < 850f || ground > 1500f) continue;
            made++;
            float turn = R(0f, Mathf.PI), length = R(900f, 2200f), baseY = ground - R(50f, 250f);
            var along = new Vector3(Mathf.Sin(turn), 0f, Mathf.Cos(turn));
            var middle = new Vector3(x, baseY + 200f, z);
            for (int p = 0; p < 7; p++)
                Add(middle + along * (length * R(-1f, 1f)) + Vector3.up * R(-60f, 120f), R(320f, 620f), middle, baseY - 200f, 500f, 400f, Color.white, R(0.3f, 0.6f));
        }
    }

    void Add(Vector3 c, float radius, Vector3 middle, float baseY, float depth, float fade, Color tint, float opacity)
    {
        var side = c - middle;
        side = side.sqrMagnitude > 1f ? side.normalized : Vector3.up;
        tint.a = opacity;
        puffs.Add(new Puff { centre = c, radius = radius, side = side, baseY = baseY, depth = depth, fade = fade, tint = tint });
    }

    void Build()
    {
        int n = puffs.Count;
        var v = new Vector3[n * 4];
        var nrm = new Vector3[n * 4];
        var corner = new Vector2[n * 4];
        var data = new Vector4[n * 4];
        var col = new Color[n * 4];
        Vector2[] corners = { new Vector2(-1f, -1f), new Vector2(-1f, 1f), new Vector2(1f, 1f), new Vector2(1f, -1f) };
        var bounds = new Bounds(puffs[0].centre, Vector3.zero);
        for (int i = 0; i < n; i++)
        {
            var p = puffs[i];
            for (int k = 0; k < 4; k++)
            {
                int j = i * 4 + k;
                v[j] = p.centre;
                nrm[j] = p.side;
                corner[j] = corners[k];
                data[j] = new Vector4(p.radius, p.baseY, p.depth, p.fade);
                col[j] = p.tint;
            }
            bounds.Encapsulate(new Bounds(p.centre, Vector3.one * p.radius * 2f));
        }
        mesh = new Mesh { name = "Clouds" };
        mesh.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
        mesh.vertices = v;
        mesh.normals = nrm;
        mesh.SetUVs(0, corner);
        mesh.SetUVs(1, data);
        mesh.colors = col;
        keys = new float[n];
        order = new int[n];
        triangles = new int[n * 6];
        for (int i = 0; i < n; i++) order[i] = i;
        mesh.SetTriangles(triangles, 0, false);
        mesh.bounds = bounds;
        mesh.MarkDynamic();
        gameObject.AddComponent<MeshFilter>().sharedMesh = mesh;
        var r = gameObject.AddComponent<MeshRenderer>();
        r.sharedMaterial = material;
        r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        r.receiveShadows = false;
        sortedFrom = new Vector3(float.NaN, 0f, 0f);
        // Sorted for the first frame from the approach.
        SortFrom(new Vector3(0f, 500f, -9000f));
    }

    void SortFrom(Vector3 eye)
    {
        for (int i = 0; i < puffs.Count; i++)
        {
            order[i] = i;
            keys[i] = -(puffs[i].centre - eye).sqrMagnitude;
        }
        Array.Sort(keys, order);
        for (int k = 0; k < order.Length; k++)
        {
            int v = order[k] * 4, t = k * 6;
            triangles[t] = v; triangles[t + 1] = v + 1; triangles[t + 2] = v + 2;
            triangles[t + 3] = v; triangles[t + 4] = v + 2; triangles[t + 5] = v + 3;
        }
        mesh.SetTriangles(triangles, 0, false);
    }
}
