// The countryside under short final (15 Dec 2026, the user: "add some
// features to the area around short final to make it more interesting, more
// detailed and with a variety of things"; of three, "Countryside like your
// picture", an aerial picture of hedged fields beside an airport's final):
// small fields in their hedges and stone walls, pasture, silage, hay, barley,
// maize, rough grazing and gorse; two lanes along the final with farms and
// bungalows, cows and sheep, round bales, tractors, woods, a stream and its
// willows; at the fence the perimeter road, the approach lights' meadow and
// frames, the spotters' viewing mound and its car park; inside it the runway
// strip mown in swathes, gulls, the fire service's training ground, a ditch.
//
// Laid out once for both windshields by
// components/flightgame/outside/countryside.ts and baked into
// CountrysideData.cs (scripts/scenery/countryside.ts); built here into the
// landscape's pieces (Landscape.cs), which leaves this land to it.
using System.Collections.Generic;
using UnityEngine;

public static partial class Landscape
{
    // The road under the final 2 NM out, as z along it at x.
    static float CrossingRoadZ(float x) => -3600f - 200f * (x + 1322f) / 2622f;

    // The countryside's land: from that road to the airport's fence, 1,250 m
    // either side of the centreline (countryside.ts's inCountryside).
    public static bool InCountryside(float x, float z) => z < -520f && z > CrossingRoadZ(x) + 6f && Mathf.Abs(x) <= 1260f;

    public static int CountrysideTris;

    static Color Palette(int i)
    {
        int rgb = CountrysideData.Colours[i];
        return Hex(rgb);
    }

    const float Cm = 0.01f;

    static void Countryside(Pieces p)
    {
        var d = CountrysideData.Flats;
        var pts = CountrysideData.Points;
        var tris = CountrysideData.Tris;
        // Flat ground, level above level (the airport's rough grass is at
        // 3 mm, its mown at 5; the roads at 5 cm).
        string[] flatMat = { "Fields", "FieldRows", "Paved", "Water", "Paved", "Paved" };
        float[] flatUv = { 40f, 24f, 20f, 0f, 30f, 12f };
        int before = 0;
        for (int i = 0; i < d.Length; i += 7)
        {
            int kind = d[i], first = d[i + 4], start = d[i + 5], count = d[i + 6];
            float y = 0.012f + 0.006f * d[i + 2];
            float yaw = d[i + 3] * 0.1f * Mathf.Deg2Rad;
            var along = new Vector3(Mathf.Sin(yaw), 0f, Mathf.Cos(yaw));
            var at = new Vector2(pts[2 * first] * Cm, pts[2 * first + 1] * Cm);
            var b = p.At(flatMat[kind], at.x, at.y);
            before += count / 3;
            b.color = kind == 3 ? Color.white : Palette(d[i + 1]);
            var corners = new List<Vector3>(count);
            for (int k = 0; k < count; k++)
            {
                int q = first + tris[start + k];
                corners.Add(new Vector3(pts[2 * q] * Cm, y, pts[2 * q + 1] * Cm));
            }
            b.Ground(corners, along, flatUv[kind]);
        }

        // Boxes: hedges and walls, walls of houses and sheds, animals, cars,
        // people, the fence, the approach lights' frames.
        var bx = CountrysideData.Boxes;
        string[] boxMat = { "Plain", "House", "Metal", "Canopy" };
        for (int i = 0; i < bx.Length; i += 9)
        {
            float x = bx[i] * Cm, z = bx[i + 1] * Cm;
            int look = bx[i + 8];
            var b = p.At(boxMat[look], x, z);
            b.color = Palette(bx[i + 7]);
            b.tile = look == 1 ? new Vector2(4f, 3.1f) : look == 2 ? new Vector2(8f, 16f) : Vector2.zero;
            float w = bx[i + 2] * Cm, dd = bx[i + 3] * Cm, h = bx[i + 4] * Cm, y0 = bx[i + 5] * Cm;
            // A hedge's ends are never seen; nor any box's floor.
            if (look == 3) Hedge(b, new Vector3(x, y0, z), w, dd, h, bx[i + 6] * 0.1f);
            else b.Block(new Vector3(x, y0, z), w, dd, h, bx[i + 6] * 0.1f, true);
        }

        var rf = CountrysideData.Roofs;
        for (int i = 0; i < rf.Length; i += 8)
        {
            float x = rf[i] * Cm, z = rf[i + 1] * Cm;
            var b = p.At("Roofs", x, z);
            b.color = Palette(rf[i + 7]);
            b.Roof(new Vector3(x, 0f, z), rf[i + 2] * Cm, rf[i + 3] * Cm, rf[i + 4] * Cm, rf[i + 5] * Cm, rf[i + 6] * 0.1f);
        }

        // Silos and tanks standing; bales, wheels and the mock-up's fuselage
        // lying.
        var cy = CountrysideData.Cylinders;
        for (int i = 0; i < cy.Length; i += 8)
        {
            float x = cy[i] * Cm, y = cy[i + 1] * Cm, z = cy[i + 2] * Cm, r = cy[i + 3] * Cm, len = cy[i + 4] * Cm;
            var b = p.At("Plain", x, z);
            b.color = Palette(cy[i + 7]);
            if (cy[i + 5] == 1) b.Cylinder(new Vector3(x, y + len / 2f, z), r, len, Quaternion.Euler(-90f, 0f, 0f), 10);
            else b.Cylinder(new Vector3(x, y, z), r, len, Quaternion.Euler(0f, cy[i + 6] * 0.1f, 0f), r > 1.5f ? 10 : 6);
        }

        // Trees: a broadleaf's crown, a conifer's cone, a bush.
        var tr = CountrysideData.Trees;
        for (int i = 0; i < tr.Length; i += 6)
        {
            float x = tr[i] * Cm, z = tr[i + 1] * Cm, r = tr[i + 2] * Cm, h = tr[i + 3] * Cm;
            var b = p.At("Canopy", x, z);
            Color c = Palette(tr[i + 5]);
            int kind = tr[i + 4];
            if (kind == 1)
            {
                b.color = c;
                b.Cylinder(new Vector3(x, h / 2f, z), r, h, Quaternion.Euler(-90f, 0f, 0f), 5, 0f, false);
            }
            else CrownOf(b, new Vector2(x, z), r, h, c, kind == 2, (x * 0.37f + z * 0.11f) % 6.283f);
        }

        // The viewing mound and flyover.
        var so = CountrysideData.Solid;
        for (int i = 0; i < so.Length; i += 10)
        {
            var a = new Vector3(so[i] * Cm, so[i + 1] * Cm, so[i + 2] * Cm);
            var e = new Vector3(so[i + 3] * Cm, so[i + 4] * Cm, so[i + 5] * Cm);
            var f = new Vector3(so[i + 6] * Cm, so[i + 7] * Cm, so[i + 8] * Cm);
            var b = p.At("Plain", a.x, a.z);
            b.color = Palette(so[i + 9]);
            // Wound for three.js: the other way round here.
            b.Tri(a, f, e);
        }
        CountrysideTris = before + bx.Length / 9 * 10 + rf.Length / 8 * 6 + so.Length / 10 + tr.Length / 6 * 10;
    }

    // A hedge: its top and its long sides (Block's box without its ends).
    static void Hedge(MeshBuilder b, Vector3 foot, float w, float d, float h, float yaw)
    {
        var rot = Quaternion.Euler(0f, yaw, 0f);
        Vector3 P(float x, float y, float z) => foot + rot * new Vector3(x, y, z);
        float hw = w / 2f, hd = d / 2f;
        b.QuadTri(P(-hw, h, -hd), P(-hw, h, hd), P(hw, h, hd), P(hw, h, -hd));
        b.QuadTri(P(-hw, 0f, hd), P(hw, 0f, hd), P(hw, h, hd), P(-hw, h, hd));
        b.QuadTri(P(hw, 0f, -hd), P(-hw, 0f, -hd), P(-hw, h, -hd), P(hw, h, -hd));
    }

    // A crown over five sides, lit above, in shade below (Crown's, with its
    // own colour and size); a bush's over four, from near the ground.
    static void CrownOf(MeshBuilder b, Vector2 at, float radius, float top, Color colour, bool bush, float turn)
    {
        float mid = bush ? top * 0.45f : Mathf.Max(top * 0.4f, top - radius * 1.1f);
        var apex = V3(at, top);
        var foot = V3(at, bush ? 0.05f : Mathf.Max(1.2f, mid - radius * 1.2f));
        int n = bush ? 4 : 5;
        var ring = new Vector3[n];
        for (int k = 0; k < n; k++)
        {
            float a = turn + k * Mathf.PI * 2f / n;
            ring[k] = new Vector3(at.x + Mathf.Cos(a) * radius, mid, at.y + Mathf.Sin(a) * radius);
        }
        for (int k = 0; k < n; k++)
        {
            var r0 = ring[k];
            var r1 = ring[(k + 1) % n];
            b.color = colour;
            b.Tri(apex, r1, r0);
            b.color = colour * 0.62f;
            b.Tri(foot, r0, r1);
        }
    }
}
