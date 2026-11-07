// The flight game's look, in one place: the Airbus display colours shared by
// the PFD, the ECAM strip, the navigation display and the gear lights; the
// screens' chrome around them (setup panel, buttons); the fonts, spacing,
// radii and text styles. The cockpit poster's own colours stay with the
// controls cut from it (PosterPart).
import type { TextStyle } from "react-native";

// Airbus display colours (measured from an A320 PFD, CEO style).
export const COLORS = {
  white: "#ffffff",
  grey: "#9aa3ad", // ECAM legends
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
  line: "#2c343d", // ECAM dividers
  black: "#000000",
};

// The screens around the displays: always dark, like the flight deck.
export const UI = {
  bg: "#0b0f14",
  card: "#121821",
  field: "#0d131b", // pickers and segmented controls inside a card
  edge: "#1f2833",
  label: "#8b98a8",
  text: "#e8edf2",
  accent: "#22b8f0",
  onAccent: "#06121a", // text and icons on the accent
  glass: "rgba(255, 255, 255, 0.1)", // buttons over the displays
  glassPressed: "rgba(255, 255, 255, 0.24)",
  glassEdge: "rgba(255, 255, 255, 0.18)",
  caption: "rgba(0, 0, 0, 0.45)", // behind a lever's caption on the pedestal
  stickGuide: "rgba(255, 255, 255, 0.14)", // the sidestick panel's crosshair
  bar: "#000000", // the game's top bar
  barText: "#8b98a8",
  knob: "#1b2026", // the EFIS knobs under the ND
  knobEdge: "#56616c",
};

// The windshield's outside view (outside/scene.ts): a day sky, grass, the
// runway and its markings, its lights, the fog and the cloud.
export const OUTSIDE = {
  skyTop: "#3f78c0",
  skyHorizon: "#b7cadb",
  overcast: "#8e969e",
  fog: "#b3b9bf",
  ground: "#4f5d45",
  runway: "#3a3d42",
  marking: "#e8ebee",
  lightWhite: "#fff6dc",
  lightGreen: "#5cff7c",
  lightRed: "#ff3b2f",
};

// A colour (#rrggbb) at the given opacity: unlit lights, glows.
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

export const PFD_FONT = "B612Mono";
export const PFD_FONT_BOLD = "B612Mono-Bold";
// B612 Mono: line height and cap height as fractions of the font size.
export const LINE_EM = 1.215;

// 4-point grid; 12 is the screens' edge margin and the gap between cards.
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 9999,
} as const;

// Text styles of the setup screens (sizes from the iOS ramp); colours are
// the screen's own.
export const TYPE = {
  title: { fontSize: 22, fontWeight: "700" },
  subtitle: { fontSize: 13, fontWeight: "600" },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8 },
  body: { fontSize: 15, fontWeight: "600" },
  detail: { fontSize: 13, fontWeight: "400" },
  button: { fontSize: 17, fontWeight: "700" },
} as const satisfies Record<string, TextStyle>;
