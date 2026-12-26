// The sky at the hour the pilot chose: the app's three colours, the sun, and
// in dry weather a photographed evening's clouds (Clouds.png, made by
// scripts/scenery/airport/bake.py: how much darker or brighter than the sky
// they are), turned so that its sun is ours.
Shader "Windshield/WeatherSky"
{
    Properties
    {
        [NoScaleOffset] _CloudMap ("Clouds", 2D) = "grey" {}
    }
    SubShader
    {
        Tags { "RenderType"="Background" "Queue"="Background" "RenderPipeline"="UniversalPipeline" "PreviewType"="Skybox" }
        Pass
        {
            ZWrite Off
            Cull Off
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "LowSun.hlsl"
            half4 _WsSkyHorizon, _WsSkyMid, _WsSkyTop;
            float _WsRain;
            TEXTURE2D(_CloudMap);
            SAMPLER(sampler_CloudMap);
            #define CLOUD_SUN 0.604 // where the picture's sun is, across
            struct Varyings { float4 pos : SV_POSITION; float3 dir : TEXCOORD0; };
            Varyings Vert(float4 p : POSITION)
            {
                Varyings o;
                o.pos = TransformObjectToHClip(p.xyz);
                o.dir = p.xyz;
                return o;
            }
            half4 Frag(Varyings i) : SV_Target
            {
                float3 d = normalize(i.dir);
                Light sun = GetMainLight();
                float s = saturate(dot(sun.direction, d));
                float band = _WsRain > 0 ? 0.09 : sun.direction.y < 0.18 ? 0.13 : 0.25;
                half3 foot = HorizonToward(d, sun.direction, _WsSkyHorizon.rgb, _WsSkyMid.rgb, _WsSkyTop.rgb);
                half3 sky = lerp(foot, _WsSkyMid.rgb, smoothstep(0, band, d.y));
                sky = lerp(sky, _WsSkyTop.rgb, smoothstep(0.5 * band, 0.9, d.y));
                if (_WsRain <= 0)
                {
                    float2 flat = normalize(d.xz + 1e-5), way = normalize(sun.direction.xz + 1e-5);
                    // A low sun's yellow along the horizon under it.
                    float low = 1 - smoothstep(0.03, 0.2, sun.direction.y);
                    float toward = saturate(0.5 + 0.5 * dot(flat, way));
                    sky = lerp(sky, half3(1.0, 0.60, 0.22), low * 0.75 * toward * toward * exp(-max(d.y, 0) * 11));
                    float turn = atan2(flat.x * way.y - flat.y * way.x, dot(flat, way));
                    float2 uv = float2(CLOUD_SUN + turn / 6.2831853, asin(saturate(d.y)) / 1.5707963);
                    float c = SAMPLE_TEXTURE2D_LOD(_CloudMap, sampler_CloudMap, uv, 0).r;
                    sky *= exp2((c - 0.5) * 4.6 * smoothstep(0.004, 0.03, d.y));
                }
                sky += sun.color * (0.08 * pow(s, 8) + 0.32 * pow(s, 60) + 5 * pow(s, 1200));
                return half4(sky, 1);
            }
            ENDHLSL
        }
    }
}
