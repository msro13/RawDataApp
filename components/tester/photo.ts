// The pilot's photo (8 Dec 2026, the user): taken with the camera or chosen
// from the photo library in Profile, it takes the place of the initials in
// the avatar wherever the avatar is drawn (Home and Profile). Kept on the
// device (photoStore.ts) and, signed in, on the account as its profile
// image, so it follows the pilot to their other iPhone or iPad (the user's
// choice of that day). Pure: the screens and AccountPhotoSync decide with
// it.
//
// The device keeps the photo as a small square JPEG in a data URL, with the
// time it was set; removing it keeps the time with no photo, so a removal
// reaches the account and the other devices too. The account keeps the
// same time in its unsafe metadata (PHOTO_KEY), with whether it has the
// photo. The later of the two wins. A picture the account had from Google
// is not taken: only a photo the pilot chose in the app.

export const PHOTO_SIZE = 512; // px a side, saved
export const PHOTO_QUALITY = 0.8; // JPEG

export type PilotPhoto = {
  v: 1;
  uri: string | null; // a data URL; null: removed
  at: string; // ISO 8601: when it was set or removed
};

// The account's side, from its unsafe metadata.
export const PHOTO_KEY = "photo";
export type AccountPhoto = { at: string; has: boolean };

const isIso = (s: unknown): s is string => typeof s === "string" && !Number.isNaN(Date.parse(s));

export function parsePhoto(text: string | null): PilotPhoto | null {
  if (!text) return null;
  try {
    const p = JSON.parse(text) as Record<string, unknown>;
    if (p === null || typeof p !== "object" || p.v !== 1 || !isIso(p.at)) return null;
    if (!(p.uri === null || (typeof p.uri === "string" && p.uri.startsWith("data:image/")))) return null;
    return { v: 1, uri: p.uri, at: p.at };
  } catch {
    return null;
  }
}

export const photoText = (p: PilotPhoto | null) => (p ? JSON.stringify(p) : "");

export const photoSet = (uri: string, now = new Date()): PilotPhoto => ({ v: 1, uri, at: now.toISOString() });
export const photoRemoved = (now = new Date()): PilotPhoto => ({ v: 1, uri: null, at: now.toISOString() });

export function keptAccountPhoto(meta: unknown): AccountPhoto | null {
  const kept = meta && typeof meta === "object" ? (meta as Record<string, unknown>)[PHOTO_KEY] : undefined;
  if (!kept || typeof kept !== "object") return null;
  const { at, has } = kept as Record<string, unknown>;
  return isIso(at) && typeof has === "boolean" ? { at, has } : null;
}

// What keeps the device and the account in step:
// - upload: the device's photo goes to the account;
// - remove: the account's photo is removed, as it was on the device;
// - download: the account's photo comes to the device;
// - forget: the device's photo goes, as it went on another device;
// - none: they agree (or neither has one).
export type PhotoSync = "upload" | "remove" | "download" | "forget" | "none";

export function photoSync(local: PilotPhoto | null, remote: AccountPhoto | null): PhotoSync {
  const localAt = local ? Date.parse(local.at) : -Infinity;
  const remoteAt = remote ? Date.parse(remote.at) : -Infinity;
  if (local && localAt > remoteAt) {
    if (local.uri) return "upload";
    return remote?.has ? "remove" : "none";
  }
  if (remote && remoteAt > localAt) {
    if (remote.has) return "download";
    return local?.uri ? "forget" : "none";
  }
  return "none";
}

// A square in the middle of a picture w × h: the crop before the resize
// (the system's editor gives a square on iOS; the web and Android's may not).
export function centreSquare(w: number, h: number) {
  const side = Math.min(w, h);
  return { originX: Math.floor((w - side) / 2), originY: Math.floor((h - side) / 2), width: side, height: side };
}
