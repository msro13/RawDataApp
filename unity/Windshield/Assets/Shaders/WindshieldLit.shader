// The scenery's lit surfaces since round D (13 Dec 2026): its texture times
// its colour times the mesh's vertex colours, so one material draws a whole
// town, a field of every crop or every airliner's livery in one mesh. The
// sun with its shadows, the sky's ambient light, a glint (_Specular,
// _Smoothness) and the sky mirrored by the Fresnel law (_Reflect: water,
// glass, an airliner's paint), and the fog, as URP's Simple Lit has them.
// The sky it mirrors is worked out here, not sampled: its zenith and
// horizon are the globals _WsSkyTop and _WsSkyHorizon, which Windshield.cs
// sets with the weather (an overcast's grey), and a glow toward the sun.
//
// The airport's own look (26 Dec 2026, the user: scenery "more like the one on
// the screenshots"), from the art scripts/scenery/airport bakes, by keyword:
//   _WS_SURFACE  the ground beside the runway: a scan repeated every _Tile m
//                (twice, at two sizes, so it shows no pattern) by the runway's
//                own metres, slabs with their joints and tones (_Slab), worn
//                paint (_Wear), and _ApronMap's wear, shade and floodlight;
//   _WS_BAKED    the terminal's walls and roofs: Blender's shade and night
//                light in _BakeMap by the second uv, lamps in the vertices' alpha;
//   _WS_GLASS    its glass: the rooms behind it, the frames in the alpha.
// Everything else on the apron takes the floodlight from _ApronMap too.
// _WsNight, 0 by day to 1 by dusk, lights all of it.
Shader "Windshield/Lit"
{
    Properties
    {
        [MainTexture] _BaseMap ("Texture", 2D) = "white" {}
        [MainColor] _BaseColor ("Colour", Color) = (1, 1, 1, 1)
        _Specular ("Glint", Range(0, 1)) = 0
        _Smoothness ("Smoothness", Range(0, 1)) = 0.2
        _Reflect ("Sky mirrored", Range(0, 1)) = 0
        _Pavement ("Wet pavement", Float) = 0
        [NoScaleOffset] _ApronMap ("Wear, shade, floodlight", 2D) = "black" {}
        [NoScaleOffset] _BakeMap ("Baked shade, night light", 2D) = "white" {}
        _Tile ("Scan's size, m", Float) = 10
        _Slab ("Slab across, along, tone, joint", Vector) = (0, 0, 0, 0)
        _Wear ("Paint worn off", Range(0, 1)) = 0
        _Windows ("Windows lit at night", Range(0, 1)) = 0
        // The ground's layers: painted in their order (Surface, WindshieldBuild.cs).
        _Pull ("Nearer than it is, for the depth", Float) = 0
        _ZWrite ("Writes the depth", Float) = 1
        // 2: only what faces the eye; 0: both sides, as the replay's aircraft needs.
        [Enum(UnityEngine.Rendering.CullMode)] _Cull ("Cull", Float) = 2
    }
    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }

        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        CBUFFER_START(UnityPerMaterial)
            float4 _BaseMap_ST;
            half4 _BaseColor;
            half _Specular;
            half _Smoothness;
            half _Reflect;
            half _Pavement;
            float _Tile;
            float4 _Slab;
            half _Wear;
            half _Windows;
            float _Pull;
            float _ZWrite;
            float _Cull;
        CBUFFER_END
        TEXTURE2D(_BaseMap);
        SAMPLER(sampler_BaseMap);
        TEXTURE2D(_ApronMap);
        SAMPLER(sampler_ApronMap);
        TEXTURE2D(_BakeMap);
        SAMPLER(sampler_BakeMap);
        // The ground _ApronMap covers, in the runway's frame: its corner and
        // one over its size, m (GROUND in scripts/scenery/airport/bake.py).
        static const float4 kApron = float4(-600, -160, 1.0 / 768, 1.0 / 3584);
        // The floodlights' colour and strength.
        static const half3 kFlood = half3(1.75, 1.5, 1.15);
        half _WsNight;
        half4 _WsSkyTop;
        half4 _WsSkyHorizon;
        half _WsRain;
        ENDHLSL

        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode" = "UniversalForward" }
            Cull [_Cull]
            Offset [_Pull], [_Pull]
            ZWrite [_ZWrite]
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
            #pragma multi_compile_fog
            #pragma multi_compile_instancing
            #pragma shader_feature_local _ _WS_SURFACE _WS_BAKED _WS_GLASS
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "LowSun.hlsl"
            #include "Air.hlsl"
            half4 _WsSkyMid;

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS : NORMAL;
                float2 uv : TEXCOORD0;
                float2 baked : TEXCOORD1;
                half4 color : COLOR;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
                float3 positionWS : TEXCOORD1;
                half3 normalWS : TEXCOORD2;
                half4 color : COLOR;
                half fog : TEXCOORD3;
                float2 site : TEXCOORD4; // the runway's metres, or the baked uv
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            Varyings Vert(Attributes i)
            {
                Varyings o = (Varyings)0;
                UNITY_SETUP_INSTANCE_ID(i);
                UNITY_TRANSFER_INSTANCE_ID(i, o);
                VertexPositionInputs p = GetVertexPositionInputs(i.positionOS.xyz);
                o.positionCS = p.positionCS;
                o.positionWS = p.positionWS;
                o.normalWS = TransformObjectToWorldNormal(i.normalOS);
                o.uv = TRANSFORM_TEX(i.uv, _BaseMap);
                #if defined(_WS_SURFACE)
                    o.site = i.positionOS.xz;
                #elif defined(_WS_BAKED)
                    o.site = i.baked;
                #else
                    o.site = p.positionWS.xz;
                #endif
                // The vertex colours are sRGB, as a material's are given.
                o.color = i.color;
                #if !defined(UNITY_COLORSPACE_GAMMA)
                    o.color.rgb = SRGBToLinear(i.color.rgb);
                #endif
                o.fog = ComputeFogFactor(p.positionCS.z);
                return o;
            }

            float Hash(float2 c)
            {
                c = frac(c * float2(0.1031, 0.1130));
                c += dot(c, c.yx + 33.33);
                return frac((c.x + c.y) * c.x);
            }

            // The ground's colour at q (the runway's metres) in tint.
            half3 Surface(float2 q, half3 tint, half worn)
            {
                half3 near = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, q / _Tile).rgb;
                float2 r = float2(0.809 * q.x - 0.588 * q.y, 0.588 * q.x + 0.809 * q.y);
                half3 far = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, r / (_Tile * 4.3) + 0.31).rgb;
                // Where a scan is a few pixels across, its repeats would show as
                // a grid: its plain tone instead (its mean is a half).
                float2 dx = ddx(q), dy = ddy(q);
                float across = _Tile / sqrt(abs(dx.x * dy.y - dx.y * dy.x) + 1e-8);
                near = lerp(0.5h, near, smoothstep(12, 60, across));
                far = lerp(0.5h, far, smoothstep(12, 60, across * 4.3));
                half3 grain = near * 2 * lerp(1, far * 2, 0.75h);
                if (_Wear > 0)
                {
                    // Paint keeps its colour where it holds, and shows the
                    // dark asphalt where the grain is low.
                    half gone = _Wear * (1 - smoothstep(0.5h, 0.95h, grain.g));
                    tint = lerp(tint * lerp(1, grain, 0.35h), half3(0.045, 0.045, 0.047), gone);
                }
                else tint *= grain;
                if (_Slab.x > 0)
                {
                    float2 s = q / _Slab.xy;
                    tint *= 1 + (Hash(floor(s) + 7) - 0.5) * _Slab.z;
                    float2 off = abs(frac(s - 0.5) - 0.5) * _Slab.xy;
                    float2 px = fwidth(q) + 0.001;
                    float2 joint = saturate((0.05 + px - off) / px) * saturate(0.11 / px);
                    tint *= 1 - _Slab.w * max(joint.x, joint.y);
                }
                return tint * worn * 2;
            }

            half4 Frag(Varyings i, FRONT_FACE_TYPE face : FRONT_FACE_SEMANTIC) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(i);
                half3 albedo = _BaseColor.rgb * i.color.rgb;
                half shade = 1, flood = 0, mirror = _Reflect;
                half3 glow = 0;
                #if defined(_WS_SURFACE)
                    half3 site = SAMPLE_TEXTURE2D(_ApronMap, sampler_ApronMap, (i.site - kApron.xy) * kApron.zw).rgb;
                    albedo = Surface(i.site, albedo, site.r);
                    shade = site.g;
                    flood = site.b * site.b;
                    // Worn, dark and oily places shine more at a low angle.
                    mirror *= saturate(1.6h - site.r * 1.6h + 0.45h) * (1 - 0.65h * _WsLowSun);
                #elif defined(_WS_BAKED)
                    half3 baked = SAMPLE_TEXTURE2D(_BakeMap, sampler_BakeMap, i.site).rgb;
                    albedo *= SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv).rgb * 2;
                    shade = baked.r;
                    flood = baked.g * baked.g;
                    glow = i.color.rgb * (1 - i.color.a) * (0.25h + 2.6h * _WsNight);
                #elif defined(_WS_GLASS)
                    half4 room = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv);
                    glow = room.rgb * i.color.rgb * (1 - room.a) * lerp(0.10h, 3.2h, _WsNight);
                    albedo = lerp(half3(0.012, 0.016, 0.02), half3(0.32, 0.33, 0.34), room.a);
                    mirror *= (1 - 0.8h * room.a) * lerp(0.8h, 0.3h, _WsNight);
                #else
                    half3 pane = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv).rgb;
                    albedo *= pane;
                    flood = SAMPLE_TEXTURE2D_LOD(_ApronMap, sampler_ApronMap, (i.site - kApron.xy) * kApron.zw, 0).b;
                    flood *= flood * 0.8h;
                    if (_Windows * _WsNight > 0)
                    {
                        // A window by its cell of the texture, some lit, warm or cool.
                        float h = Hash(floor(i.uv) + floor(i.positionWS.xz / 40));
                        half dark = 1 - smoothstep(0.03h, 0.16h, pane.g);
                        glow = dark * step(h, _Windows) * _WsNight * lerp(half3(1, 0.62, 0.3), half3(0.9, 0.95, 1), frac(h * 37)) * (0.35h + frac(h * 91));
                    }
                #endif
                half3 n = normalize(i.normalWS) * IS_FRONT_VFACE(face, 1, -1);
                float4 shadowCoord = TransformWorldToShadowCoord(i.positionWS);
                Light sun = GetMainLight(shadowCoord);
                half lit = saturate(dot(n, sun.direction)) * sun.shadowAttenuation * sun.distanceAttenuation;
                lit *= lerp(1, shade, 0.35h);
                half3 colour = albedo * (SampleSH(n) * shade + sun.color * lit + kFlood * flood * _WsNight) + glow;

                half3 v = SafeNormalize(GetWorldSpaceViewDir(i.positionWS));
                if (_Specular > 0)
                {
                    half3 h = SafeNormalize(sun.direction + v);
                    half power = exp2(10 * _Smoothness + 1);
                    colour += sun.color * lit * _Specular * pow(saturate(dot(n, h)), power) * (power + 8) / 8 * 0.04;
                }
                if (mirror > 0)
                {
                    half nv = saturate(dot(n, v));
                    half fresnel = 0.04 + 0.96 * pow(1 - nv, 5);
                    half3 r = reflect(-v, n);
                    half up = saturate(r.y);
                    half3 foot = HorizonToward(r, sun.direction, _WsSkyHorizon.rgb, _WsSkyMid.rgb, _WsSkyTop.rgb);
                    #if defined(_WS_SURFACE)
                        // Rough ground mirrors the whole dusk, not its brightest line.
                        foot = lerp(foot, 1.4h * _WsSkyTop.rgb, 0.75h * _WsLowSun);
                    #endif
                    half3 sky = lerp(foot, _WsSkyTop.rgb, saturate(pow(up, 0.6h) * 1.1h));
                    // Below the horizon: the ground's dim colour.
                    sky = lerp(sky, foot * 0.35h, saturate(-r.y * 6));
                    sky += sun.color * pow(saturate(dot(r, sun.direction)), 64) * _Smoothness * 0.8h;
                    colour = lerp(colour, sky, saturate(fresnel * 1.5h) * mirror * lerp(1, shade, 0.7h));
                }
                if (_Pavement * _WsRain > 0)
                {
                    half ripple = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.positionWS.xz * float2(0.07, 0.43)).r;
                    half pool = smoothstep(0.1, 0.42, ripple);
                    half grazing = pow(1 - saturate(dot(n, v)), 5);
                    half along = abs(i.positionWS.x + 0.0010472 * i.positionWS.z + (pool - 0.5) * 0.45);
                    half trace = max(exp(-along * 2.4), exp(-abs(along - 44) * 1.3));
                    half glint = trace * pow(saturate(sin(i.positionWS.z * 0.418879)), 3);
                    half3 reflection = _WsSkyHorizon.rgb * (0.6 * grazing) + half3(1.4, 1.2, 0.9) * glint;
                    colour = lerp(colour * (1 - 0.27 * _WsRain), reflection, _WsRain * (0.12 + 0.32 * pool));
                }
                colour = _WsAir.y > 0.5
                    ? ThroughAir(colour, v, distance(GetCameraPositionWS(), i.positionWS), sun.direction)
                    : MixFog(colour, i.fog);
                return half4(colour, 1);
            }
            ENDHLSL
        }

        Pass
        {
            Name "ShadowCaster"
            Tags { "LightMode" = "ShadowCaster" }
            ZWrite On
            ZTest LEqual
            ColorMask 0
            Cull [_Cull]
            HLSLPROGRAM
            #pragma vertex ShadowVert
            #pragma fragment ShadowFrag
            #pragma multi_compile_instancing
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"

            float3 _LightDirection;

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS : NORMAL;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            float4 ShadowVert(Attributes i) : SV_POSITION
            {
                UNITY_SETUP_INSTANCE_ID(i);
                float3 positionWS = TransformObjectToWorld(i.positionOS.xyz);
                float3 normalWS = TransformObjectToWorldNormal(i.normalOS);
                float4 positionCS = TransformWorldToHClip(ApplyShadowBias(positionWS, normalWS, _LightDirection));
                #if UNITY_REVERSED_Z
                    positionCS.z = min(positionCS.z, UNITY_NEAR_CLIP_VALUE);
                #else
                    positionCS.z = max(positionCS.z, UNITY_NEAR_CLIP_VALUE);
                #endif
                return positionCS;
            }

            half4 ShadowFrag() : SV_Target { return 0; }
            ENDHLSL
        }

        Pass
        {
            Name "DepthOnly"
            Tags { "LightMode" = "DepthOnly" }
            Offset [_Pull], [_Pull]
            ZWrite [_ZWrite]
            ColorMask R
            Cull [_Cull]
            HLSLPROGRAM
            #pragma vertex DepthVert
            #pragma fragment DepthFrag
            #pragma multi_compile_instancing

            struct Attributes
            {
                float4 positionOS : POSITION;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            float4 DepthVert(Attributes i) : SV_POSITION
            {
                UNITY_SETUP_INSTANCE_ID(i);
                return TransformObjectToHClip(i.positionOS.xyz);
            }

            half4 DepthFrag() : SV_Target { return 0; }
            ENDHLSL
        }
    }
}
