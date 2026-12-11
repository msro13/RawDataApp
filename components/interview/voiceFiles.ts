// The fleet manager's recordings kept on the device, so a message heard
// again asks the server nothing: one MP3 per message in the cache
// directory, which the system may empty (it is then asked for again). Any
// failure reads as not kept. The web keeps none (voiceFiles.web.ts).
import { File, Paths } from "expo-file-system";

import { voiceFileName } from "./interview";

const fileOf = (text: string) => new File(Paths.cache, voiceFileName(text));

export async function readVoice(text: string): Promise<ArrayBuffer | null> {
  try {
    const file = fileOf(text);
    return file.exists ? await file.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export async function keepVoice(text: string, audio: ArrayBuffer): Promise<void> {
  try {
    const file = fileOf(text);
    if (!file.exists) file.create();
    await file.write(audio);
  } catch {
    // Not kept: asked for again next time.
  }
}

export function forgetVoice(text: string): void {
  try {
    const file = fileOf(text);
    if (file.exists) file.delete();
  } catch {
    // The system empties the cache in its own time.
  }
}
