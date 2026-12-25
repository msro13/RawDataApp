// The flaps lever's gate on the poster's canvas (FlapsLever.tsx), pure so it
// can be tested: poster pixels, the gate's 0 and FULL marks and its frame.
import type { Art, Warp } from "./PosterPart";

const PLATE = { w: 240, h: 855 };
const FRAME: Art["frame"] = [20, 8, 230, 340];
const ZERO_Y = 63;
const FULL_Y = 302;
const LAST = 4;
// The plate between its printed 0s and FULL, which alone grows taller, so
// the print keeps its shape; under the frame's foot it is squeezed back.
const BAND: [number, number] = [76, 286];
const UNDER = 350;
const MAX_GROW = 420;

export type FlapsArt = {
  art: Art;
  warp?: Warp;
  gateY: (n: number) => number;
  // Where a height of the poster's plate is drawn.
  at: (y: number) => number;
};

// The gate for a width × height box: as the poster draws it, or, `tall`,
// its travel longer so that it fills the box's height (25 Dec 2026, the
// user: "same size as speedbrakes").
export function flapsArt(width: number, height: number, tall = false): FlapsArt {
  const [x0, y0, x1, y1] = FRAME;
  const want = tall && width > 0 ? ((x1 - x0) * height) / width - (y1 - y0) : 0;
  const grow = Math.max(0, Math.min(MAX_GROW, want));
  const [b0, b1] = BAND;
  const at = (y: number) => (y <= b0 ? y : y >= b1 ? y + grow : y + (grow * (y - b0)) / (b1 - b0));
  return {
    art: { ...PLATE, frame: [x0, y0, x1, y1 + grow] },
    warp: grow > 0 ? [[b0, b0], [b1, b1 + grow], [UNDER, UNDER + grow]] : undefined,
    gateY: (n) => ZERO_Y + (n / LAST) * (FULL_Y + grow - ZERO_Y),
    at,
  };
}
