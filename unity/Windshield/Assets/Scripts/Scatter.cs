// The nature scene's rocks and bushes: the low-poly pack's models (Low-Poly
// Simple Nature Pack, JustCreate) where the build found them, else made-up
// low-poly ones (LowPoly.cs), set over the valley's floor round the airport
// with GPU instancing, in cells of 2 km so the camera's view leaves out the
// cells behind it. Boulders the ice left, since 27 Dec 2026 (the user's
// render); the woods it set beyond the fields before are gone with the land
// they stood on, the fields' own being Landscape.cs's.
using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

public class Scatter : MonoBehaviour
{
    public ScatterSet set;

    const float CellM = 2000f;
    const float RadiusM = 16000f;
    const float DrawM = 16000f; // the fog has hidden them before this
    const int Chunk = 1023;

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
    }

    readonly List<Cell> cells = new List<Cell>();
    readonly Plane[] planes = new Plane[6];
    RenderParams[][] parameters;
    int[] kindTriangles;

    void Start() => Prepare();

    // Also run in the editor by WindshieldPreview.
    public void Prepare()
    {
        if (parameters != null || set == null || set.kinds == null || set.kinds.Length == 0) return;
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
                    // Round C: they cast the sun's shadows near the eye.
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
        foreach (var k in set.kinds) if (!k.isTree) weights += k.weight;
        for (int k = 0; k < set.kinds.Length; k++)
        {
            var kind = set.kinds[k];
            if (kind.isTree) continue;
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
                // On the wild floor, in patches, clear of the fields.
                if (Relief.Home(x, z) < 2000f || !Relief.Flat(x, z) || Mathf.PerlinNoise(x / 900f + 17.3f, z / 900f + 4.1f) < 0.55f) continue;
                float h = Mathf.Lerp(kind.minHeight, kind.maxHeight, (float)rnd.NextDouble());
                float s = h / meshHeight;
                float yaw = (float)(rnd.NextDouble() * 360.0);
                // The model's foot on the ground.
                var pos = new Vector3(x, -kind.mesh.bounds.min.y * s - 0.4f, z);
                var m = Matrix4x4.TRS(pos, Quaternion.Euler(0f, yaw, 0f), new Vector3(s, s, s));
                Add(byCell, k, m, pos, h);
                placed++;
            }
        }
        cells.AddRange(byCell.Values);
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
    }

    void Update() => Draw(Camera.main);

    // The cells the camera sees, for this frame.
    // The triangles the last Draw sent, for the preview's budget.
    public long DrawnTriangles { get; private set; }

    public void Draw(Camera cam)
    {
        DrawnTriangles = 0;
        if (cam == null || parameters == null) return;
        GeometryUtility.CalculateFrustumPlanes(cam, planes);
        Vector3 eye = cam.transform.position;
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
                    DrawnTriangles += mesh.GetIndexCount(s) / 3 * b.count;
                }
            }
        }
    }
}
