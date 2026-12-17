// The scenery's lit surfaces since round D (13 Dec 2026): its texture times
// its colour times the mesh's vertex colours, so one material draws a whole
// town, a field of every crop or every airliner's livery in one mesh. The
// sun with its shadows, the sky's ambient light, a glint (_Specular,
// _Smoothness) and the sky mirrored by the Fresnel law (_Reflect: water,
// glass, an airliner's paint), and the fog, as URP's Simple Lit has them.
// The sky it mirrors is worked out here, not sampled: its zenith and
// horizon are the globals _WsSkyTop and _WsSkyHorizon, which Windshield.cs
// sets with the weather (an overcast's grey), and a glow toward the sun.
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
        CBUFFER_END
        TEXTURE2D(_BaseMap);
        SAMPLER(sampler_BaseMap);
        half4 _WsSkyTop;
        half4 _WsSkyHorizon;
        half _WsRain;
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
            #pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
            #pragma multi_compile_fog
            #pragma multi_compile_instancing
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS : NORMAL;
                float2 uv : TEXCOORD0;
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
                // The vertex colours are sRGB, as a material's are given.
                o.color = i.color;
                #if !defined(UNITY_COLORSPACE_GAMMA)
                    o.color.rgb = SRGBToLinear(i.color.rgb);
                #endif
                o.fog = ComputeFogFactor(p.positionCS.z);
                return o;
            }

            half4 Frag(Varyings i) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(i);
                half3 albedo = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv).rgb * _BaseColor.rgb * i.color.rgb;
                half3 n = normalize(i.normalWS);
                float4 shadowCoord = TransformWorldToShadowCoord(i.positionWS);
                Light sun = GetMainLight(shadowCoord);
                half lit = saturate(dot(n, sun.direction)) * sun.shadowAttenuation * sun.distanceAttenuation;
                half3 colour = albedo * (SampleSH(n) + sun.color * lit);

                half3 v = SafeNormalize(GetWorldSpaceViewDir(i.positionWS));
                if (_Specular > 0)
                {
                    half3 h = SafeNormalize(sun.direction + v);
                    half power = exp2(10 * _Smoothness + 1);
                    colour += sun.color * lit * _Specular * pow(saturate(dot(n, h)), power) * (power + 8) / 8 * 0.04;
                }
                if (_Reflect > 0)
                {
                    half nv = saturate(dot(n, v));
                    half fresnel = 0.04 + 0.96 * pow(1 - nv, 5);
                    half3 r = reflect(-v, n);
                    half up = saturate(r.y);
                    half3 sky = lerp(_WsSkyHorizon.rgb, _WsSkyTop.rgb, saturate(pow(up, 0.6h) * 1.1h));
                    // Below the horizon: the ground's dim colour.
                    sky = lerp(sky, _WsSkyHorizon.rgb * 0.35h, saturate(-r.y * 6));
                    sky += sun.color * pow(saturate(dot(r, sun.direction)), 64) * _Smoothness * 0.8h;
                    colour = lerp(colour, sky, saturate(fresnel * 1.5h) * _Reflect);
                }
                if (_Pavement * _WsRain > 0)
                {
                    half ripple = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.positionWS.xz * float2(0.07, 0.43)).r;
                    half pool = smoothstep(0.02, 0.065, ripple);
                    half grazing = pow(1 - saturate(dot(n, v)), 5);
                    half along = abs(i.positionWS.x + 0.0010472 * i.positionWS.z + (pool - 0.5) * 0.45);
                    half trace = max(exp(-along * 2.4), exp(-abs(along - 44) * 1.3));
                    half glint = trace * pow(saturate(sin(i.positionWS.z * 0.418879)), 3);
                    half3 reflection = _WsSkyHorizon.rgb * (0.6 * grazing) + half3(1.4, 1.2, 0.9) * glint;
                    colour = lerp(colour * (1 - 0.27 * _WsRain), reflection, _WsRain * (0.12 + 0.32 * pool));
                }
                colour = MixFog(colour, i.fog);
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
            Cull Back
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
            ZWrite On
            ColorMask R
            Cull Back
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
