// The airport lake and the water on final. Mirrored by three/water.ts.
// Water.bytes stores periodic slopes (RG), distance to shore (B), canopy
// height (A), and the skyline in the last row of A (WindshieldBuild.Water).
Shader "Windshield/Water"
{
    Properties
    {
        [NoScaleOffset] _Water ("Slopes, bank and trees", 2D) = "grey" {}
        [NoScaleOffset] _Sky ("Day panorama", 2D) = "grey" {}
    }
    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" }
            // Painted after the grass and gravel, behind standing objects.
            ZWrite Off
            Offset -1, -1
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "LowSun.hlsl"
            #include "Air.hlsl"

            TEXTURE2D(_Water); SAMPLER(sampler_Water);
            TEXTURE2D(_Sky); SAMPLER(sampler_Sky);
            half4 _WsSkyTop, _WsSkyHorizon, _WsSkyMid;
            float _WsRain, _WsWaterTime;
            float4 _WsWaterWind; // downwind x,z, strength, sky (1 panorama, 0 preset, -1 grey)

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 positionWS : TEXCOORD0;
            };

            Varyings Vert(float4 p : POSITION)
            {
                Varyings o;
                o.positionWS = TransformObjectToWorld(p.xyz);
                o.positionCS = TransformWorldToHClip(o.positionWS);
                return o;
            }

            float2 Slopes(float2 uv)
            {
                return SAMPLE_TEXTURE2D(_Water, sampler_Water, uv).rg - 0.5;
            }

            float2 Bank(float2 p)
            {
                float2 uv = (p + float2(0, 1024)) / float2(2048, 4096);
                return SAMPLE_TEXTURE2D(_Water, sampler_Water, uv).ba * float2(192, 24);
            }

            half4 Frag(Varyings i) : SV_Target
            {
                float2 p = i.positionWS.xz;
                float2 wind = _WsWaterWind.xy, side = float2(wind.y, -wind.x);
                float2 tile = float2(dot(p, wind), dot(p, side) * 0.42);
                float time = _WsWaterTime * (0.55 + 0.65 * _WsWaterWind.z);
                float2 variation = Slopes(p * 0.00019);
                float2 swell = Slopes((tile + variation * 32 - time * float2(4.1, 0.16)) / 680);
                float2 chop = Slopes((tile + swell * 3.2 - time * float2(2.3, -0.21)) / 121);
                float2 fine = Slopes((tile + chop * 0.55 - time * float2(1.1, 0.12)) / 26);
                float strength = (0.14 + 0.23 * _WsWaterWind.z + 0.1 * _WsRain) * (1 + 1.65 * variation.x);
                float2 slope = (0.42 * swell + 0.76 * chop + fine) * strength;
                float2 tilt = wind * slope.x + side * slope.y;
                float3 n = normalize(float3(tilt.x, 1, tilt.y));
                float3 toEye = GetCameraPositionWS() - i.positionWS;
                float3 v = normalize(toEye);
                float3 r = reflect(-v, n);
                float up = saturate(r.y);
                half fresnel = 0.02 + 0.98 * pow(1 - saturate(abs(dot(n, v))), 5);

                // Two steps along the reflected ray, testing against the
                // heights of the trees on the bank.
                float distanceM = Bank(p).x;
                float t = distanceM + 12;
                float2 bank = Bank(p + r.xz * t);
                float t2 = t + bank.x;
                float canopy = max(bank.y - t * up, Bank(p + r.xz * t2).y - t2 * up);
                half shade = smoothstep(0, 5, canopy) * (1 - smoothstep(90, 180, distanceM));

                Light sun = GetMainLight(TransformWorldToShadowCoord(i.positionWS));
                float bearing = atan2(r.x, r.z) / (2 * PI);
                float ridge = SAMPLE_TEXTURE2D_LOD(_Water, sampler_Water, float2(bearing, 1 - 0.5 / 512), 0).a * 0.25;
                half3 mid = _WsWaterWind.w != 0 ? lerp(_WsSkyHorizon.rgb, _WsSkyTop.rgb, 0.6) : _WsSkyMid.rgb;
                half3 sky;
                if (_WsWaterWind.w > 0)
                {
                    float2 uv = float2(0.25 + bearing, 0.5 + asin(up) / PI);
                    sky = SAMPLE_TEXTURE2D_LOD(_Sky, sampler_Sky, uv, 0).rgb;
                }
                else
                {
                    half3 foot = HorizonToward(r, sun.direction, _WsSkyHorizon.rgb, mid, _WsSkyTop.rgb);
                    half band = _WsRain > 0 ? 0.09 : sun.direction.y < 0.18 ? 0.13 : 0.25;
                    sky = lerp(lerp(foot, mid, smoothstep(0, band, up)), _WsSkyTop.rgb, smoothstep(0.5 * band, 0.9, up));
                }
                half hills = smoothstep(-0.033, 0.042, r.y - ridge);
                half3 reflected = lerp(mid * half3(0.21, 0.32, 0.34), sky, hills) * (1 - 0.84 * shade);
                half shallow = 1 - smoothstep(0, 76, distanceM + variation.x * 32);
                half3 bed = lerp(half3(0.012, 0.097, 0.13), half3(0.135, 0.355, 0.265), shallow) * _WsSkyHorizon.rgb;
                half3 water = lerp(bed, reflected, fresnel * 0.79);
                float alignment = saturate(dot(r, sun.direction));
                half glint = 8 * pow(alignment, 1900) + 0.18 * pow(alignment, 55);
                if (_WsWaterWind.w >= 0) water += glint * sun.color * (1 - shade) * sun.shadowAttenuation;
                return half4(ThroughAir(water, v, length(toEye), sun.direction), 1);
            }
            ENDHLSL
        }
    }
}
