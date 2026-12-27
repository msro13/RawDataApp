// What the replay draws see-through (Replay.cs): the tyres' smoke, the spray
// and the aircraft's shade under a cloud, soft by their texture's grey; the
// personal best, a clear blue aircraft. In the scenery's air.
Shader "Windshield/Haze"
{
    Properties
    {
        [MainTexture] _BaseMap ("How thick", 2D) = "white" {}
        [MainColor] _BaseColor ("Colour", Color) = (1, 1, 1, 1)
        _Lit ("Lit by the sun and the sky", Range(0, 1)) = 0
        [Enum(UnityEngine.Rendering.CullMode)] _Cull ("Cull", Float) = 0
    }
    SubShader
    {
        Tags { "RenderType" = "Transparent" "RenderPipeline" = "UniversalPipeline" "Queue" = "Transparent" }
        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode" = "UniversalForward" }
            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off
            Cull [_Cull]
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "Air.hlsl"
            CBUFFER_START(UnityPerMaterial)
                float4 _BaseMap_ST;
                half4 _BaseColor;
                half _Lit;
                float _Cull;
            CBUFFER_END
            TEXTURE2D(_BaseMap);
            SAMPLER(sampler_BaseMap);

            struct Attributes
            {
                float4 positionOS : POSITION;
                float2 uv : TEXCOORD0;
                half4 color : COLOR;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
                float3 positionWS : TEXCOORD1;
                half opacity : TEXCOORD2;
                half fog : TEXCOORD3;
            };

            Varyings Vert(Attributes i)
            {
                Varyings o;
                VertexPositionInputs p = GetVertexPositionInputs(i.positionOS.xyz);
                o.positionCS = p.positionCS;
                o.positionWS = p.positionWS;
                o.uv = i.uv;
                o.opacity = i.color.a;
                o.fog = ComputeFogFactor(p.positionCS.z);
                return o;
            }

            half4 Frag(Varyings i) : SV_Target
            {
                half thick = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv).r * i.opacity * _BaseColor.a;
                Light sun = GetMainLight();
                half3 light = SampleSH(half3(0, 1, 0)) + sun.color * 0.45h;
                half3 colour = _BaseColor.rgb * lerp(1, light, _Lit);
                float3 v = GetWorldSpaceViewDir(i.positionWS);
                colour = _WsAir.y > 0.5 ? ThroughAir(colour, v, length(v), sun.direction) : MixFog(colour, i.fog);
                return half4(colour, thick);
            }
            ENDHLSL
        }
    }
}
