// The clouds' puffs (Clouds.cs, round D, 13 Dec 2026): each a soft disc
// turned to face the eye, shaded as the ball of vapour it stands for (lit on
// the sun's side, its own and its cloud's, grey under its shadow, darker
// toward the cloud's flat base, where it is cut off), its thin edges bright
// against the sun (the silver lining), fogged with the land.
//
// Each corner of a puff carries: its centre (position), the corner (uv, -1
// to 1), the puff's radius, the cloud's base and depth, m (uv2: x, y, z),
// which way the puff lies from its cloud's middle (normal), and its tint and
// opacity (colour); uv2's w how far up from the base it fades in, m.
Shader "Windshield/Cloud"
{
    Properties
    {
        [MainTexture] _BaseMap ("Puff", 2D) = "white" {}
        _LitColor ("Sunlit", Color) = (1, 0.98, 0.95, 1)
        _ShadeColor ("Shaded", Color) = (0.55, 0.6, 0.68, 1)
        _BaseShade ("Under the base", Color) = (0.42, 0.45, 0.52, 1)
    }
    SubShader
    {
        Tags { "RenderType" = "Transparent" "Queue" = "Transparent" "RenderPipeline" = "UniversalPipeline" "IgnoreProjector" = "True" }
        Pass
        {
            Name "Cloud"
            Tags { "LightMode" = "UniversalForward" }
            Blend One OneMinusSrcAlpha
            ZWrite Off
            Cull Off
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "Air.hlsl"

            CBUFFER_START(UnityPerMaterial)
                float4 _BaseMap_ST;
                half4 _LitColor;
                half4 _ShadeColor;
                half4 _BaseShade;
            CBUFFER_END
            TEXTURE2D(_BaseMap);
            SAMPLER(sampler_BaseMap);
            half _WsCloudLight;

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS : NORMAL;
                float2 corner : TEXCOORD0;
                float4 puff : TEXCOORD1;
                half4 color : COLOR;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 corner : TEXCOORD0;
                float3 positionWS : TEXCOORD1;
                float4 puff : TEXCOORD2;
                half3 side : TEXCOORD3;
                half4 color : COLOR;
                half fog : TEXCOORD4;
                float3 right : TEXCOORD5;
                float3 up : TEXCOORD6;
            };

            Varyings Vert(Attributes i)
            {
                Varyings o = (Varyings)0;
                float3 centre = TransformObjectToWorld(i.positionOS.xyz);
                float3 right = UNITY_MATRIX_I_V._m00_m10_m20;
                float3 up = UNITY_MATRIX_I_V._m01_m11_m21;
                float3 p = centre + (right * i.corner.x + up * i.corner.y) * i.puff.x;
                o.positionWS = p;
                o.positionCS = TransformWorldToHClip(p);
                o.corner = i.corner;
                o.puff = i.puff;
                o.side = i.normalOS;
                o.color = i.color;
                #if !defined(UNITY_COLORSPACE_GAMMA)
                    o.color.rgb = SRGBToLinear(i.color.rgb);
                #endif
                o.fog = ComputeFogFactor(o.positionCS.z);
                o.right = right;
                o.up = up;
                return o;
            }

            half4 Frag(Varyings i) : SV_Target
            {
                half density = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.corner * 0.5 + 0.5).r;
                half alpha = density * i.color.a;
                // Cut off flat at the cloud's base, softly.
                alpha *= smoothstep(i.puff.y, i.puff.y + i.puff.w, i.positionWS.y);
                float3 toEye = GetCameraPositionWS() - i.positionWS;
                float dist = length(toEye);
                // Faded where the eye is about to go through it.
                alpha *= saturate((dist - 60) / 400);
                clip(alpha - 0.004);

                Light sun = GetMainLight();
                float3 v = toEye / dist;
                // The ball the puff stands for: its normal where this pixel is.
                float r2 = saturate(dot(i.corner, i.corner));
                float3 n = normalize(i.right * i.corner.x + i.up * i.corner.y + v * sqrt(1 - r2));
                half own = saturate(dot(n, sun.direction) * 0.5 + 0.5);
                half cloud = saturate(dot(i.side, sun.direction) * 0.5 + 0.5);
                half light = saturate(own * 0.55 + cloud * 0.65 - 0.12);
                half3 colour = lerp(_ShadeColor.rgb * _WsCloudLight, _LitColor.rgb * sun.color, light);
                // Darker toward the base, where the cloud's own shadow lies.
                half height = saturate((i.positionWS.y - i.puff.y) / max(1, i.puff.z));
                colour = lerp(_BaseShade.rgb * _WsCloudLight, colour, smoothstep(0, 0.55, height));
                colour *= i.color.rgb;
                // The silver lining: thin vapour against the sun shines.
                half against = pow(saturate(dot(-v, sun.direction)), 6);
                colour += sun.color * against * (1 - density) * 0.9;
                colour = _WsAir.y > 0.5
                    ? lerp(colour, AirWhite(v, sun.direction), 1 - exp(-_WsAir.x * dist * 0.4))
                    : MixFog(colour, i.fog);
                return half4(colour * alpha, alpha);
            }
            ENDHLSL
        }
    }
}
