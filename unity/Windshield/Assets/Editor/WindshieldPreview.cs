// Renders the windshield from the approach to PNG files on a desktop, to
// check the scenery without an iPhone build (13 Dec 2026). It makes the scenes
// as the CI's build does (WindshieldBuild.MakeScenes), sets them up in the
// editor and draws each shot through the game's own camera:
//   Unity -batchmode -projectPath unity/Windshield \
//         -executeMethod WindshieldPreview.Render -logFile -
// (not -nographics: it draws). The pictures go to unity/builds/preview, or
// WINDSHIELD_PREVIEW_OUT; WINDSHIELD_PREVIEW_SHOTS picks shots by name
// (comma separated) and WINDSHIELD_PREVIEW_TIMES the light: day, dusk, night, rain
// (a dusk picture's name ends in -dusk, and so on). The replay's shots
// (replay-…, Replay.cs) are the app's own messages, ReplayShots.txt from
// scripts/scenery/replay-shots.ts. What is outside the 3D cockpit (cockpit-…)
// is the app's messages too, as a phone sent them. Every other shot is in the game's frame: x east, y up, z north
// of the threshold, m; the view 800 points wide as a phone's landscape.
using System;
using System.Collections.Generic;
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
        public int viewH; // points
        public Shot(string name, float x, float y, float z, float hdg, float pitch, float visM = 10000f, float baseFt = -1f, float bank = 0f)
        {
            this.name = name; this.x = x; this.y = y; this.z = z; this.hdg = hdg; this.pitch = pitch;
            this.visM = visM; this.baseFt = baseFt; this.bank = bank;
            viewH = 330;
        }
    }

    // The glide path's height (3°, aiming 300 m past the threshold) d m before it.
    static float OnPath(float d) => (d + 300f) * Mathf.Tan(3f * Mathf.Deg2Rad) + 3.5f;

    static readonly Shot[] Shots =
    {
        new Shot("final-8nm", 0f, OnPath(14800f), -14800f, 0f, 2.5f),
        // The valley (scripts/scenery/land, 27 Dec 2026).
        new Shot("valley-12nm", 0f, 914f, -22000f, 0f, 2.5f),
        new Shot("valley-river", -1500f, 900f, -12500f, 15f, -4f) { viewH = 450 },
        new Shot("valley-west", 1200f, 600f, -9800f, 300f, 0f) { viewH = 450 },
        new Shot("valley-ahead", 0f, 420f, 1500f, 12f, 1f) { viewH = 450 },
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
        // The scenery's look (26 Dec 2026), as an outside view has it: the
        // threshold from above, the apron from over the taxiway, the
        // terminal from a stand's height.
        new Shot("lake", -40f, 363f, -1500f, 16f, 0f),
        new Shot("lake-low", 540f, 66f, 1290f, 57f, -3f),
        new Shot("look-runway", 120f, 78f, -150f, 322f, -13f) { viewH = 450 },
        new Shot("look-apron", -205f, 46f, 930f, 326f, -4f) { viewH = 450 },
        new Shot("look-terminal", -345f, 11f, 1205f, 312f, 4f) { viewH = 450 },
    };

    // Outside the 3D cockpit: the screen in points, OnPose's flight and
    // OnHead's look (the A350 and the A320 ahead, then to each side).
    static readonly (string name, int w, int h, string pose, string head)[] Cockpits =
    {
        ("cockpit-a350", 393, 852, "5.82,308.18,-5556,359.94,3.046,0,0,136", "0,-31.433,70.923,0.58"),
        ("cockpit-a320", 393, 852, "5.7,302.24,-5442.57,359.94,3.041,0,1.6,136", "0,-31.433,70.923,0.555"),
        ("cockpit-left", 852, 393, "5.66,300.38,-5407.12,359.94,3.039,0,2.1,136.1", "-30.254,-17.466,50.5,0.555"),
        ("cockpit-right", 852, 393, "5.82,308.18,-5556,359.94,3.046,0,0,136", "22.003,-18.842,50.5,0.58"),
    };

    const int ViewW = 800, Scale = 2;

    // The weather each time of WINDSHIELD_PREVIEW_TIMES gives, as the app sends
    // it (weatherCsv, outside/unity/conditions.ts); day is the shot's own.
    static readonly Dictionary<string, string> Times = new Dictionary<string, string>
    {
        { "morning", "10000,-1,0,1,2,1.38,2.3,92,19,16769205,9024988,4356531,9024988,16767917,0,0" },
        { "dusk", "10000,-1,0,1,2,0.4,0.6,282,2,16288610,7821446,2109019,7821446,16748384,0,0" },
        { "night", "10000,-1,0,1,2,0.1,0.055,232,32,2569036,1055800,330779,1055800,10995711,0,0" },
        { "rain", "6000,-1,0.68,0.68,1.36,1.68,0,160,38,7834787,5269121,5008016,5269121,16774370,0,0" }, // steady, by day
    };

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

            var times = (Environment.GetEnvironmentVariable("WINDSHIELD_PREVIEW_TIMES") ?? "")
                .Split(',').Select(s => s.Trim()).Where(s => s.Length > 0).ToArray();
            if (times.Length == 0) times = new[] { "day" };

            var rt = new RenderTexture(ViewW * Scale, 330 * Scale, 32, RenderTextureFormat.ARGB32) { antiAliasing = 4 };
            void View(int h) => ws.OnView(string.Format(System.Globalization.CultureInfo.InvariantCulture, "{0},{1},{2}", ViewW, h, NoseLine(ViewW, 0f, h)));
            View(330);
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
            // The weather in effect, the picture taken and named.
            void Sky(string time, string other) => ws.OnWeather(Environment.GetEnvironmentVariable("WINDSHIELD_PREVIEW_WEATHER") ?? (Times.TryGetValue(time, out string sky) ? sky : null) ?? other);
            void Take(string name, string time)
            {
                ws.Refresh();
                if (scatter != null) scatter.Draw(cam);
                if (clouds != null) clouds.Sort(cam);
                Debug.Log($"[WindshieldPreview] {name}: {InView(cam)} triangles in view, Scatter {(scatter != null ? scatter.DrawnTriangles : 0)}");
                cam.targetTexture = rt;
                cam.Render();
                RenderTexture.active = rt;
                var tex = new Texture2D(rt.width, rt.height, TextureFormat.RGB24, false);
                tex.ReadPixels(new Rect(0, 0, rt.width, rt.height), 0, 0);
                tex.Apply();
                RenderTexture.active = null;
                cam.targetTexture = null;
                string file = Path.Combine(outDir, name + (time == "day" ? "" : "-" + time) + ".png");
                File.WriteAllBytes(file, tex.EncodeToPNG());
                UnityEngine.Object.DestroyImmediate(tex);
                Debug.Log("[WindshieldPreview] " + file);
            }
            void Size(int w, int h)
            {
                if (rt.width == w * Scale && rt.height == h * Scale) return;
                rt.Release();
                rt.width = w * Scale;
                rt.height = h * Scale;
            }
            foreach (string time in times)
            foreach (var s in Shots)
            {
                if (only.Length > 0 && !only.Contains(s.name)) continue;
                View(s.viewH);
                Size(ViewW, s.viewH);
                // An optional app bridge message for a specific view, as sent
                // by outside/unity/conditions.ts. Freeze the wiper mid-stroke.
                Sky(time, Csv(s.visM, s.baseFt));
                // Sample the three routes in outside/taxi.ts at 22 s, mid-turn.
                ws.OnPose(Csv(s.x, s.y, s.z, s.hdg, s.pitch, s.bank, 1.86f, 140f,
                    -183.22f, -19f, 140.71f, -293.26f, 1037.78f, 146.26f, -300f, 2101.33f, 180f));
                Take(s.name, time);
            }
            foreach (string time in times)
            foreach (var c in Cockpits)
            {
                if (only.Length > 0 && !only.Contains(c.name)) continue;
                Sky(time, Csv(10000f, -1f));
                ws.OnPose(c.pose);
                ws.OnHead(c.head);
                Size(c.w, c.h);
                cam.targetTexture = rt; // its shape is the picture's
                Take(c.name, time);
                ws.OnHead("");
            }
            var replay = ws.GetComponent<Replay>();
            foreach (string time in times)
            foreach (string line in File.ReadAllLines("Assets/Editor/ReplayShots.txt"))
            {
                var part = line.Split('|');
                if (part.Length < 4 || (only.Length > 0 && !only.Contains(part[0]))) continue;
                var size = part[2].Split(',').Select(int.Parse).ToArray();
                Sky(part[0] == "replay-spray" ? "rain" : time, Csv(10000f, -1f));
                replay.OnReplay(part[1]);
                replay.OnFilm(part[3]);
                Size(size[0], size[1]);
                // Its shape is the picture's, as the screen's on a phone.
                cam.targetTexture = rt;
                Take(part[0], time);
                if (part[0] == "replay-touchdown") ClipPicture(cam, Path.Combine(outDir, "replay-clip" + (time == "day" ? "" : "-" + time) + ".png"));
                replay.OnReplay("");
            }
        }
        catch (Exception e)
        {
            Debug.LogError("[WindshieldPreview] " + e);
            code = 1;
        }
        EditorApplication.Exit(code);
    }

    // The clip's picture as its film's writer gets it (ReplayClip.cs): read
    // back from the GPU, its first row the lowest, as a Texture2D's is; upside
    // down here, it would be in the film.
    static void ClipPicture(Camera cam, string file)
    {
        var picture = ReplayClip.Picture();
        var camera = new GameObject("Clip camera").AddComponent<Camera>();
        ReplayClip.Draw(cam, camera, picture);
        var read = UnityEngine.Rendering.AsyncGPUReadback.Request(picture, 0, TextureFormat.BGRA32);
        read.WaitForCompletion();
        var tex = new Texture2D(picture.width, picture.height, TextureFormat.BGRA32, false);
        tex.LoadRawTextureData(read.GetData<byte>());
        tex.Apply();
        File.WriteAllBytes(file, tex.EncodeToPNG());
        UnityEngine.Object.DestroyImmediate(tex);
        UnityEngine.Object.DestroyImmediate(camera.gameObject);
        UnityEngine.Object.DestroyImmediate(picture);
        Debug.Log("[WindshieldPreview] " + file);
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
