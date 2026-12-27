// A clip of the replay to share: its picture alone, 9:16, 30 a second, with
// no control or name of the app's, under the words the app gives. The camera
// is drawn once more for it, read back without waiting on the GPU, and
// written as a film by Plugins/iOS/ReplayClip.mm, which then tells the app:
// {"event":"clip","path":…}, without a path if it could not.
using System;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

public class ReplayClip
{
    [Serializable]
    public class Words
    {
        public string title, result, footer;
        public bool technical; // the height, speed and V/S shown
    }

    public const int Width = 720, Height = 1280;
    const float Every = 1f / 30f;

#if UNITY_IOS && !UNITY_EDITOR
    [DllImport("__Internal")] static extern bool wsClipBegin(string path, int width, int height, string title, string footer);
    [DllImport("__Internal")] static extern void wsClipFrame(byte[] bgra, double seconds, string figures, string result);
    [DllImport("__Internal")] static extern void wsClipEnd(bool keep);
#else
    static bool wsClipBegin(string path, int width, int height, string title, string footer) => false;
    static void wsClipFrame(byte[] bgra, double seconds, string figures, string result) { }
    static void wsClipEnd(bool keep) { }
#endif

    readonly Words words;
    readonly RenderTexture picture;
    readonly Camera camera;
    readonly byte[] bytes = new byte[Width * Height * 4];
    double startedAt = -1;
    float next;
    int waiting; // pictures not yet read back
    bool finishing, over;
    string figures = "", result = "";

    public static ReplayClip Begin(Words words)
    {
        string path = Path.Combine(Application.temporaryCachePath, "runway35-replay.mp4");
        if (wsClipBegin(path, Width, Height, words.title, words.footer)) return new ReplayClip(words);
        RNBridge.Send("{\"event\":\"clip\"}");
        return null;
    }

    ReplayClip(Words words)
    {
        this.words = words;
        picture = Picture();
        camera = new GameObject("Clip camera").AddComponent<Camera>();
        camera.enabled = false;
    }

    // sRGB, as a film has it, its bytes in the order the film's writer takes.
    public static RenderTexture Picture() =>
        new RenderTexture(Width, Height, 32, RenderTextureFormat.BGRA32, RenderTextureReadWrite.sRGB) { antiAliasing = 4 };

    public void Figures(float time, float height, float speed, float fpm)
    {
        figures = words.technical ? string.Format(CultureInfo.InvariantCulture, "{0:0} FT   {1:0} KT   {2:0} FPM", height, speed, fpm) : "";
        result = time >= 0f ? words.result : "";
    }

    public void Step(Camera from)
    {
        if (finishing || Time.unscaledTime < next) return;
        if (startedAt < 0) startedAt = Time.unscaledTimeAsDouble;
        next = Time.unscaledTime + Every * 0.9f;
        double at = Time.unscaledTimeAsDouble - startedAt;
        string f = figures, r = result;
        Draw(from, camera, picture);
        waiting++;
        AsyncGPUReadback.Request(picture, 0, TextureFormat.BGRA32, request =>
        {
            waiting--;
            if (over) return;
            if (!request.hasError)
            {
                request.GetData<byte>().CopyTo(bytes);
                wsClipFrame(bytes, at, f, r);
            }
            if (finishing && waiting == 0) Close(true);
        });
    }

    // The replay's picture as `from` sees it, in the clip's own shape.
    public static void Draw(Camera from, Camera camera, RenderTexture picture)
    {
        camera.CopyFrom(from);
        camera.enabled = false;
        var look = camera.GetUniversalAdditionalCameraData();
        look.renderPostProcessing = true;
        look.renderShadows = true;
        camera.targetTexture = picture;
        camera.ResetProjectionMatrix();
        camera.aspect = (float)Width / Height;
        camera.fieldOfView = from.fieldOfView;
        camera.Render();
        camera.targetTexture = null;
    }

    public void Finish()
    {
        finishing = true;
        if (waiting == 0) Close(true);
    }

    public void Cancel() => Close(false);

    void Close(bool keep)
    {
        if (over) return;
        over = true;
        wsClipEnd(keep);
        UnityEngine.Object.Destroy(camera.gameObject);
        picture.Release();
        UnityEngine.Object.Destroy(picture);
    }
}
