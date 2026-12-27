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

// What the game lays over and around its displays (its top bar, notices,
// callouts and the controls' captions): the app's black and white (INK)
// over a picture, white on black glass.
export const UI = {
  label: "#A3A3A8",
  text: "#FFFFFF",
  chip: "#2C2C2E", // a callout to tap
  glass: "rgba(255, 255, 255, 0.1)", // buttons over the displays
  glassPressed: "rgba(255, 255, 255, 0.24)",
  glassEdge: "rgba(255, 255, 255, 0.18)",
  caption: "rgba(8, 9, 11, 0.82)", // behind a lever's caption on the pedestal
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
  hint: "rgba(0, 0, 0, 0.88)", // a first-time hint's pill over a display
  coach: "#78E5FF", // the control or button the coach points at (as the first landing's)
};

// The EFIS control panel's knobs, as the A320's (decided 15 Nov 2026, the
// user's photos): the glareshield's colour (slate since 21 Dec 2026),
// the knobs' cream arc, white legends.
export const EFIS = {
  panel: "#353f4b", // the FCU's slate (21 Dec 2026); its light blue-grey #5f7180 from 14 Dec 2026, #374258 before
  arc: "#efe1b6",
  legend: "#f4f6f8",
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

// The FCU (components/flightgame/fcu), as on the user's photo of an A320
// FCU of 14 Dec 2026 (its panel slate since 21 Dec 2026, as the rest of
// the cockpit, COCKPIT): a blue-grey panel, white legends and lines, black
// windows with orange seven-segment digits, light grey knobs in white rings
// (the altitude's dark and serrated, the heading's with a blue triangle),
// round black pushbuttons in white rings, square dark ones whose three bars
// light green, screws.
export const FCU = {
  panel: "#353f4b", // slate since 21 Dec 2026 (COCKPIT); #5f7987 before
  panelTop: "#424d5a",
  panelEdge: "#1c232b",
  legend: "#f2f4f5",
  line: "#e9edf0", // the lines either side of the middle
  ring: "rgba(255, 255, 255, 0.9)", // round a knob while a finger turns it
  knobRing: "#e6eaed", // the white ring round each knob and round pushbutton
  lcd: "#0a0b0c",
  lcdEdge: "#2a3036",
  digit: "#ffab4a",
  unlit: 0.08, // the opacity of an unlit segment or label
  knob: "#c9ced2",
  knobShade: "#9ea6ad",
  knobCap: "#dcdfe2",
  knobDark: "#2a2e33", // the altitude knob's serrated skirt
  hdgMark: "#1f5fd0", // the heading knob's blue triangle
  shadow: "rgba(0, 0, 0, 0.35)",
  screw: "#7d8894",
  screwSlot: "#1c232b",
  roundFace: "#1b1d20",
  face: "#25282c",
  faceEdge: "#121416",
  barOn: "#7cf06a",
  barOff: "#5d636b",
  text: "#f4f6f8", // the square pushbuttons' legends
  lcdActive: "#16130f", // a window while a finger turns its knob
  sheen: "rgba(255, 255, 255, 0.2)", // the panel's lit top edge
};

// The cockpit round the displays and the controls (decided 14 Dec 2026, the
// user, from a picture of a refined cockpit): panels with rounded edges. The
// coaming over the instrument panel, the FCU in a recess in it; the PFD in a
// black bezel on the instrument panel, screws in its corners; the pedestal's
// three rounded modules (the thrust levers, the levers, the stick) on a
// darker pedestal. Since 21 Dec 2026 (the user, from a picture of a
// three-dimensional A320 cockpit: "refined components, shadows"): every
// panel lit from above (a gradient from its `…Top` to its `…Bottom`), raised
// with a lit top edge and a shadow under it, the PFD's bezel deep, the
// rudder's track sunk in the pedestal; in the slate blue-grey of a render
// of a real A320's flight deck (the same day, the user: "more like the real
// thing"; graphite for an hour before), the glareshield's top lit to
// #7c8591, the panels #2a333e to #3d4856; the modules the pedestal art's
// plates' slate (POSTER_PLATE, scripts/poster/slate.py).
export const COCKPIT = {
  coamingTop: "#6b7582",
  coamingBottom: "#323b46",
  coamingEdge: "#8a94a1", // the coaming's rounded top, catching the light
  recess: "#141920", // round the FCU
  panel: "#2e3742", // the instrument panel
  panelTop: "#3a4450",
  panelBottom: "#262e38",
  screw: "#9aa3ae",
  screwLit: "#dde2e8", // a screw head's lit side
  screwSlot: "#232a33",
  bezel: "#0b0d10",
  bezelFrame: "#1b2129", // the bezel's raised frame round the black ring
  bezelEdge: "#66717e",
  pedestal: "#202730",
  pedestalTop: "#2d3540",
  module: "#3b4755", // = POSTER_PLATE
  moduleTop: "#485565",
  moduleBottom: "#323d49",
  moduleEdge: "rgba(255, 255, 255, 0.16)",
  moduleShade: "rgba(0, 0, 0, 0.6)",
  shadow: "rgba(0, 0, 0, 0.55)", // what a raised part casts
  lit: "rgba(255, 255, 255, 0.14)", // a raised part's lit top edge
  // The rudder's track, sunk in the pedestal, and its metal knob.
  track: "#0d0f11",
  knobTop: "#e4e7ea",
  knobBottom: "#80878f",
  knobGrip: "rgba(0, 0, 0, 0.35)",
  // The red takeover pushbutton.
  takeoverTop: "#ff5a4e",
  takeoverBottom: "#b3140c",
  // The window's frame round the windshield: the pillars' slate.
  frameTop: "#3c4653",
  frameBottom: "#232a33",
};

// The glareshield the FCU lies on (fcu/glareshield.ts; decided 21 Nov 2026):
// the coaming under the windshield's edge (OUTSIDE.frame), darker than it,
// shading down to its lip, which catches the light over the displays.
export const GLARESHIELD = {
  top: "#20262d",
  bottom: "#15191e",
  lip: "#3a444f",
  lipShade: "rgba(0, 0, 0, 0.55)",
  // A phone's landscape: the grip under the FCU's band.
  grip: "rgba(255, 255, 255, 0.45)",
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

// The app's look, in the dark: black and white (decided 11 Dec 2026, the user: "replace
// the current color style and palette from all the app to make it like the
// one on the latest interview functionality"; the interview's own since 10
// Dec 2026, from the user's screenshots of another app). Pure black, bold
// white headlines, grey secondary text, big white pill buttons with black
// text, dark rounded cards, round dark buttons and translucent glass labels
// over a picture. A verdict's colours (green, yellow, red) say something:
// a rating, a result, a caution, in a dot or an icon rather than a fill.
// And a little colour of the app's own since the evening of 11 Dec 2026 (the
// user: "adding some color (not much) to the screens"), the icon's two
// halves: `sky`, its blue, on what is here or leads on (the chosen tab, a
// slider's and a step's filled part, a tile's icon, the stars to give, a
// link), never a fill
// under text, never a verdict, and not among the interview's ratings, whose
// cyan is its neighbour (its one fill: the interview's speak button, a
// deeper blue, `voice`, the user's choice of 13 Dec 2026); and the sunset, a
// light on the Challenge and its ranking (LIGHT below). Home's background
// alone has more: its blooms (BLOOM, 23 Dec 2026, the user). No orange beyond that: a solid
// one sits beside the red verdict and the bronze, and is a caution to a
// pilot. Its pieces: components/ui/Ink.tsx. The cockpit's displays and
// panels keep the aircraft's colours (COLORS, EFIS, FCU and the others
// above). Its light twin, for a device set to light, is INK_LIGHT below;
// a screen takes whichever is on from components/ui/scheme.tsx.
export const INK = {
  bg: "#000000",
  card: "#1C1C1E", // a card, the fleet manager's bubble, a chip
  cardPressed: "#2C2C2E",
  raised: "#2C2C2E", // round buttons, the field, an inset in a card
  raisedPressed: "#3A3A3C",
  dot: "#3A3A3C", // a page not shown, among the page dots
  edge: "rgba(255, 255, 255, 0.12)", // hairlines, a card's rim
  text: "#FFFFFF",
  text2: "rgba(235, 235, 245, 0.62)", // white on black 12:1 or better, text2 7:1
  text3: "rgba(235, 235, 245, 0.38)",
  button: "#FFFFFF", // the pill, the pilot's bubble, a chosen chip
  buttonPressed: "#D1D1D6",
  onButton: "#000000",
  onButton2: "rgba(0, 0, 0, 0.62)", // a second line on white
  glass: "rgba(40, 40, 40, 0.42)", // a label over the picture (a blur under it)
  glassEdge: "rgba(255, 255, 255, 0.28)",
  // Saying something: the ratings and the verdict (on black, 8:1 or better).
  strong: "#30D158",
  good: "#64D2FF",
  fair: "#FFD60A",
  weak: "#FF6961",
  // The app's own colour: on black 8.3:1, a card 6.7:1, an inset 5.5:1.
  sky: "#5AA5FF",
  skyOnButton: "#0A5FD0", // the same on the button's white: 5.9:1
  // The interview's speak button (13 Dec 2026, the user's screenshot of a
  // chat app's composer): a round blue fill, deeper than sky so that its
  // white waveform reads (3.5:1); the one fill of the app's blue.
  voice: "#3C86F7",
  voicePressed: "#2F6CD0",
  onVoice: "#FFFFFF",
  sunlit: "#FFC7A1", // the few words in the sunset's light: on a card 11.3:1
  litInset: "rgba(255, 255, 255, 0.08)", // an inset in the sunset's light: raised, the light coming through
  cardRadius: 28,
  insetRadius: 20, // a panel inside a card
  pillHeight: 60,
  pillHeightSmall: 50, // side by side on a card over the cockpit
  fieldHeight: 52,
  margin: 20, // the pages' side margins
} as const;

// INK by what the app's pages use it for (Home and its tabs, onboarding,
// Setup, Profile, the sheets, Tasksharing, the cards over the cockpit).
export const HOME = {
  backdrop: INK.bg, // behind every page; the splash screen's colour too (app.json)
  sheet: INK.bg, // a page, and a card over the cockpit
  card: INK.card,
  cardPressed: INK.cardPressed,
  field: INK.raised, // what is inset in a card: a segmented control, an icon's well
  fieldEdge: "#48484A", // a track
  plot: "#111114", // a small drawing's ground, in a card
  plotLine: "#777777",
  edge: INK.edge,
  text: INK.text,
  text2: INK.text2,
  text3: "rgba(235, 235, 245, 0.52)", // the smallest print and chevrons: 4.6:1 on a card
  accent: INK.button,
  accentPressed: INK.buttonPressed,
  onAccent: INK.onButton,
  green: INK.strong, // good, done, on
  orange: INK.fair, // fair, a caution
  red: INK.weak, // poor, destructive
  sky: INK.sky, // here, or the way on
  skyOnButton: INK.skyOnButton,
  sunlit: INK.sunlit,
  // The ranking's first three places (app/ranking.tsx).
  gold: "#FFD60A",
  silver: "#D1D1D6",
  bronze: "#D69A66",
  grabber: "rgba(255, 255, 255, 0.4)", // the sheet's handle (Home)
  glassEdge: "rgba(255, 255, 255, 0.16)",
  tabBar: "rgba(28, 28, 30, 0.92)", // the web's floating tab bar: the chosen tab's blue 3:1 over a white pill
  tabOn: "rgba(255, 255, 255, 0.14)", // its chosen tab
  tabShadow: "rgba(0, 0, 0, 0.45)",
  sheetRadius: 38,
  cardRadius: INK.cardRadius,
  // Over the cockpit, under the post-flight cards (the debrief's and the
  // report's: one since 1 Dec 2026).
  scrim: "rgba(0, 0, 0, 0.6)",
} as const;

// Home's background (23 Dec 2026, the user: "a black background with color
// blooms", in the place of the night approach's photo): the evening sky's
// colours, as the r, g, b of the gradients in components/home/Blooms.tsx.
// Light only, never a fill, a word or a verdict, and Home's alone.
export const BLOOM = {
  azure: "38, 122, 255", // the icon's sky
  ember: "255, 106, 48", // the icon's ground, the sunset below
  rose: "226, 48, 122",
  teal: "0, 178, 168",
  indigo: "82, 70, 255",
} as const;

// Home's sheet: black glass over the blooms (23 Dec 2026; over the airport
// from 11 Dec 2026), nearly black, a little of their colour showing through
// all the way down, as at full height the sheet is all there is to see. `tint` lies over the glass
// (Liquid Glass on iOS 26, a dark blur before and on the web); `solid` takes
// its place with Reduce Transparency on; `edge` is its rim; `card` Home's
// cards, which let a little of the colour through as it passes under them.
export const HOME_SHEET = {
  tint: "linear-gradient(180deg, rgba(0, 0, 0, 0.46) 0%, rgba(0, 0, 0, 0.52) 100%)",
  solid: INK.bg,
  edge: "rgba(255, 255, 255, 0.2)",
  card: "rgba(36, 36, 40, 0.6)",
  cardEdge: "rgba(255, 255, 255, 0.09)", // their hairline, which keeps them apart from the glass
  // What scrolls up under the grabber fades into this.
  head: "linear-gradient(180deg, rgba(0, 0, 0, 0.92) 0%, rgba(0, 0, 0, 0.7) 45%, rgba(0, 0, 0, 0) 100%)",
} as const;

// The sunset (Home's picture until 14 Dec 2026) falling on a card from its
// top left: a radial gradient laid on the card's own fill
// (components/ui/gradient.ts). Only on the Challenge (its card, its line on
// the low sheet, How to land) and the pilot's place on its ranking. At its
// peak on a card white keeps 12:1 and text2 5:1: no fainter text in it,
// and no stronger. It ends in its own colour at nothing, not in
// `transparent`, which greys the middle.
export const LIGHT = {
  sunset: "radial-gradient(circle at 12% 0%, rgba(255, 122, 61, 0.2) 0%, rgba(255, 122, 61, 0) 62%)",
  // The same light at the touchdown of a landing that lost next to nothing,
  // on the report's runway (landing/RunwayPicture.tsx).
  touchdown: "#FF7A3D",
} as const;

// A verdict's or a tone's colour on the post-flight cards, the logbook and
// Home (good, fair, poor; info is said, not judged): one map since 1 Dec
// 2026 (the debrief and the report had one each).
export const VERDICT_TINT = { good: HOME.green, fair: HOME.orange, poor: HOME.red, info: "#A3A3A8" } as const;

// The memory items' flashcards, black and white by turns (23 Dec 2026, the
// user: "alternate between the current background color and text color and
// the opposite, so white background and black text"): the app's dark card,
// and the same card on white, its greys and its verdicts deep enough to read
// there (the small print 4.5:1 or better, a verdict's dot 3:1).
export type CardFace = {
  card: string;
  edge: string; // the rim, a hairline
  field: string; // what is inset in the card
  track: string; // the score's bar, unfilled
  text: string;
  text2: string;
  text3: string;
  sky: string;
  caution: string;
  verdict: Record<keyof typeof VERDICT_TINT, string>;
};
export const CARD_FACES: { dark: CardFace; light: CardFace } = {
  dark: {
    card: INK.card,
    edge: INK.edge,
    field: INK.raised,
    track: HOME.fieldEdge,
    text: HOME.text,
    text2: HOME.text2,
    text3: HOME.text3,
    sky: HOME.sky,
    caution: HOME.orange,
    verdict: VERDICT_TINT,
  },
  light: {
    card: INK.button,
    edge: "rgba(0, 0, 0, 0.14)",
    field: "#EFEFF4",
    track: "#D9D9DE",
    text: INK.onButton,
    text2: INK.onButton2,
    text3: "rgba(0, 0, 0, 0.56)",
    sky: INK.skyOnButton,
    caution: "#B27100",
    verdict: { good: "#248A3D", fair: "#B27100", poor: "#D70015", info: "#77777C" },
  },
};

// Who does it, on Tasksharing's pages: the left seat's or the pilot
// flying's in white, the right seat's or the pilot monitoring's in grey
// (black text on it 8:1), both in white. The column, or the word on the
// badge, says it too.
export const ROLE_TINT = { left: INK.button, right: "#A3A3A8", both: INK.button } as const;

// The light look (27 Dec 2026, the user: "make a light mode as well
// depending on what the user has selected on his device"): the same pages
// turned over, as iOS turns its own. A pale grey page, white cards, black
// words, the big pill black with white text; the app's blue, the sunset and
// the verdicts deep enough to read on them. The same names as the dark
// look's, one for one, so a screen never asks which of the two it is in.
type Twin<T> = { [K in keyof T]: T[K] extends string ? string : T[K] };

const INK_LIGHT: Twin<typeof INK> = {
  ...INK, // the sizes, and the speak button's blue
  bg: "#F2F2F7",
  card: "#FFFFFF",
  cardPressed: "#E5E5EA",
  raised: "#E5E5EA",
  raisedPressed: "#D1D1D6",
  dot: "#AEAEB2",
  edge: "rgba(0, 0, 0, 0.12)",
  text: "#000000",
  text2: "rgba(0, 0, 0, 0.62)", // on the page 5.2:1, an inset 4.9:1
  text3: "rgba(0, 0, 0, 0.4)",
  button: "#000000",
  buttonPressed: "#3A3A3C",
  onButton: "#FFFFFF",
  onButton2: "rgba(255, 255, 255, 0.7)",
  glass: "rgba(255, 255, 255, 0.55)",
  glassEdge: "rgba(0, 0, 0, 0.16)",
  strong: "#1F7D37",
  good: "#00749C",
  fair: "#9A6200",
  weak: "#D70015",
  sky: "#0A5FD0",
  skyOnButton: "#5AA5FF",
  sunlit: "#A13A0B",
  litInset: "rgba(0, 0, 0, 0.05)",
};

const HOME_LIGHT: Twin<typeof HOME> = {
  ...HOME,
  backdrop: INK_LIGHT.bg,
  sheet: INK_LIGHT.bg,
  card: INK_LIGHT.card,
  cardPressed: INK_LIGHT.cardPressed,
  field: INK_LIGHT.raised,
  fieldEdge: "#C7C7CC",
  plot: "#F2F2F7",
  plotLine: "#8E8E93",
  edge: INK_LIGHT.edge,
  text: INK_LIGHT.text,
  text2: INK_LIGHT.text2,
  text3: "rgba(0, 0, 0, 0.56)",
  accent: INK_LIGHT.button,
  accentPressed: INK_LIGHT.buttonPressed,
  onAccent: INK_LIGHT.onButton,
  green: INK_LIGHT.strong,
  orange: INK_LIGHT.fair,
  red: INK_LIGHT.weak,
  sky: INK_LIGHT.sky,
  skyOnButton: INK_LIGHT.skyOnButton,
  sunlit: INK_LIGHT.sunlit,
  gold: "#856300",
  silver: "#6E6E73",
  bronze: "#96572A",
  grabber: "rgba(0, 0, 0, 0.28)",
  glassEdge: "rgba(0, 0, 0, 0.1)",
  tabBar: "rgba(255, 255, 255, 0.94)",
  tabOn: "rgba(0, 0, 0, 0.08)",
  tabShadow: "rgba(0, 0, 0, 0.16)",
  scrim: "rgba(0, 0, 0, 0.45)",
};

const HOME_SHEET_LIGHT: Twin<typeof HOME_SHEET> = {
  tint: "linear-gradient(180deg, rgba(242, 242, 247, 0.5) 0%, rgba(242, 242, 247, 0.62) 100%)",
  solid: INK_LIGHT.bg,
  edge: "rgba(255, 255, 255, 0.9)",
  card: "rgba(255, 255, 255, 0.78)",
  cardEdge: "rgba(0, 0, 0, 0.06)",
  head: "linear-gradient(180deg, rgba(242, 242, 247, 0.94) 0%, rgba(242, 242, 247, 0.74) 45%, rgba(242, 242, 247, 0) 100%)",
};

// A round glass button on a page (landing/CloseButton.tsx, off iOS): in the
// dark, the game's own over its displays (UI).
const GLASS_BUTTON = { fill: UI.glass, pressed: UI.glassPressed, edge: UI.glassEdge, text: UI.text };

// The two looks, by the names the screens use (components/ui/scheme.tsx).
const DARK = { INK, HOME, HOME_SHEET, VERDICT_TINT, ROLE_TINT, GLASS_BUTTON };
export type Look = { [K in keyof typeof DARK]: Twin<(typeof DARK)[K]> };
export const LOOKS: { dark: Look; light: Look } = {
  dark: DARK,
  light: {
    INK: INK_LIGHT,
    HOME: HOME_LIGHT,
    HOME_SHEET: HOME_SHEET_LIGHT,
    VERDICT_TINT: { good: INK_LIGHT.strong, fair: INK_LIGHT.fair, poor: INK_LIGHT.weak, info: "#6E6E73" },
    ROLE_TINT: { left: INK_LIGHT.button, right: "#6E6E73", both: INK_LIGHT.button },
    GLASS_BUTTON: { fill: "rgba(0, 0, 0, 0.05)", pressed: "rgba(0, 0, 0, 0.16)", edge: "rgba(0, 0, 0, 0.12)", text: INK_LIGHT.text },
  },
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
  lightBlue: "#5b8cff", // a taxiway's edge lights (the 3D view's)
  frame: "#2a3138", // the glareshield's edge along the foot of the view
};

// The replay's aircraft's livery (outside/three/a321.ts; 13 Dec 2026, the
// user: "some simple livery"): the app icon's colours on a white aircraft,
// as the icon has them on its white field (scripts/icon/minimal.py): the
// sky's blue across the top of the fin, the ground's brown along its foot;
// the blue again on the engines and the wingtips. No airline's, no maker's.
export const LIVERY = {
  sky: "#1a9bee",
  ground: "#9e501d",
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
