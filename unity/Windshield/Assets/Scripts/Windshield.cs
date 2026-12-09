// The windshield in Unity, for the spike that measures Unity against the
// Three.js view (components/flightgame/outside) on the iPhone: the game's
// runway, its lights and PAPI, the sky, fog and cloud base, the camera set as
// three/camera.ts sets it, and the frame rate and memory sent back to the app
// once a second. The nature scene (Nature.unity, Scatter.cs) is loaded beside
// it on request.
//
// The app (components/flightgame/outside/unity) sends, to the GameObject
// "Windshield":
//   OnView    "w,h,nose"           the view's size and where the nose points, pt from its top (noseLine)
//   OnPose    "x,y,z,hdg,pitch,bank"  the pilots' eyes, m (x east, y up, z north of the threshold), and the attitude, degrees
//   OnWeather "visM,cloudBaseFt"   cloudBaseFt -1 for none
//   OnScene   "runway" or "nature"
// and gets JSON: {"event":"ready"} and {"event":"stats",...}, the stats
// with where each frame's time went (the CPU's threads, the GPU, the wait
// for the display), the frame rate asked for and the screen's (round B,
// 9 Dec 2026: build 54 held 30 fps exactly, both views alike).
using System.Globalization;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Profiling;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.SceneManagement;

public class Windshield : MonoBehaviour
{
    // The game's runway (sim/world/runways.ts MALE_36, outside/scene.ts and
    // three/airport.ts): 3,000 m drawn, everything across it twice a 45 m
    // runway's (WIDE, the user's choice of 15 Nov 2026).
    const float CourseDeg = 359.94f;
    const float RunwayLength = 3000f;
    const float Wide = 2f;
    const float HalfWidth = 22.5f * Wide;
    // The camera (scene.ts): 50° across, the view's centre 5° below the nose.
    const float HFovDeg = 50f;
    const float LookDownDeg = 5f;
    const float NearM = 0.3f;
    const float FarM = 60000f;
    // The PAPI, left of the runway by the aiming point: inner to outer, white above.
    const float PapiAlong = 300f;
    static readonly float[] PapiDeg = { 3.5f, 3f + 1f / 6f, 2f + 5f / 6f, 2.5f };

    static readonly CultureInfo Inv = CultureInfo.InvariantCulture;

    Camera cam;
    Transform runway;
    readonly Renderer[] papi = new Renderer[4];
    readonly Vector3[] papiAt = new Vector3[4];
    Material papiRed, papiWhite;
    GameObject cloudBelow, cloudTop;

    float viewW = 390f, viewH = 300f, nose = 40f;
    Vector3 eye = new Vector3(0f, 300f, -5700f);
    Quaternion attitude = Quaternion.identity;
    float visibilityM = 10000f;
    float cloudBaseM = -1f;
    // The Three.js view's colours (theme.ts: skyHorizon, fog, overcast).
    static readonly Color SkyHorizon = new Color32(0xb7, 0xca, 0xdb, 0xff);
    static readonly Color FogGrey = new Color32(0xb3, 0xb9, 0xbf, 0xff);
    static readonly Color Overcast = new Color32(0x8e, 0x96, 0x9e, 0xff);
    // The setup's clearest weather, 10 km, is "10 km or more": a fair day's
    // 40 km, as three/Windshield3D.ts's setWeather has it.
    const float ClearM = 10000f;
    const float FairDayM = 40000f;
    // Unity mixes the fog in linear light, where the same density looks
    // thicker than the Three.js view's (mixed in sRGB): 0.6 of it leaves a
    // dark thing about as much of its colour. Build 54's 3 / 10 km, taken
    // as it was, all but hid the runway 2.8 NM out (9 Dec 2026).
    const float LinearFog = 0.6f;

    string scene = "runway";
    bool natureLoaded, natureBusy;

    // The frame rate over each second, the slowest frame in it.
    int frames;
    float windowStart, worstMs, sumMs;
    int poses;
    // Where each frame's time went (FrameTimingManager, on with the player's
    // frame timing stats): the main thread, the render thread, the GPU, and
    // the main thread's wait for the display, ms, summed over the second.
    readonly FrameTiming[] timing = new FrameTiming[1];
    double cpuMs, renderMs, gpuMs, waitMs;
    int timed;
    uint syncInterval;

    void Awake()
    {
        Application.targetFrameRate = 60;
        QualitySettings.vSyncCount = 0;
    }

    void Start()
    {
        cam = Camera.main;
        cam.nearClipPlane = NearM;
        cam.farClipPlane = FarM;
        cam.allowHDR = false;

        // As the Three.js view, at most 2 pixels a point (MAX_DPR_3D): an
        // iPhone's 3 would draw 2.25 times the pixels.
        if (GraphicsSettings.currentRenderPipeline is UniversalRenderPipelineAsset urp)
        {
            float pointScale = Mathf.Max(1f, Mathf.Round(Screen.dpi / 163f));
            urp.renderScale = Mathf.Clamp(2f / pointScale, 0.5f, 1f);
        }

        BuildGround();
        BuildRunway();
        BuildLights();
        BuildClouds();
        ApplyWeather();
        windowStart = Time.realtimeSinceStartup;
        RNBridge.Send("{\"event\":\"ready\"}");
    }

    // ---- Messages from the app ----

    public void OnView(string csv)
    {
        var v = Floats(csv, 3);
        if (v == null) return;
        viewW = Mathf.Max(1f, v[0]);
        viewH = Mathf.Max(1f, v[1]);
        nose = v[2];
    }

    public void OnPose(string csv)
    {
        var v = Floats(csv, 6);
        if (v == null) return;
        eye = new Vector3(v[0], v[1], v[2]);
        // Heading, pitch and bank in turn (Unity's Euler: yaw about y, then
        // pitch about x, then bank about z), then the look down. Unity's
        // axes are left-handed: pitch up and bank right are negative.
        attitude = Quaternion.Euler(-v[4], v[3], -v[5]) * Quaternion.Euler(LookDownDeg, 0f, 0f);
        poses++;
    }

    public void OnWeather(string csv)
    {
        var v = Floats(csv, 2);
        if (v == null) return;
        visibilityM = Mathf.Max(50f, v[0]);
        cloudBaseM = v[1] < 0f ? -1f : v[1] * 0.3048f;
        ApplyWeather();
    }

    public void OnScene(string name)
    {
        scene = name == "nature" ? "nature" : "runway";
    }

    // ---- Each frame ----

    void Update()
    {
        cam.transform.SetPositionAndRotation(eye, attitude);
        cam.projectionMatrix = Projection();
        UpdatePapi();
        UpdateCloud();
        UpdateScene();
        CountFrame();
    }

    // Off centre, as placeCamera: the focal length from the width, the
    // view's centre where the nose's line and the look down put it.
    Matrix4x4 Projection()
    {
        float f = viewW / 2f / Mathf.Tan(HFovDeg / 2f * Mathf.Deg2Rad);
        float cx = viewW / 2f;
        float cy = nose + f * Mathf.Tan(LookDownDeg * Mathf.Deg2Rad);
        float n = NearM;
        return Matrix4x4.Frustum(-n * cx / f, n * (viewW - cx) / f, -n * (viewH - cy) / f, n * cy / f, n, FarM);
    }

    void UpdatePapi()
    {
        for (int i = 0; i < 4; i++)
        {
            Vector3 d = eye - papiAt[i];
            float horizontal = new Vector2(d.x, d.z).magnitude;
            float deg = Mathf.Atan2(d.y, Mathf.Max(1f, horizontal)) * Mathf.Rad2Deg;
            papi[i].sharedMaterial = deg > PapiDeg[i] ? papiWhite : papiRed;
        }
    }

    void UpdateCloud()
    {
        bool cloud = cloudBaseM > 0f;
        bool below = cloud && eye.y < cloudBaseM;
        bool inside = cloud && eye.y >= cloudBaseM && eye.y < cloudBaseM + 18f; // its ragged bottom, CLOUD_RAGGED_FT
        cloudBelow.SetActive(cloud);
        cloudTop.SetActive(cloud);
        float vis = visibilityM >= ClearM ? FairDayM : visibilityM;
        // 5 % left at the visibility, as the Three.js view leaves it.
        RenderSettings.fogDensity = inside ? 3f / 60f : LinearFog * 3f / vis;
        RenderSettings.fogColor = inside ? Overcast : vis < 5000f ? FogGrey : cloud ? Color.Lerp(Overcast, FogGrey, 0.5f) : SkyHorizon;
        bool solid = inside || below || visibilityM < 8000f;
        cam.clearFlags = solid ? CameraClearFlags.SolidColor : CameraClearFlags.Skybox;
        cam.backgroundColor = RenderSettings.fogColor;
    }

    void UpdateScene()
    {
        if (natureBusy) return;
        if (scene == "nature" && !natureLoaded)
        {
            natureBusy = true;
            SceneManager.LoadSceneAsync("Nature", LoadSceneMode.Additive).completed += _ =>
            {
                natureLoaded = true;
                natureBusy = false;
            };
        }
        else if (scene == "runway" && natureLoaded)
        {
            natureBusy = true;
            SceneManager.UnloadSceneAsync("Nature").completed += _ =>
            {
                natureLoaded = false;
                natureBusy = false;
                Resources.UnloadUnusedAssets();
            };
        }
    }

    void CountFrame()
    {
        FrameTimingManager.CaptureFrameTimings();
        if (FrameTimingManager.GetLatestTimings(1, timing) > 0)
        {
            cpuMs += timing[0].cpuMainThreadFrameTime;
            renderMs += timing[0].cpuRenderThreadFrameTime;
            gpuMs += timing[0].gpuFrameTime;
            waitMs += timing[0].cpuMainThreadPresentWaitTime;
            syncInterval = timing[0].syncInterval;
            timed++;
        }
        float ms = Time.unscaledDeltaTime * 1000f;
        frames++;
        sumMs += ms;
        if (ms > worstMs) worstMs = ms;
        float now = Time.realtimeSinceStartup;
        float span = now - windowStart;
        if (span < 1f) return;
        double unityMB = Profiler.GetTotalAllocatedMemoryLong() / 1048576.0;
        double reservedMB = Profiler.GetTotalReservedMemoryLong() / 1048576.0;
        int t = Mathf.Max(1, timed);
        // The closing brace added after the format: "{21:F0}}}" would have
        // read "}}" as part of the number's format and lost it, and the app
        // dropped every stats message of build 55 as broken JSON.
        string json = string.Format(Inv,
            "{{\"event\":\"stats\",\"fps\":{0:F1},\"avgMs\":{1:F2},\"worstMs\":{2:F1},\"footprintMB\":{3:F0},\"unityMB\":{4:F0},\"reservedMB\":{5:F0},\"scene\":\"{6}\",\"trees\":{7},\"tris\":{8},\"source\":\"{9}\",\"poses\":{10},\"renderScale\":{11:F2},\"px\":\"{12}x{13}\"," +
            "\"timed\":{14},\"cpuMs\":{15:F1},\"renderMs\":{16:F1},\"gpuMs\":{17:F1},\"waitMs\":{18:F1},\"sync\":{19},\"targetFps\":{20},\"refreshHz\":{21:F0}",
            frames / span, sumMs / frames, worstMs, RNBridge.FootprintMB(), unityMB, reservedMB,
            natureLoaded ? "nature" : "runway", Scatter.VisibleInstances, Scatter.VisibleTriangles, Scatter.Source, poses,
            GraphicsSettings.currentRenderPipeline is UniversalRenderPipelineAsset u ? u.renderScale : 1f,
            cam.pixelWidth, cam.pixelHeight,
            timed, cpuMs / t, renderMs / t, gpuMs / t, waitMs / t, syncInterval,
            Application.targetFrameRate, Screen.currentResolution.refreshRateRatio.value) + "}";
        RNBridge.Send(json);
        frames = 0;
        sumMs = 0f;
        worstMs = 0f;
        poses = 0;
        cpuMs = renderMs = gpuMs = waitMs = 0;
        timed = 0;
        windowStart = now;
    }

    // ---- The scene ----

    void ApplyWeather()
    {
        RenderSettings.fog = true;
        RenderSettings.fogMode = FogMode.Exponential;
        if (cloudBelow != null)
        {
            float y = Mathf.Max(30f, cloudBaseM);
            cloudBelow.transform.position = new Vector3(0f, y, 1500f);
            cloudTop.transform.position = new Vector3(0f, y + 0.5f, 1500f);
        }
    }

    static Material Mat(string name) => Resources.Load<Material>("Materials/" + name);

    GameObject MeshObject(string name, Mesh mesh, Material mat, Transform parent)
    {
        var go = new GameObject(name);
        go.transform.SetParent(parent, false);
        go.AddComponent<MeshFilter>().sharedMesh = mesh;
        var r = go.AddComponent<MeshRenderer>();
        r.sharedMaterial = mat;
        r.shadowCastingMode = ShadowCastingMode.Off;
        r.receiveShadows = false;
        return go;
    }

    // The plain land, 80 km across (the nature scene's terrain lies over it).
    void BuildGround()
    {
        var b = new MeshBuilder();
        b.Quad(new Vector3(-40000f, -0.3f, -38500f), new Vector3(40000f, -0.3f, 41500f), 20f);
        MeshObject("Ground", b.Build(), Mat("Ground"), transform);
    }

    // In a 45 m runway's metres across (r), times Wide; along (a) in metres.
    void BuildRunway()
    {
        runway = new GameObject("Runway").transform;
        runway.SetParent(transform, false);
        runway.localRotation = Quaternion.Euler(0f, CourseDeg, 0f);

        var asphalt = new MeshBuilder();
        asphalt.Quad(new Vector3(-HalfWidth, 0.02f, -60f), new Vector3(HalfWidth, 0.02f, RunwayLength + 60f), 10f);
        MeshObject("Asphalt", asphalt.Build(), Mat("Asphalt"), runway);

        var m = new MeshBuilder();
        void Mark(float a0, float a1, float r0, float r1)
        {
            m.Quad(new Vector3(r0 * Wide, 0.04f, a0), new Vector3(r1 * Wide, 0.04f, a1), 0f);
        }
        // Threshold stripes, six each side.
        for (int k = 0; k < 6; k++)
        {
            float r = 3f + 3.6f * k;
            Mark(6f, 36f, r - 0.9f, r + 0.9f);
            Mark(6f, 36f, -r - 0.9f, -r + 0.9f);
        }
        // The centreline's 30 m dashes, 20 m apart.
        for (float a = 60f; a + 30f < RunwayLength - 60f; a += 50f) Mark(a, a + 30f, -0.45f, 0.45f);
        // The aiming point.
        Mark(300f, 360f, 6f, 10f);
        Mark(300f, 360f, -10f, -6f);
        // Touchdown zone bars: 3, 2, 2, 1, 1 a side.
        float[] tdz = { 150f, 450f, 600f, 750f, 900f };
        int[] bars = { 3, 2, 2, 1, 1 };
        for (int i = 0; i < tdz.Length; i++)
            for (int j = 0; j < bars[i]; j++)
            {
                float r = 6f + 2.6f * j;
                Mark(tdz[i], tdz[i] + 22.5f, r, r + 1.8f);
                Mark(tdz[i], tdz[i] + 22.5f, -r - 1.8f, -r);
            }
        // The side stripes.
        Mark(0f, RunwayLength, 21.6f, 22.5f);
        Mark(0f, RunwayLength, -22.5f, -21.6f);
        MeshObject("Markings", m.Build(), Mat("Marking"), runway);
    }

    void BuildLights()
    {
        var white = new MeshBuilder();
        var green = new MeshBuilder();
        var red = new MeshBuilder();
        var light = new Vector3(1.2f, 0.8f, 1.2f);
        // Edge lights every 60 m.
        for (float a = 0f; a <= RunwayLength; a += 60f)
        {
            white.Box(new Vector3(HalfWidth + 1.5f, 0.4f, a), light);
            white.Box(new Vector3(-HalfWidth - 1.5f, 0.4f, a), light);
        }
        // Threshold green, runway end red.
        for (float r = -HalfWidth; r <= HalfWidth; r += 3f)
        {
            green.Box(new Vector3(r, 0.4f, -1f), light);
            red.Box(new Vector3(r, 0.4f, RunwayLength + 1f), light);
        }
        // The approach lights: a barrette every 30 m to 900 m, the crossbar at 300 m.
        for (float a = 30f; a <= 900f; a += 30f)
            for (int i = -2; i <= 2; i++)
                white.Box(new Vector3(i * 1.05f * Wide, 0.8f, -a), light);
        for (float r = -15f; r <= 15f; r += 1.5f)
            if (Mathf.Abs(r) > 2.5f) white.Box(new Vector3(r * Wide, 0.8f, -300f), light);

        MeshObject("Lights white", white.Build(), Mat("LightWhite"), runway);
        MeshObject("Lights green", green.Build(), Mat("LightGreen"), runway);
        MeshObject("Lights red", red.Build(), Mat("LightRed"), runway);

        papiRed = Mat("PapiRed");
        papiWhite = Mat("PapiWhite");
        for (int i = 0; i < 4; i++)
        {
            var box = new MeshBuilder();
            box.Box(Vector3.zero, new Vector3(2f, 1.2f, 1f));
            var go = MeshObject("PAPI " + (i + 1), box.Build(), papiRed, runway);
            go.transform.localPosition = new Vector3(-(HalfWidth + 15f + 9f * i), 0.8f, PapiAlong);
            papi[i] = go.GetComponent<Renderer>();
            papiAt[i] = go.transform.position;
        }
    }

    // The cloud base: an overcast underside, and its top seen from above.
    void BuildClouds()
    {
        var under = new MeshBuilder();
        under.QuadDown(new Vector3(-40000f, 0f, -40000f), new Vector3(40000f, 0f, 40000f));
        cloudBelow = MeshObject("Cloud base", under.Build(), Mat("CloudBelow"), transform);
        var top = new MeshBuilder();
        top.Quad(new Vector3(-40000f, 0f, -40000f), new Vector3(40000f, 0f, 40000f), 0f);
        cloudTop = MeshObject("Cloud top", top.Build(), Mat("CloudTop"), transform);
        cloudBelow.SetActive(false);
        cloudTop.SetActive(false);
    }

    static float[] Floats(string csv, int n)
    {
        if (string.IsNullOrEmpty(csv)) return null;
        var parts = csv.Split(',');
        if (parts.Length < n) return null;
        var v = new float[n];
        for (int i = 0; i < n; i++)
            if (!float.TryParse(parts[i], NumberStyles.Float, Inv, out v[i])) return null;
        return v;
    }
}

// Flat quads and boxes into one mesh (one draw call each).
public class MeshBuilder
{
    readonly List<Vector3> v = new List<Vector3>();
    readonly List<Vector3> n = new List<Vector3>();
    readonly List<Vector2> uv = new List<Vector2>();
    readonly List<int> t = new List<int>();

    // A level quad facing up from corner a to corner c (y from a); its
    // texture repeating every uvM metres (0: stretched once).
    public void Quad(Vector3 a, Vector3 c, float uvM)
    {
        int i = v.Count;
        float y = a.y;
        v.Add(new Vector3(a.x, y, a.z));
        v.Add(new Vector3(a.x, y, c.z));
        v.Add(new Vector3(c.x, y, c.z));
        v.Add(new Vector3(c.x, y, a.z));
        float su = uvM > 0f ? (c.x - a.x) / uvM : 1f;
        float sv = uvM > 0f ? (c.z - a.z) / uvM : 1f;
        uv.Add(new Vector2(0f, 0f));
        uv.Add(new Vector2(0f, sv));
        uv.Add(new Vector2(su, sv));
        uv.Add(new Vector2(su, 0f));
        for (int k = 0; k < 4; k++) n.Add(Vector3.up);
        t.Add(i); t.Add(i + 1); t.Add(i + 2);
        t.Add(i); t.Add(i + 2); t.Add(i + 3);
    }

    // The same, facing down.
    public void QuadDown(Vector3 a, Vector3 c)
    {
        int i = v.Count;
        Quad(a, c, 0f);
        for (int k = i; k < i + 4; k++) n[k] = Vector3.down;
        int last = t.Count;
        (t[last - 6 + 1], t[last - 6 + 2]) = (t[last - 6 + 2], t[last - 6 + 1]);
        (t[last - 3 + 1], t[last - 3 + 2]) = (t[last - 3 + 2], t[last - 3 + 1]);
    }

    public void Box(Vector3 c, Vector3 size)
    {
        Vector3 h = size * 0.5f;
        Face(c, Vector3.up, Vector3.right, Vector3.forward, h);
        Face(c, Vector3.down, Vector3.forward, Vector3.right, h);
        Face(c, Vector3.right, Vector3.forward, Vector3.up, h);
        Face(c, Vector3.left, Vector3.up, Vector3.forward, h);
        Face(c, Vector3.forward, Vector3.up, Vector3.right, h);
        Face(c, Vector3.back, Vector3.right, Vector3.up, h);
    }

    // A box's face: normal nrm, spanned by u and w (u × w = nrm, clockwise
    // from outside as Unity draws a front face).
    void Face(Vector3 c, Vector3 nrm, Vector3 u, Vector3 w, Vector3 h)
    {
        Vector3 centre = c + Vector3.Scale(nrm, h);
        Vector3 du = Vector3.Scale(u, h);
        Vector3 dw = Vector3.Scale(w, h);
        int i = v.Count;
        v.Add(centre - du - dw);
        v.Add(centre - du + dw);
        v.Add(centre + du + dw);
        v.Add(centre + du - dw);
        for (int k = 0; k < 4; k++) { n.Add(nrm); uv.Add(Vector2.zero); }
        t.Add(i); t.Add(i + 1); t.Add(i + 2);
        t.Add(i); t.Add(i + 2); t.Add(i + 3);
    }

    public Mesh Build()
    {
        var m = new Mesh();
        if (v.Count > 65000) m.indexFormat = IndexFormat.UInt32;
        m.SetVertices(v);
        m.SetNormals(n);
        m.SetUVs(0, uv);
        m.SetTriangles(t, 0);
        m.RecalculateBounds();
        return m;
    }
}
