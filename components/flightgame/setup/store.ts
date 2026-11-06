// Where the approach setup keeps its choices between launches, in the app:
// a small file in the document directory. expo-file-system ships with Expo,
// so this needs no new native build. The web keeps them in the browser
// (store.web.ts). Any failure reads as nothing saved.
import { File, Paths } from "expo-file-system";

const NAME = "approach-setup.json";

export function readSaved(): string | null {
  try {
    const file = new File(Paths.document, NAME);
    return file.exists ? file.textSync() : null;
  } catch {
    return null;
  }
}

export function writeSaved(text: string): void {
  try {
    const file = new File(Paths.document, NAME);
    if (!file.exists) file.create();
    Promise.resolve(file.write(text)).catch(() => {});
  } catch {
    // Not saved: the quick setup runs again next time.
  }
}
