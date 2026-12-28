// What fills each cutout of the A320's panels, in the order the bake lists
// them (scripts/aircraft/bake-a320-cockpit.py): rows from the top of the
// panel, each from the left, the plates' screws aside. Pure data, tested
// against the model's cutouts in components/__tests__/a320Cockpit.test.ts.
import type { PanelName } from "./a320Kit";

// How a pushbutton is guarded: the hinged red cover, the black one, the red
// wire over the IDGs' or a clear one.
type Guard = "red" | "black" | "wire" | "clear";
export type Knob = {
  kind: "knob";
  title: string;
  marks?: readonly string[];
  // A selector's ivory bar, a fluted ivory dial, the audio panels' small
  // black one, the FCU's grey one, the radios' double one.
  look: "selector" | "dial" | "volume" | "speed" | "heading" | "altitude" | "vs" | "trim" | "temperature" | "radio";
  sweep?: readonly [from: number, to: number]; // degrees round from its top
  set?: number; // the mark it points at: the middle one if not given
};
export type Fitting =
  // An overhead or glareshield pushbutton: its title over it, then its
  // legend's two halves, out in flight; `auto` is written down its side.
  | { kind: "pb"; title: string; upper?: string; lower?: string; guard?: Guard; blue?: boolean; auto?: boolean }
  // A small key, its name on its face, with three bars or a lamp beside it.
  | { kind: "key"; text: string; mark?: "bars" | "lit" | "lamp" | "lampLit" | "red" }
  | { kind: "digit"; text: string } // a round key
  | { kind: "push"; title: string } // a round black button, its title over it
  | Knob
  | { kind: "toggle"; title: string; marks?: readonly string[] }
  | { kind: "fire"; title: string }
  | { kind: "display"; id: string } // painted live (a320Displays.ts)
  | { kind: "cover"; title?: string } // a plain plate
  | { kind: "grille" }
  | { kind: "printer" }
  | { kind: "handle"; title: string } // the parking brake's
  | { kind: "slot" } // a dark gap: the levers', the DUs' trays'
  | { kind: "stud" }; // a quarter-turn fastener

// The live pushbuttons: a cap with its face painted on it. The rest of
// the displays are windows and screens behind the panel.
const CAPS = /^(AP1|AP2|ATHR|LOC|EXPED|APPR|fd.|ls.|warn.|caut.)$/;
export const isCap = (id: string) => CAPS.test(id);
export const DU_GLASS = 168; // mm, square
// The six display units' own bezels.
const UNITS = ["pfd1", "nd1", "ewd", "sd", "nd2", "pfd2"];
export const isUnit = (id: string) => UNITS.includes(id);

type Pb = Extract<Fitting, { kind: "pb" }>;
const pb = (title: string, upper = "", lower = "", more: Partial<Pb> = {}): Fitting => ({ kind: "pb", title, upper, lower, ...more });
const AUTO = { auto: true }, BLUE = { blue: true };
const key = (text: string): Fitting => ({ kind: "key", text });
const keys = (list: string, mark?: Extract<Fitting, { kind: "key" }>["mark"]) =>
  list.split("|").map((text): Fitting => ({ kind: "key", text, mark }));
const digits = (list: string) => list.split(" ").map((text): Fitting => ({ kind: "digit", text }));
const push = (title: string): Fitting => ({ kind: "push", title });
const HALF = [-50, 50] as const, WIDE = [-135, 135] as const;
const knob = (title: string, ...marks: string[]): Fitting => ({ kind: "knob", look: "selector", title, marks, sweep: HALF });
const dial = (title: string, ...marks: string[]): Fitting => ({ kind: "knob", look: "dial", title, marks, sweep: WIDE });
const volume = (title: string): Fitting => ({ kind: "knob", look: "volume", title });
const temperature = (): Fitting => ({ kind: "knob", look: "temperature", title: "", marks: ["COLD", "", "", "", "HOT"], sweep: WIDE });
const wiper = (): Fitting => ({ kind: "knob", look: "selector", title: "WIPER", marks: ["OFF", "SLOW", "FAST"], sweep: [0, 100], set: 0 });
const fcuKnob = (look: "speed" | "heading" | "altitude" | "vs"): Knob => ({ kind: "knob", look, title: "" });
const toggle = (title: string, ...marks: string[]): Fitting => ({ kind: "toggle", title, marks });
const display = (id: string): Fitting => ({ kind: "display", id });
const cover = (title?: string): Fitting => ({ kind: "cover", title });
const stud: Fitting = { kind: "stud" };
const slot: Fitting = { kind: "slot" };
const studs = (n: number) => Array.from({ length: n }, () => stud);

const mcdu = (side: string): Fitting[] => [
  ...keys("FAIL|MENU|FM|FM1|IND"),
  key("-"), key("-"),
  key("-"), key("-"),
  key("-"), key("-"),
  display(`mcdu${side}`),
  key("-"), key("-"),
  key("-"), key("-"),
  key("-"), key("-"),
  ...keys("DIR|PROG|PERF|INIT|DATA||BRT"),
  ...keys("F-PLN|RAD NAV|FUEL PRED|SEC F-PLN|ATC COMM|MCDU MENU|DIM"),
  ...keys("AIRPORT|"),
  ...keys("A|B|C|D|E"),
  ...keys("←|↑"),
  ...keys("F|G|H|I|J"),
  ...keys("→|↓"),
  slot, ...keys("K|L|M|N|O"), slot,
  ...digits("1 2 3"),
  ...keys("P|Q|R|S|T"),
  ...digits("4 5 6"),
  ...keys("U|V|W|X|Y"),
  ...digits("7 8 9"),
  ...keys("Z|/|SP|OVFY|CLR"),
  ...digits(". 0 ±"),
];

const rmp = (side: string): Fitting[] => [
  display(`rmpActive${side}`), key("↔"), display(`rmpStby${side}`),
  stud, stud,
  ...keys("VHF1", "lampLit"), ...keys("VHF2|VHF3", "lamp"),
  { kind: "knob", look: "radio", title: "" },
  ...keys("HF1", "lamp"), { kind: "digit", text: "SEL" }, ...keys("HF2|AM", "lamp"),
  stud, stud,
  toggle("", "ON", "OFF"),
  ...keys("NAV|VOR|LS|GLS|ADF|BFO", "lamp"),
];

const acp = (): Fitting[] => [
  ...keys("CALL", "lit"), ...keys("CALL|CALL|CALL|CALL|MECH|ATT", "bars"),
  stud, stud,
  ...["VHF1", "VHF2", "VHF3", "HF1", "HF2", "INT", "CAB"].map(volume),
  toggle("", "INT", "RAD"), key("VOICE"), key("RESET"), volume(""), ...keys("PA", "bars"),
  stud, stud,
  ...["VOR1", "VOR2", "MKR", "ILS", "MLS", "ADF1", "ADF2"].map(volume),
];

// The first officer's is the captain's turned round, its marks aside.
const MODES = ["LS", "VOR", "NAV", "ARC", "PLAN"], RANGES = ["10", "20", "40", "80", "160", "320"];
const mode: Fitting = { kind: "knob", look: "selector", title: "", marks: MODES, sweep: [-75, 75], set: 3 };
const range: Fitting = { kind: "knob", look: "selector", title: "", marks: RANGES, sweep: [-90, 90], set: 0 };
const efis = (side: "L" | "R"): Fitting[] => {
  const live = [display(`fd${side}`), display(`ls${side}`)];
  const row = ["CSTR", "WPT", "VOR.D", "NDB", "ARPT"].map(key);
  return [
    ...(side === "L" ? row : row.reverse()),
    display(`baro${side}`),
    ...(side === "L" ? [mode, range] : [range, mode]),
    { kind: "knob", look: "volume", title: "", marks: ["inHg", "hPa"], sweep: [-40, 40] },
    toggle(""), toggle(""),
    ...(side === "L" ? live : live.reverse()),
  ];
};

export const FITTINGS: Record<PanelName, readonly Fitting[]> = {
  main: [
    slot, slot,
    cover(), cover(),
    display("gear"),
    display("ewd"), display("pfd1"), display("nd1"), display("nd2"), display("pfd2"),
    display("isis"), display("clock"),
    display("terr1"),
    slot, slot, slot, slot, slot,
    display("ddrmi"), cover(), // the landing gear's lever (a320Shell.ts)
    display("brakes"),
    display("sd"),
    cover(), cover(),
  ],
  ventL: [{ kind: "grille" }],
  ventR: [{ kind: "grille" }],
  fcu: [
    display("fcu"),
    push(""), push(""), push(""),
    fcuKnob("speed"), fcuKnob("heading"), fcuKnob("altitude"), fcuKnob("vs"),
    display("AP1"), display("AP2"), display("ATHR"),
    display("LOC"), display("EXPED"), display("APPR"),
  ],
  efisL: efis("L"),
  efisR: efis("R"),
  wingL: [display("warnL"), push("CHRONO"), pb("", "AUTO", "LAND"), display("cautL"), pb("SIDE STICK PRIORITY", "", "CAPT")],
  wingR: [push("CHRONO"), display("warnR"), pb("SIDE STICK PRIORITY", "", "F/O"), display("cautR"), pb("", "AUTO", "LAND")],
  mcduL: mcdu("L"),
  mcduR: mcdu("R"),
  rmpL: rmp("L"),
  rmpR: rmp("R"),
  rmp3: rmp("3"),
  acpL: acp(),
  acpR: acp(),
  acp3: acp(),
  lightL: [stud, dial("FLOOD LT\nMAIN PNL", "OFF", "BRT"), dial("INTEG LT\nMAIN PNL & PED", "OFF", "BRT"), stud],
  lightR: [stud, dial("FLOOD LT\nPED", "OFF", "BRT"), push("AIDS\nPRINT"), push("DFDR\nEVENT"), stud, stud],
  radar: [
    toggle("PWS", "OFF", "AUTO"),
    { kind: "knob", look: "selector", title: "MODE", marks: ["WX", "WX+T", "TURB", "MAP"], sweep: [-80, 60], set: 0 },
    { kind: "knob", look: "volume", title: "GAIN", marks: ["MIN", "", "", "", "MAX", "CAL"], sweep: [-130, 150], set: 5 },
    { kind: "knob", look: "dial", title: "TILT", marks: ["15", "", "0", "", "15"], sweep: [-75, 75] },
  ],
  atc: [
    stud,
    toggle("", "ON", "STBY"), display("squawk"),
    ...digits("1 2 3"),
    toggle("ATC", "1", "2"), ...digits("4 5 6"),
    toggle("ALT RPTG", "ON", "OFF"), ...digits("7 0 CLR"), toggle("TCAS", "TA/RA", "TA"), toggle("TRAFFIC", "ALL", "BLW"),
  ],
  switching: [
    ...studs(2),
    knob("ATT HDG", "CAPT 3", "NORM", "F/O 3"), knob("AIR DATA", "CAPT 3", "NORM", "F/O 3"),
    knob("EIS DMC", "CAPT 3", "NORM", "F/O 3"), knob("ECAM/ND XFR", "CAPT", "NORM", "F/O"),
    ...studs(2),
  ],
  ecam: [
    ...studs(2), key("TO CONFIG"), ...keys("EMER CANC", "red"),
    dial("UPPER DISPLAY", "OFF", "BRT"), stud,
    ...keys("ENG|BLEED|PRESS|ELEC|HYD|FUEL", "bars"),
    ...keys("APU|COND|DOOR", "bars"), ...keys("WHEEL", "lit"), ...keys("F/CTL", "bars"), key("ALL"),
    stud,
    dial("LOWER DISPLAY", "OFF", "BRT"), stud, ...keys("CLR|STS", "bars"), key("RCL"), ...keys("CLR", "bars"),
    stud,
  ],
  // Its master switches and mode selector come with the model.
  engine: [slot, slot, pb("", "FIRE", "FAULT"), slot, pb("", "FIRE", "FAULT")],
  aft: [
    slot, slot, display("trim"),
    { kind: "knob", look: "trim", title: "RUD TRIM", marks: ["L", "", "R"], sweep: HALF },
    push("RESET"), { kind: "printer" }, { kind: "handle", title: "PARK BRK" }, slot,
  ],
  fuelHyd: [
    pb("PTU", "FAULT", "OFF", AUTO),
    pb("RAT MAN ON", "", "", { guard: "red" }), pb("ELEC PUMP", "FAULT", "ON", BLUE),
    pb("ENG 1 PUMP", "FAULT", "OFF"), pb("ELEC PUMP", "FAULT", "OFF", { ...AUTO, guard: "clear" }), pb("ENG 2 PUMP", "FAULT", "OFF"),
    pb("X FEED", "OPEN", "ON"),
    pb("1", "FAULT", "OFF"), pb("2", "FAULT", "OFF"),
    pb("PUMP 1", "FAULT", "OFF"), pb("MODE SEL", "FAULT", "MAN", AUTO), pb("PUMP 2", "FAULT", "OFF"),
    pb("1", "FAULT", "OFF"), pb("2", "FAULT", "OFF"),
  ],
  fire: [
    { kind: "fire", title: "APU" },
    pb("AGENT 1", "SQUIB", "DISCH"), pb("AGENT 2", "SQUIB", "DISCH"), pb("AGENT 1", "SQUIB", "DISCH"), pb("AGENT 2", "SQUIB", "DISCH"),
    { kind: "fire", title: "ENG 1" }, { kind: "fire", title: "ENG 2" },
    pb("AGENT", "SQUIB", "DISCH"),
  ],
  elec: [
    display("bat1"), pb("1", "FAULT", "OFF"), pb("2", "FAULT", "OFF"), display("bat2"),
    pb("AC ESS FEED", "FAULT", "ALTN"), pb("GALY & CAB", "FAULT", "OFF", AUTO),
    pb("BUS TIE", "", "OFF", AUTO),
    pb("IDG 1", "FAULT", "OFF", { guard: "wire" }), pb("GEN 1", "FAULT", "OFF"), pb("APU GEN", "FAULT", "OFF"),
    pb("EXT PWR", "AVAIL", "ON", BLUE), pb("GEN 2", "FAULT", "OFF"), pb("IDG 2", "FAULT", "OFF", { guard: "wire" }),
  ],
  air: [
    knob("PACK FLOW", "LO", "NORM", "HI"), temperature(), temperature(), temperature(),
    pb("HOT AIR", "FAULT", "OFF"),
    pb("PACK 1", "FAULT", "OFF"), pb("PACK 2", "FAULT", "OFF"),
    pb("ENG 1 BLEED", "FAULT", "OFF"), pb("RAM AIR", "", "ON", { guard: "clear" }), pb("APU BLEED", "FAULT", "ON", BLUE),
    knob("", "SHUT", "AUTO", "OPEN"), pb("ENG 2 BLEED", "FAULT", "OFF"),
  ],
  lights: [
    pb("WING", "FAULT", "ON", BLUE), pb("ENG 1", "FAULT", "ON", BLUE), pb("ENG 2", "FAULT", "ON", BLUE), pb("", "", "ON", { ...BLUE, ...AUTO }),
    toggle("MAN V/S CTL", "UP", "DN"), pb("MODE SEL", "FAULT", "MAN", AUTO),
    { kind: "knob", look: "dial", title: "LDG ELEV", marks: ["AUTO", "-2", "0", "2", "4", "6", "8", "10", "12", "14"], sweep: [0, 290], set: 0 },
    pb("DITCHING", "", "ON", { guard: "clear" }),
    dial("OVHD INTEG LT", "OFF", "BRT"), toggle("ICE IND", "ON", "OFF"), toggle("DOME", "BRT", "OFF"), toggle("ANN LT", "TEST", "DIM"),
    toggle("STROBE", "ON", "AUTO", "OFF"), toggle("BEACON", "ON", "OFF"), toggle("WING", "ON", "OFF"), toggle("NAV & LOGO", "2", "1", "OFF"),
    pb("MASTER SW", "FAULT", "ON", BLUE),
    toggle("RWY TURN OFF", "ON", "OFF"), toggle("LAND L", "ON", "RETR"), toggle("LAND R", "ON", "RETR"), toggle("NOSE", "T.O.", "OFF"),
    pb("START", "AVAIL", "ON", BLUE),
    toggle("SEAT BELTS", "ON", "OFF"), toggle("NO SMOKING", "ON", "AUTO", "OFF"), pb("EMER EXIT LT", "", "OFF"), toggle("", "ON", "ARM", "OFF"),
  ],
  blankC: [],
  blankL: [],
  blankR: [],
  leftOps: [
    pb("EMER GEN TEST", "", "", { guard: "black" }), pb("MAN ON", "", "", { guard: "red", auto: true }), pb("GEN 1 LINE", "SMOKE", "OFF"), pb("RAT &\nEMER GEN", "FAULT", ""),
    pb("TERR", "FAULT", "OFF"), pb("SYS", "FAULT", "OFF"), pb("G/S MODE", "", "OFF"), pb("FLAP MODE", "", "OFF"), pb("LDG FLAP 3", "", "ON"),
    pb("GND CTL", "", "ON", { ...BLUE, ...AUTO }), push("CVR ERASE"), push("CVR TEST"),
    pb("MASK MAN ON", "", "", { guard: "red", auto: true }), pb("PASSENGER", "SYS ON", ""), pb("CREW SUPPLY", "", "OFF"),
    push("MECH"), push("FWD"), push("AFT"), pb("EMER", "CALL", "ON", { guard: "clear" }),
    push("RAIN RPLNT"),
    wiper(),
  ],
  adirs: [
    display("adirs"),
    ...keys("1|2|3"), ...keys("4|5|6"),
    { kind: "knob", look: "dial", title: "DATA", marks: ["TEST", "TK/GS", "PPOS", "WIND", "HDG", "STS"], sweep: [-90, 90], set: 2 },
    { kind: "knob", look: "dial", title: "SYS", marks: ["OFF", "1", "3", "2"], sweep: [-90, 45], set: 2 },
    ...keys("7|8|9"), ...keys("ENT|0|CLR"),
    pb("IR 1", "FAULT", "ALIGN"), pb("IR 3", "FAULT", "ALIGN"), pb("IR 2", "FAULT", "ALIGN"),
    knob("", "OFF", "NAV", "ATT"), knob("", "OFF", "NAV", "ATT"), knob("", "OFF", "NAV", "ATT"),
    pb("ADR 1", "FAULT", "OFF"), pb("ADR 3", "FAULT", "OFF"), pb("ADR 2", "FAULT", "OFF"),
  ],
  fltL: [pb("ELAC 1", "FAULT", "OFF"), pb("SEC 1", "FAULT", "OFF"), pb("FAC 1", "FAULT", "OFF")],
  fltR: [pb("ELAC 2", "FAULT", "OFF"), pb("SEC 2", "FAULT", "OFF"), pb("SEC 3", "FAULT", "OFF"), pb("FAC 2", "FAULT", "OFF")],
  rightOps: [
    pb("AFT ISOL VALVE", "FAULT", "OFF"),
    stud, stud,
    pb("DISCH", "", "", { guard: "red" }), push("TEST"), pb("DISCH", "", "", { guard: "red" }), pb("FWD", "SMOKE", "DISCH"), pb("AFT", "SMOKE", "DISCH"),
    pb("BLOWER", "FAULT", "OVRD", AUTO), pb("EXTRACT", "FAULT", "OVRD", AUTO), pb("CAB FANS", "", "OFF"),
    pb("1", "", "ON", { ...BLUE, guard: "clear" }), pb("2", "", "ON", { ...BLUE, guard: "clear" }),
    stud,
    push("RAIN RPLNT"),
    wiper(),
    stud,
  ],
};

// What the user's model has no opening for but the aircraft has: stood on
// the bare panel, [what, x, y, the opening it would have], millimetres.
export type Extra = readonly [Fitting, x: number, y: number, w: number, h: number];
const corner = (s: 1 | -1): Extra[] => {
  // The outboard corners of the main panel, `s` the first officer's side.
  const at = s > 0 ? 728 : -733, own = "PFD", other = "ND";
  return [
    [pb("", "GPWS", "G/S"), at - 36 * s, 786, 17, 17],
    [dial(other, "OFF", "BRT"), at - 36 * s, 751, 11.5, 11.5],
    [push("PFD/ND\nXFR"), at, 751, 9, 9],
    [dial(own, "OFF", "BRT"), at + 36 * s, 751, 11.5, 11.5],
    [toggle("CONSOLE/FLOOR", "BRT", "OFF"), at, 715, 12, 12],
    [dial("LOUDSPEAKER", "OFF", "MAX"), at + 36 * s, 715, 11.5, 11.5],
  ];
};
export const EXTRAS: Partial<Record<PanelName, readonly Extra[]>> = {
  main: [
    ...corner(1), ...corner(-1),
    [pb("BRK FAN", "HOT", "ON", BLUE), 219, 787, 18, 18],
    [toggle("A/SKID &\nN/W STRG", "ON", "OFF"), 214, 744, 12, 12],
    [display("terr2"), 219, 701, 40, 50],
  ],
  fire: [[push("TEST"), -148, 1379, 8, 8], [push("TEST"), 12, 1379, 8, 8], [push("TEST"), 131, 1379, 8, 8]],
  leftOps: [
    [pb("COMMAND", "", "ON"), -150, 1204, 20, 20], [push("HORN\nSHUT OFF"), -121, 1204, 11, 11],
    [toggle("CAPT & PURS", "", "CAPT"), -90, 1204, 12, 12],
  ],
  rightOps: [
    [pb("1", "", "ON", { ...BLUE, guard: "clear" }), 128, 986, 20, 25], [pb("2", "", "ON", { ...BLUE, guard: "clear" }), 157, 986, 20, 25],
  ],
  adirs: [[pb("", "ON BAT", ""), -146, 1373, 18, 12]],
  // The ECAM's keyboard has more places than keys.
  ecam: [[-43, -18], [-5, -18], [14, -18], [53, -18], [-24, -66], [34, -66], ...[-18, -35, -49, -66].map((y) => [72, y])].map(([x, y]): Extra => [cover(), x, y, 17, 12]),
  atc: [[key("IDENT"), 219, -420, 13, 8]],
  aft: [[pb("", "OPEN", "FAULT"), -165, -643, 18, 18], [toggle("", "UNLOCK", "NORM", "LOCK"), -139, -643, 12, 12]],
};
