// Builds the windshield spike's Unity side from nothing, for the CI
// (.github/workflows/unity-windshield.yml), with no hand work in the editor:
//   Unity -batchmode -nographics -quit -buildTarget iOS -projectPath unity/Windshield \
//         -executeMethod SpikeBuild.Export
// It sets up URP for phones, paints the textures, makes the materials, saves
// the two scenes (Runway: the camera, the sun and Windshield.cs, which draws
// the runway; Nature: the terrain with its mountains, Scatter.cs's woods and
// rocks, from the low-poly pack where the CI imported it, else LowPoly.cs's,
// and a thunderstorm over the airport with fair-weather cumulus round it;
// round C: HDR with bloom and a light grade, the sun's shadows, the
// airport's materials), and exports the Xcode project to unity/builds/xcode (or
// SPIKE_OUT), with the Data folder in UnityFramework and NativeCallProxy.h
// public, as @dolami-inc/react-native-expo-unity needs. Everything it makes
// lies in Assets/Generated, Assets/Resources, Assets/Scenes and
// Assets/Settings, none of it committed.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.Callbacks;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
#if UNITY_IOS
using UnityEditor.iOS.Xcode;
#endif

public static class SpikeBuild
{
    const string Gen = "Assets/Generated";
    const string Mats = "Assets/Resources/Materials";
    const string Scenes = "Assets/Scenes";
    const string RunwayScene = Scenes + "/Runway.unity";
    const string NatureScene = Scenes + "/Nature.unity";
    const string IosMin = "16.4"; // Expo SDK 58's

    public static void Export()
    {
        try
        {
            Folders();
            bool urp = Pipeline();
            var lit = Shader.Find(urp ? "Universal Render Pipeline/Simple Lit" : "Standard");
            var unlit = Shader.Find(urp ? "Universal Render Pipeline/Unlit" : "Unlit/Color");
            if (lit == null || unlit == null) throw new Exception("shaders not found (urp " + urp + ")");
            Materials(lit, unlit);
            Runway();
            Nature(urp, lit);
            Player();
            Build();
        }
        catch (Exception e)
        {
            Debug.LogError("[SpikeBuild] " + e);
            EditorApplication.Exit(1);
        }
    }

    static void Folders()
    {
        foreach (var d in new[] { Gen, Gen + "/Textures", Gen + "/Meshes", Gen + "/Materials", Mats, Scenes, "Assets/Settings" })
            Directory.CreateDirectory(d);
        AssetDatabase.Refresh();
    }

    // URP for phones, 4× MSAA; round C (9 Dec 2026, "pro looking"): HDR,
    // so the lights glow through the bloom, and the sun's soft shadows to
    // 2.5 km in two cascades.
    static bool Pipeline()
    {
        try
        {
            var data = ScriptableObject.CreateInstance<UniversalRendererData>();
            AssetDatabase.CreateAsset(data, "Assets/Settings/WindshieldRenderer.asset");
            PostProcessing(data);
            var asset = UniversalRenderPipelineAsset.Create(data);
            asset.supportsHDR = true;
            asset.msaaSampleCount = 4;
            asset.renderScale = 1f;
            asset.shadowDistance = 2500f;
            asset.supportsCameraDepthTexture = false;
            asset.supportsCameraOpaqueTexture = false;
            AssetDatabase.CreateAsset(asset, "Assets/Settings/WindshieldURP.asset");
            Shadows(asset);
            GraphicsSettings.defaultRenderPipeline = asset;
            for (int i = 0; i < QualitySettings.names.Length; i++)
            {
                QualitySettings.SetQualityLevel(i, false);
                QualitySettings.renderPipeline = asset;
            }
            // URP's global settings, where this version has a public way to make them.
            try
            {
                var global = typeof(UniversalRenderPipelineAsset).Assembly.GetType("UnityEngine.Rendering.Universal.UniversalRenderPipelineGlobalSettings");
                var ensure = global?.GetMethod("Ensure", BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic);
                if (ensure != null)
                {
                    var ps = ensure.GetParameters();
                    ensure.Invoke(null, ps.Select(p => p.HasDefaultValue ? p.DefaultValue : (object)true).ToArray());
                }
            }
            catch (Exception e)
            {
                Debug.LogWarning("[SpikeBuild] URP's global settings left to URP: " + e.Message);
            }
            AssetDatabase.SaveAssets();
            Debug.Log("[SpikeBuild] URP set up");
            return true;
        }
        catch (Exception e)
        {
            Debug.LogWarning("[SpikeBuild] URP could not be set up, the built-in pipeline instead: " + e);
            GraphicsSettings.defaultRenderPipeline = null;
            return false;
        }
    }

    // The renderer's post-processing resources, where this URP keeps them on
    // the renderer and has not filled them in itself.
    static void PostProcessing(UniversalRendererData data)
    {
        var so = new SerializedObject(data);
        var field = so.FindProperty("postProcessData");
        if (field == null)
        {
            Debug.Log("[SpikeBuild] post-processing: no postProcessData on the renderer (this URP's own)");
            return;
        }
        if (field.objectReferenceValue == null)
        {
            var pp = AssetDatabase.LoadAssetAtPath<ScriptableObject>("Packages/com.unity.render-pipelines.universal/Runtime/Data/PostProcessData.asset");
            if (pp != null)
            {
                field.objectReferenceValue = pp;
                so.ApplyModifiedPropertiesWithoutUndo();
            }
        }
        Debug.Log("[SpikeBuild] post-processing data: " + (field.objectReferenceValue != null ? field.objectReferenceValue.name : "none"));
    }

    // The main light's shadows, by the asset's serialized names (some have
    // no public setter): 2048 px, soft, two cascades split at a fifth.
    static void Shadows(UniversalRenderPipelineAsset asset)
    {
        var so = new SerializedObject(asset);
        void Set(string name, Action<SerializedProperty> set)
        {
            var p = so.FindProperty(name);
            if (p == null) { Debug.LogWarning("[SpikeBuild] no " + name + " on the URP asset"); return; }
            set(p);
        }
        Set("m_MainLightShadowsSupported", p => p.boolValue = true);
        Set("m_MainLightShadowmapResolution", p => p.intValue = 2048);
        Set("m_ShadowCascadeCount", p => p.intValue = 2);
        Set("m_Cascade2Split", p => p.floatValue = 0.2f);
        Set("m_SoftShadowsSupported", p => p.boolValue = true);
        so.ApplyModifiedPropertiesWithoutUndo();
        EditorUtility.SetDirty(asset);
        Debug.Log($"[SpikeBuild] shadows: {asset.shadowDistance} m, {asset.shadowCascadeCount} cascades, main light {asset.supportsMainLightShadows}");
    }

    // ---- Textures and materials ----

    // A matte texture is for a terrain layer: URP's Terrain/Lit takes a
    // layer's gloss from its texture's alpha wherever the texture's format
    // has one (the phone's ASTC has: TerrainLitPasses.hlsl, _SmoothnessN
    // locked to 1), so a texture without alpha made the ground a mirror of
    // the pale sky, white on final (build 55, 9 Dec 2026). Alpha 0: matte.
    static Texture2D Painted(string name, int size, Func<float, float, Color> paint, bool matte = false)
    {
        var tex = new Texture2D(size, size, matte ? TextureFormat.RGBA32 : TextureFormat.RGB24, true);
        for (int y = 0; y < size; y++)
            for (int x = 0; x < size; x++)
            {
                var c = paint(x / (float)size, y / (float)size);
                if (matte) c.a = 0f;
                tex.SetPixel(x, y, c);
            }
        tex.Apply();
        string path = Gen + "/Textures/" + name + ".png";
        File.WriteAllBytes(path, tex.EncodeToPNG());
        UnityEngine.Object.DestroyImmediate(tex);
        AssetDatabase.ImportAsset(path);
        var importer = (TextureImporter)AssetImporter.GetAtPath(path);
        importer.wrapMode = TextureWrapMode.Repeat;
        importer.anisoLevel = 4;
        importer.mipmapEnabled = true;
        if (matte)
        {
            importer.alphaSource = TextureImporterAlphaSource.FromInput;
            importer.alphaIsTransparency = false;
        }
        importer.SaveAndReimport();
        return AssetDatabase.LoadAssetAtPath<Texture2D>(path);
    }

    // Tiling noise: Perlin's on a torus, so the edges meet.
    static float Tile(float u, float v, float scale, float seed)
    {
        float a = u * Mathf.PI * 2f, b = v * Mathf.PI * 2f;
        float r = scale / (Mathf.PI * 2f);
        float x = Mathf.Cos(a) * r, y = Mathf.Sin(a) * r, z = Mathf.Cos(b) * r, w = Mathf.Sin(b) * r;
        return (Mathf.PerlinNoise(x + seed, z + seed * 0.7f) + Mathf.PerlinNoise(y + seed * 1.3f, w + seed * 0.3f)) * 0.5f;
    }

    static Texture2D grass, grassMatte, asphalt, rock, dryMatte, snow;

    static float Smooth(float e0, float e1, float x)
    {
        float t = Mathf.Clamp01((x - e0) / (e1 - e0));
        return t * t * (3f - 2f * t);
    }

    // The sky as the Three.js view grades it (three/Windshield3D.ts: the
    // horizon's colour, then the middle's at a quarter of the way up by the
    // sine of the elevation, then the top's), mixed in linear light, on a
    // latitude-longitude panorama for Skybox/Panoramic (build 54's
    // procedural sky was paler than the Three.js view's).
    static Texture2D SkyGradient()
    {
        Color horizon = ((Color)new Color32(0xb7, 0xca, 0xdb, 0xff)).linear;
        Color top = ((Color)new Color32(0x3f, 0x78, 0xc0, 0xff)).linear;
        Color mid = Color.Lerp(horizon, top, 0.6f);
        const float midAt = 0.25f;
        const int w = 8, h = 512;
        var tex = new Texture2D(w, h, TextureFormat.RGB24, false);
        for (int y = 0; y < h; y++)
        {
            float e = Mathf.Sin(((y + 0.5f) / h - 0.5f) * Mathf.PI);
            Color c = Color.Lerp(Color.Lerp(horizon, mid, Smooth(0f, midAt, e)), top, Smooth(midAt * 0.5f, 0.9f, e));
            for (int x = 0; x < w; x++) tex.SetPixel(x, y, c.gamma);
        }
        tex.Apply();
        string path = Gen + "/Textures/Sky.png";
        File.WriteAllBytes(path, tex.EncodeToPNG());
        UnityEngine.Object.DestroyImmediate(tex);
        AssetDatabase.ImportAsset(path);
        var importer = (TextureImporter)AssetImporter.GetAtPath(path);
        importer.mipmapEnabled = false;
        importer.wrapModeU = TextureWrapMode.Repeat;
        importer.wrapModeV = TextureWrapMode.Clamp;
        importer.textureCompression = TextureImporterCompression.Uncompressed;
        importer.npotScale = TextureImporterNPOTScale.None;
        importer.SaveAndReimport();
        return AssetDatabase.LoadAssetAtPath<Texture2D>(path);
    }

    // How much brighter than white the lights are, in sRGB (Unity turns a
    // material's colour into linear light: 1.65 becomes about 3).
    const float Glow = 1.65f;
    static Color Hdr(Color c, float k) => new Color(c.r * k, c.g * k, c.b * k, 1f);

    // Simple Lit's sun glints (its specular colour on): the glass and the
    // airliners' paint.
    static void Shiny(Material m, float smoothness)
    {
        m.EnableKeyword("_SPECULAR_COLOR");
        if (m.HasProperty("_SpecColor")) m.SetColor("_SpecColor", new Color(0.55f, 0.55f, 0.55f));
        if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", smoothness);
        if (m.HasProperty("_SpecularHighlights")) m.SetFloat("_SpecularHighlights", 1f);
        EditorUtility.SetDirty(m);
    }

    static Material Save(string folder, string name, Shader shader, Color color, Texture2D tex = null, bool instanced = false)
    {
        var m = new Material(shader) { name = name, color = color, enableInstancing = instanced };
        if (tex != null) m.mainTexture = tex;
        if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", 0.05f);
        if (m.HasProperty("_Glossiness")) m.SetFloat("_Glossiness", 0.05f);
        if (m.HasProperty("_SpecularHighlights")) m.SetFloat("_SpecularHighlights", 0f);
        string path = folder + "/" + name + ".mat";
        AssetDatabase.CreateAsset(m, path);
        return m;
    }

    static void Materials(Shader lit, Shader unlit)
    {
        Func<float, float, Color> grassPaint = (u, v) =>
        {
            float n = Tile(u, v, 6f, 3f) * 0.6f + Tile(u, v, 24f, 11f) * 0.4f;
            return Color.Lerp(new Color(0.24f, 0.36f, 0.16f), new Color(0.42f, 0.52f, 0.25f), n);
        };
        grass = Painted("Grass", 256, grassPaint);
        grassMatte = Painted("GrassTerrain", 256, grassPaint, true);
        asphalt = Painted("Asphalt", 256, (u, v) =>
        {
            float n = Tile(u, v, 10f, 5f) * 0.5f + Tile(u, v, 48f, 9f) * 0.5f;
            float g = Mathf.Lerp(0.16f, 0.27f, n);
            return new Color(g, g, g * 1.04f);
        });
        Save(Mats, "Ground", lit, Color.white, grass);
        Save(Mats, "Asphalt", lit, Color.white, asphalt);
        Save(Mats, "Marking", lit, new Color(0.88f, 0.88f, 0.86f));
        // The lights brighter than white (about 3 in linear light, the bloom
        // taking what is over 1.1), the strobe brighter still.
        Save(Mats, "LightWhite", unlit, Hdr(new Color(1f, 0.97f, 0.86f), Glow));
        Save(Mats, "LightGreen", unlit, Hdr(new Color(0.3f, 1f, 0.45f), Glow));
        Save(Mats, "LightRed", unlit, Hdr(new Color(1f, 0.18f, 0.12f), Glow));
        Save(Mats, "PapiRed", unlit, Hdr(new Color(1f, 0.12f, 0.08f), Glow));
        Save(Mats, "Strobe", unlit, Hdr(Color.white, 2.2f));
        Save(Mats, "LightBlue", unlit, Hdr(new Color(0.2f, 0.45f, 1f), Glow));
        // The tyres' rubber: dark smudges fading to the asphalt at the sides
        // (the texture spans the 24 m across once).
        var rubber = Painted("Rubber", 256, (u, v) =>
        {
            float dark = Mathf.Lerp(0.08f, 0.17f, Tile(u, v, 14f, 23f) * 0.6f + Tile(u, v, 60f, 5f) * 0.4f);
            float fade = Mathf.Pow(Mathf.Sin(Mathf.PI * u), 1.5f) * 0.85f;
            float g = Mathf.Lerp(0.215f, dark, fade);
            return new Color(g, g, g * 1.04f);
        });
        Save(Mats, "Rubber", lit, Color.white, rubber);
        // The airport's (Airport.cs).
        var concrete = Painted("Concrete", 256, (u, v) =>
        {
            float n = Tile(u, v, 8f, 41f) * 0.5f + Tile(u, v, 40f, 7f) * 0.5f;
            float g = Mathf.Lerp(0.5f, 0.62f, n);
            // Slabs 5 m square: the texture spans 20 m.
            float ju = Mathf.Abs(u * 4f - Mathf.Round(u * 4f)), jv = Mathf.Abs(v * 4f - Mathf.Round(v * 4f));
            if (Mathf.Min(ju, jv) < 0.012f) g *= 0.8f;
            return new Color(g, g * 0.99f, g * 0.96f);
        });
        Save(Mats, "Concrete", lit, Color.white, concrete);
        Save(Mats, "TaxiLine", lit, new Color(0.95f, 0.74f, 0.1f));
        Save(Mats, "Wall", lit, new Color(0.86f, 0.85f, 0.81f));
        Shiny(Save(Mats, "Glass", lit, new Color(0.15f, 0.21f, 0.27f)), 0.75f);
        Save(Mats, "Roof", lit, new Color(0.42f, 0.44f, 0.46f));
        Shiny(Save(Mats, "JetWhite", lit, new Color(0.95f, 0.95f, 0.96f)), 0.6f);
        Shiny(Save(Mats, "JetTail", lit, new Color(0.02f, 0.42f, 0.72f)), 0.6f);
        Save(Mats, "JetGrey", lit, new Color(0.55f, 0.56f, 0.58f));
        rock = Painted("Rock", 256, (u, v) =>
        {
            float n = Tile(u, v, 8f, 21f) * 0.55f + Tile(u, v, 40f, 2f) * 0.45f;
            return Color.Lerp(new Color(0.36f, 0.34f, 0.31f), new Color(0.56f, 0.53f, 0.48f), n);
        }, true);
        Save(Mats, "PapiWhite", unlit, Hdr(Color.white, Glow));
        // Round 2's terrain layers: drier grass in patches, snow on the peaks.
        dryMatte = Painted("DryGrass", 256, (u, v) =>
        {
            float n = Tile(u, v, 7f, 13f) * 0.6f + Tile(u, v, 30f, 29f) * 0.4f;
            return Color.Lerp(new Color(0.34f, 0.36f, 0.19f), new Color(0.5f, 0.48f, 0.28f), n);
        }, true);
        snow = Painted("Snow", 256, (u, v) =>
        {
            float n = Tile(u, v, 9f, 31f) * 0.5f + Tile(u, v, 36f, 3f) * 0.5f;
            return Color.Lerp(new Color(0.8f, 0.84f, 0.9f), new Color(0.96f, 0.97f, 1f), n);
        }, true);
        Save(Mats, "CloudBelow", unlit, new Color(0.56f, 0.59f, 0.63f));
        Save(Mats, "CloudTop", unlit, new Color(0.93f, 0.94f, 0.96f));
        var sky = new Material(Shader.Find("Skybox/Panoramic")) { name = "Sky" };
        sky.SetTexture("_MainTex", SkyGradient());
        sky.SetFloat("_Mapping", 1f); // latitude-longitude
        sky.SetFloat("_ImageType", 0f); // all round
        sky.SetFloat("_Exposure", 1f);
        AssetDatabase.CreateAsset(sky, Mats + "/Sky.mat");
        AssetDatabase.SaveAssets();
    }

    // ---- Scenes ----

    static void Lighting()
    {
        RenderSettings.skybox = AssetDatabase.LoadAssetAtPath<Material>(Mats + "/Sky.mat");
        RenderSettings.ambientMode = AmbientMode.Trilight;
        RenderSettings.ambientSkyColor = new Color(0.62f, 0.68f, 0.78f);
        RenderSettings.ambientEquatorColor = new Color(0.55f, 0.58f, 0.6f);
        RenderSettings.ambientGroundColor = new Color(0.32f, 0.33f, 0.3f);
        // Fog on in the saved scene, so its shader variants are built.
        RenderSettings.fog = true;
        RenderSettings.fogMode = FogMode.Exponential;
        RenderSettings.fogDensity = 0.00005f;
        RenderSettings.fogColor = new Color32(0xb7, 0xca, 0xdb, 0xff);
    }

    static void Runway()
    {
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        Lighting();
        var camGo = new GameObject("Main Camera") { tag = "MainCamera" };
        var cam = camGo.AddComponent<Camera>();
        cam.clearFlags = CameraClearFlags.Skybox;
        cam.nearClipPlane = 0.3f;
        cam.farClipPlane = 60000f;
        cam.allowHDR = true;
        var camData = camGo.GetComponent<UniversalAdditionalCameraData>();
        if (camData == null) camData = camGo.AddComponent<UniversalAdditionalCameraData>();
        camData.renderPostProcessing = true;
        camData.renderShadows = true;
        PostVolume();
        var sun = new GameObject("Sun").AddComponent<Light>();
        sun.type = LightType.Directional;
        sun.intensity = 1.15f;
        sun.color = new Color(1f, 0.96f, 0.9f);
        sun.shadows = LightShadows.Soft;
        sun.shadowStrength = 0.7f;
        sun.transform.rotation = Quaternion.Euler(48f, 140f, 0f);
        RenderSettings.sun = sun;
        new GameObject("Windshield").AddComponent<Windshield>();
        EditorSceneManager.SaveScene(scene, RunwayScene);
    }

    // The look (round C): the bloom on what is brighter than white (the
    // lights), a touch more contrast and colour, a light vignette.
    static void PostVolume()
    {
        var profile = ScriptableObject.CreateInstance<VolumeProfile>();
        AssetDatabase.CreateAsset(profile, Gen + "/Look.asset");
        var bloom = profile.Add<Bloom>(true);
        bloom.threshold.Override(1.1f);
        bloom.intensity.Override(0.8f);
        bloom.scatter.Override(0.6f);
        var grade = profile.Add<ColorAdjustments>(true);
        grade.contrast.Override(10f);
        grade.saturation.Override(12f);
        var vignette = profile.Add<Vignette>(true);
        vignette.intensity.Override(0.18f);
        vignette.smoothness.Override(0.45f);
        foreach (var c in profile.components)
        {
            c.hideFlags = HideFlags.HideInInspector | HideFlags.HideInHierarchy;
            AssetDatabase.AddObjectToAsset(c, profile);
        }
        EditorUtility.SetDirty(profile);
        AssetDatabase.SaveAssets();
        var volume = new GameObject("Look").AddComponent<Volume>();
        volume.isGlobal = true;
        volume.priority = 1f;
        volume.sharedProfile = profile;
    }

    static void Nature(bool urp, Shader lit)
    {
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        Lighting();

        // The terrain: 40.96 km square round the runway, its mountains in a
        // ring from 5 km abeam and 11 km ahead and behind the runway's
        // middle, clear of the approach from the south (Hill).
        const int res = 513;
        const float size = 40960f, top = 2000f;
        var origin = new Vector3(-size / 2f, -0.1f, 1500f - size / 2f);
        var td = new TerrainData { heightmapResolution = res };
        td.size = new Vector3(size, top, size);
        var heights = new float[res, res];
        for (int j = 0; j < res; j++)
            for (int i = 0; i < res; i++)
            {
                float x = origin.x + i * size / (res - 1);
                float z = origin.z + j * size / (res - 1);
                heights[j, i] = Mathf.Clamp01(Hill(x, z) / top);
            }
        td.SetHeights(0, 0, heights);
        var layer = new TerrainLayer { diffuseTexture = grassMatte, tileSize = new Vector2(20f, 20f), smoothness = 0f, metallic = 0f };
        AssetDatabase.CreateAsset(layer, Gen + "/Grass.terrainlayer");
        var rockLayer = new TerrainLayer { diffuseTexture = rock, tileSize = new Vector2(60f, 60f), smoothness = 0f, metallic = 0f };
        AssetDatabase.CreateAsset(rockLayer, Gen + "/Rock.terrainlayer");
        var dryLayer = new TerrainLayer { diffuseTexture = dryMatte, tileSize = new Vector2(26f, 26f), smoothness = 0f, metallic = 0f };
        AssetDatabase.CreateAsset(dryLayer, Gen + "/DryGrass.terrainlayer");
        var snowLayer = new TerrainLayer { diffuseTexture = snow, tileSize = new Vector2(40f, 40f), smoothness = 0f, metallic = 0f };
        AssetDatabase.CreateAsset(snowLayer, Gen + "/Snow.terrainlayer");
        td.terrainLayers = new[] { layer, rockLayer, dryLayer, snowLayer };
        // Rock up the mountains and on their steep sides, snow on the peaks
        // where it can lie, grass below in patches of drier grass (so the
        // plain does not show its tiles).
        const int amRes = 512;
        td.alphamapResolution = amRes;
        var alpha = new float[amRes, amRes, 4];
        for (int j = 0; j < amRes; j++)
            for (int i = 0; i < amRes; i++)
            {
                float u = (i + 0.5f) / amRes, v = (j + 0.5f) / amRes;
                float h = td.GetInterpolatedHeight(u, v);
                float steep = td.GetSteepness(u, v);
                float snowy = Smooth(1350f, 1600f, h) * (1f - Smooth(34f, 48f, steep));
                float r = Mathf.Max(Smooth(550f, 1100f, h), Smooth(26f, 40f, steep) * Smooth(150f, 400f, h)) * (1f - snowy);
                float g = 1f - snowy - r;
                float dry = 0.8f * Smooth(0.42f, 0.68f, Mathf.PerlinNoise(u * size / 700f + 3.7f, v * size / 700f + 8.1f));
                alpha[j, i, 0] = g * (1f - dry);
                alpha[j, i, 1] = r;
                alpha[j, i, 2] = g * dry;
                alpha[j, i, 3] = snowy;
            }
        td.SetAlphamaps(0, 0, alpha);
        AssetDatabase.CreateAsset(td, Gen + "/NatureTerrain.asset");
        var terrainGo = Terrain.CreateTerrainGameObject(td);
        terrainGo.name = "Terrain";
        terrainGo.transform.position = origin;
        var terrain = terrainGo.GetComponent<Terrain>();
        var terrainShader = Shader.Find(urp ? "Universal Render Pipeline/Terrain/Lit" : "Nature/Terrain/Standard");
        if (terrainShader != null)
        {
            var tm = new Material(terrainShader) { name = "Terrain" };
            AssetDatabase.CreateAsset(tm, Gen + "/Materials/Terrain.mat");
            terrain.materialTemplate = tm;
        }
        terrain.heightmapPixelError = 8f;
        terrain.basemapDistance = 4000f;
        terrain.drawInstanced = true;
        terrain.shadowCastingMode = ShadowCastingMode.Off;
        terrain.drawTreesAndFoliage = false;

        // The thunderstorm over the airport (LowPoly.Storm), over the runway's middle.
        var stormMesh = LowPoly.Storm();
        AssetDatabase.CreateAsset(stormMesh, Gen + "/Meshes/Storm.asset");
        var stormBase = Save(Gen + "/Materials", "StormBase", lit, new Color(0.07f, 0.075f, 0.09f));
        var stormHigh = Save(Gen + "/Materials", "StormHigh", lit, new Color(0.2f, 0.21f, 0.24f));
        var storm = new GameObject("Storm");
        storm.transform.position = new Vector3(0f, 0f, 1500f);
        storm.AddComponent<MeshFilter>().sharedMesh = stormMesh;
        var stormRenderer = storm.AddComponent<MeshRenderer>();
        stormRenderer.sharedMaterials = new[] { stormBase, stormHigh };
        stormRenderer.shadowCastingMode = ShadowCastingMode.Off;
        stormRenderer.receiveShadows = false;

        // Fair-weather cumulus round it (LowPoly.Cumulus), lit by the sun.
        var cumulusMesh = LowPoly.Cumulus();
        AssetDatabase.CreateAsset(cumulusMesh, Gen + "/Meshes/Cumulus.asset");
        var cumulus = new GameObject("Cumulus");
        cumulus.AddComponent<MeshFilter>().sharedMesh = cumulusMesh;
        var cumulusRenderer = cumulus.AddComponent<MeshRenderer>();
        cumulusRenderer.sharedMaterial = Save(Gen + "/Materials", "Cumulus", lit, new Color(0.97f, 0.97f, 0.99f));
        cumulusRenderer.shadowCastingMode = ShadowCastingMode.Off;
        cumulusRenderer.receiveShadows = false;

        var set = ScatterKinds(lit);
        AssetDatabase.CreateAsset(set, Gen + "/ScatterSet.asset");
        var scatter = new GameObject("Nature").AddComponent<Scatter>();
        scatter.set = set;
        scatter.terrain = terrain;
        AssetDatabase.SaveAssets();
        EditorSceneManager.SaveScene(scene, NatureScene);
    }

    // Round B's mountains (9 Dec 2026, the user: more high terrain round the
    // airport), to 1,900 m where round A's hills stopped at 760.
    const float MountainM = 1900f;
    const float AheadM = 520f;

    // The mountains' height, m, at x east and z north of the threshold, laid
    // out as outside/three/surroundings.ts's hillHeight: from 5 km abeam and
    // 11 km ahead and behind the runway's middle; none within 18° of the
    // final's course (the game starts at most 15 NM out, 3 NM to its side),
    // fully there from 50°; at most 520 m straight ahead, where a go-around
    // climbs to 3,000 ft; gone by the terrain's edges, which would show.
    static float Hill(float x, float z)
    {
        float a = z - 1500f;
        float d = Mathf.Sqrt(a * a + x * x);
        float theta = Mathf.Atan2(x, a); // 0 ahead, ±π back down the approach
        float across = Mathf.Abs(Mathf.Sin(theta));
        float inner = 11000f - 6000f * across * across;
        float edge = Mathf.Max(Mathf.Abs(x), Mathf.Abs(a));
        float envelope = Smooth(inner, inner + 4000f, d) * (1f - Smooth(14500f, 19500f, edge));
        float offApproach = Smooth(18f * Mathf.Deg2Rad, 50f * Mathf.Deg2Rad, Mathf.PI - Mathf.Abs(theta));
        float offAhead = Mathf.Lerp(AheadM / MountainM, 1f, Smooth(10f * Mathf.Deg2Rad, 40f * Mathf.Deg2Rad, Mathf.Abs(theta)));
        // Ridged noise: sharp crests over broad valleys.
        float n = 0f, amp = 1f, sum = 0f, f = 1f / 9000f;
        for (int o = 0; o < 5; o++)
        {
            float p = 1f - Mathf.Abs(2f * Mathf.PerlinNoise(x * f + 31.7f + o * 7.1f, z * f + 12.9f + o * 3.3f) - 1f);
            n += p * p * amp;
            sum += amp;
            amp *= 0.5f;
            f *= 2.1f;
        }
        n /= sum;
        float shaped = Mathf.Pow(Smooth(0.22f, 0.8f, n), 1.2f);
        float hills = MountainM * envelope * offApproach * offAhead * shaped;
        // A gentle roll everywhere beyond the airport.
        float far = Mathf.InverseLerp(1500f, 4000f, Mathf.Min(Mathf.Abs(x), Mathf.Abs(z - 1500f) * 0.5f + Mathf.Abs(x)));
        float roll = far * 18f * Mathf.PerlinNoise(x / 1800f + 5.5f, z / 1800f + 9.1f);
        return hills + roll;
    }

    // ---- The nature scene's models ----

    static ScatterSet ScatterKinds(Shader lit)
    {
        var set = ScriptableObject.CreateInstance<ScatterSet>();
        var fromPack = PackKinds(lit);
        if (fromPack.Count > 0)
        {
            set.kinds = fromPack.ToArray();
            set.source = "pack";
            Debug.Log("[SpikeBuild] nature from the low-poly pack: " + string.Join(", ", fromPack.Select(k => k.name)));
            return set;
        }
        var trunk = Save(Gen + "/Materials", "Trunk", lit, new Color(0.36f, 0.25f, 0.17f), null, true);
        var pine = Save(Gen + "/Materials", "Pine", lit, new Color(0.16f, 0.33f, 0.2f), null, true);
        var leaf = Save(Gen + "/Materials", "Leaf", lit, new Color(0.3f, 0.47f, 0.2f), null, true);
        var stone = Save(Gen + "/Materials", "Stone", lit, new Color(0.5f, 0.49f, 0.46f), null, true);
        ScatterSet.Kind Kind(string name, Mesh mesh, Material[] mats, float min, float max, float weight, bool tree)
        {
            AssetDatabase.CreateAsset(mesh, Gen + "/Meshes/" + name + ".asset");
            return new ScatterSet.Kind { name = name, mesh = mesh, materials = mats, minHeight = min, maxHeight = max, weight = weight, isTree = tree };
        }
        set.kinds = new[]
        {
            Kind("Conifer", LowPoly.Conifer(), new[] { trunk, pine }, 12f, 24f, 0.45f, true),
            Kind("Broadleaf", LowPoly.Broadleaf(), new[] { trunk, leaf }, 9f, 18f, 0.4f, true),
            Kind("Rock", LowPoly.Rock(), new[] { stone }, 1.5f, 7f, 0.15f, false),
        };
        set.source = "procedural";
        Debug.Log("[SpikeBuild] nature made up (the low-poly pack not imported)");
        return set;
    }

    // The pack's models, by their names: trees,
    // bushes and rocks. Each model's first mesh, its materials moved onto
    // URP's Simple Lit (the pack's are the built-in pipeline's) with their
    // colour and texture.
    static List<ScatterSet.Kind> PackKinds(Shader lit)
    {
        var kinds = new List<ScatterSet.Kind>();
        // Wherever the Asset Library CLI put them: anywhere but this project's own folders.
        string[] own = { "Assets/Scripts/", "Assets/Editor/", "Assets/Plugins/", Gen + "/", "Assets/Resources/", Scenes + "/", "Assets/Settings/" };
        var guids = AssetDatabase.FindAssets("t:GameObject", new[] { "Assets" });
        var seen = new HashSet<Mesh>();
        foreach (var guid in guids)
        {
            string path = AssetDatabase.GUIDToAssetPath(guid);
            if (own.Any(o => path.StartsWith(o, StringComparison.Ordinal))) continue;
            string name = Path.GetFileNameWithoutExtension(path);
            string lower = name.ToLowerInvariant();
            bool tree = lower.Contains("tree") || lower.Contains("pine") || lower.Contains("fir") || lower.Contains("spruce") || lower.Contains("birch") || lower.Contains("oak") || lower.Contains("palm");
            bool bush = lower.Contains("bush") || lower.Contains("shrub");
            bool rock = lower.Contains("rock") || lower.Contains("stone") || lower.Contains("boulder");
            if (!tree && !bush && !rock) continue;
            if (lower.Contains("dead") || lower.Contains("stump") || lower.Contains("log")) continue;
            var go = AssetDatabase.LoadAssetAtPath<GameObject>(path);
            var mf = go != null ? go.GetComponentInChildren<MeshFilter>() : null;
            var mr = mf != null ? mf.GetComponent<MeshRenderer>() : null;
            if (mf == null || mr == null || mf.sharedMesh == null || !seen.Add(mf.sharedMesh)) continue;
            var mats = mr.sharedMaterials.Select(m => Urp(m, lit)).ToArray();
            if (mats.Length == 0 || mats.Any(m => m == null)) continue;
            kinds.Add(new ScatterSet.Kind
            {
                name = name,
                mesh = mf.sharedMesh,
                materials = mats,
                minHeight = tree ? 9f : bush ? 1.5f : 1.5f,
                maxHeight = tree ? 22f : bush ? 4f : 7f,
                weight = tree ? 1f : bush ? 0.3f : 0.25f,
                isTree = tree,
            });
        }
        // At most a dozen kinds: each is a draw call a cell.
        return kinds.OrderByDescending(k => k.isTree).Take(12).ToList();
    }

    static readonly Dictionary<Material, Material> moved = new Dictionary<Material, Material>();

    static Material Urp(Material m, Shader lit)
    {
        if (m == null) return null;
        if (moved.TryGetValue(m, out var done)) return done;
        var copy = Save(Gen + "/Materials", "Pack_" + m.name.Replace('/', '_'), lit,
            m.HasProperty("_Color") ? m.GetColor("_Color") : m.HasProperty("_BaseColor") ? m.GetColor("_BaseColor") : Color.white,
            (m.HasProperty("_MainTex") ? m.GetTexture("_MainTex") : m.HasProperty("_BaseMap") ? m.GetTexture("_BaseMap") : null) as Texture2D,
            true);
        moved[m] = copy;
        return copy;
    }

    // ---- The player and the build ----

    static void Player()
    {
        var ios = NamedBuildTarget.iOS;
        PlayerSettings.companyName = "Fly the Bus";
        PlayerSettings.productName = "Windshield";
        PlayerSettings.SetApplicationIdentifier(ios, "com.msro13.flighttrain.windshield");
        PlayerSettings.SetScriptingBackend(ios, ScriptingImplementation.IL2CPP);
        PlayerSettings.SetManagedStrippingLevel(ios, ManagedStrippingLevel.Low);
        PlayerSettings.stripEngineCode = true;
        PlayerSettings.colorSpace = ColorSpace.Linear;
        // Where each frame's time goes (FrameTimingManager, in Windshield's stats).
        PlayerSettings.enableFrameTimingStats = true;
        PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.iOS, false);
        PlayerSettings.SetGraphicsAPIs(BuildTarget.iOS, new[] { GraphicsDeviceType.Metal });
        PlayerSettings.SplashScreen.show = false;
        PlayerSettings.iOS.sdkVersion = iOSSdkVersion.DeviceSDK;
        PlayerSettings.iOS.appleEnableAutomaticSigning = false;
        if (new Version(PlayerSettings.iOS.targetOSVersionString) < new Version(IosMin))
            PlayerSettings.iOS.targetOSVersionString = IosMin;
        // Keep every fog mode's shaders: the scenes switch it at run time.
        var graphics = AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/GraphicsSettings.asset").FirstOrDefault();
        if (graphics != null)
        {
            var so = new SerializedObject(graphics);
            void Set(string prop, int v)
            {
                var p = so.FindProperty(prop);
                if (p == null) return;
                if (p.propertyType == SerializedPropertyType.Boolean) p.boolValue = v != 0;
                else p.intValue = v;
            }
            Set("m_FogStripping", 1);
            Set("m_FogKeepLinear", 1);
            Set("m_FogKeepExp", 1);
            Set("m_FogKeepExp2", 1);
            so.ApplyModifiedPropertiesWithoutUndo();
        }
        EditorBuildSettings.scenes = new[]
        {
            new EditorBuildSettingsScene(RunwayScene, true),
            new EditorBuildSettingsScene(NatureScene, true),
        };
        AssetDatabase.SaveAssets();
    }

    static void Build()
    {
        string output = Environment.GetEnvironmentVariable("SPIKE_OUT");
        if (string.IsNullOrEmpty(output)) output = Path.GetFullPath(Path.Combine(Application.dataPath, "../../builds/xcode"));
        var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
        {
            scenes = new[] { RunwayScene, NatureScene },
            locationPathName = output,
            target = BuildTarget.iOS,
            targetGroup = BuildTargetGroup.iOS,
            options = BuildOptions.None,
        });
        var s = report.summary;
        Debug.Log($"[SpikeBuild] build {s.result}: {s.totalErrors} errors, {s.totalWarnings} warnings, {s.totalSize / 1048576} MB, to {output}");
        if (s.result != BuildResult.Succeeded) EditorApplication.Exit(1);
    }

    // The Xcode export, as Unity as a Library needs it: the Data folder in
    // UnityFramework (else the app crashes at launch, global-metadata.dat
    // missing) and NativeCallProxy.h a public header of it.
    [PostProcessBuild(100)]
    public static void OnPostprocessBuild(BuildTarget target, string path)
    {
#if UNITY_IOS
        if (target != BuildTarget.iOS) return;
        string projPath = PBXProject.GetPBXProjectPath(path);
        var proj = new PBXProject();
        proj.ReadFromString(File.ReadAllText(projPath));
        string fw = proj.GetUnityFrameworkTargetGuid();
        string data = proj.FindFileGuidByProjectPath("Data");
        if (string.IsNullOrEmpty(data)) throw new Exception("no Data folder in the Xcode export");
        string resources = proj.AddResourcesBuildPhase(fw);
        proj.AddFileToBuildSection(fw, resources, data);
        string header = proj.FindFileGuidByProjectPath("Libraries/Plugins/iOS/NativeCallProxy.h");
        if (string.IsNullOrEmpty(header)) throw new Exception("NativeCallProxy.h not in the Xcode export");
        proj.AddPublicHeaderToBuild(fw, header);
        proj.SetBuildProperty(fw, "ENABLE_BITCODE", "NO");
        proj.SetBuildProperty(fw, "IPHONEOS_DEPLOYMENT_TARGET", IosMin);
        File.WriteAllText(projPath, proj.WriteToString());
        Debug.Log("[SpikeBuild] Data in UnityFramework, NativeCallProxy.h public");
#endif
    }
}
