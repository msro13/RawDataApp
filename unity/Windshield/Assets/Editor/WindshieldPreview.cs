// Renders the windshield from the approach to PNG files on a desktop, to
// check the scenery without an iPhone build (13 Dec 2026). It makes the scenes
// as the CI's build does (WindshieldBuild.MakeScenes), sets them up in the
// editor and draws each shot through the game's own camera:
//   Unity -batchmode -projectPath unity/Windshield \
//         -executeMethod WindshieldPreview.Render -logFile -
// (not -nographics: it draws). The pictures go to unity/builds/preview, or
// WINDSHIELD_PREVIEW_OUT; WINDSHIELD_PREVIEW_SHOTS picks shots by name
// (comma separated). Every shot is in the game's frame: x east, y up, z north
// of the threshold, m; the view 800 points wide as a phone's landscape.
using System;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

public static class WindshieldPreview
{
    struct Shot
    {
        public string name;
        public float x, y, z, hdg, pitch, bank;
        public float visM, baseFt; // baseFt < 0: no cloud base
        public Shot(string name, float x, float y, float z, float hdg, float pitch, float visM = 10000f, float baseFt = -1f, float bank = 0f)
        {
            this.name = name; this.x = x; this.y = y; this.z = z; this.hdg = hdg; this.pitch = pitch;
            this.visM = visM; this.baseFt = baseFt; this.bank = bank;
        }
    }

    // The glide path's height (3°, aiming 300 m past the threshold) d m before it.
    static float OnPath(float d) => (d + 300f) * Mathf.Tan(3f * Mathf.Deg2Rad) + 3.5f;

    static readonly Shot[] Shots =
    {
        new Shot("final-8nm", 0f, OnPath(14800f), -14800f, 0f, 2.5f),
        new Shot("final-4nm", 0f, OnPath(7400f), -7400f, 0f, 2.5f),
        new Shot("final-2nm", 0f, OnPath(3700f), -3700f, 0f, 2.5f),
        new Shot("final-500ft", 0f, OnPath(2600f), -2600f, 0f, 2.5f),
        new Shot("final-100ft", 0f, OnPath(280f), -280f, 0f, 3f),
        new Shot("rollout", 0f, 4.5f, 700f, 0f, 0f),
        new Shot("base-turn", -4200f, 520f, -7000f, 35f, 1f, bank: -20f),
        new Shot("intercept-right", 3500f, 600f, -9500f, 340f, 1.5f),
        new Shot("go-around", 0f, 600f, 3600f, 0f, 12f),
        new Shot("haze-3km", 0f, OnPath(3700f), -3700f, 0f, 2.5f, 3000f, 1000f),
        new Shot("under-overcast", 0f, OnPath(1500f), -1500f, 0f, 2.5f, 3000f, 400f),
        new Shot("minima", 0f, OnPath(900f), -900f, 0f, 2.5f, 550f, 200f),
        // Round D's: the airport from the runway, the taxiway and above.
        new Shot("rollout-terminal", 0f, 4.5f, 1250f, 305f, 0f),
        new Shot("taxi-apron", -190f, 4.5f, 880f, 335f, -2f),
        new Shot("overview", -2600f, 520f, 3300f, 138f, -6f),
        new Shot("short-final-left", -60f, OnPath(1200f), -1200f, 345f, 1f),
        // The countryside under short final (Countryside.cs, 15 Dec 2026).
        new Shot("traffic", -10f, 22f, -290f, 335f, 2f),
        new Shot("rescue", 20f, 98f, -385f, 27f, -7f),
        new Shot("interchange", 0f, 655f, -1660f, 0f, -56f),
        new Shot("final-1nm", 0f, OnPath(1850f), -1850f, 0f, 2.5f),
        new Shot("final-300ft", 0f, OnPath(1500f), -1500f, 0f, 2.5f),
        new Shot("final-200ft", 0f, OnPath(900f), -900f, 0f, 2.5f),
        new Shot("short-final-right", 40f, OnPath(1400f), -1400f, 20f, 1f),
    };

    const int ViewW = 800, ViewH = 330, Scale = 2;

    public static void Render()
    {
        int code = 0;
        try
        {
            // The colour space the build sets (WindshieldBuild.Player).
            PlayerSettings.colorSpace = ColorSpace.Linear;
            WindshieldBuild.MakeScenes();
            EditorSceneManager.OpenScene(WindshieldBuild.RunwayScene, OpenSceneMode.Single);
            EditorSceneManager.OpenScene(WindshieldBuild.NatureScene, OpenSceneMode.Additive);
            var ws = UnityEngine.Object.FindAnyObjectByType<Windshield>();
            if (ws == null) throw new Exception("no Windshield in the runway scene");
            ws.Setup();
            var scatter = UnityEngine.Object.FindAnyObjectByType<Scatter>();
            if (scatter != null) scatter.Prepare();
            var clouds = UnityEngine.Object.FindAnyObjectByType<Clouds>();
            if (clouds != null) clouds.Prepare();
            Budget();
            var cam = Camera.main;

            string outDir = Environment.GetEnvironmentVariable("WINDSHIELD_PREVIEW_OUT");
            if (string.IsNullOrEmpty(outDir)) outDir = Path.GetFullPath(Path.Combine(Application.dataPath, "../../builds/preview"));
            Directory.CreateDirectory(outDir);
            var only = (Environment.GetEnvironmentVariable("WINDSHIELD_PREVIEW_SHOTS") ?? "")
                .Split(',').Select(s => s.Trim()).Where(s => s.Length > 0).ToArray();

            var rt = new RenderTexture(ViewW * Scale, ViewH * Scale, 32, RenderTextureFormat.ARGB32) { antiAliasing = 4 };
            var tex = new Texture2D(rt.width, rt.height, TextureFormat.RGB24, false);
            ws.OnView(string.Format(System.Globalization.CultureInfo.InvariantCulture, "{0},{1},{2}", ViewW, ViewH, NoseLine(ViewW, 0f, ViewH)));
            // A few frames first: the batch Editor's first frames draw some
            // materials with another's values (pale or dark fields), which a
            // running player never shows.
            for (int k = 0; k < 3; k++)
            {
                ws.OnWeather(Csv(Shots[0].visM, Shots[0].baseFt));
                ws.OnPose(Csv(Shots[0].x, Shots[0].y, Shots[0].z, Shots[0].hdg, Shots[0].pitch, Shots[0].bank));
                ws.Refresh();
                if (clouds != null) clouds.Sort(cam);
                cam.targetTexture = rt;
                cam.Render();
                cam.targetTexture = null;
            }
            foreach (var s in Shots)
            {
                if (only.Length > 0 && !only.Contains(s.name)) continue;
                // An optional app bridge message for a specific view, as sent
                // by outside/unity/conditions.ts. Freeze the wiper mid-stroke.
                ws.OnWeather(Environment.GetEnvironmentVariable("WINDSHIELD_PREVIEW_WEATHER") ?? Csv(s.visM, s.baseFt));
                // Sample the three routes in outside/taxi.ts at 22 s, mid-turn.
                ws.OnPose(Csv(s.x, s.y, s.z, s.hdg, s.pitch, s.bank, 1.86f, 140f,
                    -183.22f, -19f, 140.71f, -293.26f, 1037.78f, 146.26f, -300f, 2101.33f, 180f));
                ws.Refresh();
                if (scatter != null) scatter.Draw(cam);
                if (clouds != null) clouds.Sort(cam);
                Debug.Log($"[WindshieldPreview] {s.name}: {InView(cam)} triangles in view, Scatter {(scatter != null ? scatter.DrawnTriangles : 0)}");
                cam.targetTexture = rt;
                cam.Render();
                cam.targetTexture = null;
                RenderTexture.active = rt;
                tex.ReadPixels(new Rect(0, 0, rt.width, rt.height), 0, 0);
                tex.Apply();
                RenderTexture.active = null;
                string file = Path.Combine(outDir, s.name + ".png");
                File.WriteAllBytes(file, tex.EncodeToPNG());
                Debug.Log("[WindshieldPreview] " + file);
            }
        }
        catch (Exception e)
        {
            Debug.LogError("[WindshieldPreview] " + e);
            code = 1;
        }
        EditorApplication.Exit(code);
    }

    // The triangles each part of the scenery draws (all of it, before the
    // camera leaves out what it does not see), for the phone's budget.
    static void Budget()
    {
        var groups = new System.Collections.Generic.Dictionary<string, long>();
        foreach (var mf in UnityEngine.Object.FindObjectsByType<MeshFilter>(FindObjectsSortMode.None))
        {
            if (mf.sharedMesh == null || !mf.gameObject.activeInHierarchy) continue;
            string parent = mf.transform.parent != null ? mf.transform.parent.name : "-";
            string key = parent + "/" + mf.name.Split(' ')[0];
            long t = 0;
            for (int i = 0; i < mf.sharedMesh.subMeshCount; i++) t += mf.sharedMesh.GetIndexCount(i) / 3;
            groups[key] = groups.TryGetValue(key, out var g) ? g + t : t;
        }
        long all = 0;
        foreach (var kv in groups.OrderByDescending(k => k.Value))
        {
            all += kv.Value;
            Debug.Log($"[WindshieldPreview] triangles {kv.Key}: {kv.Value}");
        }
        Debug.Log($"[WindshieldPreview] triangles in all (Scatter's instances apart): {all}");
    }

    // The triangles of the meshes the camera's frustum takes in (as Unity
    // culls them: by their bounds), for the iPhone's budget.
    static long InView(Camera cam)
    {
        var planes = GeometryUtility.CalculateFrustumPlanes(cam);
        long t = 0;
        foreach (var r in UnityEngine.Object.FindObjectsByType<MeshRenderer>(FindObjectsSortMode.None))
        {
            if (!r.enabled || !r.gameObject.activeInHierarchy || !GeometryUtility.TestPlanesAABB(planes, r.bounds)) continue;
            var mf = r.GetComponent<MeshFilter>();
            if (mf == null || mf.sharedMesh == null) continue;
            for (int i = 0; i < mf.sharedMesh.subMeshCount; i++) t += mf.sharedMesh.GetIndexCount(i) / 3;
        }
        return t;
    }

    static string Csv(params float[] v) => string.Join(",", v.Select(f => f.ToString("R", System.Globalization.CultureInfo.InvariantCulture)));

    // Where the nose points, pt from the view's top, as the app's noseLine
    // (components/flightgame/outside/scene.ts) has it.
    static float NoseLine(float w, float top, float bottom)
    {
        float f = w / 2f / Mathf.Tan(25f * Mathf.Deg2Rad);
        float At(float deg) => f * (Mathf.Tan(5f * Mathf.Deg2Rad) + Mathf.Tan((deg - 5f) * Mathf.Deg2Rad));
        float middle = top + 0.58f * Mathf.Max(0f, bottom - top) - At(7f);
        float farEnd = bottom - 4f - At(9f);
        float nearEnd = top + 4f - At(5f);
        return Mathf.Max(Mathf.Min(middle, farEnd), nearEnd);
    }
}
