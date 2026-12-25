// Small named texts kept on the device between launches (the user's Task
// Sharing procedures and history, the device's ID): one file each in the
// app's document directory, through expo-file-system, which ships with
// Expo. The web keeps them in the browser (textStore.web.ts). Any failure
// reads as nothing saved. The approach setup has its own, older copy of
// this (flightgame/setup/store.ts).
import { File, Paths } from "expo-file-system";

export function readText(name: string): string | null {
  try {
    const file = new File(Paths.document, name);
    return file.exists ? file.textSync() : null;
  } catch {
    return null;
  }
}

// User-initiated saves need confirmation that the write finished.
export async function persistText(name: string, text: string): Promise<void> {
  const file = new File(Paths.document, name);
  if (!file.exists) file.create();
  await file.write(text);
}

export function removeText(name: string): void {
  try {
    const file = new File(Paths.document, name);
    if (file.exists) file.delete();
  } catch {
    // it stays
  }
}

export function writeText(name: string, text: string): void {
  void persistText(name, text).catch(() => {});
}
