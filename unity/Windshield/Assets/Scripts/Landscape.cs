// The land round the airport since the scenery's round D (13 Dec 2026, the
// user: "some urban and natural features around the runway area"): farmland
// in fields of every crop, with hedges and woodlots, a lake and a river,
// towns, a city on the horizon, an industrial park and the roads between
// them, laid out as the web view's (outside/three/surroundings.ts: its towns,
// its city, its motorway and roads), a in its terms is z here, r is x. On the
// basin's flat ground only (Relief.Flat); the approach lights' ground kept
// clear (UnderApproach), fields under the rest of the final. Built in pieces
// 4 km square, each a mesh a material, so the camera leaves out what it does
// not see.
using System;
using System.Collections.Generic;
using UnityEngine;

public static partial class Landscape
{
    // ---- Where things are ----

    struct Town { public float z, x, radius, turn; public int seed; }

    // The towns, where the windshield sees them on final: two before the
    // runway, three round its far end, two far out.
    static readonly Town[] Towns =
    {
        new Town { z = -2400f, x = -2100f, radius = 600f, turn = 0.35f, seed = 1 },
        new Town { z = -1500f, x = 1500f, radius = 450f, turn = -0.2f, seed = 2 },
        new Town { z = 3000f, x = 2600f, radius = 550f, turn = 0.15f, seed = 3 },
        new Town { z = 6400f, x = -2900f, radius = 650f, turn = 0.55f, seed = 4 },
        new Town { z = 5200f, x = 2200f, radius = 650f, turn = -0.35f, seed = 5 },
        new Town { z = -9300f, x = -2600f, radius = 450f, turn = 0.8f, seed = 6 },
        new Town { z = -6800f, x = 2400f, radius = 500f, turn = 0.1f, seed = 7 },
        new Town { z = -14500f, x = 3200f, radius = 550f, turn = -0.4f, seed = 8 },
        new Town { z = -18500f, x = -2900f, radius = 600f, turn = 0.25f, seed = 9 },
    };

    // The city ahead and left on final: towers on the horizon, off the
    // go-around's climb.
    static readonly Vector3 City = new Vector3(-3300f, 0f, 9200f);
    const float CityRadius = 700f;
    // The industrial park, west of the airport's landside.
    static readonly Rect Industry = new Rect(-1240f, 1750f, 380f, 1200f);
    // The airport's own ground (Airport.cs): no fields, woods or houses.
    static readonly Rect AirportLand = new Rect(-860f, -520f, 1450f, 4100f);

    // The motorway along the airport's landside, and the roads to the towns,
    // the city, the terminal and the industrial park: (x, z) points, width m.
    static readonly Vector2[] Motorway =
    {
        new Vector2(-1800f, -24000f), new Vector2(-1500f, -14000f), new Vector2(-1350f, -6000f),
        new Vector2(-1300f, 0f), new Vector2(-1300f, 6000f), new Vector2(-1650f, 11000f), new Vector2(-2400f, 16000f),
    };

    static readonly (Vector2[] pts, float width)[] Roads =
    {
        (new[] { new Vector2(-1552f, 9600f), new Vector2(-2600f, 9300f) }, 12f),
        (new[] { new Vector2(-1324f, 6400f), new Vector2(-2250f, 6400f) }, 10f),
        (new[] { new Vector2(-1319f, -2400f), new Vector2(-1500f, -2400f) }, 10f),
        (new[] { new Vector2(-1542f, -9300f), new Vector2(-2150f, -9300f) }, 10f),
        (new[] { new Vector2(-1300f, 1500f), new Vector2(-860f, 1500f) }, 16f),
        (new[] { new Vector2(420f, 300f), new Vector2(900f, -300f), new Vector2(1500f, -1050f) }, 9f),
        (new[] { new Vector2(-1322f, -3600f), new Vector2(1300f, -3800f), new Vector2(2300f, -6300f) }, 10f),
        (new[] { new Vector2(1300f, -3800f), new Vector2(1500f, -1950f) }, 10f),
        (new[] { new Vector2(1500f, -1050f), new Vector2(2550f, 2450f) }, 10f),
        (new[] { new Vector2(2600f, 3550f), new Vector2(2250f, 4560f) }, 10f),
        (new[] { new Vector2(2600f, 2450f), new Vector2(3300f, -1000f), new Vector2(3400f, -14000f), new Vector2(3200f, -14000f) }, 9f),
        (new[] { new Vector2(-1500f, -18500f), new Vector2(-2350f, -18500f) }, 9f),
        (new[] { new Vector2(-2600f, -9300f), new Vector2(-2900f, -18000f) }, 8f),
    };

    // The lake left of the final, 3 NM out, and the river through it.
    static readonly Vector3 Lake = new Vector3(-2700f, 0f, -5400f);
    const float LakeRadius = 650f;
    static readonly Vector2[] River =
    {
        new Vector2(9800f, -2600f), new Vector2(7200f, -4300f), new Vector2(4600f, -6200f), new Vector2(2700f, -7900f),
        new Vector2(800f, -8400f), new Vector2(-900f, -7700f), new Vector2(-2000f, -6300f), new Vector2(-2700f, -5400f),
        new Vector2(-3400f, -4300f), new Vector2(-5200f, -3600f), new Vector2(-7400f, -4300f), new Vector2(-10500f, -3800f),
    };
    const float RiverWidth = 45f;

    // ---- What a place is ----

    static float ToSegment(Vector2 p, Vector2 a, Vector2 b)
    {
        Vector2 d = b - a;
        float t = Mathf.Clamp01(Vector2.Dot(p - a, d) / Mathf.Max(1e-3f, d.sqrMagnitude));
        return (p - a - t * d).magnitude;
    }

    static float ToLine(Vector2 p, Vector2[] pts)
    {
        float best = float.MaxValue;
        for (int i = 0; i + 1 < pts.Length; i++) best = Mathf.Min(best, ToSegment(p, pts[i], pts[i + 1]));
        return best;
    }

    static float LakeEdge(float ang)
    {
        // A lumpy oval, longer north to south.
        return LakeRadius * (1f + 0.22f * Mathf.Sin(3f * ang + 1.3f) + 0.12f * Mathf.Sin(5f * ang + 0.4f)) * (1f + 0.35f * Mathf.Abs(Mathf.Cos(ang)));
    }

    public static bool InWater(float x, float z, float margin = 0f)
    {
        var p = new Vector2(x, z);
        if (ToLine(p, River) < RiverWidth / 2f + margin) return true;
        float dx = x - Lake.x, dz = z - Lake.z;
        return Mathf.Sqrt(dx * dx + dz * dz) < LakeEdge(Mathf.Atan2(dz, dx)) + margin;
    }

    static bool OnRoad(float x, float z, float margin)
    {
        var p = new Vector2(x, z);
        if (ToLine(p, Motorway) < 22f + margin) return true;
        foreach (var (pts, width) in Roads) if (ToLine(p, pts) < width / 2f + margin) return true;
        return false;
    }

    static bool InTown(float x, float z, float margin)
    {
        foreach (var t in Towns)
            if (new Vector2(x - t.x, z - t.z).magnitude < t.radius + margin) return true;
        return new Vector2(x - City.x, z - City.z).magnitude < CityRadius + 60f + margin;
    }

    // The approach lights' ground: 1.1 km out from the threshold, 200 m
    // either side of the line (the fields go on under the final beyond).
    static bool UnderApproach(float x, float z) => z < 0f && z > -1100f && Mathf.Abs(x) < 200f;

    // Built on, paved or water: no field, wood or tree.
    public static bool Occupied(float x, float z, float margin = 0f)
    {
        if (AirportLand.Contains(new Vector2(x, z))) return true;
        if (Industry.Contains(new Vector2(x, z))) return true;
        if (UnderApproach(x, z)) return true;
        // The countryside under short final (Countryside.cs) has its own.
        if (InCountryside(x, z)) return true;
        return InTown(x, z, margin) || InWater(x, z, margin + 8f) || OnRoad(x, z, margin + 6f);
    }

    // The farmland's extent: the basin round the airport, and the land under
    // the approach as far as the game starts (15 NM).
    static bool Farmland(float x, float z)
    {
        float dz = z - 1500f;
        if (x * x + dz * dz < 11500f * 11500f) return true;
        return z < 0f && z > -28000f && Mathf.Abs(x) < 6500f;
    }

    // Wooded ground (a woodlot's or a forest's): noise over the land.
    public static float Woodiness(float x, float z)
    {
        float n = Mathf.PerlinNoise(x / 2200f + 41.3f, z / 2200f + 7.7f) * 0.7f + Mathf.PerlinNoise(x / 600f + 3.1f, z / 600f + 19.9f) * 0.3f;
        return n;
    }

    // The farmland's forests (woodlots side by side); Scatter's trees stand
    // beyond the farmland, its woods in patches (Scatter's own noise).
    public static bool Forest(float x, float z) => Woodiness(x, z) > 0.67f;

    public static bool Farmed(float x, float z) => Farmland(x, z);

    // ---- Building it ----

    public delegate GameObject MeshObjectFn(string name, Mesh mesh, Material mat, Transform parent, bool cast);

    // The pieces, a builder per material in each 4 km square.
    class Pieces
    {
        const float Cell = 4000f;
        readonly Dictionary<(string, int, int), MeshBuilder> map = new Dictionary<(string, int, int), MeshBuilder>();

        public MeshBuilder At(string material, float x, float z)
        {
            var key = (material, Mathf.FloorToInt(x / Cell), Mathf.FloorToInt(z / Cell));
            if (!map.TryGetValue(key, out var b)) map[key] = b = new MeshBuilder();
            return b;
        }

        public int Build(Transform parent, Func<string, Material> mat, MeshObjectFn meshObject, Func<string, bool> casts)
        {
            int tris = 0;
            foreach (var kv in map)
            {
                if (kv.Value.Empty) continue;
                var mesh = kv.Value.Build();
                tris += (int)(mesh.GetIndexCount(0) / 3);
                meshObject($"{kv.Key.Item1} {kv.Key.Item2},{kv.Key.Item3}", mesh, mat(kv.Key.Item1), parent, casts(kv.Key.Item1));
            }
            return tris;
        }
    }

    // The fields' colours: pasture, young crops, ripe wheat, ploughed earth,
    // stubble, potatoes or maize, fallow, rapeseed in flower (sRGB, times
    // the field textures' greys); muted, as farmland is from the air.
    static readonly (Color colour, bool rows, float weight)[] Crops =
    {
        (new Color(0.42f, 0.49f, 0.29f), false, 0.16f),
        (new Color(0.37f, 0.45f, 0.26f), false, 0.12f),
        (new Color(0.46f, 0.52f, 0.3f), true, 0.14f),
        (new Color(0.69f, 0.63f, 0.45f), true, 0.12f),
        (new Color(0.46f, 0.39f, 0.31f), true, 0.11f),
        (new Color(0.64f, 0.6f, 0.47f), true, 0.1f),
        (new Color(0.33f, 0.41f, 0.23f), true, 0.09f),
        (new Color(0.54f, 0.53f, 0.38f), false, 0.06f),
        (new Color(0.78f, 0.73f, 0.38f), true, 0.02f),
    };

    static readonly Color[] Walls =
    {
        Hex(0xefe9dc), Hex(0xe8e1d1), Hex(0xf3f0ea), Hex(0xddd2bd), Hex(0xe6dbc8), Hex(0xd8d3ca), Hex(0xefe4d0),
    };
    static readonly Color[] RoofTiles =
    {
        Hex(0xa4553c), Hex(0x8f4a36), Hex(0xb5654a), Hex(0x5b5f66), Hex(0x6d6259), Hex(0x7a4a3a), Hex(0x9c5b43),
    };
    static readonly Color[] Blocks = { Hex(0xd9d4ca), Hex(0xc9c2b5), Hex(0xe6e2da), Hex(0xb8b3aa), Hex(0xa9b4be), Hex(0xd1cbc0) };
    static readonly Color[] GlassTint = { Hex(0x9fb4c8), Hex(0x8aa0b4), Hex(0xb8c6d2), Hex(0xa8b8b0), Hex(0xc8ccd0), Hex(0x7f98ae) };

    public static Color Hex(int rgb) => new Color(((rgb >> 16) & 255) / 255f, ((rgb >> 8) & 255) / 255f, (rgb & 255) / 255f);

    static T Pick<T>(T[] list, System.Random r) => list[r.Next(list.Length)];

    // Everything, into `parent`; the triangles made, for the log.
    public static int Build(Transform parent, Func<string, Material> mat, MeshObjectFn meshObject)
    {
        var pieces = new Pieces();
        Water(pieces);
        RoadNetwork(pieces);
        foreach (var t in Towns) TownAt(pieces, t);
        CityBlocks(pieces);
        IndustrialPark(pieces);
        Fields(pieces);
        Countryside(pieces);
        return pieces.Build(parent, mat, meshObject, m => m != "Fields" && m != "FieldRows" && m != "Water" && m != "Road" && m != "Hedge" && m != "Paved");
    }

    // ---- Water ----

    static void Water(Pieces p)
    {
        // The lake: a fan round its middle.
        var ring = new List<Vector3> { new Vector3(Lake.x, 0.02f, Lake.z) };
        const int n = 48;
        for (int k = 0; k <= n; k++)
        {
            float ang = k * Mathf.PI * 2f / n; // anticlockwise from above (x east, z north)
            float rad = LakeEdge(ang);
            ring.Add(new Vector3(Lake.x + Mathf.Cos(ang) * rad, 0.02f, Lake.z + Mathf.Sin(ang) * rad));
        }
        p.At("Water", Lake.x, Lake.z).Fan(ring, 0f);
        // Its shore: a band of pale reeds and mud.
        var shore = p.At("Fields", Lake.x, Lake.z);
        shore.color = new Color(0.5f, 0.52f, 0.36f);
        var edge = new List<Vector3>();
        for (int k = 0; k <= n; k++)
        {
            float ang = k * Mathf.PI * 2f / n;
            float rad = LakeEdge(ang) + 9f;
            edge.Add(new Vector3(Lake.x + Mathf.Cos(ang) * rad, 0.01f, Lake.z + Mathf.Sin(ang) * rad));
        }
        shore.Strip(edge, 22f, 0f);
        // The river, smoothed through its points, in pieces.
        var line = Smooth(River, 60f);
        for (int i = 0; i + 1 < line.Count; i += 8)
        {
            var part = line.GetRange(i, Mathf.Min(9, line.Count - i));
            var pts = part.ConvertAll(q => new Vector3(q.x, 0.02f, q.y));
            p.At("Water", part[0].x, part[0].y).Strip(pts, RiverWidth, 0f);
            var bank = p.At("Fields", part[0].x, part[0].y);
            bank.color = new Color(0.4f, 0.47f, 0.28f);
            bank.Strip(pts.ConvertAll(q => new Vector3(q.x, 0.01f, q.z)), RiverWidth + 26f, 0f);
        }
    }

    // Catmull-Rom through the points, a point every `step` m or so.
    static List<Vector2> Smooth(Vector2[] pts, float step)
    {
        var o = new List<Vector2>();
        for (int i = 0; i + 1 < pts.Length; i++)
        {
            Vector2 p0 = pts[Mathf.Max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Mathf.Min(pts.Length - 1, i + 2)];
            int n = Mathf.Max(1, Mathf.CeilToInt((p2 - p1).magnitude / step));
            for (int k = 0; k < n; k++)
            {
                float t = k / (float)n, t2 = t * t, t3 = t2 * t;
                o.Add(0.5f * (2f * p1 + (-p0 + p2) * t + (2f * p0 - 5f * p1 + 4f * p2 - p3) * t2 + (-p0 + 3f * p1 - 3f * p2 + p3) * t3));
            }
        }
        o.Add(pts[pts.Length - 1]);
        return o;
    }

    // ---- Roads ----

    static void RoadNetwork(Pieces p)
    {
        // The motorway: two carriageways and a grass median.
        var line = Smooth(Motorway, 200f);
        foreach (float side in new[] { -9f, 9f })
            Lay(p, Offset(line, side), 13f);
        foreach (var (pts, width) in Roads) Lay(p, Smooth(pts, 150f), width);
    }

    static List<Vector2> Offset(List<Vector2> line, float by)
    {
        var o = new List<Vector2>();
        for (int i = 0; i < line.Count; i++)
        {
            Vector2 d = line[Mathf.Min(line.Count - 1, i + 1)] - line[Mathf.Max(0, i - 1)];
            Vector2 side = new Vector2(d.y, -d.x).normalized;
            o.Add(line[i] + side * by);
        }
        return o;
    }

    // A road along the line, level on the ground (only where it is flat),
    // in pieces of 400 m at most (a GPU can drop a long thin triangle as it
    // clips it), its markings in its texture.
    static void Lay(Pieces p, List<Vector2> line, float width)
    {
        var run = new List<Vector3>();
        void Flush()
        {
            if (run.Count > 1) p.At("Road", run[0].x, run[0].z).Strip(run, width, 40f);
            run.Clear();
        }
        for (int i = 0; i < line.Count; i++)
        {
            Vector2 q = line[i];
            if (!Relief.Flat(q.x, q.y)) { Flush(); continue; }
            if (run.Count > 0)
            {
                Vector3 last = run[run.Count - 1];
                float len = new Vector2(q.x - last.x, q.y - last.z).magnitude;
                int n = Mathf.Max(1, Mathf.CeilToInt(len / 400f));
                for (int k = 1; k <= n; k++)
                {
                    var at = Vector3.Lerp(last, new Vector3(q.x, 0.05f, q.y), k / (float)n);
                    run.Add(at);
                    if (run.Count >= 6) { var keep = run[run.Count - 1]; Flush(); run.Add(keep); }
                }
            }
            else run.Add(new Vector3(q.x, 0.05f, q.y));
        }
        Flush();
    }

    // ---- Towns and the city ----

    // A town: streets on a grid, houses along them (walls and roofs), flats
    // and shops in its middle, a church tower; fewer houses toward its edge.
    static void TownAt(Pieces p, Town t)
    {
        var rnd = new System.Random(1000 + t.seed);
        float cu = Mathf.Cos(t.turn), su = Mathf.Sin(t.turn);
        Vector2 At(float u, float v) => new Vector2(t.x + u * su + v * cu, t.z + u * cu - v * su);
        float yawU = t.turn * Mathf.Rad2Deg - 90f; // a box's local x along u
        const float BU = 110f, BV = 80f;
        float reach = t.radius * 0.88f;
        for (float u = -Mathf.Floor(reach / BU) * BU; u <= reach; u += BU)
        {
            float half = Mathf.Sqrt(Mathf.Max(0f, reach * reach - u * u));
            if (half > 40f) Lay(p, new List<Vector2> { At(u, -half), At(u, half) }, 8f);
        }
        for (float v = -Mathf.Floor(reach / BV) * BV; v <= reach; v += BV)
        {
            float half = Mathf.Sqrt(Mathf.Max(0f, reach * reach - v * v));
            if (half > 40f) Lay(p, new List<Vector2> { At(-half, v), At(half, v) }, 8f);
        }
        for (float u0 = -Mathf.Ceil(t.radius / BU) * BU; u0 < t.radius; u0 += BU)
            for (float v0 = -Mathf.Ceil(t.radius / BV) * BV; v0 < t.radius; v0 += BV)
            {
                float dc = new Vector2(u0 + BU / 2f, v0 + BV / 2f).magnitude;
                if (dc > t.radius) continue;
                // Gardens round the houses: the block's grass, a shade greener.
                var lawn = At(u0 + BU / 2f, v0 + BV / 2f);
                if (Relief.Flat(lawn.x, lawn.y))
                {
                    var g = p.At("Fields", lawn.x, lawn.y);
                    g.color = new Color(0.37f, 0.45f, 0.27f);
                    Vector2 a = At(u0 + 5f, v0 + 5f), b = At(u0 + BU - 5f, v0 + 5f), c = At(u0 + BU - 5f, v0 + BV - 5f), d = At(u0 + 5f, v0 + BV - 5f);
                    g.Patch(V3(a, 0.012f), V3(d, 0.012f), V3(c, 0.012f), V3(b, 0.012f), 0f);
                    // Trees in the back gardens, down the block's middle.
                    int trees = 2 + rnd.Next(4);
                    for (int k = 0; k < trees; k++)
                    {
                        var at = At(u0 + 8f + (float)rnd.NextDouble() * (BU - 16f), v0 + BV / 2f + ((float)rnd.NextDouble() - 0.5f) * 26f);
                        if (InWater(at.x, at.y, 6f)) continue;
                        Crown(p, at, 3f + (float)rnd.NextDouble() * 2.5f, 7f + (float)rnd.NextDouble() * 6f, rnd);
                    }
                }
                if (dc < t.radius * 0.3f && rnd.NextDouble() < 0.55)
                {
                    // Flats and shops.
                    int n = 1 + rnd.Next(2);
                    for (int k = 0; k < n; k++)
                    {
                        float w = 34f + (float)rnd.NextDouble() * 30f;
                        var at = At(u0 + 8f + w / 2f + (float)rnd.NextDouble() * (BU - 16f - w), v0 + 16f + k * 40f + (float)rnd.NextDouble() * 6f);
                        float h = 10f + (float)rnd.NextDouble() * 14f;
                        Building(p, "Flats", at, w, 14f + (float)rnd.NextDouble() * 4f, h, yawU, Pick(Blocks, rnd), true);
                    }
                    continue;
                }
                float fill = 0.9f * (1f - Smoothstep(t.radius * 0.5f, t.radius, dc));
                for (int side = 0; side < 2; side++)
                    for (int i = 0; i < 5; i++)
                    {
                        if (rnd.NextDouble() > fill) continue;
                        float w = 10f + (float)rnd.NextDouble() * 5f;
                        float d = 8f + (float)rnd.NextDouble() * 3f;
                        float u = u0 + 4f + 20.4f * (i + 0.5f) + ((float)rnd.NextDouble() - 0.5f) * 3f;
                        float v = side == 0 ? v0 + 9f + d / 2f : v0 + BV - 9f - d / 2f;
                        var at = At(u, v);
                        if (!Relief.Flat(at.x, at.y) || InWater(at.x, at.y, 10f)) continue;
                        float h = rnd.NextDouble() < 0.5 ? 3.4f : 6.2f;
                        var walls = p.At("House", at.x, at.y);
                        walls.color = Pick(Walls, rnd);
                        walls.tile = new Vector2(4f, 3.1f);
                        walls.Block(V3(at, 0f), w, d, h, yawU, false);
                        var roof = p.At("Roofs", at.x, at.y);
                        roof.color = Pick(RoofTiles, rnd);
                        roof.Roof(V3(at, 0f), w + 0.8f, d + 1f, h, d * 0.42f, yawU);
                    }
            }
        // The church's tower and its spire.
        var church = At(BU / 2f, -BV / 2f);
        var stone = p.At("Plain", church.x, church.y);
        stone.color = Hex(0xd8cfbf);
        stone.Block(V3(church, 0f), 7f, 7f, 30f, yawU);
        var spire = p.At("Roofs", church.x, church.y);
        spire.color = Hex(0x5b5f66);
        spire.Cylinder(V3(church, 36f), 5f, 12f, Quaternion.Euler(-90f, 0f, 0f), 4, 0f);
    }

    // A tree's crown, for the gardens and the hedgerows: a squat
    // three-sided double pyramid (six triangles), dark below, sunlit above.
    static void Crown(Pieces p, Vector2 at, float radius, float top, System.Random rnd)
    {
        var b = p.At("Canopy", at.x, at.y);
        float turn = (float)rnd.NextDouble() * Mathf.PI * 2f;
        float mid = top - radius * 1.1f;
        var apex = V3(at, top);
        var foot = V3(at, Mathf.Max(1.5f, mid - radius * 1.2f));
        var ring = new Vector3[3];
        for (int k = 0; k < 3; k++)
        {
            float a = turn + k * Mathf.PI * 2f / 3f;
            ring[k] = new Vector3(at.x + Mathf.Cos(a) * radius, mid, at.y + Mathf.Sin(a) * radius);
        }
        float shade = 0.9f + (float)rnd.NextDouble() * 0.2f;
        for (int k = 0; k < 3; k++)
        {
            var r0 = ring[k];
            var r1 = ring[(k + 1) % 3];
            b.color = new Color(0.3f, 0.39f, 0.19f) * shade;
            b.Tri(apex, r1, r0);
            b.color = new Color(0.17f, 0.24f, 0.12f) * shade;
            b.Tri(foot, r0, r1);
        }
    }

    // A building's walls in its facade (by the metre), its flat roof a
    // shallow slab over them.
    static void Building(Pieces p, string facade, Vector2 at, float w, float d, float h, float yaw, Color colour, bool roofPlant, Color? roofColour = null)
    {
        if (!Relief.Flat(at.x, at.y)) return;
        var walls = p.At(facade, at.x, at.y);
        walls.color = colour;
        walls.tile = facade == "Tower" ? new Vector2(3f, 3.8f) : facade == "Metal" ? new Vector2(8f, 16f) : new Vector2(3.5f, 3.1f);
        walls.Block(V3(at, 0f), w, d, h, yaw);
        var roof = p.At("Plain", at.x, at.y);
        roof.color = roofColour ?? new Color(0.55f, 0.56f, 0.56f);
        roof.Block(V3(at, h), w + 0.6f, d + 0.6f, 0.6f, yaw);
        if (roofPlant && w > 20f)
        {
            roof.color = new Color(0.7f, 0.71f, 0.72f);
            roof.Block(V3(at, h + 0.6f), w * 0.25f, d * 0.35f, 2.4f, yaw);
        }
    }

    // The city: towers in its middle, lower blocks round them.
    static void CityBlocks(Pieces p)
    {
        var rnd = new System.Random(4242);
        const float cell = 60f;
        float yaw = 0.1f * Mathf.Rad2Deg;
        for (float u = -CityRadius; u <= CityRadius; u += cell)
            for (float v = -CityRadius; v <= CityRadius; v += cell)
            {
                float d = new Vector2(u, v).magnitude;
                if (d > CityRadius || rnd.NextDouble() > 0.8) continue;
                var at = new Vector2(City.x + v + ((float)rnd.NextDouble() - 0.5f) * 10f, City.z + u + ((float)rnd.NextDouble() - 0.5f) * 10f);
                bool core = d < CityRadius * 0.35f;
                if (core && rnd.NextDouble() < 0.6)
                {
                    float w = 22f + (float)rnd.NextDouble() * 16f;
                    float h = 45f + 150f * (1f - d / (CityRadius * 0.35f)) * (0.4f + 0.6f * (float)rnd.NextDouble());
                    Building(p, "Tower", at, w, w * (0.8f + (float)rnd.NextDouble() * 0.4f), h, yaw, Pick(GlassTint, rnd), true);
                }
                else
                {
                    float h = 10f + 30f * (float)rnd.NextDouble() * (1.3f - d / CityRadius);
                    Building(p, "Flats", at, 26f + (float)rnd.NextDouble() * 22f, 22f + (float)rnd.NextDouble() * 20f, h, yaw, Pick(Blocks, rnd), true);
                }
            }
        // Its streets: a grid under the blocks.
        for (float u = -CityRadius; u <= CityRadius; u += cell * 2f)
        {
            float half = Mathf.Sqrt(Mathf.Max(0f, CityRadius * CityRadius - u * u));
            Lay(p, new List<Vector2> { new Vector2(City.x - half, City.z + u + 30f), new Vector2(City.x + half, City.z + u + 30f) }, 12f);
            Lay(p, new List<Vector2> { new Vector2(City.x + u + 30f, City.z - half), new Vector2(City.x + u + 30f, City.z + half) }, 12f);
        }
    }

    // Warehouses in rows, their yards and lorries.
    static void IndustrialPark(Pieces p)
    {
        var rnd = new System.Random(808);
        var yard = p.At("Paved", Industry.center.x, Industry.center.y);
        yard.Quad(new Vector3(Industry.xMin, 0.03f, Industry.yMin), new Vector3(Industry.xMax, 0.03f, Industry.yMax), 40f);
        Color[] sheds = { Hex(0xd7dadd), Hex(0xc5ccd3), Hex(0xe2e1dc), Hex(0xb9c4cd), Hex(0xd0d3d0), Hex(0xc8ccd1), Hex(0x9fb3c2) };
        for (float z = Industry.yMin + 90f; z < Industry.yMax - 60f; z += 210f)
            for (float x = Industry.xMin + 80f; x < Industry.xMax - 60f; x += 170f)
            {
                float w = 110f + (float)rnd.NextDouble() * 40f, d = 120f + (float)rnd.NextDouble() * 50f;
                var at = new Vector2(x + 30f, z + 40f);
                float h = 10f + (float)rnd.NextDouble() * 6f;
                // The roofs, what the air sees: pale, mid or dark grey, or
                // under solar panels; rooflights in strips across most.
                var roofs = new[] { new Color(0.78f, 0.79f, 0.8f), new Color(0.66f, 0.67f, 0.68f), new Color(0.45f, 0.46f, 0.48f), new Color(0.24f, 0.28f, 0.36f) };
                int kind = rnd.Next(roofs.Length);
                Building(p, "Metal", at, w, d, h, 0f, Pick(sheds, rnd), false, roofs[kind]);
                if (kind != 3)
                {
                    var lights = p.At("Plain", at.x, at.y);
                    lights.color = new Color(0.62f, 0.7f, 0.74f);
                    for (float lx = -w / 2f + 12f; lx < w / 2f - 8f; lx += 16f)
                        lights.Block(new Vector3(at.x + lx, h + 0.6f, at.y), 2.4f, d - 14f, 0.25f, 0f);
                }
                // Lorries at its doors.
                var lorry = p.At("Plain", at.x, at.y);
                for (int k = 0; k < 4; k++)
                {
                    if (rnd.NextDouble() < 0.4) continue;
                    float lz = at.y - d / 2f - 9f, lx = at.x - w / 2f + 12f + k * 16f;
                    lorry.color = new Color(0.92f, 0.92f, 0.9f);
                    lorry.Block(new Vector3(lx, 0f, lz - 2f), 2.6f, 13.6f, 4f, 0f);
                    lorry.color = Pick(new[] { Hex(0x2d3e5c), Hex(0x9b2c2c), Hex(0xeef0f2), Hex(0x3b5f8f) }, rnd);
                    lorry.Block(new Vector3(lx, 0f, lz - 10.5f), 2.5f, 2.6f, 3.4f, 0f);
                }
            }
    }

    // ---- Farmland ----

    // Fields on rotated grids in districts 1.6 km square, each district its
    // own turn and field sizes; a field a quad in its crop, the odd one a
    // woodlot (a canopy with its edges dropping to the ground), and hedges as
    // dark green bands along some of their sides (read as hedges from the
    // air at a hundredth of a hedge's triangles).
    static void Fields(Pieces p)
    {
        const float District = 1600f;
        float total = 0f;
        foreach (var c in Crops) total += c.weight;
        // Their edges off the final's line (x = 0 is a district's middle).
        for (float dx = -13600f; dx < 13600f; dx += District)
            for (float dz = -28800f; dz < 14400f; dz += District)
            {
                var rnd = new System.Random(Hash(dx, dz));
                float turn = ((float)rnd.NextDouble() - 0.5f) * 50f * Mathf.Deg2Rad;
                float cw = 170f + (float)rnd.NextDouble() * 200f, cd = 120f + (float)rnd.NextDouble() * 130f;
                float cs = Mathf.Cos(turn), sn = Mathf.Sin(turn);
                // In the district's turned frame (u along, v across).
                Vector2 W(float u, float v) => new Vector2(dx + District / 2f + u * cs - v * sn, dz + District / 2f + u * sn + v * cs);
                // A field's corners within its district (or just over), so
                // the next district's turned grid meets it without crossing
                // it; each district a few millimetres higher or lower, so
                // where they do meet one is drawn, not both in turns.
                bool Inside(Vector2 q) => q.x > dx - 150f && q.x < dx + District + 150f && q.y > dz - 150f && q.y < dz + District + 150f;
                float lift = 0.003f * (Hash(dx, dz) & 7);
                float reach = District * 0.75f;
                for (float u0 = -reach; u0 < reach; u0 += cw)
                    for (float v0 = -reach; v0 < reach; v0 += cd)
                    {
                        var mid = W(u0 + cw / 2f, v0 + cd / 2f);
                        if (mid.x < dx || mid.x >= dx + District || mid.y < dz || mid.y >= dz + District) continue;
                        if (!Farmland(mid.x, mid.y)) continue;
                        // A forest's ground, dark under Scatter's trees.
                        bool forest = Forest(mid.x, mid.y);
                        // Split in two along its length, now and then.
                        bool split = rnd.NextDouble() < 0.45;
                        int parts = split ? 2 : 1;
                        for (int k = 0; k < parts; k++)
                        {
                            float a0 = u0 + k * cw / parts, a1 = u0 + (k + 1) * cw / parts;
                            const float inset = 3f;
                            Vector2 c0 = W(a0 + inset, v0 + inset), c1 = W(a1 - inset, v0 + inset), c2 = W(a1 - inset, v0 + cd - inset), c3 = W(a0 + inset, v0 + cd - inset);
                            var fm = (c0 + c2) / 2f;
                            if (!Inside(c0) || !Inside(c1) || !Inside(c2) || !Inside(c3)) continue;
                            if (!Clear(c0) || !Clear(c1) || !Clear(c2) || !Clear(c3) || !Clear(fm)) continue;
                            if (forest)
                            {
                                // A forest: woodlots side by side, rides between,
                                // coarser than a lone woodlot's (seen as a mass).
                                Woodlot(p, c0, c1, c2, c3, rnd, 2f);
                                continue;
                            }
                            double pick = rnd.NextDouble();
                            if (pick < 0.05 && Woodiness(fm.x, fm.y) > 0.45f)
                            {
                                Woodlot(p, c0, c1, c2, c3, rnd);
                                continue;
                            }
                            if (pick < 0.1) continue; // a meadow: the terrain's grass
                            float w = (float)rnd.NextDouble() * total;
                            var crop = Crops[0];
                            foreach (var c in Crops) { if (w < c.weight) { crop = c; break; } w -= c.weight; }
                            var b = p.At(crop.rows ? "FieldRows" : "Fields", fm.x, fm.y);
                            float shade = 0.93f + (float)rnd.NextDouble() * 0.14f;
                            b.color = crop.colour * shade;
                            // Rows along the field's length.
                            bool longU = (a1 - a0) > cd;
                            float uvM = crop.rows ? 24f : 40f;
                            if (longU) b.Patch(V3(c0, lift), V3(c1, lift), V3(c2, lift), V3(c3, lift), uvM);
                            else b.Patch(V3(c1, lift), V3(c2, lift), V3(c3, lift), V3(c0, lift), uvM);
                            // Hedges on its first two sides, now and then.
                            var hedge = p.At("Hedge", fm.x, fm.y);
                            hedge.color = new Color(0.22f, 0.3f, 0.16f);
                            if (rnd.NextDouble() < 0.4)
                            {
                                hedge.Strip(new List<Vector3> { V3(W(a0, v0), 0.015f), V3(W(a1, v0), 0.015f) }, 5f, 0f);
                                // A tree or two grown up out of it, now and then.
                                if (rnd.NextDouble() < 0.12)
                                    for (int t = 1 + rnd.Next(2); t > 0; t--)
                                        Crown(p, W(a0 + (a1 - a0) * (float)rnd.NextDouble(), v0), 3.5f + (float)rnd.NextDouble() * 2.5f, 9f + (float)rnd.NextDouble() * 6f, rnd);
                            }
                            if (rnd.NextDouble() < 0.4) hedge.Strip(new List<Vector3> { V3(W(a0, v0 + cd), 0.015f), V3(W(a0, v0), 0.015f) }, 5f, 0f);
                        }
                    }
            }
    }

    static bool Clear(Vector2 at) => Relief.Flat(at.x, at.y) && !Occupied(at.x, at.y, 4f);

    // A woodlot over the four corners: its canopy the trees' crowns, a
    // vertex a crown 18 m apart, high and low by turns (round D's first, a
    // smooth slab, read as a dark box), each facet shaded by its height,
    // the rim pulled in and lower, ragged; the sides dropping to the ground.
    static void Woodlot(Pieces p, Vector2 c0, Vector2 c1, Vector2 c2, Vector2 c3, System.Random rnd, float coarse = 1f)
    {
        float R(float a, float c) => a + (c - a) * (float)rnd.NextDouble();
        var b = p.At("Canopy", c0.x, c0.y);
        int before = b.VertexCount;
        try { WoodlotIn(b, c0, c1, c2, c3, rnd, coarse, R); }
        finally { if (coarse > 1f) { ForestTris += (b.VertexCount - before) / 3; Forests++; } else { LotTris += (b.VertexCount - before) / 3; Lots++; } }
    }

    // The triangles each kind of wood took, for the build's log.
    public static int ForestTris, LotTris, Forests, Lots;
    public static string Stats => $"woodlots {Lots} ({LotTris} triangles), forest blocks {Forests} ({ForestTris} triangles), the countryside under short final about {CountrysideTris} triangles";

    static void WoodlotIn(MeshBuilder b, Vector2 c0, Vector2 c1, Vector2 c2, Vector2 c3, System.Random rnd, float coarse, Func<float, float, float> R)
    {
        // Broadleaf, or a darker plantation of conifers.
        bool pines = rnd.NextDouble() < 0.3;
        Color dark = pines ? new Color(0.11f, 0.17f, 0.11f) : new Color(0.15f, 0.22f, 0.11f);
        Color light = pines ? new Color(0.2f, 0.28f, 0.16f) : new Color(0.31f, 0.39f, 0.19f);
        float lu = (c1 - c0).magnitude, lv = (c3 - c0).magnitude;
        // A vertex a crown near the airport; coarser far out on the final,
        // where a crown is under a pixel.
        float far = new Vector2(c0.x, c0.y - 1500f).magnitude;
        float Spacing = (far < 13000f ? 24f : 32f) * coarse;
        int nu = Mathf.Clamp(Mathf.CeilToInt(lu / Spacing), 2, 22), nv = Mathf.Clamp(Mathf.CeilToInt(lv / Spacing), 2, 22);
        var mid = (c0 + c1 + c2 + c3) / 4f;
        var grid = new Vector3[nu + 1, nv + 1];
        for (int i = 0; i <= nu; i++)
            for (int j = 0; j <= nv; j++)
            {
                float s = i / (float)nu, t = j / (float)nv;
                Vector2 q = Vector2.Lerp(Vector2.Lerp(c0, c1, s), Vector2.Lerp(c3, c2, s), t);
                bool rim = i == 0 || j == 0 || i == nu || j == nv;
                float h;
                if (rim)
                {
                    q = Vector2.MoveTowards(q, mid, R(0f, Spacing * 0.6f));
                    h = R(6f, 10f);
                }
                else
                {
                    q += new Vector2(R(-4f, 4f), R(-4f, 4f));
                    h = (((i + j) & 1) == 0 ? 18f : 12.5f) + R(-2.5f, 2.5f) + 4f * Mathf.PerlinNoise(q.x / 90f + 5.1f, q.y / 90f + 2.3f);
                }
                grid[i, j] = new Vector3(q.x, h, q.y);
            }
        for (int i = 0; i < nu; i++)
            for (int j = 0; j < nv; j++)
            {
                float hm = (grid[i, j].y + grid[i, j + 1].y + grid[i + 1, j + 1].y + grid[i + 1, j].y) / 4f;
                b.color = Color.Lerp(dark, light, Mathf.InverseLerp(9f, 19f, hm)) * R(0.92f, 1.08f);
                // Corners given round the quad the way Tri needs to face up.
                b.QuadTri(grid[i, j], grid[i, j + 1], grid[i + 1, j + 1], grid[i + 1, j]);
            }
        // The sides, from the canopy's rim to the ground, in shade.
        b.color = dark * 0.85f;
        void Side(Vector3 a, Vector3 c)
        {
            b.QuadTri(new Vector3(a.x, 0f, a.z), a, c, new Vector3(c.x, 0f, c.z));
        }
        for (int i = 0; i < nu; i++) { Side(grid[i, 0], grid[i + 1, 0]); Side(grid[i + 1, nv], grid[i, nv]); }
        for (int j = 0; j < nv; j++) { Side(grid[0, j + 1], grid[0, j]); Side(grid[nu, j], grid[nu, j + 1]); }
    }

    static int Hash(float a, float b) => unchecked((int)(a * 73856093f) ^ (int)(b * 19349663f) ^ 0x2f6b1d);

    static Vector3 V3(Vector2 q, float y) => new Vector3(q.x, y, q.y);

    static float Smoothstep(float e0, float e1, float x)
    {
        float t = Mathf.Clamp01((x - e0) / (e1 - e0));
        return t * t * (3f - 2f * t);
    }
}
