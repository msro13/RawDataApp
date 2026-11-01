// Shared look of the Airbus-style PFD.
//
// Everything is drawn on a 1000 × 1000 design canvas and scaled to the
// screen with `k = side / 1000`. Positions and sizes were measured from a
// photo of an A320 PFD (CEO style).

// Colours and fonts: the flight game's theme.
export { COLORS, LINE_EM, PFD_FONT, PFD_FONT_BOLD } from "../theme";

// The aircraft reference: the centre of the attitude sphere and the level of
// the speed, altitude and vertical speed references.
export const CX = 441;
export const CY = 500;

// Attitude sphere: a circle cut by straight sides.
export const SPHERE_R = 251;
export const SPHERE_HALF_W = 229;
export const PITCH_PX_PER_DEG = 10.9;
// The pitch scale shows only between two horizontal chords.
export const CHORD_DY = 188;

// Heading scale (also used for the heading marks on the horizon).
export const HDG_PX_PER_DEG = 8.9;
