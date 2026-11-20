// Which control flies in landscape: tilt (useTilt.ts) or the on-screen
// sidestick, as the TILT/STICK button beside the thrust levers last left
// it (TiltPanel.tsx). Kept on the device, so the next flight starts with
// the same, on the iPhone and the iPad alike (decided 20 Nov 2026, the
// user: the choice on the iPad too, and remembered). Tilt until the stick
// is chosen.
import { createStore } from "@/components/storage/store";

export type LandscapeControl = "tilt" | "stick";

export function parseLandscapeControl(text: string | null): LandscapeControl | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as { v?: unknown; control?: unknown };
    return o && o.v === 1 && (o.control === "tilt" || o.control === "stick") ? o.control : null;
  } catch {
    return null;
  }
}

export const landscapeControlStore = createStore<LandscapeControl>("landscape-control.json", parseLandscapeControl, "tilt", (control) =>
  JSON.stringify({ v: 1, control })
);
