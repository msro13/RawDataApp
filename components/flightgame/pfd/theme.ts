// Shared look of the Airbus-style PFD.
//
// Everything is drawn on a 1000 × 1000 design canvas and scaled to the
// screen with `k = side / 1000`. Positions and sizes were measured from a
// photo of an A320 PFD (CEO style).

export const PFD_FONT = "B612Mono";
export const PFD_FONT_BOLD = "B612Mono-Bold";

export const COLORS = {
  white: "#ffffff",
  green: "#3fe05c",
  cyan: "#45d3f7",
  magenta: "#e35ce8",
  yellow: "#f7e03c",
  amber: "#ffa424",
  red: "#ff3b30",
  sky: "#0b7be6",
  ground: "#6e2a1e",
  tape: "#46505f",
  tapeEdge: "#c9ced8",
  divider: "#a4abb8",
  black: "#000000",
};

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

// B612 Mono: line height and cap height as fractions of the font size.
export const LINE_EM = 1.215;
