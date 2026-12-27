// The runway's and the airport's lamps: boxes brighter than white, which the
// bloom makes glow (WindshieldBuild's Glow), built big enough to be seen from
// 2 NM. From beside the runway, in the replay (Replay.cs sets _WsLampsNear),
// a box so big is a crate: nearer than that many metres each shrinks with the
// distance, down to a lamp's own size (_Near). Its normals are its corners
// from its foot (MeshBuilder.Lamps).
Shader "Windshield/Lamp"
{
    Properties
    {
        [MainColor] _BaseColor ("Colour", Color) = (1, 1, 1, 1)
        _Near ("Its own size, of the box", Range(0.1, 1)) = 0.25
    }
    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }
        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode" = "UniversalForward" }
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial)
                half4 _BaseColor;
                float _Near;
            CBUFFER_END
            float _WsLampsNear; // m; 0 through the windshield: always the whole box

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 cornerOS : NORMAL;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                half fog : TEXCOORD0;
            };

            Varyings Vert(Attributes i)
            {
                Varyings o;
                float3 foot = i.positionOS.xyz - i.cornerOS;
                float away = distance(TransformObjectToWorld(foot), _WorldSpaceCameraPos);
                float size = _WsLampsNear > 0 ? clamp(away / _WsLampsNear, _Near, 1) : 1;
                o.positionCS = TransformObjectToHClip(foot + i.cornerOS * size);
                o.fog = ComputeFogFactor(o.positionCS.z);
                return o;
            }

            half4 Frag(Varyings i) : SV_Target
            {
                return half4(MixFog(_BaseColor.rgb, i.fog), 1);
            }
            ENDHLSL
        }
    }
}
