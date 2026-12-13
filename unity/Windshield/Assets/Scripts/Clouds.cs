// The sky's clouds since round D (13 Dec 2026, the user: "better clouds"):
// soft puffs (Windshield/Cloud), each a disc turned to the eye and shaded as
// a ball of vapour, heaped into clouds with flat bases. The thunderstorm over
// the airport of round B (the user's "black cloud above the airport": its
// dark base 650 m up, about 5 km round, so the final passes under it; its
// tower to about 9 km; its anvil drawn out to the east) and fair-weather
// cumulus round it, 8 to 24 km out, their bases clear of the mountains. All
// in one mesh, its puffs drawn from the farthest in, sorted again as the eye
// moves. In metres from the threshold.
using System;
using System.Collections.Generic;
using UnityEngine;

public class Clouds : MonoBehaviour
{
    public Material material;

    public const float StormBaseM = 650f;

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
        Storm();
        Cumulus();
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

    // The storm round its foot over the runway's middle.
    void Storm()
    {
        var rnd = new System.Random(7);
        float R(float a, float b) => a + (b - a) * (float)rnd.NextDouble();
        var foot = new Vector3(0f, 0f, 1500f);
        const float top = 9800f;
        var dark = new Color(0.36f, 0.38f, 0.44f, 1f);
        var grey = new Color(0.62f, 0.64f, 0.7f, 1f);
        var high = new Color(0.9f, 0.91f, 0.94f, 1f);
        // The base: wide, low puffs, flat underneath, ragged at the rim.
        for (int i = 0; i < 90; i++)
        {
            float ang = R(0f, Mathf.PI * 2f), rr = 4200f * Mathf.Sqrt(R(0f, 1f));
            var c = foot + new Vector3(Mathf.Sin(ang) * rr, StormBaseM + R(150f, 650f), Mathf.Cos(ang) * rr);
            Add(c, R(800f, 1300f), foot + Vector3.up * 3000f, StormBaseM - (rr > 3400f ? R(0f, 120f) : 0f), top, 60f, Color.Lerp(dark, grey, R(0f, 0.3f)), R(0.75f, 0.95f));
        }
        // The tower, narrowing up, its sides lumpy.
        for (int i = 0; i < 110; i++)
        {
            float h = R(1100f, 8600f), t = (h - 1100f) / 7500f;
            float ang = R(0f, Mathf.PI * 2f), rr = Mathf.Lerp(3200f, 1900f, t) * Mathf.Sqrt(R(0.2f, 1f));
            var c = foot + new Vector3(Mathf.Sin(ang) * rr, h, Mathf.Cos(ang) * rr);
            var tint = Color.Lerp(Color.Lerp(dark, grey, 0.5f), high, Mathf.Clamp01((h - 2500f) / 4500f));
            Add(c, Mathf.Lerp(1500f, 1100f, t) * R(0.8f, 1.2f), foot + Vector3.up * h, StormBaseM, top, 60f, tint, R(0.8f, 1f));
        }
        // The anvil: flat, spread downwind (east) at the tropopause.
        for (int i = 0; i < 70; i++)
        {
            float ang = R(0f, Mathf.PI * 2f), rr = Mathf.Sqrt(R(0f, 1f));
            var c = foot + new Vector3(Mathf.Sin(ang) * rr * 9000f + 3000f, R(8900f, 10200f), Mathf.Cos(ang) * rr * 6000f);
            Add(c, R(1400f, 2300f), foot + new Vector3(3000f, 9500f, 0f), 8600f, 1800f, 250f, high, R(0.55f, 0.85f));
        }
    }

    // Fair-weather cumulus round the storm: flat bases, heaped tops.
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
