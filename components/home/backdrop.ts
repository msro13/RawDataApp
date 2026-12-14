// Where Home's picture lies behind its sheet (DetentSheet.tsx): the user's
// night approach, the runway's lights ahead over the PFD and the ND
// (assets/images/home-night.jpg, 14 Dec 2026; the cockpit at sunset,
// home-cockpit.jpg, before, still the onboarding's).
// Home opens with the sheet's top a third of the way down the page, and the
// runway and its approach lights are about half way down the picture, under
// a dark sky: centred, the sheet would hide them. So the picture is placed
// by its lights: the approach lights' foot just above the sheet's top, the
// picture as wide as the page (centred on the runway where it is wider),
// which leaves the city's lights at the horizon, the runway and its
// approach in view. It need not reach the page's foot, which only the sheet
// at its lowest leaves bare: down to there, it is enlarged as far as it
// must be; under it is the page's black, as the picture's own foot is.
// Where the lights' foot would put the threshold up near the page's top (a
// phone turned, whose page is wide), the threshold is put just above the
// sheet instead. Pure, so the tests can run it.

export const PICTURE = { width: 1364, height: 2425 } as const;
// The runway's threshold in the picture, as fractions of its width and
// height: the middle of its row of green lights, over the red barrettes.
export const THRESHOLD = { x: 0.542, y: 0.33 } as const;
// The approach lights' foot, the nearest of them (fraction of the height).
export const LIGHTS_FOOT = 0.497;
// The lights' foot above the sheet's top, of the sheet's top's height: clear
// of the grabber.
const FOOT_ABOVE_SHEET = 0.03;
// The threshold above the sheet's top, of the sheet's top's height, where
// the picture is placed by it.
const ABOVE_SHEET = 0.14;
// Placed by the lights, the threshold must be at least this far down to the
// sheet's top (of its height), or the picture is placed by the threshold.
const THRESHOLD_LOWEST = 0.3;

export type Frame = { left: number; top: number; width: number; height: number };

// The picture with its point at height `at` (a fraction of its height) at
// `y` on the page, covering it across, from its top and down to `foot`,
// centred on the runway as far as its sides allow.
function frameAt(pageW: number, at: number, y: number, foot: number): Frame {
  const height = Math.max(
    y / at, // up to the page's top
    (foot - y) / (1 - at), // down to the foot
    pageW * (PICTURE.height / PICTURE.width) // across it
  );
  const width = height * (PICTURE.width / PICTURE.height);
  const left = Math.min(0, Math.max(pageW - width, pageW / 2 - THRESHOLD.x * width));
  return { left, top: y - at * height, width, height };
}

// `sheetTop`: the sheet's top as Home opens; `lowTop`: at its lowest, the
// most of the page it leaves bare (the page's foot if not given).
export function backdropFrame(pageW: number, pageH: number, sheetTop: number, lowTop = pageH): Frame {
  const foot = Math.min(pageH, lowTop);
  const byLights = frameAt(pageW, LIGHTS_FOOT, sheetTop * (1 - FOOT_ABOVE_SHEET), foot);
  if (byLights.top + THRESHOLD.y * byLights.height >= THRESHOLD_LOWEST * sheetTop) return byLights;
  return frameAt(pageW, THRESHOLD.y, sheetTop * (1 - ABOVE_SHEET), foot);
}
