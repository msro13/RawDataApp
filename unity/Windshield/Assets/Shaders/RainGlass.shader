// A camera-space pane, after the clouds. Only the beads sample the opaque
// colour buffer. Coordinates are in points from the upper left of the pane.
Shader "Windshield/RainGlass"
{
    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Overlay" "RenderPipeline"="UniversalPipeline" }
        Pass
        {
            Tags { "LightMode"="UniversalForward" }
            Cull Off
            ZWrite Off
            ZTest Always
            Blend One OneMinusSrcAlpha
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareOpaqueTexture.hlsl"

            float4 _WsPane;    // width, height, visible bottom, precipitation
            float4 _WsMotion;  // simulation time, airspeed, crosswind, cycle phase
            float4 _WsWipe;    // stroke and cycle lengths, park angle and range
            half4 _WsSkyHorizon;

            struct Varyings { float4 positionCS : SV_POSITION; float2 pane : TEXCOORD0; };
            Varyings Vert(float4 p : POSITION)
            {
                Varyings o;
                o.positionCS = float4(p.xz, 0, 1);
                o.positionCS.y *= _ProjectionParams.x;
                o.pane = float2(p.x, -p.z) * 0.5 + 0.5;
                return o;
            }

            float3 Hash(float2 p)
            {
                float3 v = frac(p.xyx * float3(0.1031, 0.1030, 0.0973));
                v += dot(v, v.yxz + 33.33);
                return frac((v.xxy + v.yxx) * v.zyx);
            }

            // Two scales of independent impacts. A bead streams up at speed,
            // runs down after landing, and disappears on the first blade pass.
            float3 Beads(float2 grid, float since, float density)
            {
                float2 cell = floor(grid);
                float3 rand = Hash(cell);
                float life = 0.54 + 1.2 * rand.z;
                float cycle = _WsMotion.x / life + rand.y;
                float age = frac(cycle);
                float3 seed = Hash(cell + floor(cycle) * 7.13);
                float2 q = frac(grid) - (0.24 + 0.52 * seed.xy);
                q -= float2(0.1 * _WsMotion.z, 0.22 * (0.38 - _WsMotion.y)) * age * age;
                q.y *= 1 - 0.45 * age;
                q /= 0.035 + 0.104 * rand.x * rand.x;
                float mask = step(age * life, since) * step(seed.z, density);
                mask *= smoothstep(0, 0.045, age) * (1 - smoothstep(0.82, 1, age));
                mask *= 1 - smoothstep(0.62, 1.1, dot(q,q));
                return float3(q * mask, mask);
            }

            float Segment(float2 q, float2 a, float2 b, float radius)
            {
                float2 v = b - a;
                float d = length(q - a - v * saturate(dot(q - a, v) / dot(v, v)));
                return 1 - smoothstep(radius - 0.45, radius + 0.45, d);
            }

            half4 Frag(Varyings i) : SV_Target
            {
                float w = _WsPane.x, h = _WsPane.z, rain = _WsPane.w;
                float2 p = i.pane * _WsPane.xy;
                float2 d = float2(w * 0.74, h + w * 0.11) - p;
                float scale = max(0.64, w / 750);
                float inner = 0.15 * w, outer = length(float2(0.56 * w, 0.76 * h));
                float r = length(d);
                float stroke = _WsWipe.x, phase = _WsMotion.w;
                float angle = _WsWipe.z + _WsWipe.w * (0.5 - 0.5 * cos(PI * min(2, phase / stroke)));
                float arc = (atan2(d.y, d.x) - _WsWipe.z) / _WsWipe.w;
                float wiped = step(inner,r) * step(r,outer) * step(0,arc) * step(arc,1);
                float outward = acos(clamp(1 - 2 * arc, -1, 1)) * stroke / PI;
                float back = 2 * stroke - outward;
                float since = phase - (phase >= back ? back : phase >= outward ? outward : back - _WsWipe.y);
                since = lerp(10, since, wiped);

                float3 beads = Beads(p / (27 * scale), since, rain) + Beads(p / (12 * scale) + 91, since, 0.48 * rain);
                half mist = rain * (0.07 * (1 - wiped) + 0.036 * exp(-since * 14));
                half3 light = _WsSkyHorizon.rgb + 0.08h;
                half4 result = half4(light * mist, mist);
                if (beads.z > 0.005)
                {
                    float2 uv = GetNormalizedScreenSpaceUV(i.positionCS);
                    half3 lens = SampleSceneColor(saturate(uv + beads.xy * 0.018));
                    half glint = pow(saturate(1 - length(beads.xy + float2(0.28,0.48))), 5);
                    lens = lens * (0.7 + beads.y * 0.42) + light * (max(0, beads.y) * 0.85 + 3 * glint);
                    result = lerp(result, half4(lens, 1), saturate(beads.z) * 0.92);
                }

                // Short flying streaks, projected away from the flight path.
                float2 path = (p - float2(w * (0.5 - 0.11 * _WsMotion.z), 0.37 * h)) / w;
                path.y += 0.11;
                float2 radial = float2(atan2(path.y,path.x) * 47, log(max(0.05,length(path))) * 15 - _WsMotion.x * 24);
                float3 speck = Hash(floor(radial));
                float2 streak = (frac(radial) - 0.2 - speck.xy * 0.6) * float2(24, 4);
                result.rgb += light * rain * 0.23 * step(speck.z, 0.21) * saturate(1 - dot(streak, streak));

                // Radial blade, two pressure bridges, sprung arm and pivot.
                float2 u = float2(cos(angle), sin(angle));
                float2 q = float2(dot(d,u), dot(d,float2(-u.y,u.x))) / scale;
                float mid = (outer + inner) / (2 * scale), span = (outer - inner) / scale;
                float blade = Segment(q, float2(inner/scale,0), float2(outer/scale,0), 2.2);
                float bridge = Segment(float2(abs(q.x - mid),q.y), float2(0,8), float2(0.40 * span,1), 1.5);
                float arm = max(Segment(q, float2(0,0), float2(mid * 0.53,16), 5),
                                Segment(q, float2(mid * 0.5,16), float2(mid,8), 3));
                float joint = Segment(q, float2(mid - 6,7), float2(mid + 6,7), 5);
                float edge = 0.026 * smoothstep(-1.8, -0.7, q.y) * (1 - smoothstep(-0.7, 0.2, q.y));
                float metal = max(max(arm, bridge), joint);
                return lerp(result, half4(half3(0.004,0.006,0.01) + metal * 0.009 + edge, 1), max(blade, metal));
            }
            ENDHLSL
        }
    }
}
