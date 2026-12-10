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

// The GPWS pushbutton beside the captain's PFD (the terrain drills, 8 Dec
// 2026; the instrument panel poster the user sent): a black face, GPWS in
// red and G/S in amber when lit, dark grey when not.
export const GPWS_PB = {
  face: "#0e1013",
  faceEdge: "#3a4250",
  red: "#ff3b30",
  amber: "#ffb020",
  off: "#3c4148",
};

// The standby instrument (ISIS) on the centre panel, in the UNRELIABLE
// SPEED drill (pfd/Isis.tsx, 8 Dec 2026): a black screen in a dark grey
// bezel, a screw in each corner.
export const ISIS = {
  bezel: "#1c2026",
  bezelEdge: "#3b444f",
  screw: "#5b6570",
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

// The tester's onboarding and the tabbed dashboard (Home, Approach,
// Procedures, Feedback), Setup, Profile and the sheets: dark, the content
// on a rounded sheet over the backdrop (decided 12 Nov 2026, the user),
// in the Tropical lagoon colours of the app icon (decided 28 Nov 2026, the
// user: "dark with lagoon accents"): deep-sea surfaces where iOS's greys
// were, azure for the accent, aqua, yellow and coral where its green,
// orange and red were (good, fair and poor keep their order), pink for the
// fourth tint. The displays keep the Airbus colours (COLORS).
// Legibility (WCAG, 28 Nov 2026, the user: "improve the colours and the
// text's legibility"): the cards a step lighter than the sheet, so they
// stand off it; text2 7:1 or better on a card, text3 4.6:1 on a card and
// 5.6:1 on the sheet; every tint as text 4.7:1 or better on a card and
// 6.7:1 on the sheet; onAccent on any tint 7.5:1 or better (white on the
// tints is 1.4–3:1: never white text or icons on a tint).
export const HOME = {
  backdrop: "#04121A", // around the sheet; the splash screen's colour too (app.json)
  sheet: "#0A1E2B",
  card: "#163A4D",
  cardPressed: "#1E485D",
  field: "#1E485D", // inputs inside a card
  fieldEdge: "#33657D", // a solid edge, a selected segment, a track (white on it 6.4:1)
  edge: "rgba(140, 205, 225, 0.22)",
  text: "#FFFFFF",
  text2: "rgba(226, 244, 248, 0.78)",
  text3: "rgba(226, 244, 248, 0.58)",
  accent: "#38BDF8",
  accentPressed: "#1FA6E3",
  onAccent: "#04121A",
  green: "#3DDAD0", // the lagoon's aqua: good, done, on
  orange: "#FFD93D", // its yellow: fair, a caution
  red: "#FF7A6E", // its coral: poor, destructive
  indigo: "#FF70B8", // its pink: the fourth tint
  neutral: "#8FB3C0", // a row icon's well with no colour of its own (Profile)
  // The ranking's first three places (app/ranking.tsx).
  gold: "#C99A06",
  silver: "#8E8E93",
  bronze: "#A2845E",
  grabber: "rgba(226, 244, 248, 0.4)", // the sheet's handle (Home)
  glass: "rgba(255, 255, 255, 0.12)", // round buttons off iOS
  glassEdge: "rgba(255, 255, 255, 0.16)",
  tabBar: "rgba(14, 40, 54, 0.82)", // the web's floating tab bar
  sheetRadius: 38,
  cardRadius: 22,
  // Over the cockpit, under the post-flight cards (the debrief's and the
  // report's: one since 1 Dec 2026).
  scrim: "rgba(0, 0, 0, 0.6)",
} as const;

// Home's sheet (9 Dec 2026, the user, on a screenshot of Home: "a color
// gradient and liquid glassy"; of the choices, the subtle one): glass, the
// lagoon's azure at its top melting into the deep navy below, the airport
// showing faintly through at the top. `tint` lies over the glass (Liquid
// Glass on iOS 26, a dark blur before and on the web); `solid` takes its
// place with Reduce Transparency on; `edge` is its rim.
export const HOME_SHEET = {
  tint: "linear-gradient(180deg, rgba(18, 104, 148, 0.46) 0%, rgba(11, 58, 84, 0.7) 32%, rgba(10, 30, 43, 0.92) 78%, rgba(10, 30, 43, 0.96) 100%)",
  solid: "linear-gradient(180deg, #0F4D6C 0%, #0C3248 32%, #0A1E2B 78%)",
  edge: "rgba(170, 225, 248, 0.26)",
} as const;

// A verdict's or a tone's colour on the post-flight cards, the logbook and
// Home (good, fair, poor; info is said, not judged): one map since 1 Dec
// 2026 (the debrief and the report had one each).
export const VERDICT_TINT = { good: HOME.green, fair: HOME.orange, poor: HOME.red, info: HOME.text2 } as const;

// Home's cards, after Flighty's Passport (decided 18 Nov 2026, the user's
// screenshot): deep gradients with light text, or a pale one with dark
// text, and translucent white buttons with a fine edge; their colours the
// Tropical lagoon's since 28 Nov 2026 (azure, coral, aqua, teal, yellow,
// amber, pink). `color` is the gradient's mean, for anything that cannot
// draw one. Contrast (WCAG): white on each dark card's lightest end 4.8:1
// or better, text2 4:1 or better; the pale cards' text 12:1 or better.
export const HOME_CARD = {
  approach: {
    color: "#075a8a",
    gradient: "linear-gradient(200deg, #04293f 0%, #075a8a 50%, #0a78b0 100%)",
    text: "#ffffff",
    text2: "rgba(220, 242, 255, 0.86)",
  },
  // The Challenge, Home's first card since 28 Nov 2026 (the user: the game
  // that brings pilots in comes first), with its ranking on it: the coral
  // of the icon's ground into the ranking's pink and a deep plum, so it
  // reads as the game rather than a warning's red. Its lightest end takes
  // white at 5:1.
  challenge: {
    color: "#a8285a",
    gradient: "linear-gradient(135deg, #c73f3a 0%, #a8285a 55%, #55123d 100%)",
    text: "#ffffff",
    text2: "rgba(255, 222, 232, 0.9)",
  },
  taskSharing: {
    color: "#c6f4ef",
    gradient: "linear-gradient(160deg, #e3fbf8 0%, #a9ede6 100%)",
    text: "#06303a",
    text2: "rgba(6, 48, 58, 0.75)",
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
    color: "#ffe164",
    gradient: "linear-gradient(160deg, #ffe98a 0%, #ffd93d 100%)",
    text: "#3a2a04",
    text2: "rgba(58, 42, 4, 0.78)",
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
  // The command upgrade interview (10 Dec 2026): the lagoon's pink into a
  // deep violet, the colour of a panel's suit rather than the cockpit's.
  // White on its lightest end 7.6:1, text2 5.5:1 or better.
  interview: {
    color: "#5a2470",
    gradient: "linear-gradient(135deg, #8a2f7c 0%, #5a2470 55%, #2c1240 100%)",
    text: "#ffffff",
    text2: "rgba(246, 222, 255, 0.88)",
  },
  button: "rgba(255, 255, 255, 0.12)",
  buttonPressed: "rgba(255, 255, 255, 0.24)",
  buttonEdge: "rgba(255, 255, 255, 0.26)",
  // A card's one main action, filled (the Challenge's Fly): white, the
  // dark text on it 18:1.
  buttonFilled: "#FFFFFF",
  buttonFilledPressed: "rgba(255, 255, 255, 0.8)",
  figure: "rgba(255, 255, 255, 0.12)", // a figure's box on a card (the Challenge's best and place)
  iconWell: "rgba(255, 255, 255, 0.16)", // an icon's square on a dark card
  iconWellLight: "rgba(255, 255, 255, 0.72)", // on the pale one
  instrument: "rgba(2, 16, 28, 0.62)", // the approach's side view, inset in its card
} as const;

// The command interview's look (10 Dec 2026, the user's screenshots of
// another app: "change the color style to be like the one on this app"):
// pure black, bold white headlines, grey secondary text, big white pill
// buttons with black text, dark rounded cards, round dark buttons and
// translucent glass labels over a picture. Colour only where it says
// something (a rating, the verdict).
export const INK = {
  bg: "#000000",
  card: "#1C1C1E", // a card, the fleet manager's bubble, a chip
  cardPressed: "#2C2C2E",
  raised: "#2C2C2E", // round buttons, the field, an inset in a card
  edge: "rgba(255, 255, 255, 0.12)", // hairlines, a card's rim
  text: "#FFFFFF",
  text2: "rgba(235, 235, 245, 0.62)", // white on black 12:1 or better, text2 7:1
  text3: "rgba(235, 235, 245, 0.38)",
  button: "#FFFFFF", // the pill, the pilot's bubble, a chosen chip
  buttonPressed: "#D1D1D6",
  onButton: "#000000",
  glass: "rgba(40, 40, 40, 0.42)", // a label over the picture (a blur under it)
  glassEdge: "rgba(255, 255, 255, 0.28)",
  // Saying something: the ratings and the verdict (on black, 8:1 or better).
  strong: "#30D158",
  good: "#64D2FF",
  fair: "#FFD60A",
  weak: "#FF6961",
  cardRadius: 28,
  pillHeight: 60,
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
  lightBlue: "#5b8cff", // a taxiway's edge lights (the 3D view's)
  frame: "#2a3138", // the glareshield's edge along the foot of the view
};

// A colour (#rrggbb) at the given opacity: unlit lights, glows.
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

export const PFD_FONT = "B612Mono";
export const PFD_FONT_BOLD = "B612Mono-Bold";
// A monospaced face for the procedures' callouts off Apple devices, which
// have Menlo (the *.ios.tsx twins keep it): the cockpit font, loaded at the
// root on every platform (1 Dec 2026, the design critique's batch D: Menlo
// fell back to another font on Android and the web).
export const MONO = PFD_FONT;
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
