// The nature scene's woods, bushes and rocks: the low-poly pack's models
// (Low-Poly Simple Nature Pack, JustCreate) where the build found them, else
// made-up low-poly ones (LowPoly.cs), set over the terrain round the airport
// with GPU instancing, in cells of 2 km so the camera's view leaves out the
// cells behind it. Round A had about as many triangles as the Three.js view
// draws (262,000 a frame, measured 30 Nov 2026); round B a third of them
// (9 Dec 2026, the user: fewer trees), and no trees above the tree line or
// on the mountains' steep sides.
using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

public class Scatter : MonoBehaviour
{
    public ScatterSet set;
    public Terrain terrain;

    // For the stats line: what the last frame drew, and where the models came from.
    public static int VisibleInstances;
    public static int VisibleTriangles;
    public static string Source = "none";

    const float CellM = 2000f;
    const float RadiusM = 14000f;
    const float DrawM = 16000f; // the fog has hidden them before this
    const int Chunk = 1023;
    const float TreeLineM = 450f;
    const float SteepDeg = 30f;

    class Batch
    {
        public int kind;
        public Matrix4x4[] matrices;
        public int count;
    }

    class Cell
    {
        public Bounds bounds;
        public readonly List<Batch> batches = new List<Batch>();
        public int triangles;
        public int instances;
    }

    readonly List<Cell> cells = new List<Cell>();
    readonly Plane[] planes = new Plane[6];
    RenderParams[][] parameters;
    int[] kindTriangles;

    void OnEnable()
    {
        VisibleInstances = 0;
        VisibleTriangles = 0;
    }

    void OnDisable()
    {
        VisibleInstances = 0;
        VisibleTriangles = 0;
        Source = "none";
    }

    void Start()
    {
        if (set == null || set.kinds == null || set.kinds.Length == 0) return;
        Source = set.source;
        kindTriangles = new int[set.kinds.Length];
        parameters = new RenderParams[set.kinds.Length][];
        for (int k = 0; k < set.kinds.Length; k++)
        {
            var kind = set.kinds[k];
            int tris = 0;
            for (int s = 0; s < kind.mesh.subMeshCount; s++) tris += (int)(kind.mesh.GetIndexCount(s) / 3);
            kindTriangles[k] = Math.Max(1, tris);
            parameters[k] = new RenderParams[kind.mesh.subMeshCount];
            for (int s = 0; s < kind.mesh.subMeshCount; s++)
            {
                var mat = kind.materials[Mathf.Min(s, kind.materials.Length - 1)];
                parameters[k][s] = new RenderParams(mat)
                {
                    // Round C: the woods cast the sun's shadows near the eye.
                    shadowCastingMode = ShadowCastingMode.On,
                    receiveShadows = true,
                    layer = gameObject.layer,
                };
            }
        }
        Place();
    }

    // Each kind's share of the triangles, its count from its own mesh.
    void Place()
    {
        var rnd = new System.Random(36);
        var byCell = new Dictionary<Vector2Int, Cell>();
        float weights = 0f;
        foreach (var k in set.kinds) weights += k.weight;
        for (int k = 0; k < set.kinds.Length; k++)
        {
            var kind = set.kinds[k];
            int count = Mathf.RoundToInt(set.targetTriangles * (kind.weight / weights) / kindTriangles[k]);
            float meshHeight = Mathf.Max(0.01f, kind.mesh.bounds.size.y);
            int placed = 0, tries = 0;
            while (placed < count && tries < count * 40)
            {
                tries++;
                // Denser near the airport, as the view on final sees it.
                double ang = rnd.NextDouble() * Math.PI * 2;
                double rr = RadiusM * Math.Sqrt(rnd.NextDouble()) * (0.35 + 0.65 * rnd.NextDouble());
                float x = (float)(Math.Sin(ang) * rr);
                float z = 1500f + (float)(Math.Cos(ang) * rr);
                if (Kept(x, z)) continue;
                // Woods in patches, the rocks and bushes anywhere.
                if (kind.isTree && Mathf.PerlinNoise(x / 1400f + 17.3f, z / 1400f + 4.1f) < 0.48f) continue;
                float y = terrain != null ? terrain.SampleHeight(new Vector3(x, 0f, z)) + terrain.transform.position.y : 0f;
                if (kind.isTree && TooHigh(x, y, z)) continue;
                float h = Mathf.Lerp(kind.minHeight, kind.maxHeight, (float)rnd.NextDouble());
                float s = h / meshHeight;
                float yaw = (float)(rnd.NextDouble() * 360.0);
                // The model's foot on the ground.
                var pos = new Vector3(x, y - kind.mesh.bounds.min.y * s - 0.2f, z);
                var m = Matrix4x4.TRS(pos, Quaternion.Euler(0f, yaw, 0f), new Vector3(s, s, s));
                Add(byCell, k, m, pos, h);
                placed++;
            }
        }
        cells.AddRange(byCell.Values);
    }

    // Above the tree line, or too steep for woods.
    bool TooHigh(float x, float y, float z)
    {
        if (terrain == null) return false;
        var td = terrain.terrainData;
        var o = terrain.transform.position;
        float u = (x - o.x) / td.size.x, v = (z - o.z) / td.size.z;
        if (u < 0f || u > 1f || v < 0f || v > 1f) return false;
        return y - o.y > TreeLineM || td.GetSteepness(u, v) > SteepDeg;
    }

    // The runway's strip, the airport (Airport.cs: west to its fuel farm,
    // east to its hangars) and the approach under the final kept clear.
    static bool Kept(float x, float z)
    {
        if (x > -820f && x < 440f && z > -400f && z < 3400f) return true;
        if (z < 0f && z > -12000f && Mathf.Abs(x) < 160f - z * 0.06f) return true;
        return false;
    }

    void Add(Dictionary<Vector2Int, Cell> byCell, int kind, Matrix4x4 m, Vector3 pos, float h)
    {
        var key = new Vector2Int(Mathf.FloorToInt(pos.x / CellM), Mathf.FloorToInt(pos.z / CellM));
        if (!byCell.TryGetValue(key, out var cell))
        {
            cell = new Cell { bounds = new Bounds(pos, Vector3.one) };
            byCell[key] = cell;
        }
        cell.bounds.Encapsulate(new Bounds(pos + Vector3.up * h * 0.5f, new Vector3(h, h, h)));
        Batch batch = null;
        foreach (var b in cell.batches)
            if (b.kind == kind && b.count < Chunk) { batch = b; break; }
        if (batch == null)
        {
            batch = new Batch { kind = kind, matrices = new Matrix4x4[Chunk] };
            cell.batches.Add(batch);
        }
        batch.matrices[batch.count++] = m;
        cell.triangles += kindTriangles[kind];
        cell.instances++;
    }

    void Update()
    {
        var cam = Camera.main;
        if (cam == null || parameters == null) return;
        GeometryUtility.CalculateFrustumPlanes(cam, planes);
        Vector3 eye = cam.transform.position;
        int tris = 0, instances = 0;
        foreach (var cell in cells)
        {
            if ((cell.bounds.ClosestPoint(eye) - eye).sqrMagnitude > DrawM * DrawM) continue;
            if (!GeometryUtility.TestPlanesAABB(planes, cell.bounds)) continue;
            foreach (var b in cell.batches)
            {
                var ps = parameters[b.kind];
                var mesh = set.kinds[b.kind].mesh;
                for (int s = 0; s < ps.Length; s++)
                {
                    var p = ps[s];
                    p.worldBounds = cell.bounds;
                    Graphics.RenderMeshInstanced(p, mesh, s, b.matrices, b.count);
                }
            }
            tris += cell.triangles;
            instances += cell.instances;
        }
        VisibleTriangles = tris;
        VisibleInstances = instances;
    }
}
