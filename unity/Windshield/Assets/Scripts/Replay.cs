// The landing's replay in the windshield's own scenery (27 Dec 2026, the
// user: "the scenery on the replays to be the same as on the windshield"):
// the aircraft in its livery, its flaps, slats, spoilers, reversers, gear and
// fans moving as they did, the tyres' smoke or the spray, the personal best
// beside it, and the camera round it. The app works all of it out
// (components/flightgame/replay/film.ts, which the web's replay shares) and
// sends, to the same GameObject as Windshield.cs:
//   OnReplay  "livery,smoke's colour,1 if it takes the light"   starts one; "" ends it
//   OnFilm    the moment, on every frame (outside/unity/filmCsv.ts)
//   OnClip    a JSON of the clip's words   starts recording; "" finishes
// and gets {"event":"replay"} once it can be drawn, and ReplayClip's.
// The aircraft are prefabs that WindshieldBuild makes from Assets/Art/Aircraft.
using System.Globalization;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.SceneManagement;

public class Replay : MonoBehaviour
{
    // What a frame starts with, in filmCsv.ts's order; the traffic (three
    // numbers a jet) and the smoke (six a puff) follow, each after its count.
    enum F
    {
        EyeX, EyeY, EyeZ, AtX, AtY, AtZ, Fov,
        X, Y, Z, Heading, Pitch, Bank, Strut, Gear, Conf, Spoilers, Reversers, Fans,
        Ghost, GhostX, GhostY, GhostZ, GhostHeading, GhostPitch, GhostBank,
        Time, Height, Speed, Fpm,
        Count,
    }
    const int MaxSmoke = 96; // film.ts's

    // As the A320's of three/a320.ts: the flaps' angle at each of the
    // ladder's six places, how far they run aft and down, the slats out.
    static readonly float[] FlapDeg = { 0f, 0f, 10f, 15f, 20f, 35f };
    const float SpoilerDeg = 50f, ReverserM = 0.55f;
    // The sun's shadows reach this far in the replay, not the windshield's
    // 2.5 km: a fifth of it (WindshieldBuild's cascades) still holds the
    // aircraft, whose shadow is the finer for it.
    const float ShadowsM = 700f;
    const float LampsNearM = 500f; // Lamp.shader

    public bool On => aircraft != null;
    public Vector3 Eye { get; private set; }
    public float Seconds { get; private set; }
    public ReplayClip Clip { get; private set; }

    GameObject aircraft, ghost, shade, smoke;
    GameObject gear;
    Transform main, reversers;
    Transform[] fans, flaps, slats, spoilers;
    Material shadeMaterial, smokeMaterial, ghostMaterial;
    Mesh smokeMesh;
    readonly Vector3[] corners = new Vector3[MaxSmoke * 4];
    readonly Color32[] thickness = new Color32[MaxSmoke * 4];
    Quaternion look = Quaternion.identity;
    float fov = 50f, shadowsBefore;
    bool announce;
    Windshield scene;

    public void Attach(Windshield windshield) => scene = windshield;

    // ---- Messages from the app ----

    public void OnReplay(string message)
    {
        End();
        if (string.IsNullOrEmpty(message)) return;
        var words = message.Split(',');
        var model = Resources.Load<GameObject>("Aircraft/" + words[0]);
        if (model == null)
        {
            RNBridge.Send("{\"event\":\"replay\",\"error\":\"no " + words[0] + "\"}");
            return;
        }
        aircraft = Instantiate(model, transform);
        aircraft.SetActive(false); // until its first frame
        gear = Part("gear")?.gameObject;
        main = Part("main");
        reversers = Part("reversers");
        fans = Parts("fanL", "fanR");
        flaps = Parts("flapLI", "flapLO", "flapRI", "flapRO");
        slats = Parts("slatLI", "slatLO", "slatRI", "slatRO");
        spoilers = Parts("spoilerLI", "spoilerLO", "spoilerRI", "spoilerRO");
        shade = Part("shade").gameObject;
        shade.transform.SetParent(transform, false);
        shadeMaterial = new Material(shade.GetComponent<Renderer>().sharedMaterial);
        shade.GetComponent<Renderer>().sharedMaterial = shadeMaterial;

        ghostMaterial = Copy("Ghost");
        ghost = Thing("Personal best", Part("body").GetComponent<MeshFilter>().sharedMesh, ghostMaterial);
        ghost.SetActive(false);

        smokeMaterial = Copy("Smoke");
        int rgb = words.Length > 1 && int.TryParse(words[1], out int c) ? c : 0xdfe3e6;
        smokeMaterial.SetColor("_BaseColor", new Color32((byte)(rgb >> 16), (byte)(rgb >> 8), (byte)rgb, 255));
        smokeMaterial.SetFloat("_Lit", words.Length > 2 && words[2] == "1" ? 1f : 0f);
        smoke = Thing("Smoke", SmokeMesh(), smokeMaterial);

        if (GraphicsSettings.currentRenderPipeline is UniversalRenderPipelineAsset urp)
        {
            shadowsBefore = urp.shadowDistance;
            urp.shadowDistance = ShadowsM;
        }
        Shader.SetGlobalFloat("_WsLampsNear", LampsNearM);
        scene.ReplayChanged();
        announce = true;
    }

    public void OnFilm(string csv)
    {
        if (!On || string.IsNullOrEmpty(csv)) return;
        var words = csv.Split(',');
        var v = new float[words.Length];
        for (int i = 0; i < v.Length; i++)
            if (!float.TryParse(words[i], NumberStyles.Float, CultureInfo.InvariantCulture, out v[i])) return;
        int at = (int)F.Count;
        if (v.Length < at + 2) return;
        int jets = (int)v[at++];
        if (v.Length < at + 3 * jets + 1) return;
        scene.MoveTraffic(v, at, jets);
        at += 3 * jets;
        int puffs = Mathf.Min((int)v[at++], (v.Length - at) / 6);
        Seconds = v[(int)F.Time];
        Show(v);
        Smoke(v, at, Mathf.Min(puffs, MaxSmoke));
        if (Clip != null) Clip.Figures(v[(int)F.Time], v[(int)F.Height], v[(int)F.Speed], v[(int)F.Fpm]);
    }

    public void OnClip(string json)
    {
        if (string.IsNullOrEmpty(json))
        {
            Clip?.Finish();
            Clip = null;
        }
        else if (On)
        {
            Clip?.Cancel();
            Clip = ReplayClip.Begin(JsonUtility.FromJson<ReplayClip.Words>(json));
        }
    }

    // ---- Each frame ----

    // Ready once the valley and the clouds are in too: a replay opened from
    // the Profile starts Unity.
    void Update()
    {
        if (!announce || !SceneManager.GetSceneByName("Nature").isLoaded) return;
        announce = false;
        RNBridge.Send("{\"event\":\"replay\"}");
    }

    // The clip's picture, once the frame's camera is set.
    void LateUpdate() => Clip?.Step(Camera.main);

    public void Place(Camera cam)
    {
        cam.ResetProjectionMatrix();
        cam.ResetAspect();
        cam.fieldOfView = fov;
        cam.transform.SetPositionAndRotation(Eye, look);
    }

    void Show(float[] v)
    {
        float Of(F f) => v[(int)f];
        Eye = new Vector3(Of(F.EyeX), Of(F.EyeY), Of(F.EyeZ));
        var to = new Vector3(Of(F.AtX), Of(F.AtY), Of(F.AtZ)) - Eye;
        if (to.sqrMagnitude > 1e-6f) look = Quaternion.LookRotation(to, Vector3.up);
        fov = Mathf.Clamp(Of(F.Fov), 1f, 120f);

        float height = Of(F.Y), heading = Of(F.Heading);
        Put(aircraft.transform, Of(F.X), height, Of(F.Z), heading, Of(F.Pitch), Of(F.Bank));
        aircraft.SetActive(true);
        if (gear != null) gear.SetActive(Of(F.Gear) > 0.5f);
        if (main != null) main.localPosition = Vector3.up * Of(F.Strut);
        foreach (var fan in fans) fan.localRotation = Quaternion.Euler(0f, 0f, -360f * Of(F.Fans));

        float conf = Mathf.Clamp(Of(F.Conf), 0f, 5f);
        int i = Mathf.Min(4, Mathf.FloorToInt(conf));
        float angle = Mathf.Lerp(FlapDeg[i], FlapDeg[i + 1], conf - i);
        float run = Mathf.Min(1f, angle / 15f), slat = Mathf.Min(1f, conf);
        // Hinged along x to starboard, z ahead: + about it lowers the leading
        // edge, so a flap goes down by −, a spoiler up by +.
        foreach (var flap in flaps) flap.SetLocalPositionAndRotation(new Vector3(0f, -0.18f, -0.54f) * run, Quaternion.Euler(-angle, 0f, 0f));
        foreach (var s in slats) s.localPosition = new Vector3(0f, -0.08f, 0.14f) * slat;
        foreach (var s in spoilers) s.localRotation = Quaternion.Euler(SpoilerDeg * Of(F.Spoilers), 0f, 0f);
        if (reversers != null) reversers.localPosition = Vector3.back * (ReverserM * Of(F.Reversers));

        bool best = Of(F.Ghost) > 0.5f;
        if (best) Put(ghost.transform, Of(F.GhostX), Of(F.GhostY), Of(F.GhostZ), Of(F.GhostHeading), Of(F.GhostPitch), Of(F.GhostBank));
        if (ghost.activeSelf != best) ghost.SetActive(best);

        // The sun casts the aircraft's shadow. Under it, near the ground, the
        // sky is hidden too: all there is under a cloud.
        shade.transform.SetPositionAndRotation(new Vector3(Of(F.X), 0.06f, Of(F.Z)), Quaternion.Euler(0f, heading, 0f));
        float sunlit = RenderSettings.sun != null ? Mathf.Clamp01(RenderSettings.sun.intensity * 2f) : 0f;
        shadeMaterial.SetColor("_BaseColor", new Color(0f, 0f, 0f, Mathf.Lerp(0.6f, 0.45f, sunlit) * Mathf.Clamp01(1.15f - height / 22f)));
    }

    // Heading, pitch and bank in turn, as Windshield.OnPose has them.
    static void Put(Transform t, float x, float y, float z, float heading, float pitch, float bank) =>
        t.SetPositionAndRotation(new Vector3(x, y, z), Quaternion.Euler(-pitch, heading, -bank));

    void Smoke(float[] v, int at, int count)
    {
        Vector3 right = look * Vector3.right * 0.5f, up = look * Vector3.up * 0.5f;
        for (int i = 0; i < MaxSmoke; i++, at += 6)
        {
            int k = i * 4;
            bool shown = i < count;
            var c = shown ? new Vector3(v[at], v[at + 1], v[at + 2]) : Vector3.zero;
            Vector3 r = shown ? right * v[at + 3] : Vector3.zero, u = shown ? up * v[at + 4] : Vector3.zero;
            corners[k] = c - r - u;
            corners[k + 1] = c - r + u;
            corners[k + 2] = c + r + u;
            corners[k + 3] = c + r - u;
            byte a = shown ? (byte)(255f * Mathf.Clamp01(v[at + 5])) : (byte)0;
            for (int j = 0; j < 4; j++) thickness[k + j] = new Color32(255, 255, 255, a);
        }
        smoke.SetActive(count > 0);
        if (count == 0) return;
        smokeMesh.vertices = corners;
        smokeMesh.colors32 = thickness;
        smokeMesh.RecalculateBounds();
    }

    // ---- What it is made of ----

    void End()
    {
        announce = false;
        Clip?.Cancel();
        Clip = null;
        if (!On) return;
        foreach (var o in new Object[] { aircraft, ghost, shade, smoke, smokeMesh, shadeMaterial, smokeMaterial, ghostMaterial }) Remove(o);
        aircraft = null;
        if (GraphicsSettings.currentRenderPipeline is UniversalRenderPipelineAsset urp) urp.shadowDistance = shadowsBefore;
        Shader.SetGlobalFloat("_WsLampsNear", 0f);
        scene.ReplayChanged();
        Resources.UnloadUnusedAssets();
    }

    static void Remove(Object o)
    {
        if (Application.isPlaying) Destroy(o);
        else DestroyImmediate(o);
    }

    Transform Part(string name)
    {
        foreach (var t in aircraft.GetComponentsInChildren<Transform>(true))
            if (t.name == name) return t;
        return null;
    }

    // Those it has: the A350's model is all of a piece but its gear.
    Transform[] Parts(params string[] names)
    {
        var found = new System.Collections.Generic.List<Transform>();
        foreach (var n in names)
        {
            var t = Part(n);
            if (t != null) found.Add(t);
        }
        return found.ToArray();
    }

    static Material Copy(string name) => new Material(Resources.Load<Material>("Materials/" + name));

    GameObject Thing(string name, Mesh mesh, Material material)
    {
        var go = new GameObject(name);
        go.transform.SetParent(transform, false);
        go.AddComponent<MeshFilter>().sharedMesh = mesh;
        var r = go.AddComponent<MeshRenderer>();
        r.sharedMaterial = material;
        r.shadowCastingMode = ShadowCastingMode.Off;
        r.receiveShadows = false;
        return go;
    }

    Mesh SmokeMesh()
    {
        var uv = new Vector2[MaxSmoke * 4];
        var t = new int[MaxSmoke * 6];
        for (int i = 0; i < MaxSmoke; i++)
        {
            int k = i * 4, j = i * 6;
            uv[k + 1] = Vector2.up;
            uv[k + 2] = Vector2.one;
            uv[k + 3] = Vector2.right;
            t[j] = k; t[j + 1] = k + 1; t[j + 2] = k + 2;
            t[j + 3] = k; t[j + 4] = k + 2; t[j + 5] = k + 3;
        }
        smokeMesh = new Mesh { name = "Smoke", vertices = corners, uv = uv, triangles = t };
        smokeMesh.MarkDynamic();
        return smokeMesh;
    }
}
