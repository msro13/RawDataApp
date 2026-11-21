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
  takeover: "#c4231b", // the sidestick's takeover pushbutton (red, as on the stick)
  takeoverRim: "rgba(0, 0, 0, 0.45)",
  // The game's top bar lies over the windshield's sky: what is read there
  // (the runway and the wind, the page dots, the buttons off iOS) sits on
  // this. Over the fog, the palest the sky gets: the text 7.5:1, the
  // runway's cyan 5.0:1 (WCAG; on the sky itself the text was 1.1:1).
  barGlass: "rgba(0, 0, 0, 0.6)",
  dotOff: "rgba(255, 255, 255, 0.35)", // the page dot of the display not shown
  danger: "#ff453a", // a button asking for its second tap, to end the approach
  knob: "#1b2026", // the EFIS knobs under the ND
  knobEdge: "#56616c",
  hint: "rgba(10, 14, 20, 0.9)", // a first-time hint's pill over a display
};

// The EFIS control panel under the game's ND, as the A320's (decided 15 Nov
// 2026, the user's photos): the glareshield's blue-grey, the knobs' cream
// arc, white legends, and the FD and LS pushbuttons' black faces with
// their three bars, light green when on.
export const EFIS = {
  panel: "#374258",
  arc: "#efe1b6",
  legend: "#f4f6f8",
  face: "#0e1013",
  faceEdge: "#252b36",
  barOn: "#b2f07c",
  barOff: "#8f959d",
};

// The FCU (components/flightgame/fcu), as on the user's picture of 20 Nov
// 2026: a blue-grey panel, orange legends and rings, black windows with
// orange seven-segment digits, grey knobs, black pushbuttons whose three
// bars light green.
export const FCU = {
  panel: "#5d7a96",
  panelEdge: "#47617b",
  screw: "#c9d1d8",
  legend: "#f0a061",
  ring: "#d98a4e",
  lcd: "#0a0a0b",
  lcdEdge: "#26292e",
  digit: "#ffab4a",
  unlit: 0.08, // the opacity of an unlit segment or label
  knob: "#cfd3d7",
  knobShade: "#8c939a",
  knobGrip: "#6f777f",
  hdgMark: "#1f4fbf", // the HDG knob's blue triangle
  roundFace: "#0d0e10",
  face: "#121417",
  faceEdge: "#2b3138",
  barOn: "#7cf06a",
  barOff: "#59606a",
  text: "#f4f6f8", // the square pushbuttons' legends
  lcdActive: "#16130f", // a window while a finger turns its knob
  sheen: "rgba(255, 255, 255, 0.16)", // the panel's lit top edge
};

// The glareshield the FCU lies on (fcu/glareshield.ts; decided 21 Nov 2026):
// the coaming under the windshield's edge (OUTSIDE.frame), darker than it,
// shading down to its lip, which catches the light over the displays.
export const GLARESHIELD = {
  top: "#20262d",
  bottom: "#15191e",
  lip: "#3a444f",
  lipShade: "rgba(0, 0, 0, 0.55)",
};

// The AUTO BRK pushbuttons in the ECAM strip, as on the user's picture of
// the A320's panel (18 Nov 2026): yellow legends and frames, black faces,
// DECEL light green and ON light blue when lit, the same faint when not.
export const AUTOBRK = {
  legend: "#e9c25b",
  face: "#0b0c0e",
  faceEdge: "#2e343c",
  decel: "#a9ec62",
  on: "#5ab4f2",
  unlit: 0.13, // the opacity of an unlit legend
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
  orange: "#FF9F0A",
  red: "#FF453A",
  indigo: "#5E5CE6",
  // The ranking's first three places (app/ranking.tsx).
  gold: "#C99A06",
  silver: "#8E8E93",
  bronze: "#A2845E",
  grabber: "rgba(235, 235, 245, 0.3)", // the sheet's handle (Home)
  glass: "rgba(255, 255, 255, 0.12)", // round buttons off iOS
  glassEdge: "rgba(255, 255, 255, 0.16)",
  sheetRadius: 38,
  cardRadius: 22,
} as const;

// Home's cards, after Flighty's Passport (decided 18 Nov 2026, the user's
// screenshot): deep gradients with light text, or a pale one with dark
// text, and translucent white buttons with a fine edge. `color` is the
// gradient's mean, for anything that cannot draw one. Contrast (WCAG):
// text2 on the approach card's darkest 9:1, lightest 5.2:1; on the red
// 7:1 and 4.6:1; the lavender's text 13:1.
export const HOME_CARD = {
  approach: {
    color: "#1b2a86",
    gradient: "linear-gradient(200deg, #12105a 0%, #1b2a86 50%, #2a4dbd 100%)",
    text: "#ffffff",
    text2: "rgba(222, 228, 255, 0.82)",
  },
  challenge: {
    color: "#6d1515",
    gradient: "linear-gradient(135deg, #a3271f 0%, #6d1515 55%, #470d10 100%)",
    text: "#ffffff",
    text2: "rgba(255, 210, 204, 0.88)",
  },
  taskSharing: {
    color: "#d8d5f4",
    gradient: "linear-gradient(160deg, #eceafc 0%, #cdc8f0 100%)",
    text: "#1a1f5c",
    text2: "rgba(26, 31, 92, 0.75)",
    light: true, // a pale card: its icon on a white well
  },
  // Home's second row (18 Nov 2026, the user): Statistics and Flight phases.
  statistics: {
    color: "#0f4f4a",
    gradient: "linear-gradient(135deg, #138078 0%, #0f4f4a 55%, #0a312e 100%)",
    text: "#ffffff",
    text2: "rgba(204, 245, 238, 0.86)",
  },
  flightPhases: {
    color: "#f0b544",
    gradient: "linear-gradient(160deg, #fbd57a 0%, #eea93a 100%)",
    text: "#3a2304",
    text2: "rgba(58, 35, 4, 0.78)",
    light: true,
  },
  // Memory items (18 Nov 2026): the failures' drills, amber like a
  // caution. Text2 on its lightest 6.5:1 (WCAG).
  memoryItems: {
    color: "#6b3a07",
    gradient: "linear-gradient(135deg, #9a5410 0%, #6b3a07 55%, #43240a 100%)",
    text: "#ffffff",
    text2: "rgba(255, 228, 196, 0.88)",
  },
  // The Challenge's ranking (21 Nov 2026), beside Memory items: violet.
  // Text2 on its lightest 5.3:1 (WCAG).
  ranking: {
    color: "#3b1d7a",
    gradient: "linear-gradient(135deg, #5a2fb0 0%, #3b1d7a 55%, #241050 100%)",
    text: "#ffffff",
    text2: "rgba(232, 222, 255, 0.86)",
  },
  button: "rgba(255, 255, 255, 0.12)",
  buttonPressed: "rgba(255, 255, 255, 0.24)",
  buttonEdge: "rgba(255, 255, 255, 0.26)",
  iconWell: "rgba(255, 255, 255, 0.16)", // an icon's square on a dark card
  iconWellLight: "rgba(255, 255, 255, 0.72)", // on the pale one
  instrument: "rgba(3, 6, 28, 0.62)", // the approach's side view, inset in its card
} as const;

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
  subtitle: { fontSize: 13, fontWeight: "600" },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8 },
  body: { fontSize: 15, fontWeight: "600" },
  detail: { fontSize: 13, fontWeight: "400" },
  button: { fontSize: 17, fontWeight: "700" },
} as const satisfies Record<string, TextStyle>;
