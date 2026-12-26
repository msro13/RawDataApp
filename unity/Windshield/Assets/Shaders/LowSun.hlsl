// The sky's foot all round at a low sun (26 Dec 2026): the app gives one
// colour for the horizon, which is the sunset's own; away from the sun the
// evening is the sky's purple and blue. The sky, the haze over the land and
// what the glass and the pavement mirror all take it from here, so they meet.
// _WsLowSun: 1 at the sun's setting to 0 with it up, in rain or under cloud.
#ifndef WINDSHIELD_LOW_SUN
#define WINDSHIELD_LOW_SUN
half _WsLowSun;

half3 HorizonToward(float3 d, float3 sun, half3 horizon, half3 mid, half3 top)
{
    half toward = saturate(0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(sun.xz + 1e-5)));
    half3 away = lerp(mid, top, 0.3h);
    return lerp(horizon, lerp(away, horizon, toward * toward), _WsLowSun * 0.9h);
}
#endif
