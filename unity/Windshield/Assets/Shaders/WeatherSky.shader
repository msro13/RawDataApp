Shader "Windshield/WeatherSky"
{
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
            half4 _WsSkyHorizon, _WsSkyMid, _WsSkyTop;
            float _WsRain;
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
                half3 sky = lerp(_WsSkyHorizon.rgb, _WsSkyMid.rgb, smoothstep(0, band, d.y));
                sky = lerp(sky, _WsSkyTop.rgb, smoothstep(0.5 * band, 0.9, d.y));
                sky += sun.color * (0.08 * pow(s, 8) + 0.32 * pow(s, 60) + 5 * pow(s, 1200));
                return half4(sky, 1);
            }
            ENDHLSL
        }
    }
}
