// The land's height round the airport, m, at x east and z north of the
// threshold: the valley and mountains scripts/scenery/land bakes (27 Dec 2026,
// the user: the scenery "further away from the airport to look like the
// render", an Icelandic valley), clear of every way onto the final that
// Setup offers and low under a go-around (relief.py's ceiling, checked by
// components/__tests__/unityLand.test.ts). The meshes the camera sees are
// WindshieldBuild.Nature's; this is for what stands on them.
using UnityEngine;

public static class Relief
{
    // LandHeight.bytes: N x N samples, dm, from the south-west corner.
    const int N = 513;
    public const float X0 = -25600f, Z0 = -30000f, Size = 51200f;

    static byte[] samples;

    static float At(int i, int j)
    {
        int k = 2 * (Mathf.Clamp(j, 0, N - 1) * N + Mathf.Clamp(i, 0, N - 1));
        return 0.1f * (samples[k] | (samples[k + 1] << 8));
    }

    public static float Height(float x, float z)
    {
        samples ??= Resources.Load<TextAsset>("LandHeight").bytes;
        float u = (x - X0) / Size * (N - 1), v = (z - Z0) / Size * (N - 1);
        int i = Mathf.FloorToInt(u), j = Mathf.FloorToInt(v);
        return Mathf.Lerp(Mathf.Lerp(At(i, j), At(i + 1, j), u - i), Mathf.Lerp(At(i, j + 1), At(i + 1, j + 1), u - i), v - j);
    }

    // The valley's floor at (x, z): flat enough for a field, a house or a road
    // laid at the ground's level.
    public static bool Flat(float x, float z) => Height(x, z) < 0.05f;

    // How far outside the airport's own country, m: its fields, its towns and
    // its roads. relief.py's home, and Land.shader's, are the same.
    public static float Home(float x, float z)
    {
        float across = Mathf.Max(Mathf.Abs(x + 150f) - 1700f, 0f);
        float along = Mathf.Max(-2900f - z, z - 5200f, 0f);
        return Mathf.Sqrt(across * across + along * along);
    }
}
