// The airport beside the runway (round C, 9 Dec 2026, the user: "an almost
// finished pro looking sim"), built in code in the runway's own frame (x
// across, right of the approach positive; z along from the threshold), low
// poly and lit flat as the nature scene's trees: a parallel taxiway west with
// its links and yellow centrelines, the apron with its stands' lead-in lines,
// the terminal with a glass front and jet bridges, airliners at the stands
// (two of them wide bodies), the tower, the landside's offices and car park,
// a fuel farm, and east of the runway two hangars with a cargo apron and its
// freighter; round 2, the taxiway's blue edge lights, the blast pad's
// chevrons, the apron's floodlight masts and a turning radar. Each material
// is one mesh: about a dozen draw calls in all.
using System;
using UnityEngine;

public static class Airport
{
    // Stands along the apron, m along the runway; a wide body at the scaled ones.
    static readonly float[] StandZ = { 1100f, 1180f, 1260f, 1340f, 1420f, 1580f, 1660f, 1740f, 1820f };
    static readonly float[] StandScale = { 1f, 1f, 1f, 1.45f, 1f, 1f, 1.45f, 1f, 1f };

    const float TaxiX = -190f; // the parallel taxiway's centre
    const float TaxiHalf = 15f;
    const float ApronWest = -490f;
    const float TerminalFront = -492f; // the glass front, facing the apron
    const float NoseX = -449f; // where the parked airliners' noses stop

    public static void Build(Transform runway, float halfWidth, Func<string, Material> mat,
        Func<string, Mesh, Material, Transform, bool, GameObject> meshObject)
    {
        var taxi = new MeshBuilder();
        var concrete = new MeshBuilder();
        var yellow = new MeshBuilder();
        var wall = new MeshBuilder();
        var glass = new MeshBuilder();
        var roof = new MeshBuilder();
        var jetWhite = new MeshBuilder();
        var jetTail = new MeshBuilder();
        var jetGrey = new MeshBuilder();
        var blue = new MeshBuilder();
        var radar = new MeshBuilder();

        // The parallel taxiway and its links to the runway.
        taxi.Quad(new Vector3(TaxiX - TaxiHalf, 0.015f, -60f), new Vector3(TaxiX + TaxiHalf, 0.015f, 3060f), 10f);
        yellow.Quad(new Vector3(TaxiX - 0.4f, 0.03f, -60f), new Vector3(TaxiX + 0.4f, 0.03f, 3060f), 0f);
        foreach (float z in new[] { -30f, 700f, 1500f, 2300f, 3030f })
        {
            taxi.Quad(new Vector3(TaxiX + TaxiHalf, 0.017f, z - TaxiHalf), new Vector3(-halfWidth, 0.017f, z + TaxiHalf), 10f);
            yellow.Quad(new Vector3(TaxiX + TaxiHalf, 0.03f, z - 0.4f), new Vector3(-halfWidth - 6f, 0.03f, z + 0.4f), 0f);
        }

        // The taxiway's blue edge lights, every 60 m (none across its links'
        // mouths, none on the apron's side along the apron), and along its links.
        var edge = new Vector3(0.5f, 0.45f, 0.5f);
        float[] links = { -30f, 700f, 1500f, 2300f, 3030f };
        for (float z = -60f; z <= 3060f; z += 60f)
        {
            bool atLink = false;
            foreach (float l in links) atLink |= Mathf.Abs(z - l) < TaxiHalf + 5f;
            if (!atLink) blue.Box(new Vector3(TaxiX + TaxiHalf + 1.5f, 0.3f, z), edge);
            if (z < 990f || z > 2010f) blue.Box(new Vector3(TaxiX - TaxiHalf - 1.5f, 0.3f, z), edge);
        }
        foreach (float z in links)
            for (float x = TaxiX + TaxiHalf + 30f; x < -halfWidth - 20f; x += 30f)
            {
                blue.Box(new Vector3(x, 0.3f, z - TaxiHalf - 1.5f), edge);
                blue.Box(new Vector3(x, 0.3f, z + TaxiHalf + 1.5f), edge);
            }

        // The blast pad's yellow chevrons before the threshold, pointing in.
        Chevron(yellow, -8f, 40f);
        Chevron(yellow, -30f, 28f);

        // The apron, its stands' lead-in lines, the jet bridges and airliners.
        concrete.Quad(new Vector3(ApronWest, 0.012f, 1000f), new Vector3(TaxiX - TaxiHalf, 0.012f, 2000f), 20f);
        for (int i = 0; i < StandZ.Length; i++)
        {
            float z = StandZ[i], s = StandScale[i];
            yellow.Quad(new Vector3(NoseX - 8f, 0.03f, z - 0.3f), new Vector3(TaxiX - TaxiHalf, 0.03f, z + 0.3f), 0f);
            // The bridge from the terminal to the front door, left of the nose.
            wall.Box(new Vector3((TerminalFront + NoseX + 2f) / 2f, 4.6f, z - 4.5f), new Vector3(NoseX + 2f - TerminalFront, 2.8f, 3f));
            jetGrey.Box(new Vector3(NoseX - 1f, 2.2f, z - 4.5f), new Vector3(0.8f, 4.4f, 0.8f));
            Jet(jetWhite, jetTail, jetGrey, new Vector3(NoseX + 19.6f * s, 0f, z), 270f, s);
        }

        // The apron's floodlight masts.
        foreach (float z in new[] { 1050f, 1380f, 1620f, 1950f })
        {
            jetGrey.Box(new Vector3(ApronWest + 6f, 15f, z), new Vector3(0.8f, 30f, 0.8f));
            jetGrey.Box(new Vector3(ApronWest + 6.5f, 30.5f, z), new Vector3(1.4f, 1.6f, 5f));
        }

        // The terminal: concrete and a glass front, its roof over both.
        wall.Box(new Vector3(TerminalFront - 30f, 9f, 1500f), new Vector3(58f, 18f, 900f));
        glass.Box(new Vector3(TerminalFront + 0.4f, 9.5f, 1500f), new Vector3(1.2f, 10f, 880f));
        roof.Box(new Vector3(TerminalFront - 30f, 18.6f, 1500f), new Vector3(62f, 1.2f, 904f));
        // Its central hall, higher.
        wall.Box(new Vector3(TerminalFront - 28f, 14f, 1500f), new Vector3(40f, 28f, 140f));
        glass.Box(new Vector3(TerminalFront - 7.6f, 17f, 1500f), new Vector3(1.2f, 18f, 120f));
        roof.Box(new Vector3(TerminalFront - 28f, 28.6f, 1500f), new Vector3(44f, 1.2f, 144f));

        // The tower, north of the terminal.
        wall.Box(new Vector3(-565f, 22f, 2150f), new Vector3(7f, 44f, 7f));
        wall.Box(new Vector3(-565f, 2.5f, 2150f), new Vector3(24f, 5f, 18f));
        glass.Box(new Vector3(-565f, 47f, 2150f), new Vector3(12f, 6f, 12f));
        roof.Box(new Vector3(-565f, 50.6f, 2150f), new Vector3(13.5f, 1.2f, 13.5f));
        jetGrey.Box(new Vector3(-565f, 53.5f, 2150f), new Vector3(0.4f, 5f, 0.4f));

        // Landside: offices, a hotel and the car park with its cars.
        wall.Box(new Vector3(-640f, 12f, 1150f), new Vector3(40f, 24f, 60f));
        glass.Box(new Vector3(-619.4f, 12f, 1150f), new Vector3(1.2f, 20f, 56f));
        roof.Box(new Vector3(-640f, 24.5f, 1150f), new Vector3(42f, 1f, 62f));
        wall.Box(new Vector3(-650f, 20f, 1820f), new Vector3(30f, 40f, 70f));
        glass.Box(new Vector3(-634.4f, 20f, 1820f), new Vector3(1.2f, 36f, 66f));
        roof.Box(new Vector3(-650f, 40.5f, 1820f), new Vector3(32f, 1f, 72f));
        concrete.Quad(new Vector3(-620f, 0.012f, 1260f), new Vector3(-560f, 0.012f, 1740f), 20f);
        var cars = new System.Random(5);
        for (float z = 1270f; z < 1735f; z += 3f)
            for (float x = -615f; x < -565f; x += 9f)
                if (cars.NextDouble() < 0.7)
                    (cars.NextDouble() < 0.5 ? jetGrey : cars.NextDouble() < 0.5 ? wall : jetTail)
                        .Box(new Vector3(x, 0.75f, z), new Vector3(4.4f, 1.5f, 1.8f));

        // The approach radar on its tower, west of the terminal, turning.
        wall.Box(new Vector3(-760f, 9f, 1000f), new Vector3(5f, 18f, 5f));
        radar.Box(new Vector3(0f, 0f, 0f), new Vector3(13f, 2.2f, 0.6f));
        radar.Box(new Vector3(0f, -1.6f, 0f), new Vector3(1f, 1.4f, 1f));

        // The fuel farm, west of the runway's far end.
        foreach (var at in new[] { new Vector2(-700f, 2600f), new Vector2(-735f, 2600f), new Vector2(-700f, 2635f), new Vector2(-735f, 2635f) })
            wall.Cylinder(new Vector3(at.x, 7f, at.y), 12f, 14f, Quaternion.Euler(-90f, 0f, 0f), 16);

        // East: two hangars facing the runway, their apron and freighter.
        concrete.Quad(new Vector3(200f, 0.012f, 380f), new Vector3(292f, 0.012f, 720f), 20f);
        taxi.Quad(new Vector3(halfWidth, 0.017f, 540f), new Vector3(200f, 0.017f, 570f), 10f);
        yellow.Quad(new Vector3(halfWidth + 6f, 0.03f, 554.6f), new Vector3(250f, 0.03f, 555.4f), 0f);
        foreach (float z in new[] { 450f, 560f })
        {
            wall.Box(new Vector3(335f, 14f, z + 45f), new Vector3(86f, 28f, 96f));
            roof.Box(new Vector3(335f, 28.6f, z + 45f), new Vector3(88f, 1.2f, 98f));
            roof.Box(new Vector3(291.6f, 12f, z + 45f), new Vector3(1.2f, 22f, 84f));
        }
        Jet(jetWhite, jetTail, jetGrey, new Vector3(240f, 0f, 640f), 180f, 1.45f);

        void Put(string name, MeshBuilder b, string material, bool cast) => meshObject(name, b.Build(), mat(material), runway, cast);
        Put("Taxiways", taxi, "Asphalt", false);
        Put("Aprons", concrete, "Concrete", false);
        Put("Taxi lines", yellow, "TaxiLine", false);
        Put("Buildings", wall, "Wall", true);
        Put("Glass", glass, "Glass", true);
        Put("Roofs", roof, "Roof", true);
        Put("Airliners", jetWhite, "JetWhite", true);
        Put("Airliners' tails", jetTail, "JetTail", true);
        Put("Airliners' engines", jetGrey, "JetGrey", true);
        Put("Taxiway lights", blue, "LightBlue", false);
        var antenna = meshObject("Radar", radar.Build(), mat("JetGrey"), runway, true);
        antenna.transform.localPosition = new Vector3(-760f, 20.4f, 1000f);
        antenna.AddComponent<Spin>();
    }

    // A chevron in two yellow bars, its point apexZ m along (negative:
    // before the threshold), its arms back at 45° to halfSpan m each side.
    static void Chevron(MeshBuilder b, float apexZ, float halfSpan)
    {
        float len = halfSpan * Mathf.Sqrt(2f);
        float off = halfSpan / 2f;
        b.Box(new Vector3(off, 0.04f, apexZ - off), new Vector3(len, 0.02f, 2.4f), Quaternion.Euler(0f, 45f, 0f));
        b.Box(new Vector3(-off, 0.04f, apexZ - off), new Vector3(len, 0.02f, 2.4f), Quaternion.Euler(0f, -45f, 0f));
    }

    // A narrow-body airliner about an A320's size (37 m long, 34 m across)
    // times scale, its wheels on the ground at `at`, its nose on heading
    // headingDeg (0 along the runway, 270 toward the terminal).
    public static void Jet(MeshBuilder white, MeshBuilder tail, MeshBuilder grey, Vector3 at, float headingDeg, float scale)
    {
        var place = Matrix4x4.TRS(at, Quaternion.Euler(0f, headingDeg, 0f), Vector3.one * scale);
        white.place = tail.place = grey.place = place;
        var along = Quaternion.identity; // a cylinder's axis along the nose
        // The fuselage, its nose and its tail cone.
        white.Cylinder(new Vector3(0f, 3.4f, 0f), 2f, 31f, along, 12);
        white.Cylinder(new Vector3(0f, 3.25f, 17.3f), 1.55f, 3.6f, along, 12);
        white.Cylinder(new Vector3(0f, 3.1f, 19.5f), 0.8f, 0.8f, along, 10);
        white.Cylinder(new Vector3(0f, 3.8f, -17.5f), 1.4f, 4f, along, 12);
        white.Cylinder(new Vector3(0f, 4.3f, -20.3f), 0.6f, 1.6f, along, 10);
        // The wings, swept 25°, from the fuselage's sides.
        const float sweep = 25f;
        float sx = 8f * Mathf.Cos(sweep * Mathf.Deg2Rad), sz = 8f * Mathf.Sin(sweep * Mathf.Deg2Rad);
        white.Box(new Vector3(1.8f + sx, 2.4f, 1f - sz), new Vector3(16f, 0.35f, 4.5f), Quaternion.Euler(0f, sweep, 0f));
        white.Box(new Vector3(-1.8f - sx, 2.4f, 1f - sz), new Vector3(16f, 0.35f, 4.5f), Quaternion.Euler(0f, -sweep, 0f));
        // The engines on their pylons.
        for (int side = -1; side <= 1; side += 2)
        {
            grey.Cylinder(new Vector3(side * 5.8f, 1.5f, 2.6f), 1.05f, 4f, along, 12);
            grey.Box(new Vector3(side * 5.8f, 2.2f, 1.2f), new Vector3(0.4f, 0.9f, 2.6f));
        }
        // The fin in the airline's colour, the tailplanes.
        tail.Box(new Vector3(0f, 7.6f, -16.8f), new Vector3(0.35f, 6.5f, 4.8f), Quaternion.Euler(-30f, 0f, 0f));
        white.Box(new Vector3(3.3f, 4.1f, -18f), new Vector3(5f, 0.25f, 2.6f), Quaternion.Euler(0f, 30f, 0f));
        white.Box(new Vector3(-3.3f, 4.1f, -18f), new Vector3(5f, 0.25f, 2.6f), Quaternion.Euler(0f, -30f, 0f));
        // A stripe down the side, and the gear.
        tail.Box(new Vector3(0f, 2.6f, 0f), new Vector3(4.06f, 0.35f, 30f));
        grey.Box(new Vector3(0f, 0.8f, 13f), new Vector3(0.35f, 1.6f, 0.35f));
        grey.Box(new Vector3(0f, 0.4f, 13f), new Vector3(0.5f, 0.8f, 0.8f));
        for (int side = -1; side <= 1; side += 2)
        {
            grey.Box(new Vector3(side * 2.6f, 0.9f, -1f), new Vector3(0.4f, 1.8f, 0.4f));
            grey.Box(new Vector3(side * 2.6f, 0.55f, -1f), new Vector3(0.9f, 1.1f, 1.4f));
        }
        white.place = tail.place = grey.place = Matrix4x4.identity;
    }
}
