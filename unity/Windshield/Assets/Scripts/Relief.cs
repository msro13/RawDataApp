// The land's height round the airport, m, at x east and z north of the
// threshold: the mountains of round B (9 Dec 2026, the user: more high
// terrain round the airport), laid out as outside/three/surroundings.ts's
// hillHeight. The build's terrain is made from it (WindshieldBuild.Nature),
// and the landscape (Landscape.cs) keeps its fields, towns and roads where it
// is flat: the basin round the airport, flat to 12 km since the scenery's
// round D (13 Dec 2026), where the gentle roll of before had been from 4 km,
// and to 30 km along the final, so its fields reach the horizon.
using UnityEngine;

public static class Relief
{
    public const float MountainM = 1900f;
    const float AheadM = 520f;
    // The terrain's own level (its object stands 0.1 m under the runway).
    public const float GroundY = -0.1f;

    static float Smooth(float e0, float e1, float x)
    {
        float t = Mathf.Clamp01((x - e0) / (e1 - e0));
        return t * t * (3f - 2f * t);
    }

    // From 5 km abeam and 11 km ahead and behind the runway's middle; none
    // within 18° of the final's course (the game starts at most 15 NM out,
    // 3 NM to its side), fully there from 50°; at most 520 m straight ahead,
    // where a go-around climbs to 3,000 ft; gone by the terrain's edges.
    public static float Height(float x, float z)
    {
        float a = z - 1500f;
        float d = Mathf.Sqrt(a * a + x * x);
        float theta = Mathf.Atan2(x, a); // 0 ahead, ±π back down the approach
        float across = Mathf.Abs(Mathf.Sin(theta));
        float inner = 11000f - 6000f * across * across;
        float edge = Mathf.Max(Mathf.Abs(x), Mathf.Abs(a));
        float envelope = Smooth(inner, inner + 4000f, d) * (1f - Smooth(14500f, 19500f, edge));
        float offApproach = Smooth(18f * Mathf.Deg2Rad, 50f * Mathf.Deg2Rad, Mathf.PI - Mathf.Abs(theta));
        float offAhead = Mathf.Lerp(AheadM / MountainM, 1f, Smooth(10f * Mathf.Deg2Rad, 40f * Mathf.Deg2Rad, Mathf.Abs(theta)));
        float hills = 0f;
        if (envelope * offApproach * offAhead > 0f)
        {
            // Ridged noise: sharp crests over broad valleys.
            float n = 0f, amp = 1f, sum = 0f, f = 1f / 9000f;
            for (int o = 0; o < 5; o++)
            {
                float p = 1f - Mathf.Abs(2f * Mathf.PerlinNoise(x * f + 31.7f + o * 7.1f, z * f + 12.9f + o * 3.3f) - 1f);
                n += p * p * amp;
                sum += amp;
                amp *= 0.5f;
                f *= 2.1f;
            }
            n /= sum;
            hills = MountainM * envelope * offApproach * offAhead * Mathf.Pow(Smooth(0.22f, 0.8f, n), 1.2f);
        }
        // A gentle roll beyond the basin; down the final, the plain's
        // farmland flat on to 30 km, as far as the game starts (15 NM).
        float alongFinal = a < 0f ? 1f - Smooth(5000f, 8000f, Mathf.Abs(x)) : 0f;
        float rollFrom = Mathf.Lerp(12000f, 30000f, alongFinal);
        float roll = Smooth(rollFrom, rollFrom + 4000f, d) * 18f * Mathf.PerlinNoise(x / 1800f + 5.5f, z / 1800f + 9.1f);
        return hills + roll;
    }

    // Flat enough at (x, z) for a field, a house or a road laid at the
    // ground's level.
    public static bool Flat(float x, float z) => Height(x, z) < 0.05f;
}
