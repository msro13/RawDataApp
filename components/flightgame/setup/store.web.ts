// Where the approach setup keeps its choices between visits, on the web: the
// browser's localStorage (per site and browser; a private window, cleared
// site data or a blocked store read as nothing saved).
const KEY = "flighttrain.approach-setup";

export function readSaved(): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function writeSaved(text: string): void {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(KEY, text);
  } catch {
    // Not saved: the quick setup runs again next time.
  }
}
