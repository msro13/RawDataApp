// Which scenery the windshield shows (decided 20 Nov 2026, the user: a test
// of Apple Maps' satellite 3D in the game's windshield, at London Heathrow
// 27L): the game's own (OutsideView) or Apple Maps (OutsideMapView, where
// the build has the native view: modules/apple-flyover, iOS from 3.0 (32)),
// the default there. Chosen in Profile, kept on the device.
import { createStore } from "@/components/storage/store";
import { flyoverAvailable } from "@/modules/apple-flyover";

export type Scenery = "game" | "appleMaps";

export function parseScenery(text: string | null): Scenery | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as { v?: unknown; scenery?: unknown };
    return o && o.v === 1 && (o.scenery === "game" || o.scenery === "appleMaps") ? o.scenery : null;
  } catch {
    return null;
  }
}

export const sceneryStore = createStore<Scenery>(
  "windshield-scenery.json",
  parseScenery,
  flyoverAvailable ? "appleMaps" : "game",
  (scenery) => JSON.stringify({ v: 1, scenery })
);

// Whether the windshield is Apple Maps' now.
export function useAppleMapsWindshield(): boolean {
  const scenery = sceneryStore.use();
  return flyoverAvailable && (scenery ?? "appleMaps") === "appleMaps";
}
