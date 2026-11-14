// False during the web's static render and the hydration that follows it,
// true after (and always in the app). Content whose first render differs
// between the two waits for it: on the web @expo/vector-icons draws its
// glyphs only once the icon font is loaded, which the static render never
// is, so a page with icons failed to hydrate (React error #418).
import { useSyncExternalStore } from "react";

const noUpdates = () => () => {};
export const useHydrated = () => useSyncExternalStore(noUpdates, () => true, () => false);
