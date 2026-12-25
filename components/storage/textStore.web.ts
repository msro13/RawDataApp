// Small named texts on the web: the browser's localStorage (per site and
// browser; a private window, cleared site data or a blocked store read as
// nothing saved).
const PREFIX = "flighttrain.";

export function readText(name: string): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(PREFIX + name);
  } catch {
    return null;
  }
}

export async function persistText(name: string, text: string): Promise<void> {
  localStorage.setItem(PREFIX + name, text);
}

export function removeText(name: string): void {
  try {
    localStorage.removeItem(PREFIX + name);
  } catch {
    // it stays
  }
}

export function writeText(name: string, text: string): void {
  void persistText(name, text).catch(() => {});
}
