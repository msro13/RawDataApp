import type { ReplayFrame } from "@/sim/game/replay";

// Forty percent speed in the two seconds centred on main gear contact.
export function filmTime(start: number, elapsed: number) {
  const slow = Math.max(start, -1);
  const inside = Math.min(Math.max(0, elapsed - (slow - start)), (1 - slow) / 0.4);
  return start + elapsed - 0.6 * inside;
}

// A web view's film comes as its bytes, Unity's as a file on the device.
export type Clip = { mime: string } & ({ base64: string; uri?: undefined } | { uri: string; base64?: undefined });
export const CLIP_WORDS = { title: "RUNWAY 35", footer: "Your controls · runway35.com" };
export function clipFormat() {
  if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) return null;
  return ["video/mp4", "video/webm;codecs=vp8", "video/webm"].find(type => MediaRecorder.isTypeSupported(type)) ?? null;
}

// Capture a clean 9:16 render. The controls, pilot's name and other
// content of the page are never part of this canvas.
export function recordClip(source: HTMLCanvasElement, score: string, technical: boolean, done: (clip: Clip | null) => void) {
  const type = clipFormat();
  if (!type) throw Error("Video export unavailable");
  const out = document.createElement("canvas");
  out.width = 540;
  out.height = 960;
  const ctx = out.getContext("2d")!;
  const stream = out.captureStream(30);
  let recorder: MediaRecorder;
  const stopTracks = () => stream.getTracks().forEach(track => track.stop());
  try { recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2800000 }); }
  catch (e) { stopTracks(); throw e; }
  const chunks: Blob[] = [];
  let cancelled = false;
  const mime = type.split(";")[0];
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  recorder.onerror = () => { stopTracks(); if (!cancelled) done(null); cancelled = true; };
  recorder.onstop = () => {
    stopTracks();
    if (cancelled) return;
    if (!chunks.length) return done(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      if (!cancelled) done(reader.result ? { base64: String(reader.result).split(",")[1], mime } : null);
    };
    reader.readAsDataURL(new Blob(chunks, { type: mime }));
  };
  try { recorder.start(); } catch (e) { stopTracks(); throw e; }
  const shade = ctx.createLinearGradient(0, 0, 0, 960);
  shade.addColorStop(0, "#0009");
  shade.addColorStop(0.32, "#0000");
  shade.addColorStop(0.62, "#0000");
  shade.addColorStop(1, "#000e");
  return {
    draw(t: number, f: ReplayFrame) {
      ctx.drawImage(source, 0, 0, 540, 960);
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 540, 960);
      ctx.fillStyle = "#fff";
      ctx.font = "700 23px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(CLIP_WORDS.title, 270, 90);
      if (technical) {
        ctx.font = "bold 20px monospace";
        ctx.fillText(f.raFt + " FT   " + f.kt + " KT   " + f.fpm + " FPM", 270, 710);
      }
      if (t >= 0) {
        ctx.font = "800 44px system-ui";
        ctx.fillText(score, 270, 792, 488);
      }
      ctx.fillStyle = "#ffc7a1";
      ctx.font = "600 22px system-ui";
      ctx.fillText(CLIP_WORDS.footer, 270, 856);
    },
    stop(cancel = false) {
      cancelled ||= cancel;
      if (recorder.state !== "inactive") recorder.stop();
    },
  };
}
