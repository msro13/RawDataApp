import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { captureRef, releaseCapture } from "react-native-view-shot";
import type { View } from "react-native";
import type { Clip } from "@/components/flightgame/replay/clip";
import type { Invite } from "./invite";

async function send(uri: string, mimeType: string) {
  if (!await Sharing.isAvailableAsync()) throw Error("Sharing unavailable");
  await Sharing.shareAsync(uri, { mimeType });
}

export async function shareCard(view: React.ComponentRef<typeof View>, _invite: Invite, _from: string | null, _thresholdFt: number | null) {
  const uri = await captureRef(view, { format: "png", width: 1080 });
  try { await send(uri, "image/png"); } finally { releaseCapture(uri); }
}

export async function shareClip({ base64, uri, mime }: Clip) {
  if (uri) return send(uri, mime);
  const file = new File(Paths.cache, "runway35-" + Date.now() + (mime === "video/mp4" ? ".mp4" : ".webm"));
  try {
    file.create();
    file.write(base64!, { encoding: "base64" });
    await send(file.uri, mime);
  } finally { if (file.exists) file.delete(); }
}
