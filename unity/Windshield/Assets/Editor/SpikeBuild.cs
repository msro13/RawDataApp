// Builds the windshield spike's Unity side from nothing, for the CI
// (.github/workflows/unity-windshield.yml), with no hand work in the editor:
//   Unity -batchmode -nographics -quit -buildTarget iOS -projectPath unity/Windshield \
//         -executeMethod SpikeBuild.Export
// It sets up URP for phones, paints the textures, makes the materials, saves
// the two scenes (Runway: the camera, the sun and Windshield.cs, which draws
// the runway; Nature: the terrain with its hills and Scatter.cs's woods and
// rocks, from the low-poly pack where the CI imported it,
// else LowPoly.cs's), and exports the Xcode project to unity/builds/xcode (or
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

    // URP, as a phone would have it: no HDR, no shadows, 4× MSAA.
    static bool Pipeline()
    {
        try
        {
            var data = ScriptableObject.CreateInstance<UniversalRendererData>();
            AssetDatabase.CreateAsset(data, "Assets/Settings/WindshieldRenderer.asset");
            var asset = UniversalRenderPipelineAsset.Create(data);
            asset.supportsHDR = false;
            asset.msaaSampleCount = 4;
            asset.renderScale = 1f;
            asset.shadowDistance = 0f;
            asset.supportsCameraDepthTexture = false;
            asset.supportsCameraOpaqueTexture = false;
            AssetDatabase.CreateAsset(asset, "Assets/Settings/WindshieldURP.asset");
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

    // ---- Textures and materials ----

    static Texture2D Painted(string name, int size, Func<float, float, Color> paint)
    {
        var tex = new Texture2D(size, size, TextureFormat.RGB24, true);
        for (int y = 0; y < size; y++)
            for (int x = 0; x < size; x++)
                tex.SetPixel(x, y, paint(x / (float)size, y / (float)size));
        tex.Apply();
        string path = Gen + "/Textures/" + name + ".png";
        File.WriteAllBytes(path, tex.EncodeToPNG());
        UnityEngine.Object.DestroyImmediate(tex);
        AssetDatabase.ImportAsset(path);
        var importer = (TextureImporter)AssetImporter.GetAtPath(path);
        importer.wrapMode = TextureWrapMode.Repeat;
        importer.anisoLevel = 4;
        importer.mipmapEnabled = true;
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

    static Texture2D grass, asphalt;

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
        grass = Painted("Grass", 256, (u, v) =>
        {
            float n = Tile(u, v, 6f, 3f) * 0.6f + Tile(u, v, 24f, 11f) * 0.4f;
            return Color.Lerp(new Color(0.24f, 0.36f, 0.16f), new Color(0.42f, 0.52f, 0.25f), n);
        });
        asphalt = Painted("Asphalt", 256, (u, v) =>
        {
            float n = Tile(u, v, 10f, 5f) * 0.5f + Tile(u, v, 48f, 9f) * 0.5f;
            float g = Mathf.Lerp(0.16f, 0.27f, n);
            return new Color(g, g, g * 1.04f);
        });
        Save(Mats, "Ground", lit, Color.white, grass);
        Save(Mats, "Asphalt", lit, Color.white, asphalt);
        Save(Mats, "Marking", lit, new Color(0.88f, 0.88f, 0.86f));
        Save(Mats, "LightWhite", unlit, new Color(1f, 0.97f, 0.86f));
        Save(Mats, "LightGreen", unlit, new Color(0.3f, 1f, 0.45f));
        Save(Mats, "LightRed", unlit, new Color(1f, 0.18f, 0.12f));
        Save(Mats, "PapiRed", unlit, new Color(1f, 0.12f, 0.08f));
        Save(Mats, "PapiWhite", unlit, Color.white);
        Save(Mats, "CloudBelow", unlit, new Color(0.56f, 0.59f, 0.63f));
        Save(Mats, "CloudTop", unlit, new Color(0.93f, 0.94f, 0.96f));
        var sky = new Material(Shader.Find("Skybox/Procedural")) { name = "Sky" };
        sky.SetFloat("_SunSize", 0.03f);
        sky.SetFloat("_AtmosphereThickness", 0.9f);
        sky.SetColor("_SkyTint", new Color(0.5f, 0.55f, 0.65f));
        sky.SetColor("_GroundColor", new Color(0.55f, 0.6f, 0.65f));
        sky.SetFloat("_Exposure", 1.25f);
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
        RenderSettings.fogDensity = 0.0003f;
        RenderSettings.fogColor = new Color(0.72f, 0.78f, 0.84f);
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
        var sun = new GameObject("Sun").AddComponent<Light>();
        sun.type = LightType.Directional;
        sun.intensity = 1.15f;
        sun.color = new Color(1f, 0.96f, 0.9f);
        sun.shadows = LightShadows.None;
        sun.transform.rotation = Quaternion.Euler(48f, 140f, 0f);
        RenderSettings.sun = sun;
        new GameObject("Windshield").AddComponent<Windshield>();
        EditorSceneManager.SaveScene(scene, RunwayScene);
    }

    static void Nature(bool urp, Shader lit)
    {
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        Lighting();

        // The terrain: 40.96 km square round the runway, its hills in a ring
        // from 5 km abeam and 11 km ahead and behind the runway's middle, as
        // outside/three/surroundings.ts, clear of the approach from the south.
        const int res = 513;
        const float size = 40960f, top = 800f;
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
        var layer = new TerrainLayer { diffuseTexture = grass, tileSize = new Vector2(20f, 20f) };
        AssetDatabase.CreateAsset(layer, Gen + "/Grass.terrainlayer");
        td.terrainLayers = new[] { layer };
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

        var set = ScatterKinds(lit);
        AssetDatabase.CreateAsset(set, Gen + "/ScatterSet.asset");
        var scatter = new GameObject("Nature").AddComponent<Scatter>();
        scatter.set = set;
        scatter.terrain = terrain;
        AssetDatabase.SaveAssets();
        EditorSceneManager.SaveScene(scene, NatureScene);
    }

    // The hills' height, m, at x east and z north of the threshold.
    static float Hill(float x, float z)
    {
        float a = (z - 1500f) / 11000f, r = x / 5000f;
        float ring = Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(0.8f, 1.3f, Mathf.Sqrt(a * a + r * r)));
        // None within 18° of the final's course, from the south.
        float fromSouth = Mathf.Abs(Mathf.DeltaAngle(Mathf.Atan2(x, z) * Mathf.Rad2Deg, 180f));
        float clear = Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(18f, 32f, fromSouth));
        // Low straight ahead, for a go-around.
        float ahead = Mathf.Abs(Mathf.DeltaAngle(Mathf.Atan2(x, z - 3000f) * Mathf.Rad2Deg, 0f));
        float cap = Mathf.Lerp(520f, 760f, Mathf.InverseLerp(20f, 40f, ahead));
        float n = 0f, amp = 1f, sum = 0f, f = 1f / 7000f;
        for (int o = 0; o < 4; o++)
        {
            n += Mathf.PerlinNoise(x * f + 31.7f + o * 7.1f, z * f + 12.9f + o * 3.3f) * amp;
            sum += amp;
            amp *= 0.5f;
            f *= 2f;
        }
        n /= sum;
        float hills = ring * clear * Mathf.Min(cap, 760f * Mathf.Clamp01(n * 1.6f - 0.35f));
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
