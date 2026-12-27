import type { View } from "react-native";
import type { Clip } from "@/components/flightgame/replay/clip";
import { describe, runwayText, type Invite } from "./invite";

async function save(blob: Blob, name: string) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export async function shareCard(_view: React.ComponentRef<typeof View>, invite: Invite, from: string | null, thresholdFt: number | null) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d")!;
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, "#643825");
  bg.addColorStop(0.7, "#171416");
  bg.addColorStop(1, "#050507");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  const line = (msg: string, y: number, size: number, color = "white") => {
    ctx.fillStyle = color;
    ctx.font = "bold " + size + "px system-ui";
    ctx.fillText(msg, 540, y, 960);
  };
  line("RUNWAY 35    /    A320", 165, 42, "#ffbb94");
  line(invite.target.g.toFixed(2) + " g", 528, 210);
  line(invite.target.score + "/100", 672, 76);
  line(runwayText(invite.target, thresholdFt), 780, 44);
  line(describe(invite), 860, 40, "#ccc");
  line(from ? "Beat " + from : "Your controls", 1110, 74);
  line("runway35.com", 1210, 42, "#ffbb94");
  const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(Error("No image"))));
  await save(png, "runway35.png");
}

export async function shareClip({ base64, mime }: Clip) {
  if (!base64) throw Error("No clip");
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  await save(new Blob([bytes], { type: mime }), mime === "video/mp4" ? "runway35.mp4" : "runway35.webm");
}
