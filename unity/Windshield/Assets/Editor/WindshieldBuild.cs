// Builds the game's windshield in Unity from nothing, for the CI
// (.github/workflows/unity-windshield.yml), with no hand work in the editor:
//   Unity -batchmode -nographics -quit -buildTarget iOS -projectPath unity/Windshield \
//         -executeMethod WindshieldBuild.Export
// It sets up URP for phones, paints the textures, makes the materials, saves
// the two scenes (Runway: the camera, the sun and Windshield.cs, which draws
// the runway; Nature: the valley and its mountains from scripts/scenery/land,
// Scatter.cs's rocks, from the low-poly pack where the CI imported it, else
// LowPoly.cs's, Clouds.cs's cumulus, and Landscape.cs's fields, towns and roads; round C: HDR with bloom and
// a light grade, the sun's shadows, the airport's materials; round D: the
// scenery on Windshield/Lit, its colours in its vertices, a sky with the
// sun's glow and cirrus), and exports the Xcode project to unity/builds/xcode (or
// WINDSHIELD_OUT), with the Data folder in UnityFramework and NativeCallProxy.h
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

public static class WindshieldBuild
{
    const string Gen = "Assets/Generated";
    const string Mats = "Assets/Resources/Materials";
    const string Scenes = "Assets/Scenes";
    public const string RunwayScene = Scenes + "/Runway.unity";
    public const string NatureScene = Scenes + "/Nature.unity";
    const string IosMin = "16.4"; // Expo SDK 58's

    public static void Export()
    {
        try
        {
            MakeScenes();
            Player();
            Build();
        }
        catch (Exception e)
        {
            Debug.LogError("[WindshieldBuild] " + e);
            EditorApplication.Exit(1);
        }
    }

    // The pipeline, the materials and the two scenes, without the player's
    // settings or the build (WindshieldPreview renders them on a desktop).
    public static void MakeScenes()
    {
        Folders();
        bool urp = Pipeline();
        var lit = Shader.Find(urp ? "Universal Render Pipeline/Simple Lit" : "Standard");
        var unlit = Shader.Find(urp ? "Universal Render Pipeline/Unlit" : "Unlit/Color");
        // Round D's own (Assets/Shaders): the scenery's and the clouds'.
        var scenery = Shader.Find("Windshield/Lit");
        var cloud = Shader.Find("Windshield/Cloud");
        if (lit == null || unlit == null || scenery == null || cloud == null)
            throw new Exception("shaders not found (urp " + urp + ", Windshield/Lit " + (scenery != null) + ", Windshield/Cloud " + (cloud != null) + ")");
        Materials(lit, unlit, scenery, cloud);
        foreach (string name in new[] { "RainGlass", "WeatherSky" })
        {
            var shader = Shader.Find("Windshield/" + name);
            if (shader == null) throw new Exception("Missing shader " + name);
            var weather = new Material(shader);
            if (name == "WeatherSky")
            {
                weather.SetTexture("_CloudMap", Art("Clouds"));
                weather.SetTexture("_VeilMap", Art("LandDetail"));
            }
            AssetDatabase.CreateAsset(weather, Mats + "/" + name + ".mat");
        }
        ReplayMaterials();
        foreach (string livery in new[] { "lufthansa", "vueling" }) Aircraft("A320", livery, scenery);
        foreach (string livery in new[] { "delta", "iberia" }) Aircraft("A350", livery, scenery);
        AssetDatabase.SaveAssets();
        Runway();
        Nature(urp, lit);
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
                Debug.LogWarning("[WindshieldBuild] URP's global settings left to URP: " + e.Message);
            }
            AssetDatabase.SaveAssets();
            Debug.Log("[WindshieldBuild] URP set up");
            return true;
        }
        catch (Exception e)
        {
            Debug.LogWarning("[WindshieldBuild] URP could not be set up, the built-in pipeline instead: " + e);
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
            Debug.Log("[WindshieldBuild] post-processing: no postProcessData on the renderer (this URP's own)");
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
        Debug.Log("[WindshieldBuild] post-processing data: " + (field.objectReferenceValue != null ? field.objectReferenceValue.name : "none"));
    }

    // The main light's shadows, by the asset's serialized names (some have
    // no public setter): 2048 px, soft, two cascades split at a fifth.
    static void Shadows(UniversalRenderPipelineAsset asset)
    {
        var so = new SerializedObject(asset);
        void Set(string name, Action<SerializedProperty> set)
        {
            var p = so.FindProperty(name);
            if (p == null) { Debug.LogWarning("[WindshieldBuild] no " + name + " on the URP asset"); return; }
            set(p);
        }
        Set("m_MainLightShadowsSupported", p => p.boolValue = true);
        Set("m_MainLightShadowmapResolution", p => p.intValue = 2048);
        Set("m_ShadowCascadeCount", p => p.intValue = 2);
        Set("m_Cascade2Split", p => p.floatValue = 0.2f);
        Set("m_SoftShadowsSupported", p => p.boolValue = true);
        so.ApplyModifiedPropertiesWithoutUndo();
        EditorUtility.SetDirty(asset);
        Debug.Log($"[WindshieldBuild] shadows: {asset.shadowDistance} m, {asset.shadowCascadeCount} cascades, main light {asset.supportsMainLightShadows}");
    }

    // ---- Textures and materials ----

    static Texture2D Painted(string name, int size, Func<float, float, Color> paint, bool clamp = false, bool numbers = false)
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
        importer.wrapMode = clamp ? TextureWrapMode.Clamp : TextureWrapMode.Repeat;
        importer.anisoLevel = 8;
        importer.mipmapEnabled = true;
        importer.sRGBTexture = !numbers;
        importer.SaveAndReimport();
        return AssetDatabase.LoadAssetAtPath<Texture2D>(path);
    }

    // The airport's art (Assets/Art, which scripts/scenery/airport/bake.py
    // makes and git keeps): a texture of it, ASTC on the phone. All but the
    // glass's are numbers, not colours: linear.
    static Texture2D Art(string name, bool colour = false, int size = 2048)
    {
        string path = "Assets/Art/" + name + ".png";
        if (!File.Exists(path)) path = "Assets/Art/" + name + ".jpg";
        var importer = (TextureImporter)AssetImporter.GetAtPath(path);
        if (importer == null) throw new Exception("no " + path);
        importer.sRGBTexture = colour;
        importer.alphaIsTransparency = false;
        importer.mipmapEnabled = name != "Clouds";
        importer.anisoLevel = 8;
        importer.maxTextureSize = size;
        bool once = name == "Pavement" || name.StartsWith("Aircraft/", StringComparison.Ordinal) || (name.StartsWith("Land", StringComparison.Ordinal) && name != "LandDetail");
        importer.wrapMode = once ? TextureWrapMode.Clamp : TextureWrapMode.Repeat;
        if (name == "Clouds") importer.wrapModeV = TextureWrapMode.Clamp;
        importer.npotScale = TextureImporterNPOTScale.None;
        importer.SetPlatformTextureSettings(new TextureImporterPlatformSettings
        {
            name = "iPhone", overridden = true, maxTextureSize = size, format = TextureImporterFormat.ASTC_6x6,
        });
        importer.SaveAndReimport();
        return AssetDatabase.LoadAssetAtPath<Texture2D>(path);
    }

    const int Ground = 2000, Lamps = Ground + 10; // the render queue

    // A material of the ground's (_WS_SURFACE): its scan repeated every tile
    // m; slab: across, along, how much their tones differ, their joints' dark;
    // layer: its place in the ground's order. They lie a centimetre or two
    // apart, too little for the depth to tell from afar: each is painted over
    // the one before, all but the lowest land and what stands on it leaving
    // the depth alone, and the lamps come after them (Lamp).
    static Material Surface(string name, Shader shader, Color color, Texture2D scan, float tile, Vector4 slab, int layer, float wear = 0f, bool pavement = false)
    {
        var m = Save(Mats, name, shader, color, scan);
        m.renderQueue = Ground + layer;
        m.SetFloat("_Pull", -1f);
        m.SetFloat("_ZWrite", 0f);
        m.EnableKeyword("_WS_SURFACE");
        m.SetFloat("_Tile", tile);
        m.SetVector("_Slab", slab);
        m.SetFloat("_Wear", wear);
        m.SetFloat("_Pavement", pavement ? 1f : 0f);
        EditorUtility.SetDirty(m);
        return m;
    }

    // A lamp's: drawn after the ground it is set in.
    static void Lamp(string name, Color color, float near = 0.25f)
    {
        var m = Save(Mats, name, Shader.Find("Windshield/Lamp") ?? throw new Exception("Missing shader Lamp"), color);
        m.SetFloat("_Near", near);
        m.renderQueue = Lamps;
        EditorUtility.SetDirty(m);
    }

    // The terminal's meshes, as bake.py's write_mesh lays them out.
    static void TerminalMeshes()
    {
        string dir = "Assets/Resources/Meshes";
        Directory.CreateDirectory(dir);
        using var r = new BinaryReader(File.OpenRead("Assets/Art/Terminal.bytes"));
        for (int parts = r.ReadInt32(); parts > 0; parts--)
        {
            string name = System.Text.Encoding.ASCII.GetString(r.ReadBytes(8)).Trim();
            int count = r.ReadInt32(), indices = r.ReadInt32();
            Vector3 V3() => new Vector3(r.ReadSingle(), r.ReadSingle(), r.ReadSingle());
            Vector2 V2() => new Vector2(r.ReadSingle(), r.ReadSingle());
            var at = new Vector3[count];
            var normal = new Vector3[count];
            var uv = new Vector2[count];
            var baked = new Vector2[count];
            var colour = new Color32[count];
            for (int i = 0; i < count; i++)
            {
                at[i] = V3();
                normal[i] = V3();
                uv[i] = V2();
                baked[i] = V2();
                colour[i] = new Color(r.ReadSingle(), r.ReadSingle(), r.ReadSingle(), r.ReadSingle());
            }
            var t = new int[indices];
            for (int i = 0; i < indices; i++) t[i] = r.ReadInt32();
            var mesh = new Mesh { name = "Terminal" + name, indexFormat = IndexFormat.UInt32 };
            mesh.vertices = at;
            mesh.normals = normal;
            mesh.uv = uv;
            mesh.uv2 = baked;
            mesh.colors32 = colour;
            mesh.triangles = t;
            mesh.RecalculateBounds();
            AssetDatabase.CreateAsset(mesh, dir + "/Terminal" + name + ".asset");
        }
    }

    // ---- The replay's (Replay.cs) ----

    // The tyres' smoke and the spray, and the personal best.
    static void ReplayMaterials()
    {
        var haze = Haze();
        Save(Mats, "Smoke", haze, Color.white, Painted("Smoke", 64, (u, v) =>
        {
            float r = 2f * Mathf.Sqrt((u - 0.5f) * (u - 0.5f) + (v - 0.5f) * (v - 0.5f));
            return Grey(r < 0.5f ? Mathf.Lerp(0.9f, 0.4f, r * 2f) : Mathf.Lerp(0.4f, 0f, r * 2f - 1f));
        }, true, true));
        var best = Save(Mats, "Ghost", haze, new Color32(0x5a, 0xa5, 0xff, 84));
        best.SetFloat("_Cull", 2f);
        EditorUtility.SetDirty(best);
    }

    static Shader Haze() => Shader.Find("Windshield/Haze") ?? throw new Exception("Missing shader Haze");

    static readonly Dictionary<string, Mesh> kept = new Dictionary<string, Mesh>();

    // An aircraft in a livery, as a prefab in Resources/Aircraft: its parts
    // from Assets/Art/Aircraft (scripts/aircraft/unity.ts), named as there,
    // each surface that turns lying in its hinge.
    static void Aircraft(string type, string livery, Shader scenery)
    {
        string dir = Gen + "/Meshes/" + type;
        Directory.CreateDirectory(dir);
        Directory.CreateDirectory("Assets/Resources/Aircraft");
        var slots = new Dictionary<string, Material>();
        Material Paint(string slot)
        {
            if (slots.TryGetValue(slot, out var m)) return m;
            string art = "Aircraft/" + livery + "-" + slot;
            if (!File.Exists("Assets/Art/" + art + ".jpg")) art = "Aircraft/" + type + "-" + slot;
            bool plain = slot == "glass" || slot == "doors";
            m = Save(Gen + "/Materials", livery + "-" + slot, scenery,
                slot == "glass" ? new Color32(0x24, 0x33, 0x44, 0xff) : slot == "doors" ? new Color32(0xbf, 0xc6, 0xce, 0xff) : (Color32)Color.white,
                plain ? null : Art(art, true));
            m.SetFloat("_Cull", 0f); // the models' skins are single sheets
            if (slot == "glass") Look(m, 0.9f, 0.9f, 0.75f);
            else if (slot == "tyres") Look(m, 0.2f, 0.4f, 0.05f);
            else Look(m, 0.7f, 0.78f, 0.35f);
            return slots[slot] = m;
        }

        var root = new GameObject(livery).transform;
        var gear = Child("gear", root);
        Transform Child(string name, Transform parent)
        {
            var t = new GameObject(name).transform;
            t.SetParent(parent, false);
            return t;
        }
        Mesh Kept(Mesh mesh)
        {
            string path = dir + "/" + mesh.name + ".asset";
            // The livery before may have made it.
            if (kept.TryGetValue(path, out var before)) return before;
            AssetDatabase.CreateAsset(mesh, path);
            return kept[path] = mesh;
        }
        void Draw(Transform t, Mesh mesh, Material m, bool cast)
        {
            t.gameObject.AddComponent<MeshFilter>().sharedMesh = mesh;
            var r = t.gameObject.AddComponent<MeshRenderer>();
            r.sharedMaterial = m;
            r.shadowCastingMode = cast ? ShadowCastingMode.On : ShadowCastingMode.Off;
        }

        using var file = new BinaryReader(File.OpenRead("Assets/Art/Aircraft/" + type + ".bytes"));
        string Word() => System.Text.Encoding.ASCII.GetString(file.ReadBytes(12)).Trim();
        // The model's z runs aft, Unity's ahead.
        Vector3 Point(float over) => new Vector3(file.ReadInt16() / over, file.ReadInt16() / over, -file.ReadInt16() / over);
        Vector3 End() => new Vector3(file.ReadSingle(), file.ReadSingle(), -file.ReadSingle());
        for (int parts = file.ReadInt32(); parts > 0; parts--)
        {
            string name = Word(), slot = Word();
            float units = file.ReadSingle();
            Vector3 a = End(), b = End();
            var at = new Vector3[file.ReadInt32()];
            var t = new int[file.ReadInt32()];
            var normal = new Vector3[at.Length];
            var uv = new Vector2[at.Length];
            for (int i = 0; i < at.Length; i++) at[i] = Point(units);
            for (int i = 0; i < at.Length; i++) normal[i] = new Vector3(file.ReadSByte(), file.ReadSByte(), -file.ReadSByte()).normalized;
            for (int i = 0; i < at.Length; i++) uv[i] = new Vector2(file.ReadUInt16() / 65535f, file.ReadUInt16() / 65535f);
            for (int i = 0; i < t.Length; i++) t[i] = file.ReadUInt16();
            // Mirrored, a triangle's corners run the other way round.
            for (int i = 0; i < t.Length; i += 3) (t[i + 1], t[i + 2]) = (t[i + 2], t[i + 1]);

            var parent = name is "main" or "nose" or "doors" or "covers" ? gear : root;
            if (a != b)
            {
                // Its hinge, along the leading edge to starboard.
                var along = (b - a).normalized;
                if (along.x < 0f) along = -along;
                parent = Child(name + " hinge", root);
                parent.SetPositionAndRotation((a + b) / 2f, Quaternion.FromToRotation(Vector3.right, along));
                for (int i = 0; i < at.Length; i++)
                {
                    at[i] = parent.InverseTransformPoint(at[i]);
                    normal[i] = parent.InverseTransformDirection(normal[i]);
                }
            }
            var part = Child(name, parent);
            var mesh = new Mesh { name = name };
            mesh.vertices = at;
            mesh.RecalculateBounds();
            if (name.StartsWith("fan", StringComparison.Ordinal))
            {
                // Round its own axis.
                part.localPosition = mesh.bounds.center;
                mesh.vertices = at.Select(p => p - part.localPosition).ToArray();
            }
            mesh.normals = normal;
            mesh.uv = uv;
            mesh.colors32 = Enumerable.Repeat(new Color32(255, 255, 255, 255), at.Length).ToArray();
            mesh.triangles = t;
            mesh.RecalculateBounds();
            // The small parts' shadows are lost in the airframe's.
            bool small = slot is "detail" or "glass" || name.StartsWith("fan", StringComparison.Ordinal);
            Draw(part, Kept(mesh), Paint(slot), !small);
        }

        // Its shade on the ground, from above, the nose's row first.
        int px = file.ReadInt32();
        var seen = file.ReadBytes(px * px);
        var shade = Save(Gen + "/Materials", type + "-shade", Haze(), Color.black,
            Painted(type + "-shade", px, (u, v) => Grey(seen[Mathf.RoundToInt(v * px) * px + Mathf.RoundToInt(u * px)] / 255f), true, true));
        float half = type == "A320" ? 23f : 38f; // FILM_MODELS' shadow, film.ts
        var quad = new Mesh { name = "shade" };
        quad.vertices = new[] { new Vector3(-half, 0f, half), new Vector3(half, 0f, half), new Vector3(half, 0f, -half), new Vector3(-half, 0f, -half) };
        quad.uv = new[] { Vector2.zero, Vector2.right, Vector2.one, Vector2.up };
        quad.colors32 = Enumerable.Repeat(new Color32(255, 255, 255, 255), 4).ToArray();
        quad.triangles = new[] { 0, 1, 2, 0, 2, 3 };
        quad.RecalculateBounds();
        Draw(Child("shade", root), Kept(quad), shade, false);

        PrefabUtility.SaveAsPrefabAsset(root.gameObject, "Assets/Resources/Aircraft/" + livery + ".prefab");
        UnityEngine.Object.DestroyImmediate(root.gameObject);
    }

    // Land.bytes: a count, then each cell's vertices and triangles.
    static List<Mesh> LandMeshes()
    {
        string dir = Gen + "/Meshes/Land";
        Directory.CreateDirectory(dir);
        var meshes = new List<Mesh>();
        using var r = new BinaryReader(File.OpenRead("Assets/Art/Land.bytes"));
        for (int cell = r.ReadInt32(); cell > 0; cell--)
        {
            var at = new Vector3[r.ReadInt32()];
            var t = new int[r.ReadInt32()];
            for (int i = 0; i < at.Length; i++) at[i] = new Vector3(r.ReadSingle(), r.ReadSingle(), r.ReadSingle());
            for (int i = 0; i < t.Length; i++) t[i] = r.ReadInt32();
            var mesh = new Mesh { name = "Land " + cell, vertices = at, triangles = t };
            mesh.RecalculateBounds();
            AssetDatabase.CreateAsset(mesh, dir + "/" + cell + ".asset");
            meshes.Add(mesh);
        }
        return meshes;
    }

    // Tiling noise: Perlin's on a torus, so the edges meet.
    static float Tile(float u, float v, float scale, float seed)
    {
        float a = u * Mathf.PI * 2f, b = v * Mathf.PI * 2f;
        float r = scale / (Mathf.PI * 2f);
        float x = Mathf.Cos(a) * r, y = Mathf.Sin(a) * r, z = Mathf.Cos(b) * r, w = Mathf.Sin(b) * r;
        return (Mathf.PerlinNoise(x + seed, z + seed * 0.7f) + Mathf.PerlinNoise(y + seed * 1.3f, w + seed * 0.3f)) * 0.5f;
    }

    static Texture2D grass;
    static Texture2D apron;

    static float Smooth(float e0, float e1, float x)
    {
        float t = Mathf.Clamp01((x - e0) / (e1 - e0));
        return t * t * (3f - 2f * t);
    }

    // The sun as Runway() sets it: toward it, and its colour.
    static readonly Quaternion SunRotation = Quaternion.Euler(48f, 140f, 0f);
    static Vector3 ToSun => -(SunRotation * Vector3.forward);
    static readonly Color SunColour = new Color(1f, 0.96f, 0.9f);

    // The sky as the Three.js view grades it (three/Windshield3D.ts: the
    // horizon's colour, then the middle's at a quarter of the way up by the
    // sine of the elevation, then the top's), mixed in linear light; since
    // round D (13 Dec 2026, the user: better clouds) the sun's glow round it
    // and brighter haze under it, and high cloud. In linear light, for
    // direction d.
    static Color SkyAt(Vector3 d)
    {
        Color horizon = ((Color)new Color32(0xb7, 0xca, 0xdb, 0xff)).linear;
        Color top = ((Color)new Color32(0x3f, 0x78, 0xc0, 0xff)).linear;
        Color mid = Color.Lerp(horizon, top, 0.6f);
        const float midAt = 0.25f;
        float e = d.y;
        Color c = e >= 0f
            ? Color.Lerp(Color.Lerp(horizon, mid, Smooth(0f, midAt, e)), top, Smooth(midAt * 0.5f, 0.9f, e))
            : Color.Lerp(horizon, horizon * 0.8f, Smooth(0f, 0.3f, -e));
        Color sun = SunColour.linear;
        float toward = Mathf.Max(0f, Vector3.Dot(d, ToSun));
        // The haze brighter under the sun's side, low down.
        var flat = new Vector3(d.x, 0f, d.z);
        float side = flat.sqrMagnitude > 1e-6f ? Mathf.Max(0f, Vector3.Dot(flat.normalized, new Vector3(ToSun.x, 0f, ToSun.z).normalized)) : 0f;
        c += sun * (0.1f * Mathf.Pow(side, 3f) * Mathf.Pow(1f - Mathf.Abs(e), 10f));
        // High cloud, bright and torn, the blue between (27 Dec 2026, the sky
        // of the user's render): on a layer overhead, the side toward the
        // sun lighter, thinner down at the horizon, which whitens instead.
        if (e > 0f)
        {
            float r = 1f / (e + 0.1f), px = d.x * r, pz = d.z * r;
            float n = Veil(px, pz), behind = Veil(px + ToSun.x * 0.22f, pz + ToSun.z * 0.22f);
            float cover = Smooth(0.45f, 0.64f, n + 0.1f * toward - 0.02f) * Smooth(0f, 0.1f, e);
            float light = Mathf.Clamp01(0.62f + 3.2f * (n - behind) + 0.35f * toward);
            c = Color.Lerp(c, Color.Lerp(new Color(0.5f, 0.56f, 0.64f), new Color(1f, 0.99f, 0.97f), light), cover * 0.8f);
            c = Color.Lerp(c, new Color(0.95f, 0.96f, 0.97f), 0.3f * Mathf.Exp(-9f * e));
        }
        // The sun's glow, and its disc, far brighter.
        c += sun * (0.18f * Mathf.Pow(toward, 6f) + 0.5f * Mathf.Pow(toward, 60f) + 6f * Mathf.Pow(toward, 1800f));
        return c;
    }

    // The high cloud's thickness, 0 to 1. (Perlin noise mirrors about 0 in
    // Unity, so it is read well away from it.)
    static float Veil(float x, float z)
    {
        float wx = x + 1.1f * (Mathf.PerlinNoise(x * 0.9f + 103.3f, z * 0.9f + 108.1f) - 0.5f);
        float wz = z + 1.1f * (Mathf.PerlinNoise(x * 0.9f + 140.7f, z * 0.9f + 121.9f) - 0.5f);
        float n = 0f, amp = 1f, sum = 0f, f = 0.62f;
        for (int o = 0; o < 6; o++)
        {
            n += Mathf.PerlinNoise(wx * f + 411.2f + o * 5.3f, wz * f * 1.5f + 604.6f + o * 2.9f) * amp;
            sum += amp;
            amp *= 0.52f;
            f *= 2.05f;
        }
        return n / sum;
    }

    // SkyAt on a latitude-longitude panorama for Skybox/Panoramic
    // (Unity's own mapping: u = 1/2 - atan2(z, x) / 2π, v = 1 - acos(y) / π).
    static Texture2D SkyGradient()
    {
        const int w = 4096, h = 2048;
        var tex = new Texture2D(w, h, TextureFormat.RGB24, false);
        var px = new Color[w * h];
        for (int y = 0; y < h; y++)
        {
            float theta = (1f - (y + 0.5f) / h) * Mathf.PI;
            float sy = Mathf.Cos(theta), r = Mathf.Sin(theta);
            for (int x = 0; x < w; x++)
            {
                float lon = (0.5f - (x + 0.5f) / w) * Mathf.PI * 2f;
                var d = new Vector3(Mathf.Cos(lon) * r, sy, Mathf.Sin(lon) * r);
                var c = SkyAt(d).gamma;
                c.r = Mathf.Min(1f, c.r); c.g = Mathf.Min(1f, c.g); c.b = Mathf.Min(1f, c.b);
                px[y * w + x] = c;
            }
        }
        tex.SetPixels(px);
        tex.Apply();
        string path = Gen + "/Textures/Sky.png";
        File.WriteAllBytes(path, tex.EncodeToPNG());
        UnityEngine.Object.DestroyImmediate(tex);
        AssetDatabase.ImportAsset(path);
        var importer = (TextureImporter)AssetImporter.GetAtPath(path);
        importer.mipmapEnabled = false;
        importer.anisoLevel = 0; // or a line down the sky where the two edges meet
        importer.wrapModeU = TextureWrapMode.Repeat;
        importer.wrapModeV = TextureWrapMode.Clamp;
        importer.maxTextureSize = w;
        importer.textureCompression = TextureImporterCompression.CompressedHQ;
        importer.npotScale = TextureImporterNPOTScale.None;
        importer.SetPlatformTextureSettings(new TextureImporterPlatformSettings
        {
            name = "iPhone", overridden = true, maxTextureSize = w, format = TextureImporterFormat.ASTC_6x6,
        });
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
        if (m.HasProperty("_ApronMap")) m.SetTexture("_ApronMap", apron);
        if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", 0.05f);
        if (m.HasProperty("_Glossiness")) m.SetFloat("_Glossiness", 0.05f);
        if (m.HasProperty("_SpecularHighlights")) m.SetFloat("_SpecularHighlights", 0f);
        string path = folder + "/" + name + ".mat";
        AssetDatabase.CreateAsset(m, path);
        return m;
    }

    // Windshield/Lit's look: its glint, its smoothness, how much of the
    // sky it mirrors.
    static Material Look(Material m, float specular, float smoothness, float reflect)
    {
        m.SetFloat("_Specular", specular);
        m.SetFloat("_Smoothness", smoothness);
        m.SetFloat("_Reflect", reflect);
        EditorUtility.SetDirty(m);
        return m;
    }

    static float Frac(float x) => x - Mathf.Floor(x);
    static Color Grey(float g) => new Color(g, g, g);

    static void Materials(Shader lit, Shader unlit, Shader scenery, Shader cloud)
    {
        // Round D: grass muted toward olive, as farmland's is from the air
        // (round C's read as a bright lawn).
        Func<float, float, Color> grassPaint = (u, v) =>
        {
            float n = Tile(u, v, 6f, 3f) * 0.6f + Tile(u, v, 24f, 11f) * 0.4f;
            return Color.Lerp(new Color(0.25f, 0.32f, 0.17f), new Color(0.4f, 0.45f, 0.26f), n);
        };
        grass = Painted("Grass", 256, grassPaint);
        apron = Art("Pavement", false, 4096);
        TerminalMeshes();
        Save(Mats, "Ground", scenery, Color.white, grass);
        // The airport's ground, from scans: the asphalt in lanes 7.5 m wide,
        // the apron in slabs, the paint worn, the grass.
        var tarmac = Art("Asphalt");
        Look(Surface("Asphalt", scenery, new Color(0.35f, 0.34f, 0.325f), tarmac, 30f, new Vector4(7.5f, 400f, 0.10f, 0.25f), 4, 0f, true), 0.25f, 0.35f, 0.2f);
        Surface("Marking", scenery, new Color(0.84f, 0.84f, 0.81f), tarmac, 17f, Vector4.zero, 5, 0.75f);
        Surface("Paint", scenery, Color.white, tarmac, 17f, Vector4.zero, 6, 0.7f);
        Look(Surface("Concrete", scenery, new Color(0.535f, 0.525f, 0.495f), Art("Concrete"), 11f, new Vector4(7.5f, 7.5f, 0.17f, 0.45f), 3), 0.2f, 0.35f, 0.18f);
        var turf = Art("Grass");
        Surface("Rough", scenery, Color.white, turf, 15f, Vector4.zero, 1);
        Surface("Mown", scenery, Color.white, turf, 13f, new Vector4(10f, 100000f, 0.10f, 0f), 2);
        // The terminal.
        var bake = Art("TerminalBake");
        foreach (var part in new[] { "Wall", "Roof" })
        {
            var m = Look(Save(Mats, "Terminal" + part, scenery, Color.white, Art(part)), 0.3f, 0.45f, part == "Roof" ? 0.3f : 0.1f);
            m.EnableKeyword("_WS_BAKED");
            m.SetTexture("_BakeMap", bake);
        }
        Look(Save(Mats, "TerminalGlass", scenery, Color.white, Art("Glass", true)), 0.9f, 0.9f, 0.8f).EnableKeyword("_WS_GLASS");
        // The lights brighter than white (about 3 in linear light, the bloom
        // taking what is over 1.1), the strobe brighter still.
        Lamp("LightWhite", Hdr(new Color(1f, 0.97f, 0.86f), Glow));
        Lamp("LightGreen", Hdr(new Color(0.3f, 1f, 0.45f), Glow));
        Lamp("LightRed", Hdr(new Color(1f, 0.18f, 0.12f), Glow));
        Lamp("PapiRed", Hdr(new Color(1f, 0.12f, 0.08f), Glow), 0.55f);
        Lamp("Strobe", Hdr(Color.white, 2.2f));
        Lamp("LightBlue", Hdr(new Color(0.2f, 0.45f, 1f), Glow));
        Lamp("PapiWhite", Hdr(Color.white, Glow), 0.55f);
        // The airport's (Airport.cs): each takes its colours from the mesh.
        var concrete = Painted("Concrete", 256, (u, v) =>
        {
            float n = Tile(u, v, 8f, 41f) * 0.5f + Tile(u, v, 40f, 7f) * 0.5f;
            float g = Mathf.Lerp(0.5f, 0.62f, n);
            // Slabs 5 m square: the texture spans 20 m.
            float ju = Mathf.Abs(u * 4f - Mathf.Round(u * 4f)), jv = Mathf.Abs(v * 4f - Mathf.Round(v * 4f));
            if (Mathf.Min(ju, jv) < 0.012f) g *= 0.8f;
            return new Color(g, g * 0.99f, g * 0.96f);
        });
        // Panels 3 m square on 12 m.
        Save(Mats, "Wall", scenery, Color.white, Painted("Panels", 128, (u, v) =>
        {
            float g = 0.95f - 0.04f * Tile(u, v, 20f, 17f);
            float ju = Frac(u * 4f), jv = Frac(v * 4f);
            if (ju < 0.02f || jv < 0.02f) g *= 0.82f;
            return Grey(g);
        }));
        Look(Save(Mats, "Glass", scenery, new Color(0.62f, 0.68f, 0.74f)), 0.9f, 0.9f, 0.75f);
        Save(Mats, "Roof", scenery, Color.white);
        // A curtain wall, a module 3 m across a storey: mullions, the slab's
        // edge and a spandrel under the glass.
        var curtain = Painted("Curtain", 128, (u, v) =>
        {
            if (u < 0.035f || u > 0.965f) return Grey(0.88f);
            if (v < 0.05f) return Grey(0.8f);
            if (v < 0.2f) return Grey(0.42f);
            return Grey(0.3f + 0.08f * v + 0.03f * Tile(u, v, 4f, 3f));
        });
        Look(Save(Mats, "Facade", scenery, Color.white, curtain), 0.8f, 0.88f, 0.55f);
        // Cladding: a rib every metre on 8, a plinth at the foot of 16.
        Look(Save(Mats, "Metal", scenery, Color.white, Painted("Cladding", 128, (u, v) =>
        {
            if (v < 0.06f) return Grey(0.55f);
            return Grey(0.88f + 0.07f * Mathf.Sin(Frac(u * 8f) * Mathf.PI * 2f));
        })), 0.3f, 0.5f, 0.1f);
        Look(Save(Mats, "Jet", scenery, Color.white), 0.7f, 0.78f, 0.35f);
        Look(Save(Mats, "Vehicle", scenery, Color.white), 0.4f, 0.6f, 0.15f);
        // The landscape's (Landscape.cs).
        Save(Mats, "Fields", scenery, Color.white, Painted("Mottle", 256, (u, v) =>
            Grey(0.84f + 0.16f * (Tile(u, v, 5f, 51f) * 0.6f + Tile(u, v, 17f, 3f) * 0.4f))));
        // A crop's drilled strips and a tractor's tramlines, 24 m apart, soft:
        // fine rows only shimmer from the air.
        Save(Mats, "FieldRows", scenery, Color.white, Painted("Rows", 256, (u, v) =>
        {
            float g = 0.93f + 0.05f * Mathf.Sin(v * Mathf.PI * 2f * 3f);
            float t1 = (v - 0.47f) / 0.012f, t2 = (v - 0.53f) / 0.012f;
            g -= 0.2f * (Mathf.Exp(-t1 * t1) + Mathf.Exp(-t2 * t2));
            return Grey(g * (0.9f + 0.1f * Tile(u, v, 5f, 29f)));
        }));
        Save(Mats, "Hedge", scenery, Color.white);
        Save(Mats, "Canopy", scenery, Color.white);
        // A road's asphalt by the metre along (40 m a repeat), its edge lines
        // and its centre dashed.
        Save(Mats, "Road", scenery, Color.white, Painted("Road", 128, (u, v) =>
        {
            float g = Mathf.Lerp(0.2f, 0.29f, Tile(u, v, 6f, 61f));
            if (u < 0.045f || u > 0.955f) g = 0.8f;
            else if (Mathf.Abs(u - 0.5f) < 0.018f && Frac(v * 3f) < 0.4f) g = 0.8f;
            return new Color(g, g, g * 1.03f);
        }));
        Save(Mats, "Paved", scenery, Color.white, concrete);
        Save(Mats, "House", scenery, Color.white, Painted("House", 64, (u, v) =>
        {
            if (u > 0.33f && u < 0.67f && v > 0.38f && v < 0.8f) return Grey(0.24f);
            return Grey(0.93f + 0.05f * Tile(u, v, 3f, 5f));
        }));
        Look(Save(Mats, "Flats", scenery, Color.white, Painted("Bands", 64, (u, v) =>
        {
            if (u > 0.16f && u < 0.84f && v > 0.32f && v < 0.8f) return Grey(0.22f);
            if (v > 0.29f && v <= 0.32f && u > 0.14f && u < 0.86f) return Grey(0.75f);
            return Grey(0.93f);
        })), 0.2f, 0.6f, 0.12f);
        Save(Mats, "Roofs", scenery, Color.white);
        Save(Mats, "Plain", scenery, Color.white);

        // The overcast's base and its top: unlit, in lumps 2 km across.
        var overcast = Painted("Overcast", 256, (u, v) =>
            Grey(0.82f + 0.18f * (Tile(u, v, 4f, 71f) * 0.55f + Tile(u, v, 13f, 37f) * 0.3f + Tile(u, v, 41f, 8f) * 0.15f)));
        var below = Save(Mats, "CloudBelow", unlit, new Color(0.62f, 0.65f, 0.69f), overcast);
        below.mainTextureScale = new Vector2(40f, 40f);
        var above = Save(Mats, "CloudTop", unlit, new Color(1f, 1f, 1f), overcast);
        above.mainTextureScale = new Vector2(40f, 40f);
        // The clouds' puffs (Clouds.cs): soft at the rim, lumpy within.
        var puff = Painted("Puff", 128, (u, v) =>
        {
            float dx = u * 2f - 1f, dy = v * 2f - 1f;
            float r = Mathf.Sqrt(dx * dx + dy * dy);
            float n = Mathf.PerlinNoise(u * 5f + 2.1f, v * 5f + 7.3f) * 0.6f + Mathf.PerlinNoise(u * 13f + 9f, v * 13f + 1f) * 0.4f;
            float d = (1f - Smooth(0.25f, 1f, r + (n - 0.5f) * 0.35f)) * (0.8f + 0.2f * n);
            return Grey(Mathf.Clamp01(d));
        }, true);
        var cloudMat = Save(Mats, "Cloud", cloud, Color.white, puff);
        cloudMat.SetColor("_LitColor", new Color(1f, 0.985f, 0.96f));
        cloudMat.SetColor("_ShadeColor", new Color(0.74f, 0.78f, 0.84f));
        cloudMat.SetColor("_BaseShade", new Color(0.6f, 0.63f, 0.69f));
        EditorUtility.SetDirty(cloudMat);

        var sky = new Material(Shader.Find("Skybox/Panoramic")) { name = "Sky" };
        sky.SetTexture("_MainTex", SkyGradient());
        sky.SetFloat("_Mapping", 1f); // latitude-longitude
        sky.SetFloat("_ImageType", 0f); // all round
        sky.SetFloat("_Exposure", 1f);
        AssetDatabase.CreateAsset(sky, Mats + "/Sky.mat");
        // The towns' windows, some lit from dusk.
        foreach (var (name, share) in new[] { ("House", 0.45f), ("Flats", 0.5f) })
            AssetDatabase.LoadAssetAtPath<Material>(Mats + "/" + name + ".mat").SetFloat("_Windows", share);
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
        sun.color = SunColour;
        sun.shadows = LightShadows.Soft;
        sun.shadowStrength = 0.7f;
        sun.transform.rotation = SunRotation;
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
        // Neutral: the lit halls and lamps roll off to white, not clip.
        profile.Add<Tonemapping>(true).mode.Override(TonemappingMode.Neutral);
        var grade = profile.Add<ColorAdjustments>(true);
        grade.postExposure.Override(0.2f);
        grade.contrast.Override(10f);
        // Round D: less than round C's 12, which made the land a lawn.
        grade.saturation.Override(3f);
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

    // The lake shares its slopes, bank and trees with the web view.
    // In the spare last row, the angle up to the skyline from mid-lake.
    static void Water()
    {
        const int W = 256, H = 512;
        var pixels = File.ReadAllBytes("Assets/Art/Water.bytes");
        for (int i = 0; i < W; i++)
        {
            float theta = (i + 0.5f) * 2f * Mathf.PI / W, rise = 0f;
            float dx = Mathf.Sin(theta), dz = Mathf.Cos(theta);
            for (float d = 3000f; d < 24000f; d += 100f)
                rise = Mathf.Max(rise, Relief.Height(950f + dx * d, 1250f + dz * d) / d);
            pixels[4 * ((H - 1) * W + i) + 3] = (byte)Mathf.Min(255, Mathf.RoundToInt(1020f * rise));
        }
        var map = new Texture2D(W, H, TextureFormat.RGBA32, true, true)
        {
            filterMode = FilterMode.Trilinear, wrapMode = TextureWrapMode.Repeat, anisoLevel = 4,
        };
        map.SetPixelData(pixels, 0);
        map.Apply();
        AssetDatabase.CreateAsset(map, Gen + "/Textures/Water.asset");
        var shader = Shader.Find("Windshield/Water") ?? throw new Exception("Missing shader Water");
        var water = new Material(shader) { name = "Water", renderQueue = Ground + 7 };
        water.SetTexture("_Water", map);
        water.SetTexture("_Sky", RenderSettings.skybox.GetTexture("_MainTex"));
        AssetDatabase.CreateAsset(water, Mats + "/Water.mat");
    }

    static void Nature(bool urp, Shader lit)
    {
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        Lighting();

        // The land (scripts/scenery/land): its height for what stands on it
        // (Relief.cs), its meshes in cells 6.4 km square.
        File.Copy("Assets/Art/LandHeight.bytes", "Assets/Resources/LandHeight.bytes", true);
        AssetDatabase.ImportAsset("Assets/Resources/LandHeight.bytes");
        Water();
        var landShader = Shader.Find("Windshield/Land");
        if (landShader == null) throw new Exception("Missing shader Land");
        var ground = new Material(landShader) { name = "Land" };
        ground.SetTexture("_ColourMap", Art("LandColour", true));
        ground.SetTexture("_ShapeMap", Art("LandShape", false, 4096));
        ground.SetTexture("_WaterMap", Art("LandWater", false, 4096));
        ground.SetTexture("_DetailMap", Art("LandDetail"));
        AssetDatabase.CreateAsset(ground, Mats + "/Land.mat");
        var hills = new GameObject("Land").transform;
        // A little under what lies on it, which from afar is too thin for the
        // depth to tell apart from it.
        hills.position = new Vector3(0, -1.5f, 0);
        foreach (var mesh in LandMeshes())
        {
            var go = new GameObject(mesh.name);
            go.transform.SetParent(hills, false);
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            var r = go.AddComponent<MeshRenderer>();
            r.sharedMaterial = ground;
            r.shadowCastingMode = ShadowCastingMode.Off;
        }

        // The clouds (Clouds.cs), made at the start and sorted as the eye moves.
        var clouds = new GameObject("Clouds").AddComponent<Clouds>();
        clouds.material = AssetDatabase.LoadAssetAtPath<Material>(Mats + "/Cloud.mat");

        // The land round the airport (Landscape.cs), its meshes saved.
        string landDir = Gen + "/Meshes/Landscape";
        Directory.CreateDirectory(landDir);
        var land = new GameObject("Landscape").transform;
        int landTris;
        AssetDatabase.StartAssetEditing();
        try
        {
            landTris = Landscape.Build(land, n => AssetDatabase.LoadAssetAtPath<Material>(Mats + "/" + n + ".mat"), (name, mesh, mat, parent, cast) =>
            {
                mesh.name = name;
                AssetDatabase.CreateAsset(mesh, landDir + "/" + name.Replace(' ', '_').Replace(',', '_') + ".asset");
                var go = new GameObject(name);
                go.transform.SetParent(parent, false);
                go.AddComponent<MeshFilter>().sharedMesh = mesh;
                var r = go.AddComponent<MeshRenderer>();
                r.sharedMaterial = mat;
                r.shadowCastingMode = cast ? ShadowCastingMode.On : ShadowCastingMode.Off;
                r.receiveShadows = true;
                return go;
            });
        }
        finally
        {
            AssetDatabase.StopAssetEditing();
        }
        Debug.Log($"[WindshieldBuild] landscape: {landTris} triangles in {land.childCount} meshes; {Landscape.Stats}");

        var set = ScatterKinds(lit);
        AssetDatabase.CreateAsset(set, Gen + "/ScatterSet.asset");
        var scatter = new GameObject("Nature").AddComponent<Scatter>();
        scatter.set = set;
        AssetDatabase.SaveAssets();
        EditorSceneManager.SaveScene(scene, NatureScene);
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
            Debug.Log("[WindshieldBuild] nature from the low-poly pack: " + string.Join(", ", fromPack.Select(k => k.name)));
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
        Debug.Log("[WindshieldBuild] nature made up (the low-poly pack not imported)");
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
        string output = Environment.GetEnvironmentVariable("WINDSHIELD_OUT");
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
        Debug.Log($"[WindshieldBuild] build {s.result}: {s.totalErrors} errors, {s.totalWarnings} warnings, {s.totalSize / 1048576} MB, to {output}");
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
        Debug.Log("[WindshieldBuild] Data in UnityFramework, NativeCallProxy.h public");
#endif
    }
}
