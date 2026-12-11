// Where Home's picture lies behind its sheet (DetentSheet.tsx): the user's
// cockpit on short final (assets/images/home-cockpit.jpg, 11 Dec 2026).
// Home opens with the sheet's top a third of the way down the page, and the
// runway is lower than that in the picture: centred, the sheet would hide
// it. So the picture is placed by its runway: the threshold a little above
// the sheet's middle height, centred across the page, and the picture just
// large enough to cover the page from there. Pure, so the tests can run it.

export const PICTURE = { width: 1530, height: 2720 } as const;
// The runway's threshold in the picture, as fractions of its width and
// height: its green lights, under the piano keys.
export const THRESHOLD = { x: 0.551, y: 0.407 } as const;
// The threshold above the sheet's top, of the sheet's top's height: room for
// the first of the approach lights between them.
const ABOVE_SHEET = 0.14;

export type Frame = { left: number; top: number; width: number; height: number };

export function backdropFrame(pageW: number, pageH: number, sheetTop: number): Frame {
  const y = sheetTop * (1 - ABOVE_SHEET); // the threshold's place on the page
  const height = Math.max(
    y / THRESHOLD.y, // up to the page's top
    (pageH - y) / (1 - THRESHOLD.y), // down to its foot
    pageW * (PICTURE.height / PICTURE.width) // across it
  );
  const width = height * (PICTURE.width / PICTURE.height);
  // Centred on the runway as far as the picture's sides allow.
  const left = Math.min(0, Math.max(pageW - width, pageW / 2 - THRESHOLD.x * width));
  return { left, top: y - THRESHOLD.y * height, width, height };
}
