// The game's windshield in Unity (the app's on iOS since 9 Dec 2026, the
// user's choice: components/flightgame/outside/unity): the game's runway,
// its lights and PAPI, the sky, fog and cloud base, the camera set as
// three/camera.ts sets it; the nature scene (Nature.unity: the land and its
// mountains, Scatter.cs's rocks and the clouds) loaded beside it at the
// start. Round C (9 Dec 2026, the user: "an almost finished pro
// looking sim"): the lights glow (HDR, bloom: WindshieldBuild's volume), the sun
// casts shadows, the runway has its number, centreline and touchdown zone
// lights and the approach lights' sequenced flashers, and an airport stands
// beside it (Airport.cs: taxiways, the apron, the terminal and its jet
// bridges, parked airliners, the tower, hangars, a fuel farm). Round D (13
// Dec 2026, the user: better clouds, a more complete and realistic airport,
// towns and nature round it): Airport.cs filled in, the overcast's base in
// lumps, the sky's reflection on glass, water and paint (Windshield/Lit's
// _WsSkyTop and _WsSkyHorizon) following the weather; the nature scene's
// clouds (Clouds.cs) and land (Landscape.cs). 26 Dec 2026 (the user: like the
// screenshots of a worn airfield and a lit one at dusk): the ground from
// scans, the terminal from Blender (scripts/scenery/airport), the airport's
// lights by the sky's (_WsNight), the sunset's colours by where the sun is
// (LowSun.hlsl).
//
// The app (components/flightgame/outside/unity) sends, to the GameObject
// "Windshield":
//   OnView    "w,h,nose,bottom"   the view and visible pane in points
//   OnPose    "x,y,z,hdg,pitch,bank,seconds,iasKt[,x,z,yaw per taxiing jet]"
//   OnWeather "visM,cloudBaseFt[,wind or full weather]"  outside/unity/conditions.ts
//   OnHead    "yaw,pitch,fov,x"   behind the 3D cockpit instead (below), until
//             the next OnView; "" leaves it too
// and gets JSON: {"event":"ready","replay":1,"cockpit":1} once started, the 1s
// saying that it draws the landing's replay too (Replay.cs, on the same
// GameObject, with messages of its own) and what is outside the 3D cockpit
// (27 Dec 2026, the user: the new scenery there as well), {"event":"cockpit"}
// once that can be shown.
using System.Globalization;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.SceneManagement;

public class Windshield : MonoBehaviour
{
    // The game's runway (sim/world/runways.ts, on SCENERY_ILS's course: the app
    // turns runway 35's pose and wind onto it; outside/scene.ts and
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
    Transform[] traffic;
    readonly Renderer[] papi = new Renderer[4];
    readonly Vector3[] papiAt = new Vector3[4];
    Material papiRed, papiWhite;
    GameObject cloudBelow, cloudTop;
    // The approach lights' sequenced flashers ("the rabbit"): one flash
    // running in to the threshold twice a second.
    Transform strobe;
    Renderer strobeRenderer;
    const float StrobeFrom = 900f;
    const float StrobeTo = 330f;
    const float StrobeCycle = 0.5f;

    float viewW = 390f, viewH = 300f, nose = 40f;
    Vector3 eye = new Vector3(0f, 300f, -5700f);
    Quaternion aircraft = Quaternion.identity;
    // The 3D cockpit's camera: where the pilot looks from the nose, deg right
    // and up, the lens top to bottom, and the eye's place right of the middle, m.
    bool inCockpit, answer;
    float headYaw, headPitch, headFov = 50f, headX;
    float visibilityM = 10000f;
    float cloudBaseM = -1f;
    float paneBottom = 300f, simSeconds, speedKt, heading, windFrom, windKt;
    float rain, stroke, period;
    bool customSky;
    float[] weather;
    Color horizon, mid, zenith, cloudColour;
    float lowSun; // 1 at the sun's setting, 0 with it up
    GameObject rainGlass;
    UniversalAdditionalCameraData cameraData;
    Material clearSky;
    Replay replay;
    // The Three.js view's colours (theme.ts: skyHorizon, fog, overcast).
    static readonly Color SkyHorizon = new Color32(0xb7, 0xca, 0xdb, 0xff);
    static readonly Color FogGrey = new Color32(0xb3, 0xb9, 0xbf, 0xff);
    static readonly Color Overcast = new Color32(0x8e, 0x96, 0x9e, 0xff);
    // The clear sky's zenith as the panorama has it (WindshieldBuild.SkyAt).
    static readonly Color SkyTop = new Color32(0x4a, 0x80, 0xc4, 0xff);
    // The setup's clearest weather, 10 km, is "10 km or more": a fair day's
    // 40 km, as three/Windshield3D.ts's setWeather has it.
    const float ClearM = 10000f;
    const float FairDayM = 40000f;
    // Unity mixes the fog in linear light, where the same density looks
    // thicker than the Three.js view's (mixed in sRGB): 0.6 of it leaves a
    // dark thing about as much of its colour. Build 54's 3 / 10 km, taken
    // as it was, all but hid the runway 2.8 NM out (9 Dec 2026).
    const float LinearFog = 0.6f;

    void Awake()
    {
        Application.targetFrameRate = 60;
        QualitySettings.vSyncCount = 0;
    }

    void Start()
    {
        Setup();
        SceneManager.LoadSceneAsync("Nature", LoadSceneMode.Additive);
        RNBridge.Send("{\"event\":\"ready\",\"replay\":1,\"cockpit\":1}");
    }

    // Everything but the nature scene; also run in the editor by
    // WindshieldPreview, which loads that scene itself.
    public void Setup()
    {
        if (runway != null) return;
        cam = Camera.main;
        replay = gameObject.AddComponent<Replay>();
        replay.Attach(this);
        cam.nearClipPlane = NearM;
        cam.farClipPlane = FarM;
        // HDR, so the lights can be brighter than white and glow (bloom).
        cam.allowHDR = true;
        var camData = cam.GetComponent<UniversalAdditionalCameraData>();
        if (camData == null) camData = cam.gameObject.AddComponent<UniversalAdditionalCameraData>();
        camData.renderPostProcessing = true;
        cameraData = camData;
        clearSky = RenderSettings.skybox;
        camData.renderShadows = true;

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
        traffic = Airport.Build(runway, HalfWidth, Mat, MeshObject);
        BuildClouds();
        // A screen-space pass on the camera. Only rainy flights request
        // URP's colour copy for refraction or draw the pane.
        var pane = new MeshBuilder();
        pane.Quad(new Vector3(-1, 0, -1), new Vector3(1, 0, 1), 0);
        rainGlass = MeshObject("Rain glass", pane.Build(), Mat("RainGlass"), cam.transform);
        rainGlass.transform.localPosition = Vector3.forward;
        ApplyWeather();
    }

    // ---- Messages from the app ----

    public void OnView(string csv)
    {
        var v = Floats(csv, 3, 4);
        if (v == null) return;
        viewW = Mathf.Max(1f, v[0]);
        viewH = Mathf.Max(1f, v[1]);
        nose = v[2];
        paneBottom = v.Length > 3 ? v[3] : viewH;
        LeaveCockpit();
    }

    // The view from the 3D cockpit, which the app draws over this one with
    // its windows clear (cockpit/CockpitCanvas.tsx, renderCockpit's camera).
    public void OnHead(string csv)
    {
        if (string.IsNullOrEmpty(csv))
        {
            LeaveCockpit();
            return;
        }
        var v = Floats(csv, 4, 4);
        if (v == null) return;
        headYaw = v[0];
        headPitch = v[1];
        headFov = Mathf.Clamp(v[2], 1f, 170f);
        headX = v[3];
        if (inCockpit) return;
        inCockpit = answer = true;
        ApplyWeather();
    }

    void LeaveCockpit()
    {
        if (!inCockpit) return;
        inCockpit = answer = false;
        ApplyWeather();
    }

    public void OnPose(string csv)
    {
        // Older app versions and the editor send just the camera.
        var v = Floats(csv, 6, 8, 17);
        if (v == null) return;
        eye = new Vector3(v[0], v[1], v[2]);
        heading = v[3];
        simSeconds = v.Length > 6 ? v[6] : 0;
        speedKt = v.Length > 7 ? v[7] : 140;
        MoveTraffic(v, 8, (v.Length - 8) / 3);
        // Heading, pitch and bank in turn (Unity's Euler: yaw about y, then
        // pitch about x, then bank about z). Unity's axes are left-handed:
        // pitch up and bank right are negative.
        aircraft = Quaternion.Euler(-v[4], v[3], -v[5]);
    }

    // The taxiing jets, three numbers each from v[k]: x, z and heading.
    public void MoveTraffic(float[] v, int k, int count)
    {
        for (int i = 0; traffic != null && i < traffic.Length; i++, k += 3)
        {
            var jet = traffic[i];
            bool shown = i < count;
            if (shown) jet.SetLocalPositionAndRotation(new Vector3(v[k], 0f, v[k + 1]), Quaternion.Euler(0f, v[k + 2], 0f));
            if (jet.gameObject.activeSelf != shown) jet.gameObject.SetActive(shown);
        }
    }

    // A replay has started or ended: no rain on the glass outside.
    public void ReplayChanged() => ApplyWeather();

    public void OnWeather(string csv)
    {
        var v = Floats(csv, 2, 4, 16);
        if (v == null) return;
        visibilityM = Mathf.Max(50f, v[0]);
        cloudBaseM = v[1] < 0f ? -1f : v[1] * 0.3048f;
        customSky = v.Length == 16;
        rain = customSky ? v[2] : 0;
        windFrom = v.Length >= 4 ? v[v.Length - 2] : 340f;
        windKt = v.Length >= 4 ? v[v.Length - 1] : 0f;
        if (customSky)
        {
            stroke = v[3]; period = v[4];
            horizon = Rgb(v[9]); mid = Rgb(v[10]); zenith = Rgb(v[11]); cloudColour = Rgb(v[12]);
        }
        weather = v;
        ApplyWeather();
    }

    static Color Rgb(float packed)
    {
        int c = (int)packed;
        return new Color32((byte)(c >> 16), (byte)(c >> 8), (byte)c, 255);
    }

    // ---- Each frame ----

    void Update()
    {
        Refresh();
        // The 3D cockpit's loading screen waits for the valley too.
        if (!answer || !SceneManager.GetSceneByName("Nature").isLoaded) return;
        answer = false;
        RNBridge.Send("{\"event\":\"cockpit\"}");
    }

    public void Refresh()
    {
        if (replay.On)
        {
            replay.Place(cam);
            eye = replay.Eye;
        }
        else if (inCockpit)
        {
            cam.ResetProjectionMatrix();
            cam.ResetAspect();
            cam.fieldOfView = headFov;
            cam.transform.SetPositionAndRotation(eye + aircraft * new Vector3(headX, 0f, 0f), aircraft * Quaternion.Euler(-headPitch, headYaw, 0f));
        }
        else
        {
            cam.transform.SetPositionAndRotation(eye, aircraft * Quaternion.Euler(LookDownDeg, 0f, 0f));
            cam.projectionMatrix = Projection();
        }
        UpdatePapi();
        UpdateStrobe();
        UpdateCloud();
        Shader.SetGlobalFloat("_WsWaterTime", replay.On ? replay.Seconds : simSeconds);
        if (rain > 0)
        {
            float cross = -windKt * Mathf.Sin((windFrom - heading) * Mathf.Deg2Rad) / 40f;
            Shader.SetGlobalVector("_WsPane", new Vector4(viewW, viewH, paneBottom, rain));
            Shader.SetGlobalVector("_WsMotion", new Vector4(simSeconds, Mathf.Clamp(speedKt / 145f, 0, 1.45f), cross, simSeconds % period));
            Shader.SetGlobalVector("_WsWipe", new Vector4(stroke, period, 0.115f, 1.76f));
        }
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

    // One flash a cycle, from the farthest barrette in, then dark a fifth
    // of the cycle.
    void UpdateStrobe()
    {
        if (strobe == null) return;
        int count = Mathf.RoundToInt((StrobeFrom - StrobeTo) / 30f) + 1;
        float phase = Mathf.Repeat(Time.time, StrobeCycle) / (StrobeCycle * 0.8f);
        bool on = phase < 1f;
        strobeRenderer.enabled = on;
        if (!on) return;
        int k = Mathf.Min(count - 1, Mathf.FloorToInt(phase * count));
        strobe.localPosition = new Vector3(0f, 1.3f, -(StrobeFrom - 30f * k));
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
        // The sky that glass, water and paint mirror: grey under a cloud
        // base or in haze, else the clear sky's.
        Color top = solid ? Color.Lerp(RenderSettings.fogColor, Color.white, 0.12f) : SkyTop;
        Color horizon = solid ? RenderSettings.fogColor : SkyHorizon;
        if (customSky)
        {
            // At a low sun the land goes to the sky's dusk, not to the sunset.
            var dusk = Color.Lerp(mid, this.horizon, 0.25f) * 0.75f;
            RenderSettings.fogColor = inside ? cloudColour : Color.Lerp(this.horizon, dusk, lowSun);
            cam.clearFlags = inside ? CameraClearFlags.SolidColor : CameraClearFlags.Skybox;
            cam.backgroundColor = RenderSettings.fogColor;
            top = zenith;
            horizon = this.horizon;
        }
        // The land's air and its clouds' shadows (Land.shader).
        bool clear = cloudBaseM <= 0f && rain <= 0f;
        Shader.SetGlobalVector(AirId, new Vector4(RenderSettings.fogDensity, visibilityM >= ClearM && !inside ? 1f : 0f, clear && visibilityM >= 5000f ? 1f - lowSun : 0f, 0f));
        Shader.SetGlobalVector(SkyTopId, (Vector4)top.linear);
        Shader.SetGlobalVector(SkyHorizonId, (Vector4)horizon.linear);
    }

    static readonly int AirId = Shader.PropertyToID("_WsAir");
    static readonly int SkyTopId = Shader.PropertyToID("_WsSkyTop");
    static readonly int SkyHorizonId = Shader.PropertyToID("_WsSkyHorizon");

    // ---- The scene ----

    void ApplyWeather()
    {
        RenderSettings.fog = true;
        RenderSettings.fogMode = FogMode.Exponential;
        if (rainGlass == null) return;
        var v = weather;
        // The drops are drawn on the windshield's picture, so not on one that
        // turns with the pilot's head.
        bool pane = rain > 0 && !replay.On && !inCockpit;
        rainGlass.SetActive(pane);
        cameraData.requiresColorTexture = pane;
        Shader.SetGlobalFloat("_WsRain", rain);
        float from = windFrom * Mathf.Deg2Rad;
        float waterSky = customSky ? 0f : cloudBaseM <= 0f && visibilityM >= 8000f ? 1f : -1f;
        Shader.SetGlobalVector("_WsWaterWind", new Vector4(-Mathf.Sin(from), -Mathf.Cos(from),
            Mathf.Clamp01(windKt / 22f), waterSky));
        // The airport's lights, by the sky's own light: none by day, some at
        // dawn, all of them at dusk and by night.
        Shader.SetGlobalFloat("_WsNight", customSky ? 1f - Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(0.45f, 1.1f, v[5])) : 0f);
        // How low the sun is, for the sunset's colours all round (LowSun.hlsl).
        bool dry = customSky && rain <= 0f && cloudBaseM <= 0f;
        lowSun = dry ? 1f - Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(3f, 14f, v[8])) : 0f;
        Shader.SetGlobalFloat("_WsLowSun", lowSun);
        RenderSettings.skybox = customSky ? Mat("WeatherSky") : clearSky;
        Shader.SetGlobalVector("_WsSkyMid", (Vector4)mid.linear);
        float ambient = customSky ? Mathf.Sqrt(v[5] / 1.6f) : 1;
        RenderSettings.ambientSkyColor = Color.Lerp(new Color(0.62f, 0.68f, 0.78f), new Color(0.66f, 0.8f, 1.12f), lowSun) * ambient;
        RenderSettings.ambientEquatorColor = Color.Lerp(new Color(0.55f, 0.58f, 0.6f), new Color(0.6f, 0.64f, 0.8f), lowSun) * ambient;
        RenderSettings.ambientGroundColor = new Color(0.32f, 0.33f, 0.3f) * ambient;
        Shader.SetGlobalFloat("_WsCloudLight", ambient * ambient);
        var sun = RenderSettings.sun;
        if (sun != null)
        {
            sun.intensity = customSky ? v[6] * 0.61f : 1.15f;
            sun.color = customSky ? Rgb(v[13]) : new Color(1f, 0.96f, 0.9f);
            sun.transform.rotation = customSky ? Quaternion.Euler(v[8], v[7] + 180f, 0) : Quaternion.Euler(48f, 140f, 0);
        }
        if (cloudBelow != null)
        {
            var tint = new MaterialPropertyBlock();
            if (customSky) tint.SetColor("_BaseColor", cloudColour);
            cloudBelow.GetComponent<Renderer>().SetPropertyBlock(tint);
            cloudTop.GetComponent<Renderer>().SetPropertyBlock(tint);
            float y = Mathf.Max(30f, cloudBaseM);
            cloudBelow.transform.position = new Vector3(0f, y, 1500f);
            cloudTop.transform.position = new Vector3(0f, y + 0.5f, 1500f);
        }
    }

    static Material Mat(string name) => Resources.Load<Material>("Materials/" + name);

    // Everything on the ground takes the sun's shadows; what stands up
    // casts them (cast).
    GameObject MeshObject(string name, Mesh mesh, Material mat, Transform parent, bool cast)
    {
        if (mat != null && mat.shader.name == "Windshield/Lamp") MeshBuilder.Lamps(mesh);
        var go = new GameObject(name);
        go.transform.SetParent(parent, false);
        go.AddComponent<MeshFilter>().sharedMesh = mesh;
        var r = go.AddComponent<MeshRenderer>();
        r.sharedMaterial = mat;
        r.shadowCastingMode = cast ? ShadowCastingMode.On : ShadowCastingMode.Off;
        r.receiveShadows = true;
        return go;
    }

    GameObject MeshObject(string name, Mesh mesh, Material mat, Transform parent) => MeshObject(name, mesh, mat, parent, false);

    // Plain land, 80 km across, under the valley's and seen only past its
    // ends (the nature scene's Land lies over it).
    void BuildGround()
    {
        var b = new MeshBuilder();
        b.Quad(new Vector3(-40000f, -20f, -38500f), new Vector3(40000f, -20f, 41500f), 20f);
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
        // The runway's number, 35, after the stripes: 18 m long, as wide as
        // the rest (WIDE).
        Digit(m, '3', -5.5f, 48f);
        Digit(m, '5', 5.5f, 48f);
        // The centreline's 30 m dashes, 20 m apart, from beyond the number.
        for (float a = 80f; a + 30f < RunwayLength - 60f; a += 50f) Mark(a, a + 30f, -0.45f, 0.45f);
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

    // A digit in seven bars, its foot a0 m along, centred xc m across; read
    // from the approach.
    static void Digit(MeshBuilder m, char d, float xc, float a0)
    {
        const float W = 6f, H = 18f, T = 1.4f;
        float l = xc - W / 2f, r = xc + W / 2f, mid = a0 + H / 2f, top = a0 + H;
        void Bar(float x0, float x1, float b0, float b1) => m.Quad(new Vector3(x0, 0.04f, b0), new Vector3(x1, 0.04f, b1), 0f);
        string on = d switch
        {
            '0' => "abcdef", '1' => "bc", '2' => "abged", '3' => "abgcd", '4' => "fgbc",
            '5' => "afgcd", '6' => "afgedc", '7' => "abc", '8' => "abcdefg", _ => "abcdfg",
        };
        foreach (char s in on)
            switch (s)
            {
                case 'a': Bar(l, r, top - T, top); break;
                case 'b': Bar(r - T, r, mid, top); break;
                case 'c': Bar(r - T, r, a0, mid); break;
                case 'd': Bar(l, r, a0, a0 + T); break;
                case 'e': Bar(l, l + T, a0, mid); break;
                case 'f': Bar(l, l + T, mid, top); break;
                case 'g': Bar(l, r, mid - T / 2f, mid + T / 2f); break;
            }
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

        // In the pavement: the centreline every 15 m (red and white from
        // 900 m before the end, red the last 300), and the touchdown zone's
        // barrettes every 30 m to 900 m.
        var inset = new Vector3(0.7f, 0.12f, 0.7f);
        int n = 0;
        for (float a = 7.5f; a < RunwayLength; a += 15f, n++)
        {
            float left = RunwayLength - a;
            bool isRed = left < 300f || (left < 900f && n % 2 == 1);
            (isRed ? red : white).Box(new Vector3(0f, 0.06f, a), inset);
        }
        for (float a = 60f; a <= 900f; a += 30f)
            for (int side = -1; side <= 1; side += 2)
                for (int j = 0; j < 3; j++)
                    white.Box(new Vector3(side * (9f + 1.5f * j) * Wide, 0.06f, a), inset);

        MeshObject("Lights white", white.Build(), Mat("LightWhite"), runway);
        MeshObject("Lights green", green.Build(), Mat("LightGreen"), runway);
        MeshObject("Lights red", red.Build(), Mat("LightRed"), runway);

        var flash = new MeshBuilder();
        flash.Box(Vector3.zero, new Vector3(2.2f, 1.2f, 2.2f));
        var strobeGo = MeshObject("Strobe", flash.Build(), Mat("Strobe"), runway);
        strobe = strobeGo.transform;
        strobeRenderer = strobeGo.GetComponent<Renderer>();
        strobeRenderer.receiveShadows = false;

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

    static float[] Floats(string csv, int n, int extended, int full = int.MaxValue)
    {
        if (string.IsNullOrEmpty(csv)) return null;
        var parts = csv.Split(',');
        if (parts.Length < n) return null;
        if (parts.Length >= full) n = full;
        else if (parts.Length >= extended) n = extended;
        var v = new float[n];
        for (int i = 0; i < n; i++)
            if (!float.TryParse(parts[i], NumberStyles.Float, Inv, out v[i])) return null;
        return v;
    }
}
