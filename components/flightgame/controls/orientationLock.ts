// While tilt flies (useTilt.ts) the screen keeps to landscape (decided 16
// Nov 2026, the user): the phone turned far as a wheel would otherwise
// turn the screen to portrait mid-approach. STICK, or leaving the game,
// lets it turn again. expo-screen-orientation is a native module: without
// it (an update reaching an older build), and on the web, nothing is locked.
import { Platform } from "react-native";

type ScreenOrientation = {
  lockAsync: (lock: number) => Promise<void>;
  unlockAsync: () => Promise<void>;
  OrientationLock: { LANDSCAPE: number };
};

let api: ScreenOrientation | null | undefined;
function screenOrientation(): ScreenOrientation | null {
  if (api !== undefined) return api;
  api = null;
  if (Platform.OS === "web") return api;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    api = require("expo-screen-orientation") as ScreenOrientation;
  } catch {
    api = null;
  }
  return api;
}

export function lockLandscape(lock: boolean) {
  const so = screenOrientation();
  if (!so) return;
  (lock ? so.lockAsync(so.OrientationLock.LANDSCAPE) : so.unlockAsync()).catch(() => undefined);
}
