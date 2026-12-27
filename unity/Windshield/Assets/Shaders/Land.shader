// The land round the airport (27 Dec 2026, the user's render of an Icelandic
// valley): the mountains, the mossy hills and the valley's floor with its
// braided river, from the maps scripts/scenery/land bakes. The maps are 12 m
// a pixel; the water's edge stays sharp nearer, being drawn where the map's
// distance to it crosses nothing, and the floor's creeks and lumps repeat.
// Clouds' shadows drift over it, the water mirrors the sky, the air between
// is Air.hlsl's, and mist hangs about the tops.
Shader "Windshield/Land"
{
    Properties
    {
        [NoScaleOffset] _ColourMap ("Colour", 2D) = "grey" {}
        [NoScaleOffset] _ShapeMap ("Normal x, z, openness", 2D) = "grey" {}
        [NoScaleOffset] _WaterMap ("Metres outside the water", 2D) = "white" {}
        [NoScaleOffset] _DetailMap ("Creeks, lumps, clouds", 2D) = "grey" {}
    }
    SubShader
    {
        // Before all that stands on it, so that hides it from the start.
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }

        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        // The maps' south-west corner, one over their size, and one over the
        // creeks' and the clouds' repeats, m (Relief.cs, surface.py).
        static const float3 kLand = float3(-25600, -30000, 1.0 / 51200);
        static const float kCreeks = 1.0 / 2400, kClouds = 1.0 / 11000;
        ENDHLSL

        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode" = "UniversalForward" }
            Cull Back
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "LowSun.hlsl"
            #include "Air.hlsl"

            TEXTURE2D(_ColourMap); SAMPLER(sampler_ColourMap);
            TEXTURE2D(_ShapeMap); SAMPLER(sampler_ShapeMap);
            TEXTURE2D(_WaterMap); SAMPLER(sampler_WaterMap);
            TEXTURE2D(_DetailMap); SAMPLER(sampler_DetailMap);
            half4 _WsSkyTop, _WsSkyHorizon, _WsSkyMid;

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

            half4 Frag(Varyings i) : SV_Target
            {
                float2 p = i.positionWS.xz;
                float2 uv = (p - kLand.xy) * kLand.z;
                half3 albedo = SAMPLE_TEXTURE2D(_ColourMap, sampler_ColourMap, uv).rgb;
                half3 shape = SAMPLE_TEXTURE2D(_ShapeMap, sampler_ShapeMap, uv).rgb;
                float outside = (SAMPLE_TEXTURE2D(_WaterMap, sampler_WaterMap, uv).r - 0.5) * 128;
                half3 near = SAMPLE_TEXTURE2D(_DetailMap, sampler_DetailMap, p * kCreeks).rgb;
                // Again, larger and turned, so its repeats do not show.
                float2 turned = float2(0.8 * p.x - 0.6 * p.y, 0.6 * p.x + 0.8 * p.y);
                half3 far = SAMPLE_TEXTURE2D(_DetailMap, sampler_DetailMap, turned * (kCreeks / 2.3)).rgb;
                float2 wind = _Time.y * float2(9, -5); // the clouds' shadows, m/s
                half cloud = SAMPLE_TEXTURE2D(_DetailMap, sampler_DetailMap, (p - wind) * kClouds + float2(0.13, 0.4)).b;

                // A pixel's size on the ground.
                float2 dx = ddx(p), dy = ddy(p);
                float px = max(0.7 * sqrt(abs(dx.x * dy.y - dx.y * dy.x)), 0.4);
                half floor_ = 1 - smoothstep(1, 9, i.positionWS.y);
                float2 home = max(float2(abs(p.x + 150) - 1700, max(-2900 - p.y, p.y - 5200)), 0);
                half wild = floor_ * smoothstep(1100, 1800, length(home) + 500 * (far.g - 0.5));

                albedo *= (0.5h + near.g) * (0.5h + far.g);
                // The creeks between the turf, some with water in them, none
                // across the river's sand.
                float creek = (near.r - 0.5) * 64, other = (far.r - 0.5) * 147 + 1 + 7 * (1 - smoothstep(0.35, 0.65, near.g));
                half bank = (1 - smoothstep(1, 9, min(creek, other))) * wild * smoothstep(25, 90, outside + 40 * near.g);
                albedo *= 1 - bank * half3(0.44, 0.55, 0.58);
                half wet = (1 - smoothstep(-px, px, creek - 0.6)) * wild * smoothstep(0.47, 0.54, far.b * 0.6h + near.b * 0.4h) * smoothstep(0, 40, outside);
                half water = 1 - smoothstep(-px, px, outside);
                albedo *= 1 - 0.45h * (1 - smoothstep(0, 14, outside)) * (1 - water) * floor_;
                water = max(water, wet * lerp(0.3h, 0.85h, _WsAir.z));

                half3 n;
                n.xz = shape.xy * 2 - 1;
                n.y = sqrt(saturate(1 - dot(n.xz, n.xz)));
                half open = shape.z;
                Light sun = GetMainLight(TransformWorldToShadowCoord(i.positionWS));
                half shade = lerp(1, smoothstep(0.45, 0.55, cloud), _WsAir.z);
                half lit = saturate(dot(n, sun.direction)) * sun.shadowAttenuation * (0.24h + 0.76h * shade) * lerp(1, 1.3h, _WsAir.z);
                half3 colour = albedo * (SampleSH(n) * open + sun.color * lit * saturate(open + 0.25h));

                float3 toEye = GetCameraPositionWS() - i.positionWS;
                float distance_ = length(toEye);
                float3 v = toEye / distance_;
                half3 white = AirWhite(v, sun.direction);
                // Still water, the sky in it: silver under a day's bright cloud.
                half nv = saturate(v.y);
                half fresnel = saturate(1.5h * (0.04h + 0.96h * pow(1 - nv, 5)));
                float3 r = float3(-v.x, abs(v.y), -v.z);
                half3 foot = HorizonToward(r, sun.direction, _WsSkyHorizon.rgb, _WsSkyMid.rgb, _WsSkyTop.rgb);
                half3 sky = lerp(foot, _WsSkyTop.rgb, saturate(r.y * 1.3));
                sky = lerp(sky, VeilLight(v, sun.direction, sun.color) * (0.7h + 0.3h * shade), 0.75h * _WsAir.z);
                sky += sun.color * pow(saturate(dot(r, sun.direction)), 24) * 0.5h;
                half3 deep = half3(0.03, 0.045, 0.05) * (0.5h + 0.5h * shade) * SampleSH(half3(0, 1, 0)) * 2;
                colour = lerp(colour, deep + sky * max(fresnel, lerp(0.35h, 0.72h, _WsAir.z)), water);

                colour = ThroughAir(colour, v, distance_, sun.direction);
                // Mist about the tops.
                half mist = smoothstep(1100, 2300, i.positionWS.y + 1500 * (far.b - 0.5) + 700 * (cloud - 0.5)) * smoothstep(8000, 24000, distance_) * 0.42h * _WsAir.y;
                colour = lerp(colour, white, mist);
                return half4(colour, 1);
            }
            ENDHLSL
        }

        Pass
        {
            Name "DepthOnly"
            Tags { "LightMode" = "DepthOnly" }
            ColorMask R
            Cull Back
            HLSLPROGRAM
            #pragma vertex DepthVert
            #pragma fragment DepthFrag
            float4 DepthVert(float4 p : POSITION) : SV_POSITION { return TransformObjectToHClip(p.xyz); }
            half4 DepthFrag() : SV_Target { return 0; }
            ENDHLSL
        }
    }
}
