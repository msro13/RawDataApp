// When the 3D cockpit is ready to be looked at (23 Dec 2026, the user: "show
// a brief loading screen for just enough time to give enough time to the 3d
// cockpit to load"). Loaded is not enough: the first frames build the
// shaders and send the textures to the GPU, each taking a good part of a
// second on a phone, and the PFD and the ND are laid over them only then.
// So the loading screen (CockpitLoading.tsx) goes once the frames come
// evenly, or after a few in any case on a device that never draws them fast.
// Pure, tested in components/__tests__/deckReady.test.ts.

const STEADY_FRAMES = 3;
const STEADY_GAP_MS = 100;
const MOST_FRAMES = 8;

// `drawn`: the frames drawn with the displays laid on them; `gapMs`: the
// time from the last one to this.
export const deckSettled = (drawn: number, gapMs: number) =>
  drawn >= MOST_FRAMES || (drawn >= STEADY_FRAMES && gapMs <= STEADY_GAP_MS);

// The longest the flight waits for it: then the 2D panel, which flies the
// same, rather than a loading screen without an end.
export const DECK_WAIT_MS = 20000;
