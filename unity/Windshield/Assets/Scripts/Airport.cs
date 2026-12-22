// The airport beside the runway, built in code in the runway's own frame (x
// across, right of the approach positive; z along from the threshold). Round
// C (9 Dec 2026, the user: "an almost finished pro looking sim") laid it out;
// round D (13 Dec 2026, the user: "more complete and realistic airport")
// filled it in:
//   - the parallel taxiway with its shoulders, edge and centre lines, its
//     links with their lead-off lines and holding positions, two rapid exits;
//     signs at every link; the blue edge lights;
//   - the terminal under one curved roof, a glass curtain wall, a pier, the
//     jet bridges to each airliner's front door, the head-of-stand road, the
//     stands' lead-in lines and stop bars, remote stands with stairs and buses;
//   - airliners in made-up liveries (none an airline's): smooth fuselages,
//     swept wings with sharklets, engines, fins, windows; the ground vehicles
//     round them (tugs, belt loaders, baggage trains, catering and fuel trucks);
//   - the landside's forecourt, canopy, car parks, a hotel and offices; the
//     tower; the radar; the fuel farm;
//   - east, the fire station, the cargo terminal with its freighters, the
//     maintenance hangars; the ILS's localizer and glide slope, windsocks,
//     and the grass mown in stripes.
// Each material is one mesh (Windshield/Lit takes the colours from the
// vertices): about fifteen draw calls in all.
using System;
using System.Collections.Generic;
using UnityEngine;

public static class Airport
{
    const float TaxiX = -190f; // the parallel taxiway's centre
    const float TaxiHalf = 15f;
    const float Shoulder = 7.5f;
    const float ApronEast = TaxiX - TaxiHalf - Shoulder;
    const float HoldX = -120f; // the links' holding positions
    // The terminal: its airside glass front, the pier, the stands.
    const float TerminalFront = -522f;
    const float TerminalBack = -584f;
    const float TerminalZ0 = 1080f, TerminalZ1 = 1920f;
    const float PierZ = 1500f, PierHalf = 12f, PierEnd = -340f;
    const float NoseX = -497f; // where the front stands' noses stop
    const float RemoteNoseX = -470f;
    const float TaxilaneX = -300f;
    const float ApronZ0 = 1000f, ApronZ1 = 2300f;

    struct Stand { public float z, scale; public Stand(float z, float s) { this.z = z; scale = s; } }

    static readonly Stand[] Front =
    {
        new Stand(1140f, 1f), new Stand(1200f, 1f), new Stand(1272f, 1.45f), new Stand(1350f, 1f), new Stand(1410f, 1f),
        new Stand(1590f, 1f), new Stand(1650f, 1f), new Stand(1728f, 1.45f), new Stand(1800f, 1f), new Stand(1860f, 1f),
    };
    static readonly float[] PierStandX = { -455f, -395f };
    static readonly Stand[] Remote = { new Stand(2020f, 1f), new Stand(2090f, 1f), new Stand(2165f, 1.45f), new Stand(2245f, 1f) };
    static readonly float[] Links = { -30f, 700f, 1500f, 3030f };
    // The rapid exits: where they leave the runway's edge, 30° to it.
    static readonly float[] Exits = { 1880f, 2360f };

    // ---- The liveries: made up, none an airline's ----

    struct Livery
    {
        public Color body, belly, cheat, tail, band, engine;
        public bool bellyPaint, cheatline;
    }

    static Livery L(int body, int belly, int cheat, int tail, int band, int engine, bool bellyPaint, bool cheatline) => new Livery
    {
        body = Landscape.Hex(body), belly = Landscape.Hex(belly), cheat = Landscape.Hex(cheat), tail = Landscape.Hex(tail),
        band = Landscape.Hex(band), engine = Landscape.Hex(engine), bellyPaint = bellyPaint, cheatline = cheatline,
    };

    static readonly Livery[] Liveries =
    {
        L(0xf4f5f6, 0x0f6f73, 0xef6f5a, 0x0f6f73, 0xef6f5a, 0xf4f5f6, true, false),   // teal and coral
        L(0xf4f5f6, 0xb9bec4, 0x5a2a4a, 0x5a2a4a, 0xc9a45c, 0x5a2a4a, false, true),   // plum and gold
        L(0xf2f1ec, 0x2f5d3a, 0x2f5d3a, 0x2f5d3a, 0xe8e2c9, 0xd9dbd6, true, false),   // forest and cream
        L(0xf4f5f6, 0x3c4f78, 0xf08a24, 0x3c4f78, 0xf08a24, 0xf4f5f6, false, true),   // slate and orange
        L(0xeef0f2, 0xb0242e, 0xb0242e, 0xb0242e, 0xf4f5f6, 0xb0242e, false, true),   // red and white
        L(0xd7dadd, 0x2e3236, 0xa6c33a, 0x2e3236, 0xa6c33a, 0x2e3236, true, false),   // charcoal and lime
        L(0xf4f5f6, 0x6fa3cf, 0x6fa3cf, 0x6fa3cf, 0x1d3d63, 0xf4f5f6, true, false),   // sky and navy
    };
    static readonly Livery Freight = L(0xf1f1ef, 0xf1f1ef, 0x6a6f75, 0x6a6f75, 0xe0a526, 0xd4d6d8, false, true);

    static readonly Color Dark = new Color(0.08f, 0.09f, 0.1f);
    static readonly Color Tyre = new Color(0.07f, 0.07f, 0.07f);
    static readonly Color Yellow = new Color(0.96f, 0.76f, 0.1f);
    static readonly Color White = new Color(0.93f, 0.93f, 0.91f);
    static readonly Color Red = new Color(0.78f, 0.12f, 0.1f);
    static readonly Color GearGrey = new Color(0.45f, 0.46f, 0.48f);

    // ---- Building it ----

    class Parts
    {
        readonly Dictionary<string, MeshBuilder> map = new Dictionary<string, MeshBuilder>();
        public MeshBuilder this[string material]
        {
            get
            {
                if (!map.TryGetValue(material, out var b)) map[material] = b = new MeshBuilder();
                return b;
            }
        }
        public IEnumerable<KeyValuePair<string, MeshBuilder>> All => map;
    }

    static readonly HashSet<string> Flat = new HashSet<string> { "Asphalt", "Concrete", "Paint", "Mown", "Fields", "LightBlue", "LightRed" };

    public static Transform[] Build(Transform runway, float halfWidth, Func<string, Material> mat,
        Func<string, Mesh, Material, Transform, bool, GameObject> meshObject)
    {
        var p = new Parts();
        var rnd = new System.Random(2026);
        Grass(p);
        Taxiways(p, halfWidth);
        Apron(p, rnd);
        Terminal(p);
        Landside(p, rnd);
        Tower(p);
        East(p, rnd, halfWidth);
        Aids(p, halfWidth);

        foreach (var kv in p.All)
        {
            if (kv.Value.Empty) continue;
            meshObject(kv.Key, kv.Value.Build(), mat(kv.Key), runway, !Flat.Contains(kv.Key));
        }
        // The approach radar on its tower, west of the terminal, turning.
        var radar = new MeshBuilder { color = new Color(0.82f, 0.83f, 0.84f) };
        radar.Box(new Vector3(0f, 0f, 0f), new Vector3(13f, 2.2f, 0.6f));
        radar.Box(new Vector3(0f, -1.6f, 0f), new Vector3(1f, 1.4f, 1f));
        var antenna = meshObject("Radar", radar.Build(), mat("Wall"), runway, true);
        antenna.transform.localPosition = new Vector3(-800f, 20.4f, 700f);
        antenna.AddComponent<Spin>();

        // These jets need independent transforms. The app supplies their
        // runway-local positions on the simulation clock (outside/taxi.ts).
        int[] paint = { 4, 0, 3 };
        var traffic = new Transform[paint.Length];
        // Reuse a single small lamp mesh across all three aircraft.
        var lamp = new MeshBuilder();
        lamp.Box(Vector3.zero, V(0.55f, 0.4f, 0.55f));
        var bulb = lamp.Build();
        void NavLight(Transform parent, string material, Vector3 pos)
        {
            meshObject(material, bulb, mat(material), parent, false).transform.localPosition = pos;
        }
        for (int i = 0; i < traffic.Length; i++)
        {
            var jet = new MeshBuilder();
            Jet(jet, Vector3.zero, 0f, 1f, Liveries[paint[i]], false);
            var go = meshObject("Taxi " + i, jet.Build(), mat("Jet"), runway, true);
            go.SetActive(false);
            traffic[i] = go.transform;
            NavLight(go.transform, "LightRed", V(-17.2f, 3.7f, -3.7f));
            NavLight(go.transform, "LightGreen", V(17.2f, 3.7f, -3.7f));
            NavLight(go.transform, "LightWhite", V(0f, 4.6f, -20.6f));
        }
        return traffic;
    }

    static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);

    // A level line of paint (width m) along the points (x, z), y 0.035.
    static void Line(MeshBuilder b, Color c, float width, params Vector2[] pts)
    {
        b.color = c;
        var list = new List<Vector3>();
        foreach (var q in pts) list.Add(V(q.x, 0.035f, q.y));
        b.Strip(list, width, 0f);
    }

    // A dashed line from a to b: dash m on, gap m off.
    static void Dashed(MeshBuilder b, Color c, float width, Vector2 a, Vector2 e, float dash, float gap)
    {
        float len = (e - a).magnitude;
        Vector2 d = (e - a) / len;
        for (float s = 0f; s < len; s += dash + gap)
            Line(b, c, width, a + d * s, a + d * Mathf.Min(len, s + dash));
    }

    // Points on an arc round centre c, radius r, from angle a0 to a1 (deg;
    // 0 east, 90 north).
    static Vector2[] Arc(Vector2 c, float r, float a0, float a1, int n = 10)
    {
        var pts = new Vector2[n + 1];
        for (int i = 0; i <= n; i++)
        {
            float a = Mathf.Lerp(a0, a1, i / (float)n) * Mathf.Deg2Rad;
            pts[i] = c + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * r;
        }
        return pts;
    }

    // ---- The grass: rough over the airfield, mown in stripes along the
    // runway and its taxiway ----

    static void Grass(Parts p)
    {
        var rough = p["Fields"];
        rough.color = new Color(0.44f, 0.48f, 0.3f);
        rough.Quad(V(-860f, 0.003f, -520f), V(590f, 0.003f, 3580f), 40f);
        var g = p["Mown"];
        g.color = new Color(0.4f, 0.48f, 0.27f);
        g.Quad(V(-225f, 0.005f, -460f), V(160f, 0.005f, 3460f), 20f);
    }

    // ---- Taxiways ----

    static void Taxiways(Parts p, float halfWidth)
    {
        var taxi = p["Asphalt"];
        var shoulder = p["Concrete"];
        var paint = p["Paint"];
        var blue = p["LightBlue"];
        var edge = new Vector3(0.5f, 0.45f, 0.5f);

        // The parallel taxiway, its shoulders, centre and edge lines.
        taxi.color = Color.white;
        taxi.Quad(V(TaxiX - TaxiHalf, 0.015f, -60f), V(TaxiX + TaxiHalf, 0.015f, 3060f), 10f);
        shoulder.color = new Color(0.62f, 0.62f, 0.6f);
        shoulder.Quad(V(TaxiX - TaxiHalf - Shoulder, 0.013f, -60f), V(TaxiX - TaxiHalf, 0.013f, 3060f), 20f);
        shoulder.Quad(V(TaxiX + TaxiHalf, 0.013f, -60f), V(TaxiX + TaxiHalf + Shoulder, 0.013f, 3060f), 20f);
        Line(paint, Yellow, 0.8f, new Vector2(TaxiX, -60f), new Vector2(TaxiX, 3060f));
        Line(paint, Yellow, 0.5f, new Vector2(TaxiX - TaxiHalf + 0.5f, -60f), new Vector2(TaxiX - TaxiHalf + 0.5f, ApronZ0));
        Line(paint, Yellow, 0.5f, new Vector2(TaxiX - TaxiHalf + 0.5f, ApronZ1), new Vector2(TaxiX - TaxiHalf + 0.5f, 3060f));

        // The links: pavement, the lead-off line from the runway's
        // centreline, the holding position, red signs each side.
        foreach (float z in Links)
        {
            taxi.color = Color.white;
            taxi.Quad(V(TaxiX + TaxiHalf, 0.017f, z - TaxiHalf), V(-halfWidth, 0.017f, z + TaxiHalf), 10f);
            // Fillets where it meets the runway and the taxiway.
            foreach (float s in new[] { -1f, 1f })
            {
                taxi.Fan(Fillet(new Vector2(-halfWidth, z + s * TaxiHalf), new Vector2(-1f, 0f), new Vector2(0f, s), 22f), 10f);
                taxi.Fan(Fillet(new Vector2(TaxiX + TaxiHalf, z + s * TaxiHalf), new Vector2(1f, 0f), new Vector2(0f, s), 22f), 10f);
            }
            if (z < 0f)
            {
                Line(paint, Yellow, 0.8f, Arc(new Vector2(TaxiX + 30f, z + 30f), 30f, 180f, 270f));
                Line(paint, Yellow, 0.8f, Concat(new[] { new Vector2(TaxiX, z) }, Arc(new Vector2(-60f, 30f), 60f, 270f, 360f)));
            }
            else
                Line(paint, Yellow, 0.8f, Concat(Arc(new Vector2(-60f, z - 60f), 60f, 0f, 90f), new[] { new Vector2(TaxiX, z) }));
            Hold(paint, z, HoldX, -1f);
            Sign(p, V(HoldX - 3f, 0f, z - TaxiHalf - 9f), 0f, Red);
            Sign(p, V(HoldX - 3f, 0f, z + TaxiHalf + 9f), 0f, Red);
            for (float x = TaxiX + TaxiHalf + 30f; x < -halfWidth - 20f; x += 30f)
            {
                blue.Box(V(x, 0.3f, z - TaxiHalf - 1.5f), edge);
                blue.Box(V(x, 0.3f, z + TaxiHalf + 1.5f), edge);
            }
            // A location sign and a direction sign on the taxiway's far side.
            Sign(p, V(TaxiX - TaxiHalf - Shoulder - 6f, 0f, z - 40f), 0f, Yellow);
            Sign(p, V(TaxiX - TaxiHalf - Shoulder - 10f, 0f, z - 40f), 0f, Dark);
        }

        // The rapid exits: 30° off the runway, joining the taxiway north.
        float run = (-halfWidth - TaxiX) / Mathf.Tan(30f * Mathf.Deg2Rad);
        foreach (float z in Exits)
        {
            var from = new Vector2(-halfWidth + 25f, z - 25f / Mathf.Tan(30f * Mathf.Deg2Rad));
            var to = new Vector2(TaxiX, z + run);
            taxi.color = Color.white;
            taxi.Strip(new List<Vector3> { V(from.x, 0.017f, from.y), V(to.x, 0.017f, to.y) }, 2f * TaxiHalf, 10f);
            shoulder.color = new Color(0.62f, 0.62f, 0.6f);
            var d = (to - from).normalized;
            var side = new Vector2(d.y, -d.x);
            foreach (float s in new[] { -1f, 1f })
            {
                var o = side * s * (TaxiHalf + Shoulder / 2f);
                shoulder.Strip(new List<Vector3> { V(from.x + o.x, 0.012f, from.y + o.y + 30f), V(to.x + o.x, 0.012f, to.y + o.y) }, Shoulder, 20f);
            }
            // Its centreline from the runway's, easing over.
            var c = new List<Vector2> { new Vector2(0f, z - 340f), new Vector2(-2f, z - 230f), new Vector2(-8f, z - 150f), new Vector2(-20f, z - 90f), new Vector2(-34f, z - 54f) };
            c.Add(to - d * 40f);
            c.Add(new Vector2(TaxiX - 2f, to.y + 14f));
            c.Add(new Vector2(TaxiX, to.y + 50f));
            Line(paint, Yellow, 0.8f, c.ToArray());
            Sign(p, V(-halfWidth - 10f, 0f, z + 60f), 0f, Yellow);
        }

        // Blue edge lights every 60 m, none across a link's or an exit's mouth.
        for (float z = -60f; z <= 3060f; z += 60f)
        {
            bool mouthEast = false, mouthWest = z > ApronZ0 - 10f && z < ApronZ1 + 10f;
            foreach (float l in Links) mouthEast |= Mathf.Abs(z - l) < TaxiHalf + 8f;
            foreach (float e in Exits) mouthEast |= z > e + run - 80f && z < e + run + 30f;
            if (!mouthEast) blue.Box(V(TaxiX + TaxiHalf + Shoulder + 1f, 0.3f, z), edge);
            if (!mouthWest) blue.Box(V(TaxiX - TaxiHalf - Shoulder - 1f, 0.3f, z), edge);
        }

        // The blast pad's yellow chevrons before the threshold, pointing in.
        Chevron(paint, -8f, 40f);
        Chevron(paint, -30f, 28f);
    }

    static Vector2[] Concat(Vector2[] a, Vector2[] b)
    {
        var o = new Vector2[a.Length + b.Length];
        a.CopyTo(o, 0);
        b.CopyTo(o, a.Length);
        return o;
    }

    // A fillet's triangle-ish fan where two edges meet at corner: along u
    // (away from the link) and w (away from its side), r m each way, its
    // curve inward.
    static List<Vector3> Fillet(Vector2 corner, Vector2 u, Vector2 w, float r)
    {
        var pts = new List<Vector2> { corner };
        for (int i = 0; i <= 6; i++)
        {
            float a = i / 6f * Mathf.PI / 2f;
            // A concave arc from corner + u·r to corner + w·r.
            pts.Add(corner + u * r + w * r - u * r * Mathf.Sin(a) - w * r * Mathf.Cos(a));
        }
        // Anticlockwise from above for Fan.
        Vector2 a0 = pts[1] - corner, a1 = pts[pts.Count - 1] - corner;
        if (a0.x * a1.y - a0.y * a1.x < 0f) pts.Reverse(1, pts.Count - 1);
        var o = new List<Vector3>();
        foreach (var q in pts) o.Add(V(q.x, 0.016f, q.y));
        return o;
    }

    // A holding position across a link at x: two solid lines on the
    // taxiway's side, two dashed toward the runway (east of it here).
    static void Hold(MeshBuilder b, float z, float x, float taxiwaySide)
    {
        float y0 = z - TaxiHalf + 0.5f, y1 = z + TaxiHalf - 0.5f;
        for (int k = 0; k < 2; k++)
        {
            float xs = x + taxiwaySide * (1.2f + 1.2f * k);
            Line(b, Yellow, 0.6f, new Vector2(xs, y0), new Vector2(xs, y1));
            float xd = x - taxiwaySide * (1.2f * k);
            Dashed(b, Yellow, 0.6f, new Vector2(xd, y0), new Vector2(xd, y1), 1.8f, 1.2f);
        }
    }

    // A taxiway sign on two legs facing yaw degrees (0: north): its face
    // red (mandatory), yellow (direction) or black (location).
    static void Sign(Parts p, Vector3 at, float yaw, Color face)
    {
        var b = p["Vehicle"];
        var r = Quaternion.Euler(0f, yaw, 0f);
        b.color = new Color(0.12f, 0.12f, 0.13f);
        b.Box(at + V(0f, 1.15f, 0f), V(3.6f, 1.3f, 0.35f), r);
        b.color = face;
        b.Box(at + r * V(0f, 1.15f, -0.05f), V(3.3f, 1.05f, 0.3f), r);
        b.color = GearGrey;
        b.Box(at + r * V(-1.3f, 0.25f, 0f), V(0.12f, 0.5f, 0.12f), r);
        b.Box(at + r * V(1.3f, 0.25f, 0f), V(0.12f, 0.5f, 0.12f), r);
    }

    // A chevron in two yellow bars, its point apexZ m along (negative:
    // before the threshold), its arms back at 45° to halfSpan m each side.
    static void Chevron(MeshBuilder b, float apexZ, float halfSpan)
    {
        b.color = Yellow;
        float len = halfSpan * Mathf.Sqrt(2f);
        float off = halfSpan / 2f;
        b.Box(V(off, 0.04f, apexZ - off), V(len, 0.02f, 2.4f), Quaternion.Euler(0f, 45f, 0f));
        b.Box(V(-off, 0.04f, apexZ - off), V(len, 0.02f, 2.4f), Quaternion.Euler(0f, -45f, 0f));
    }

    // ---- The apron, its stands and what stands on them ----

    static void Apron(Parts p, System.Random rnd)
    {
        var concrete = p["Concrete"];
        var paint = p["Paint"];
        concrete.color = Color.white;
        concrete.Quad(V(TerminalFront, 0.012f, ApronZ0), V(ApronEast, 0.012f, ApronZ1), 20f);
        // The apron's edge, the taxilane, the head-of-stand road's lines.
        Line(paint, Yellow, 0.5f, new Vector2(ApronEast + 1f, ApronZ0), new Vector2(ApronEast + 1f, ApronZ1));
        Line(paint, Yellow, 0.8f, new Vector2(TaxilaneX, ApronZ0 + 60f), new Vector2(TaxilaneX, ApronZ1 - 60f));
        Line(paint, Yellow, 0.8f, Concat(Arc(new Vector2(TaxilaneX + 40f, ApronZ0 + 60f), 40f, 180f, 270f), new[] { new Vector2(TaxiX, ApronZ0 + 20f) }));
        Line(paint, Yellow, 0.8f, Concat(Arc(new Vector2(TaxilaneX + 40f, ApronZ1 - 60f), 40f, 180f, 90f), new[] { new Vector2(TaxiX, ApronZ1 - 20f) }));
        Line(paint, Yellow, 0.8f, Arc(new Vector2(TaxiX - 40f, ApronZ0 - 20f), 40f, 90f, 0f));
        const float roadW = -508f;
        Line(paint, White, 0.4f, new Vector2(roadW - 6f, ApronZ0), new Vector2(roadW - 6f, ApronZ1));
        Line(paint, White, 0.4f, new Vector2(roadW + 6f, ApronZ0), new Vector2(roadW + 6f, ApronZ1));
        Dashed(paint, White, 0.3f, new Vector2(roadW, ApronZ0), new Vector2(roadW, ApronZ1), 3f, 3f);

        int li = 0;
        // The front stands: nose in, heading west to the terminal.
        foreach (var s in Front)
        {
            float cx = NoseX + 19.7f * s.scale;
            Line(paint, Yellow, 0.6f, Concat(Arc(new Vector2(TaxilaneX - 45f, s.z + 45f), 45f, 0f, -90f), new[] { new Vector2(NoseX + 1f, s.z) }));
            float stop = cx - 13f * s.scale;
            Line(paint, Yellow, 0.8f, new Vector2(stop, s.z - 3f), new Vector2(stop, s.z + 3f));
            // The red line round the stand's equipment area.
            Line(paint, Red, 0.4f, new Vector2(NoseX + 3f, s.z - 20f * s.scale), new Vector2(cx + 21f * s.scale, s.z - 20f * s.scale));
            var lv = Liveries[li++ % Liveries.Length];
            var place = Jet(p["Jet"], V(cx, 0f, s.z), 270f, s.scale, lv, false);
            // The bridge to the front door, left of the nose (south here).
            var door = place.MultiplyPoint3x4(V(-2.05f, 4.0f, 14.6f));
            Bridge(p, V(TerminalFront + 3f, 0f, s.z - 16f * s.scale), door, V(0f, 0f, -1f));
            Service(p, place, s.scale, rnd, false);
        }
        // The pier's stands, nose to the pier from each side.
        foreach (float x in PierStandX)
            foreach (float side in new[] { -1f, 1f })
            {
                float cz = PierZ + side * (PierHalf + 5f + 19.7f);
                float heading = side > 0f ? 180f : 0f;
                float lead = PierZ + side * 80f;
                Line(paint, Yellow, 0.6f, Concat(new[] { new Vector2(TaxilaneX, lead) }, Arc(new Vector2(x + 35f, lead - side * 35f), 35f, side > 0f ? 90f : 270f, 180f)));
                Line(paint, Yellow, 0.6f, new Vector2(x, lead - side * 35f), new Vector2(x, PierZ + side * (PierHalf + 4f)));
                float stop = cz - side * 13f;
                Line(paint, Yellow, 0.8f, new Vector2(x - 3f, stop), new Vector2(x + 3f, stop));
                var place = Jet(p["Jet"], V(x, 0f, cz), heading, 1f, Liveries[li++ % Liveries.Length], false);
                var door = place.MultiplyPoint3x4(V(-2.05f, 4.0f, 14.6f));
                // The door is on the jet's left: east of a nose pointing south.
                Bridge(p, V(x + side * 16f, 0f, PierZ + side * (PierHalf + 2f)), door, place.MultiplyVector(V(-1f, 0f, 0f)).normalized);
                Service(p, place, 1f, rnd, false);
            }
        // The remote stands: stairs and buses.
        foreach (var s in Remote)
        {
            float cx = RemoteNoseX + 19.7f * s.scale;
            Line(paint, Yellow, 0.6f, Concat(Arc(new Vector2(TaxilaneX - 45f, s.z + 45f), 45f, 0f, -90f), new[] { new Vector2(RemoteNoseX + 1f, s.z) }));
            // The first remote stand receives the arrival from the far link.
            if (s.z == 2020f)
            {
                Line(paint, Yellow, 0.8f, new Vector2(cx - 13f, s.z - 3f), new Vector2(cx - 13f, s.z + 3f));
                continue;
            }
            var place = Jet(p["Jet"], V(cx, 0f, s.z), 270f, s.scale, Liveries[li++ % Liveries.Length], false);
            Vehicle(p, "stairs", At(place, V(-2.05f, 0f, 14.6f), V(-5.4f, 0f, 0f), 90f));
            Vehicle(p, "stairs", At(place, V(-2.05f, 0f, -14f), V(-5.4f, 0f, 0f), 90f));
            Vehicle(p, "bus", At(place, V(-2.05f, 0f, 6f), V(-14f, 0f, 0f), 0f));
            Service(p, place, s.scale, rnd, true);
        }
        // Buses and vans on the head-of-stand road.
        Vehicle(p, "bus", Matrix4x4.TRS(V(roadW - 3f, 0f, 1060f), Quaternion.identity, Vector3.one));
        Vehicle(p, "van", Matrix4x4.TRS(V(roadW + 3f, 0f, 1470f), Quaternion.Euler(0f, 180f, 0f), Vector3.one));
        Vehicle(p, "bus", Matrix4x4.TRS(V(roadW - 3f, 0f, 1960f), Quaternion.identity, Vector3.one));
        Vehicle(p, "follow", Matrix4x4.TRS(V(-250f, 0f, 1520f), Quaternion.Euler(0f, 200f, 0f), Vector3.one));

        // The floodlight masts.
        var mast = p["Vehicle"];
        foreach (var at in new[] { V(-512f, 0f, 1170f), V(-512f, 0f, 1380f), V(-512f, 0f, 1620f), V(-512f, 0f, 1830f), V(-512f, 0f, 2055f), V(-512f, 0f, 2205f),
                                   V(ApronEast - 28f, 0f, 1100f), V(ApronEast - 28f, 0f, 1500f), V(ApronEast - 28f, 0f, 1900f), V(ApronEast - 28f, 0f, 2210f) })
        {
            mast.color = new Color(0.62f, 0.63f, 0.64f);
            mast.Box(at + V(0f, 15f, 0f), V(0.8f, 30f, 0.8f));
            mast.color = new Color(0.3f, 0.31f, 0.33f);
            mast.Box(at + V(0f, 30.6f, 0f), V(2.2f, 1.4f, 5f));
        }
    }

    // A vehicle's place by a jet: off a point of the jet (anchor, in its
    // own frame, so as big as the jet) by offset m (turned with the jet,
    // not scaled), turned yaw degrees from the jet's heading.
    static Matrix4x4 At(Matrix4x4 jet, Vector3 anchor, Vector3 offset, float yaw)
    {
        var fwd = jet.MultiplyVector(Vector3.forward);
        var turn = Quaternion.Euler(0f, Mathf.Atan2(fwd.x, fwd.z) * Mathf.Rad2Deg, 0f);
        Vector3 pos = jet.MultiplyPoint3x4(anchor) + turn * offset;
        pos.y = 0f;
        return Matrix4x4.TRS(pos, turn * Quaternion.Euler(0f, yaw, 0f), Vector3.one);
    }

    // The ground vehicles round a jet, some stands busier than others: on
    // its right, the belt loader and baggage train at the hold, catering at
    // the back door, fuel under the wing; the tug by the nose.
    static void Service(Parts p, Matrix4x4 jet, float s, System.Random rnd, bool remote)
    {
        if (rnd.NextDouble() < 0.8) Vehicle(p, "tug", At(jet, V(0f, 0f, 19.7f), V(4f, 0f, -3f), 0f));
        if (rnd.NextDouble() < 0.7)
        {
            var hold = V(2f, 0f, -8f);
            Vehicle(p, "belt", At(jet, hold, V(3.6f, 0f, 0f), 270f));
            for (int k = 0; k < 3; k++) Vehicle(p, "cart", At(jet, hold, V(8.5f, 0f, 4.5f - k * 3.4f), 0f));
            Vehicle(p, "tractor", At(jet, hold, V(8.5f, 0f, 8.2f), 0f));
        }
        if (rnd.NextDouble() < 0.5) Vehicle(p, "catering", At(jet, V(2f, 0f, -13.5f), V(4.6f, 0f, 0f), 90f));
        if (rnd.NextDouble() < 0.55) Vehicle(p, "fuel", At(jet, V(9f, 0f, 1.5f), Vector3.zero, 0f));
        if (!remote && rnd.NextDouble() < 0.6) Vehicle(p, "gpu", At(jet, V(0f, 0f, 12f), V(-3.5f, 0f, 0f), 0f));
    }

    static readonly Color[] GseColours = { new Color(0.95f, 0.95f, 0.93f), new Color(0.96f, 0.78f, 0.12f), new Color(0.93f, 0.93f, 0.9f) };

    // A ground vehicle by kind, its frame m (front along its +z).
    static void Vehicle(Parts p, string kind, Matrix4x4 m)
    {
        var b = p["Vehicle"];
        b.place = m;
        var glass = new Color(0.1f, 0.12f, 0.14f);
        switch (kind)
        {
            case "tug":
                b.color = new Color(0.95f, 0.8f, 0.12f);
                b.Box(V(0f, 0.7f, 0f), V(2.8f, 1.2f, 6f));
                b.color = glass;
                b.Box(V(0f, 1.8f, -1.6f), V(1.8f, 1.0f, 1.5f));
                break;
            case "belt":
                b.color = new Color(0.94f, 0.94f, 0.92f);
                b.Box(V(0f, 0.6f, -0.5f), V(2.2f, 0.9f, 6.5f));
                b.color = new Color(0.2f, 0.21f, 0.22f);
                b.Box(V(0f, 2.0f, 0.4f), V(1.0f, 0.25f, 7.6f), Quaternion.Euler(-17f, 0f, 0f));
                b.color = glass;
                b.Box(V(0.6f, 1.6f, -2.6f), V(1.0f, 1.0f, 1.2f));
                break;
            case "cart":
                b.color = new Color(0.36f, 0.43f, 0.55f);
                b.Box(V(0f, 0.75f, 0f), V(1.6f, 1.1f, 2.8f));
                b.color = new Color(0.82f, 0.83f, 0.84f);
                b.Box(V(0f, 1.45f, 0f), V(1.7f, 0.3f, 2.9f));
                break;
            case "tractor":
                b.color = new Color(0.95f, 0.95f, 0.93f);
                b.Box(V(0f, 0.7f, 0f), V(1.5f, 1.1f, 2.6f));
                b.color = glass;
                b.Box(V(0f, 1.6f, -0.3f), V(1.3f, 0.8f, 1.2f));
                break;
            case "catering":
                b.color = new Color(0.94f, 0.94f, 0.92f);
                b.Box(V(0f, 1.4f, 3.6f), V(2.4f, 2.4f, 2.2f));
                b.color = new Color(0.25f, 0.26f, 0.27f);
                b.Box(V(0f, 1.5f, -1.2f), V(1.6f, 2.4f, 4.6f));
                b.color = Color.white;
                b.Box(V(0f, 4.3f, -1.2f), V(2.5f, 2.8f, 6.2f));
                break;
            case "fuel":
                b.color = new Color(0.94f, 0.94f, 0.92f);
                b.Box(V(0f, 1.4f, 4.2f), V(2.5f, 2.6f, 2.2f));
                b.color = new Color(0.82f, 0.84f, 0.85f);
                b.Cylinder(V(0f, 2.0f, -0.6f), 1.3f, 7.4f, Quaternion.identity, 10);
                b.color = new Color(0.16f, 0.42f, 0.3f);
                b.Box(V(0f, 0.6f, -0.6f), V(2.4f, 0.5f, 7.6f));
                break;
            case "gpu":
                b.color = new Color(0.95f, 0.8f, 0.12f);
                b.Box(V(0f, 0.8f, 0f), V(1.6f, 1.6f, 2.6f));
                break;
            case "stairs":
                b.color = new Color(0.94f, 0.94f, 0.92f);
                b.Box(V(0f, 0.7f, -1f), V(2.4f, 1.1f, 6f));
                b.color = new Color(0.55f, 0.57f, 0.6f);
                b.Box(V(0f, 1.7f, 0.9f), V(1.6f, 0.4f, 6.2f), Quaternion.Euler(-29f, 0f, 0f));
                b.Box(V(0f, 3.0f, 4.4f), V(2f, 0.3f, 1.6f));
                break;
            case "bus":
                b.color = new Color(0.94f, 0.95f, 0.96f);
                b.Box(V(0f, 1.7f, 0f), V(3f, 3.1f, 13.5f));
                b.color = glass;
                b.Box(V(0f, 2.1f, 0f), V(3.04f, 1.3f, 12.6f));
                b.color = new Color(0.22f, 0.4f, 0.62f);
                b.Box(V(0f, 0.6f, 0f), V(3.05f, 0.5f, 13.55f));
                break;
            case "van":
                b.color = Color.white;
                b.Box(V(0f, 1.1f, 0f), V(2f, 2.1f, 5.2f));
                b.color = glass;
                b.Box(V(0f, 1.5f, 2.2f), V(1.9f, 0.8f, 0.9f));
                break;
            case "follow":
                b.color = new Color(0.97f, 0.83f, 0.1f);
                b.Box(V(0f, 0.75f, 0f), V(1.8f, 1.1f, 4.5f));
                b.color = glass;
                b.Box(V(0f, 1.5f, -0.3f), V(1.6f, 0.6f, 2.2f));
                break;
            case "fire":
                b.color = new Color(0.82f, 0.12f, 0.1f);
                b.Box(V(0f, 1.8f, 0f), V(3f, 3.4f, 11f));
                b.color = glass;
                b.Box(V(0f, 2.6f, 4.6f), V(3.04f, 1.2f, 1.6f));
                b.color = new Color(0.95f, 0.95f, 0.93f);
                b.Box(V(0f, 3.65f, 0f), V(2.6f, 0.3f, 8f));
                break;
            case "uld":
                b.color = new Color(0.78f, 0.79f, 0.8f);
                b.Box(V(0f, 1.0f, 0f), V(2.6f, 1.6f, 1.6f));
                b.color = new Color(0.3f, 0.31f, 0.32f);
                b.Box(V(0f, 0.3f, 0f), V(2.8f, 0.4f, 1.8f));
                break;
        }
        b.place = Matrix4x4.identity;
    }

    // A jet bridge from its rotunda at the building (root, on the ground) to
    // the door: the drum on its column, the tunnel sloping up or down to the
    // cab, the cab against the door from out (the way from the fuselage
    // out to where the cab stands).
    static void Bridge(Parts p, Vector3 root, Vector3 door, Vector3 outward)
    {
        var b = p["Wall"];
        float sill = door.y - 1.1f;
        var cab = door + outward * 2.2f;
        cab.y = sill + 1.6f;
        var drum = root + V(0f, sill + 1.6f, 0f);
        b.color = new Color(0.55f, 0.56f, 0.58f);
        b.Box(root + V(0f, (sill + 0.2f) / 2f, 0f), V(1.4f, sill + 0.2f, 1.4f));
        b.color = new Color(0.84f, 0.85f, 0.86f);
        b.Cylinder(drum, 2.4f, 3.4f, Quaternion.Euler(-90f, 0f, 0f), 10);
        var dir = cab - drum;
        var mid = (drum + cab) / 2f;
        var rot = Quaternion.LookRotation(dir);
        b.Box(mid, V(2.9f, 3.0f, dir.magnitude), rot);
        // A band of glass along it.
        b.color = new Color(0.32f, 0.38f, 0.44f);
        b.Box(mid + V(0f, 0.3f, 0f), V(2.95f, 1.0f, dir.magnitude - 1f), rot);
        b.color = new Color(0.72f, 0.73f, 0.74f);
        var face = Quaternion.LookRotation(-outward);
        b.Box(cab, V(3.6f, 3.2f, 3.2f), face);
        // The drive's wheels under its outer end.
        var drive = drum + dir * 0.72f;
        b.color = new Color(0.3f, 0.31f, 0.33f);
        b.Box(V(drive.x, (drive.y - 1.5f) / 2f, drive.z), V(0.6f, drive.y - 1.5f, 0.6f));
        b.Box(V(drive.x, 0.45f, drive.z), V(2.6f, 0.9f, 1.2f), rot);
    }

    // ---- The terminal ----

    static void Terminal(Parts p)
    {
        var wall = p["Wall"];
        var facade = p["Facade"];
        var roof = p["Roof"];
        float midX = (TerminalFront + TerminalBack) / 2f, depth = TerminalFront - TerminalBack;
        // The halls: two storeys of departures and arrivals.
        wall.color = new Color(0.88f, 0.88f, 0.86f);
        wall.tile = new Vector2(12f, 12f);
        wall.Box(V(midX, 8f, 1500f), V(depth, 16f, TerminalZ1 - TerminalZ0));
        wall.tile = Vector2.zero;
        // The glass curtain walls, airside and landside.
        facade.color = new Color(0.62f, 0.74f, 0.8f);
        facade.tile = new Vector2(3f, 4.4f);
        facade.Box(V(TerminalFront + 0.5f, 7.5f, 1500f), V(1.2f, 13.2f, TerminalZ1 - TerminalZ0 - 30f));
        facade.Box(V(TerminalBack - 0.5f, 7.5f, 1500f), V(1.2f, 13.2f, 620f));
        // The central hall, higher, glass all round.
        facade.Box(V(midX - 1f, 12f, 1500f), V(depth + 4f, 24f, 150f));
        facade.tile = Vector2.zero;
        // One roof over all, curved, overhanging.
        roof.color = new Color(0.78f, 0.79f, 0.8f);
        Vault(roof, V(midX, 16f, 1500f), depth / 2f + 4f, 6.5f, TerminalZ1 - TerminalZ0 + 12f, 0f, 18);
        roof.color = new Color(0.86f, 0.87f, 0.88f);
        Vault(roof, V(midX - 1f, 24f, 1500f), depth / 2f + 5f, 7f, 162f, 0f, 18);

        // The pier, glass both sides, over the head-of-stand road at its root.
        float pierMid = (TerminalFront + PierEnd) / 2f + 11f;
        wall.color = new Color(0.86f, 0.86f, 0.84f);
        wall.Box(V(pierMid, 5.5f, PierZ), V(PierEnd - TerminalFront - 22f, 11f, 2f * PierHalf));
        wall.Box(V(TerminalFront + 11f, 8f, PierZ), V(22f, 6f, 2f * PierHalf));
        facade.color = new Color(0.62f, 0.74f, 0.8f);
        facade.tile = new Vector2(3f, 4.4f);
        foreach (float s in new[] { -1f, 1f })
            facade.Box(V((TerminalFront + PierEnd) / 2f, 8f, PierZ + s * (PierHalf + 0.4f)), V(PierEnd - TerminalFront - 4f, 5.2f, 1f));
        facade.tile = Vector2.zero;
        roof.color = new Color(0.78f, 0.79f, 0.8f);
        Vault(roof, V((TerminalFront + PierEnd) / 2f, 11f, PierZ), PierHalf + 2f, 3f, PierEnd - TerminalFront + 4f, 90f, 10);
        // Roof plant on the halls' ends.
        roof.color = new Color(0.6f, 0.61f, 0.62f);
        foreach (float z in new[] { 1140f, 1860f })
            roof.Box(V(midX, 23.5f, z), V(16f, 3f, 22f));
    }

    // A curved roof: an arc halfWidth across, rise high, extruded len along
    // the axis turned yaw degrees from north (0: along z); flat shaded, its
    // ends closed.
    static void Vault(MeshBuilder b, Vector3 c, float halfWidth, float rise, float len, float yaw, int seg)
    {
        var r = Quaternion.Euler(0f, yaw, 0f);
        Vector3 P(float x, float y, float z) => c + r * V(x, y, z);
        float h = len / 2f;
        for (int k = 0; k < seg; k++)
        {
            float a0 = Mathf.PI * k / seg, a1 = Mathf.PI * (k + 1) / seg;
            float x0 = Mathf.Cos(a0) * halfWidth, y0 = Mathf.Sin(a0) * rise;
            float x1 = Mathf.Cos(a1) * halfWidth, y1 = Mathf.Sin(a1) * rise;
            // From east (a = 0) over to west: seen from above, outward up.
            b.QuadTri(P(x0, y0, -h), P(x1, y1, -h), P(x1, y1, h), P(x0, y0, h));
            b.Tri(P(0f, 0f, h), P(x0, y0, h), P(x1, y1, h));
            b.Tri(P(0f, 0f, -h), P(x1, y1, -h), P(x0, y0, -h));
        }
    }

    // ---- Landside ----

    static void Landside(Parts p, System.Random rnd)
    {
        var road = p["Asphalt"];
        var paint = p["Paint"];
        var wall = p["Wall"];
        // The forecourt road along the terminal, its loop and the access road
        // from the motorway (Landscape.cs) at z 1500.
        road.color = Color.white;
        road.Quad(V(-630f, 0.016f, 1060f), V(-604f, 0.016f, 1940f), 10f);
        road.Quad(V(-760f, 0.016f, 1050f), V(-630f, 0.016f, 1070f), 10f);
        road.Quad(V(-760f, 0.016f, 1930f), V(-630f, 0.016f, 1950f), 10f);
        road.Quad(V(-772f, 0.016f, 1050f), V(-752f, 0.016f, 1950f), 10f);
        road.Quad(V(-860f, 0.016f, 1492f), V(-772f, 0.016f, 1508f), 10f);
        Dashed(paint, White, 0.25f, new Vector2(-617f, 1060f), new Vector2(-617f, 1940f), 4f, 6f);
        Dashed(paint, White, 0.25f, new Vector2(-762f, 1050f), new Vector2(-762f, 1950f), 4f, 6f);
        // The curbside canopy.
        wall.color = new Color(0.9f, 0.9f, 0.89f);
        wall.Box(V(-594f, 8.3f, 1500f), V(20f, 0.8f, 700f));
        wall.color = new Color(0.6f, 0.61f, 0.62f);
        for (float z = 1160f; z <= 1840f; z += 20f) wall.Box(V(-603f, 4f, z), V(0.5f, 8f, 0.5f));

        // The multi-storey car park: decks over a dark core, cars on top.
        var concrete = new Color(0.82f, 0.81f, 0.78f);
        wall.color = new Color(0.25f, 0.26f, 0.27f);
        wall.Box(V(-695f, 7f, 1500f), V(86f, 14f, 226f));
        wall.color = concrete;
        for (int k = 0; k < 5; k++) wall.Box(V(-695f, 0.6f + k * 3.3f, 1500f), V(90f, 1.2f, 230f));
        Cars(p, rnd, -736f, -654f, 1392f, 1608f, 14.4f, 0.6f);
        // The surface car park south, the hotel and offices north.
        var lot = p["Concrete"];
        lot.color = new Color(0.55f, 0.55f, 0.54f);
        lot.Quad(V(-746f, 0.012f, 1082f), V(-640f, 0.012f, 1366f), 20f);
        Cars(p, rnd, -742f, -644f, 1086f, 1362f, 0f, 0.72f);
        var flats = p["Flats"];
        flats.color = new Color(0.92f, 0.9f, 0.86f);
        flats.tile = new Vector2(3.5f, 3.2f);
        flats.Block(V(-700f, 0f, 1730f), 30f, 84f, 44f, 0f);
        flats.color = new Color(0.86f, 0.86f, 0.85f);
        flats.Block(V(-700f, 0f, 1730f), 56f, 100f, 7f, 0f);
        flats.tile = Vector2.zero;
        p["Roof"].color = new Color(0.55f, 0.56f, 0.57f);
        p["Roof"].Box(V(-700f, 44.4f, 1730f), V(31f, 0.8f, 85f));
        var glass = p["Facade"];
        glass.color = new Color(0.55f, 0.66f, 0.72f);
        glass.tile = new Vector2(3f, 3.8f);
        glass.Block(V(-700f, 0f, 1870f), 44f, 52f, 26f, 0f);
        glass.tile = Vector2.zero;
        p["Roof"].Box(V(-700f, 26.4f, 1870f), V(45f, 0.8f, 53f));

        // The radar's tower, the fuel farm and its bund.
        wall.color = new Color(0.86f, 0.86f, 0.85f);
        wall.Box(V(-800f, 9f, 700f), V(5f, 18f, 5f));
        wall.Box(V(-800f, 18.6f, 700f), V(8f, 1.2f, 8f));
        foreach (var at in new[] { new Vector2(-700f, 2600f), new Vector2(-735f, 2600f), new Vector2(-700f, 2635f), new Vector2(-735f, 2635f) })
        {
            wall.color = new Color(0.9f, 0.9f, 0.88f);
            wall.Cylinder(V(at.x, 7f, at.y), 12f, 14f, Quaternion.Euler(-90f, 0f, 0f), 16);
        }
        wall.color = new Color(0.7f, 0.69f, 0.66f);
        wall.Box(V(-717.5f, 0.8f, 2575f), V(80f, 1.6f, 1f));
        wall.Box(V(-717.5f, 0.8f, 2660f), V(80f, 1.6f, 1f));
        wall.Box(V(-677.5f, 0.8f, 2617.5f), V(1f, 1.6f, 86f));
        wall.Box(V(-757.5f, 0.8f, 2617.5f), V(1f, 1.6f, 86f));
        Vehicle(p, "fuel", Matrix4x4.TRS(V(-660f, 0f, 2590f), Quaternion.identity, Vector3.one));
        road.color = Color.white;
        road.Quad(V(-672f, 0.016f, 1950f), V(-660f, 0.016f, 2660f), 10f);
    }

    static readonly Color[] CarColours =
    {
        Landscape.Hex(0xf2f2f0), Landscape.Hex(0x1d1f22), Landscape.Hex(0x8a8f96), Landscape.Hex(0xc5c8cc), Landscape.Hex(0x2b3f63),
        Landscape.Hex(0x8c1f24), Landscape.Hex(0x4d5a4a), Landscape.Hex(0xd9d4c4), Landscape.Hex(0x3a5f8f),
    };

    // Rows of parked cars, two rows to an aisle, along x.
    static void Cars(Parts p, System.Random rnd, float x0, float x1, float z0, float z1, float y, float full)
    {
        var b = p["Vehicle"];
        for (float x = x0 + 3f; x < x1 - 3f; x += 16f)
            for (int row = 0; row < 2; row++)
                for (float z = z0 + 1.5f; z < z1 - 1.5f; z += 2.7f)
                {
                    if (rnd.NextDouble() > full) continue;
                    b.color = CarColours[rnd.Next(CarColours.Length)];
                    b.Box(V(x + row * 5.2f, y + 0.72f, z), V(4.4f, 1.44f, 1.8f), Quaternion.identity, false);
                }
    }

    // ---- The tower ----

    static void Tower(Parts p)
    {
        var wall = p["Wall"];
        var glass = p["Glass"];
        var roof = p["Roof"];
        var c = V(-640f, 0f, 2140f);
        var up = Quaternion.Euler(-90f, 0f, 0f);
        wall.color = new Color(0.88f, 0.88f, 0.86f);
        wall.Box(c + V(10f, 4.5f, -8f), V(32f, 9f, 22f));
        wall.Cylinder(c + V(0f, 26f, 0f), 4.4f, 52f, up, 12);
        wall.Cylinder(c + V(0f, 53.5f, 0f), 4.4f, 3f, up, 12, 8f);
        wall.color = new Color(0.4f, 0.41f, 0.43f);
        wall.Cylinder(c + V(0f, 55.3f, 0f), 8.2f, 0.6f, up, 10);
        glass.color = new Color(0.32f, 0.4f, 0.46f);
        glass.Cylinder(c + V(0f, 58.3f, 0f), 7.6f, 5.4f, up, 10, 8.4f);
        roof.color = new Color(0.82f, 0.83f, 0.84f);
        roof.Cylinder(c + V(0f, 61.4f, 0f), 9.4f, 0.8f, up, 10);
        roof.Box(c + V(0f, 62.6f, 0f), V(5f, 1.6f, 5f));
        roof.color = new Color(0.4f, 0.41f, 0.43f);
        roof.Box(c + V(2f, 65.5f, 0f), V(0.25f, 5f, 0.25f));
        roof.Box(c + V(-2f, 64.5f, 1f), V(0.2f, 3f, 0.2f));
        p["LightRed"].Box(c + V(2f, 68.2f, 0f), V(0.6f, 0.6f, 0.6f));
    }

    // ---- East of the runway: fire station, cargo, maintenance ----

    static void East(Parts p, System.Random rnd, float halfWidth)
    {
        var taxi = p["Asphalt"];
        var concrete = p["Concrete"];
        var paint = p["Paint"];
        var metal = p["Metal"];
        var roof = p["Roof"];

        // The fire station, mid-runway, its doors toward it.
        concrete.color = Color.white;
        concrete.Quad(V(200f, 0.012f, 1450f), V(250f, 0.012f, 1550f), 20f);
        taxi.color = Color.white;
        taxi.Quad(V(halfWidth, 0.016f, 1494f), V(200f, 0.016f, 1506f), 10f);
        var wall = p["Wall"];
        wall.color = new Color(0.9f, 0.89f, 0.86f);
        wall.Box(V(264f, 5f, 1500f), V(28f, 10f, 70f));
        wall.color = Red;
        for (int k = 0; k < 5; k++) wall.Box(V(249.8f, 3.2f, 1474f + k * 13f), V(0.5f, 6f, 9f));
        wall.color = new Color(0.9f, 0.89f, 0.86f);
        wall.Box(V(272f, 11f, 1530f), V(5f, 22f, 5f));
        roof.color = new Color(0.5f, 0.51f, 0.52f);
        roof.Box(V(264f, 10.3f, 1500f), V(29f, 0.6f, 71f));
        for (int k = 0; k < 3; k++)
            Vehicle(p, "fire", Matrix4x4.TRS(V(232f, 0f, 1474f + k * 26f), Quaternion.Euler(0f, 270f, 0f), Vector3.one));

        // The cargo terminal: its shed, apron, freighters and containers.
        concrete.Quad(V(150f, 0.012f, 780f), V(296f, 0.012f, 1110f), 20f);
        taxi.Quad(V(halfWidth, 0.017f, 925f), V(150f, 0.017f, 955f), 10f);
        Line(paint, Yellow, 0.8f, Concat(Arc(new Vector2(60f, 880f), 60f, 180f, 90f), new[] { new Vector2(150f, 940f) }));
        Hold(paint, 940f, -HoldX, 1f);
        metal.color = new Color(0.78f, 0.8f, 0.82f);
        metal.tile = new Vector2(8f, 16f);
        metal.Block(V(345f, 0f, 945f), 98f, 300f, 16f, 0f);
        metal.color = new Color(0.36f, 0.42f, 0.5f);
        for (int k = 0; k < 10; k++) metal.Box(V(295.6f, 2.5f, 820f + k * 28f), V(0.4f, 5f, 6f));
        metal.tile = Vector2.zero;
        roof.color = new Color(0.62f, 0.63f, 0.64f);
        roof.Box(V(345f, 16.3f, 945f), V(99f, 0.6f, 301f));
        foreach (float z in new[] { 860f, 1020f })
        {
            var place = Jet(p["Jet"], V(282f - 19.7f * 1.45f, 0f, z), 90f, 1.45f, Freight, true);
            Service(p, place, 1.45f, rnd, true);
        }
        for (int k = 0; k < 12; k++)
            Vehicle(p, "uld", Matrix4x4.TRS(V(165f + (k % 6) * 3.4f, 0f, 935f + (k / 6) * 3f), Quaternion.Euler(0f, 90f, 0f), Vector3.one));

        // The maintenance hangars, facing the runway, and their apron.
        concrete.Quad(V(200f, 0.012f, 380f), V(292f, 0.012f, 720f), 20f);
        taxi.Quad(V(halfWidth, 0.017f, 540f), V(200f, 0.017f, 570f), 10f);
        Line(paint, Yellow, 0.8f, new Vector2(halfWidth + 6f, 555f), new Vector2(250f, 555f));
        Hold(paint, 555f, -HoldX, 1f);
        foreach (float z in new[] { 450f, 560f })
        {
            metal.color = new Color(0.86f, 0.87f, 0.88f);
            metal.tile = new Vector2(8f, 16f);
            metal.Block(V(335f, 0f, z + 45f), 86f, 96f, 22f, 0f);
            metal.tile = Vector2.zero;
            metal.color = new Color(0.68f, 0.7f, 0.72f);
            metal.Box(V(291.6f, 10f, z + 45f), V(1.2f, 20f, 86f));
            roof.color = new Color(0.72f, 0.73f, 0.74f);
            Vault(roof, V(335f, 22f, z + 45f), 49f, 8f, 88f, 90f, 14);
        }
        Jet(p["Jet"], V(240f, 0f, 640f), 180f, 1.45f, Liveries[3], false);
        Vehicle(p, "tug", Matrix4x4.TRS(V(240f, 0f, 610f), Quaternion.identity, Vector3.one));

        // The east service road, from the hangars to the fire station.
        taxi.Quad(V(410f, 0.016f, 300f), V(420f, 0.016f, 1700f), 10f);
        taxi.Quad(V(296f, 0.016f, 1102f), V(410f, 0.016f, 1112f), 10f);
        taxi.Quad(V(278f, 0.016f, 1560f), V(410f, 0.016f, 1570f), 10f);
    }

    // ---- The approach and landing aids ----

    static void Aids(Parts p, float halfWidth)
    {
        var wall = p["Vehicle"];
        // The localizer's aerials across the far end's extension.
        p["Concrete"].color = new Color(0.8f, 0.8f, 0.78f);
        p["Concrete"].Quad(V(-30f, 0.012f, 3355f), V(30f, 0.012f, 3365f), 20f);
        for (int k = 0; k < 16; k++)
        {
            float x = -24f + k * 3.2f;
            wall.color = new Color(0.75f, 0.76f, 0.77f);
            wall.Box(V(x, 1.4f, 3360f), V(0.18f, 2.8f, 0.18f));
            wall.color = new Color(0.92f, 0.92f, 0.9f);
            wall.Box(V(x, 2.6f, 3360f), V(0.25f, 0.25f, 2.2f));
        }
        wall.color = new Color(0.92f, 0.92f, 0.9f);
        wall.Box(V(38f, 1.5f, 3360f), V(4f, 3f, 3f));
        // The glide slope's mast, right of the runway by the aiming point.
        float gx = halfWidth + 112f;
        wall.color = new Color(0.86f, 0.36f, 0.2f);
        wall.Box(V(gx, 8f, 300f), V(0.7f, 16f, 0.7f));
        wall.color = new Color(0.92f, 0.92f, 0.9f);
        foreach (float h in new[] { 5f, 10f, 15f }) wall.Box(V(gx - 0.8f, h, 300f), V(1.4f, 0.5f, 0.6f));
        wall.Box(V(gx + 4f, 1.3f, 300f), V(3f, 2.6f, 4f));
        p["LightRed"].Box(V(gx, 16.4f, 300f), V(0.5f, 0.5f, 0.5f));
        // The PAPI's housings and the windsocks.
        wall.color = new Color(0.4f, 0.41f, 0.42f);
        for (int i = 0; i < 4; i++)
            wall.Box(V(-(halfWidth + 15f + 9f * i), 0.2f, 300.9f), V(2.4f, 0.4f, 1f));
        Windsock(p, V(-halfWidth - 70f, 0f, 150f));
        Windsock(p, V(-halfWidth - 70f, 0f, 2850f));
    }

    // A windsock on its mast, filled by a westerly breeze.
    static void Windsock(Parts p, Vector3 at)
    {
        var b = p["Vehicle"];
        b.color = new Color(0.92f, 0.92f, 0.9f);
        b.Box(at + V(0f, 3.5f, 0f), V(0.18f, 7f, 0.18f));
        var dir = Quaternion.Euler(8f, 90f, 0f); // its axis east, drooping a little
        Vector3 mouth = at + V(0.2f, 7f, 0f);
        float r = 0.5f;
        for (int k = 0; k < 5; k++)
        {
            float len = 0.8f;
            float r1 = r - 0.06f;
            b.color = k % 2 == 0 ? new Color(0.98f, 0.42f, 0.1f) : Color.white;
            b.Cylinder(mouth + dir * V(0f, 0f, len * (k + 0.5f)), r, len, dir, 8, r1, k == 4);
            r = r1;
        }
    }

    // ---- The airliners ----

    // The fuselage: (z along, radius, its centre raised), nose to tail.
    static readonly Vector3[] Body =
    {
        new Vector3(19.75f, 0.0f, -0.42f), new Vector3(19.6f, 0.42f, -0.36f), new Vector3(19.3f, 0.82f, -0.28f), new Vector3(18.8f, 1.2f, -0.2f),
        new Vector3(18.1f, 1.5f, -0.13f), new Vector3(17.5f, 1.68f, -0.08f), new Vector3(16.6f, 1.86f, -0.03f), new Vector3(15.2f, 1.97f, 0f),
        new Vector3(13.0f, 2.0f, 0f), new Vector3(-9.0f, 2.0f, 0f), new Vector3(-11.5f, 1.92f, 0.1f), new Vector3(-14.0f, 1.68f, 0.32f),
        new Vector3(-16.5f, 1.28f, 0.62f), new Vector3(-18.6f, 0.82f, 0.9f), new Vector3(-20.0f, 0.4f, 1.1f), new Vector3(-20.6f, 0.0f, 1.2f),
    };
    static readonly Vector3[] Nacelle =
    {
        new Vector3(2.6f, 0.92f, 0f), new Vector3(2.45f, 1.08f, 0f), new Vector3(1.8f, 1.14f, 0f), new Vector3(0.2f, 1.08f, 0f),
        new Vector3(-0.8f, 0.86f, 0f), new Vector3(-1.4f, 0.58f, 0f), new Vector3(-1.7f, 0.0f, 0f),
    };

    // A narrow-body airliner about an A320's size (37.5 m long, 34 m
    // across) times scale, its wheels on the ground at `at`, its nose on
    // heading headingDeg (0 along the runway, 270 toward the terminal), in
    // the livery's colours; its frame returned (local: x right, y up, z to
    // the nose, the fuselage's axis 3.4 m up).
    static Matrix4x4 Jet(MeshBuilder b, Vector3 at, float headingDeg, float scale, Livery lv, bool freighter)
    {
        var place = Matrix4x4.TRS(at, Quaternion.Euler(0f, headingDeg, 0f), Vector3.one * scale);
        b.place = place;
        var axis = V(0f, 3.4f, 0f);
        // The fuselage, its belly and cheatline painted, the flight deck's
        // windows dark.
        b.Lathe(axis, Quaternion.identity, Body, 16, q =>
        {
            if (q.z > 16.9f && q.z < 18.2f && q.y > 0.35f && q.y < 1.4f) return Dark;
            if (lv.bellyPaint && q.y < -0.95f) return lv.belly;
            if (lv.cheatline && q.y > -0.4f && q.y < -0.05f && q.z < 16f) return lv.cheat;
            return lv.body;
        });
        // The cabin's windows, a dark band each side.
        if (!freighter)
        {
            b.color = Dark;
            b.Box(V(1.968f, 3.82f, 1.5f), V(0.04f, 0.36f, 24f));
            b.Box(V(-1.968f, 3.82f, 1.5f), V(0.04f, 0.36f, 24f));
        }
        // The wings: swept 27°, a little dihedral, sharklets at the tips.
        b.color = lv.body;
        foreach (float s in new[] { -1f, 1f })
        {
            Vector3 W(float x, float y, float z) => V(s * x, y, z);
            b.Slab(W(1.7f, 2.25f, 4.3f), W(17.2f, 3.6f, -3.6f), W(17.2f, 3.6f, -5.3f), W(1.7f, 2.25f, -2.3f), Vector3.up, 0.42f);
            b.color = lv.tail;
            b.Slab(W(17.15f, 3.6f, -3.7f), W(17.15f, 3.6f, -5.25f), W(17.6f, 5.9f, -6.3f), W(17.55f, 5.9f, -5.5f), V(s, 0f, 0f), 0.2f);
            b.color = lv.body;
            // The engine under it, its pylon, its intake dark.
            var e = W(5.9f, 1.45f, 2.6f);
            b.color = lv.engine;
            b.Lathe(e, Quaternion.identity, Nacelle, 12);
            b.color = Dark;
            b.Cylinder(e + V(0f, 0f, 2.55f), 0.86f, 0.06f, Quaternion.identity, 12);
            b.color = lv.body;
            b.Slab(W(5.9f, 2.45f, 3.6f), W(5.9f, 2.45f, -0.6f), W(5.9f, 2.75f, -1.6f), W(5.9f, 2.75f, 1.4f), V(1f, 0f, 0f), 0.36f);
            // The tailplane.
            b.Slab(W(0.6f, 4.35f, -15.7f), W(6.3f, 4.65f, -18.9f), W(6.3f, 4.65f, -20.1f), W(0.6f, 4.35f, -19.6f), Vector3.up, 0.24f);
        }
        // The fin in the livery's colour, its band.
        b.color = lv.tail;
        b.Slab(V(0f, 4.9f, -13.6f), V(0f, 4.9f, -19.5f), V(0f, 11.6f, -21.6f), V(0f, 11.6f, -19.1f), Vector3.right, 0.38f);
        b.color = lv.band;
        b.Slab(V(0f, 7.6f, -16.4f), V(0f, 7.6f, -20.4f), V(0f, 8.5f, -20.8f), V(0f, 8.5f, -17.2f), Vector3.right, 0.42f);
        // The gear.
        b.color = GearGrey;
        b.Box(V(0f, 1.0f, 13f), V(0.22f, 1.9f, 0.22f));
        foreach (float s in new[] { -1f, 1f }) b.Box(V(s * 3.8f, 1.2f, -1.2f), V(0.3f, 2.2f, 0.3f));
        b.color = Tyre;
        b.Box(V(0f, 0.36f, 13f), V(0.6f, 0.72f, 0.72f));
        foreach (float s in new[] { -1f, 1f }) b.Box(V(s * 3.8f, 0.58f, -1.2f), V(1.2f, 1.16f, scale > 1.2f ? 2.6f : 1.16f));
        b.place = Matrix4x4.identity;
        b.color = Color.white;
        return place;
    }
}
