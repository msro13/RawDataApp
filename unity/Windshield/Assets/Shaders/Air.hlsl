// The air between the eye and what it looks at on a clear day (27 Dec 2026,
// the user's render of an Icelandic valley): thinner than the scene's fog,
// blue nearer, the horizon's white farther, brighter toward the sun. The land
// and all that stands on it take it from here; in haze, rain or under an
// overcast the scene's own fog stands.
#ifndef WINDSHIELD_AIR
#define WINDSHIELD_AIR
// The haze a metre; 1 on a clear day, else 0; the clouds' shadows and the
// high veil of cloud, 1 by day to 0 at a low sun.
float4 _WsAir;

half3 AirWhite(float3 v, float3 sun)
{
    half toward = saturate(0.5 + 0.5 * dot(normalize(-v.xz + 1e-5), normalize(sun.xz + 1e-5)));
    return unity_FogColor.rgb * (1 + (0.08h + 0.25h * toward * toward) * _WsAir.y);
}

// The day's high veil of cloud, lit through by the sun.
half3 VeilLight(float3 v, float3 sun, half3 light)
{
    light /= max(1, max(light.r, max(light.g, light.b)));
    return lerp(AirWhite(v, sun), light * 0.95h, 0.6h);
}

// `v` toward the eye; `distance_` to it, m.
half3 ThroughAir(half3 colour, float3 v, float distance_, float3 sun)
{
    half haze = 1 - exp(-_WsAir.x * distance_ * lerp(1, 0.45, _WsAir.y));
    half3 white = AirWhite(v, sun);
    half3 blue = unity_FogColor.rgb * lerp(half3(0.34, 0.33, 0.42), half3(0.17, 0.225, 0.39), _WsAir.z);
    return lerp(colour, lerp(white, lerp(blue, white, smoothstep(0.12, 0.7, haze)), _WsAir.y), haze);
}
#endif
