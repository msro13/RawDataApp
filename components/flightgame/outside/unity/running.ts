import { useEffect } from "react";

import { unity } from "./native";

let views = 0;

// Runs Unity while a view that shows it is mounted, kept in memory and paused
// after the last one. The bridge itself pauses it as a view leaves the
// window, which, when the replay takes the windshield's place or gives it
// back, can come after the new view's own start: said again a little later.
export function useUnityRunning() {
  useEffect(() => {
    views++;
    const wake = () => unity?.pauseUnity(false);
    wake();
    const again = [250, 1000].map((ms) => setTimeout(wake, ms));
    return () => {
      again.forEach(clearTimeout);
      if (--views === 0) unity?.pauseUnity(true);
    };
  }, []);
}
