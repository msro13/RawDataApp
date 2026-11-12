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
  hint: "rgba(10, 14, 20, 0.9)", // a first-time hint's pill over a display
};

// The tester's onboarding and the tabbed dashboard (Home, Fly, Procedures,
// Profile): iOS's dark system colours, the content on a rounded sheet over
// black (decided 12 Nov 2026, the user, from a screenshot of a dark app
// with a Liquid Glass tab bar). Contrast (WCAG): text2 on the sheet 7.6:1,
// white on the accent 4.0:1 (large text and buttons only).
export const HOME = {
  backdrop: "#000000", // around the sheet
  sheet: "#1C1C1E",
  card: "#2C2C2E",
  cardPressed: "#3A3A3C",
  field: "#3A3A3C", // inputs inside a card
  edge: "rgba(84, 84, 88, 0.65)",
  text: "#FFFFFF",
  text2: "rgba(235, 235, 245, 0.6)",
  text3: "rgba(235, 235, 245, 0.3)",
  accent: "#0A84FF",
  accentPressed: "#0071E3",
  onAccent: "#FFFFFF",
  green: "#30D158",
  red: "#FF453A",
  glass: "rgba(255, 255, 255, 0.12)", // round buttons off iOS
  glassEdge: "rgba(255, 255, 255, 0.16)",
  sheetRadius: 38,
  cardRadius: 22,
} as const;

// The screens before the flight (approach setup, quick setup, menu): paper,
// always light whatever the phone's setting. Ivory and ink, hairline edges,
// and clay for the one action on each screen; the navigation display stays
// a black instrument in a dark bezel. Contrast (WCAG): ink on ivory 15:1,
// ink2 on ivory 4.9:1, ivory on the clay button 4.7:1, clay text on ivory
// 5.1:1.
export const PAPER = {
  bg: "#F4F3EE",
  card: "#FFFFFF",
  field: "#F8F7F3", // pickers and segmented controls inside a card
  edge: "#E3E0D6",
  bezelEdge: "#CFCBC0", // around the instrument's bezel
  bezel: "#141413", // the navigation display's frame
  ink: "#1F1E1D",
  ink2: "#6E6A62", // labels and secondary text
  onInk: "#F4F3EE", // on a selected (ink) control
  onInkMuted: "rgba(244, 243, 238, 0.7)",
  pressed: "#ECE9E1",
  accent: "#B2552F", // clay: the action button
  accentText: "#A64D28", // clay as text or an icon on ivory
  onAccent: "#FBF9F4",
  // Under the iOS screens' glass: ivory with a warm glow to refract.
  backdrop:
    "radial-gradient(circle at 15% 0%, rgba(201, 100, 66, 0.16) 0%, rgba(201, 100, 66, 0) 50%), " +
    "radial-gradient(circle at 100% 75%, rgba(31, 30, 29, 0.05) 0%, rgba(31, 30, 29, 0) 45%), " +
    "linear-gradient(180deg, #F7F6F1 0%, #F4F3EE 55%, #EFEDE6 100%)",
};

// The paper screens' titles: the platform's serif. (By process.env.EXPO_OS,
// which the build fills in, not Platform: this file is types and values
// only, with no react-native code, as the windshield's scene takes its
// colours from it inside a web view.)
const OS = process.env.EXPO_OS;
export const SERIF_FONT = OS === "ios" ? "Georgia" : OS === "android" ? "serif" : "Georgia, 'Times New Roman', serif";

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
  frame: "#2a3138", // the glareshield's edge along the foot of the view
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
  // The paper screens' title, in the serif (which carries its own weight).
  serifTitle: { fontSize: 24, fontWeight: "400", fontFamily: SERIF_FONT, letterSpacing: -0.2 },
  subtitle: { fontSize: 13, fontWeight: "600" },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8 },
  body: { fontSize: 15, fontWeight: "600" },
  detail: { fontSize: 13, fontWeight: "400" },
  button: { fontSize: 17, fontWeight: "700" },
} as const satisfies Record<string, TextStyle>;
