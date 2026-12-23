// What fills each cutout of the A320's panels, in the order the bake lists
// them (scripts/aircraft/bake-a320-cockpit.py): rows from the top of the
// panel, each from the left, the plates' screws aside. Pure data, tested
// against the model's cutouts in components/__tests__/a320Cockpit.test.ts.
import type { PanelName } from "./a320Kit";

export type Fitting =
  // An overhead or glareshield pushbutton: its title over it, then its
  // legend's two halves, dark in flight; red where it is guarded.
  | { kind: "pb"; title: string; upper?: string; lower?: string; guard?: boolean }
  | { kind: "key"; text: string } // a small key, its name on its face
  | { kind: "digit"; text: string } // a round key
  | { kind: "knob"; title: string; marks?: readonly string[]; big?: boolean }
  | { kind: "toggle"; title: string; marks?: readonly string[] }
  | { kind: "fire"; title: string }
  | { kind: "display"; id: string } // painted live (a320Displays.ts)
  | { kind: "cover"; title?: string } // a plain plate
  | { kind: "grille" }
  | { kind: "printer" }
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

export const pb = (title: string, upper = "", lower = "", guard = false): Fitting => ({ kind: "pb", title, upper, lower, guard });
const key = (text: string): Fitting => ({ kind: "key", text });
const keys = (list: string) => list.split("|").map(key);
const digits = (list: string) => list.split(" ").map((text): Fitting => ({ kind: "digit", text }));
const knob = (title: string, ...marks: string[]): Fitting => ({ kind: "knob", title, marks });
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
  ...keys("K|L|M|N|O"),
  slot, slot,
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
  ...keys("VHF1|VHF2|VHF3"),
  { kind: "knob", title: "", big: true },
  key("HF1"), { kind: "digit", text: "SEL" }, key("HF2"), key("AM"),
  stud, stud,
  toggle("", "ON", "OFF"),
  ...keys("NAV|VOR|LS|GLS|ADF|BFO"),
];

const acp = (): Fitting[] => [
  ...keys("VHF1|VHF2|VHF3|HF1|HF2|INT|CAB"),
  stud, stud,
  ...Array.from({ length: 7 }, () => knob("")),
  toggle("", "INT", "RAD"), key("VOICE"), key("RESET"), knob(""), key("PA"),
  stud, stud,
  ...["VOR1", "VOR2", "MKR", "ILS", "MLS", "ADF1", "ADF2"].map((t) => knob(t)),
];

const efis = (side: string): Fitting[] => [
  ...keys("CSTR|WPT|VOR.D|NDB|ARPT"),
  display(`baro${side}`),
  knob("", "LS", "VOR", "NAV", "ARC", "PLAN"), knob("", "10", "20", "40", "80", "160", "320"),
  knob("", "QFE", "QNH"),
  toggle("ADF · VOR 1"), toggle("ADF · VOR 2"),
  display(`fd${side}`), display(`ls${side}`),
];

const pilotKnobs = cover();

export const FITTINGS: Record<PanelName, readonly Fitting[]> = {
  main: [
    slot, slot,
    pilotKnobs, pilotKnobs,
    display("gear"),
    display("ewd"), display("pfd1"), display("nd1"), display("nd2"), display("pfd2"),
    display("isis"), display("clock"),
    display("terr1"),
    slot, slot, slot, slot, slot,
    display("ddrmi"), display("terr2"),
    display("brakes"),
    display("sd"),
    cover(), cover(),
  ],
  ventL: [{ kind: "grille" }],
  ventR: [{ kind: "grille" }],
  fcu: [
    display("fcu"),
    toggle("SPD\nMACH"), toggle("HDG V/S\nTRK FPA"), toggle("METRIC\nALT"),
    knob(""), knob(""), knob(""), knob(""),
    display("AP1"), display("AP2"), display("ATHR"),
    display("LOC"), display("EXPED"), display("APPR"),
  ],
  efisL: efis("L"),
  efisR: efis("R"),
  wingL: [display("warnL"), { kind: "digit", text: "CHR" }, pb("SIDE STICK PRIORITY", "", "CAPT"), display("cautL"), pb("ATC MSG", "ATC", "MSG")],
  wingR: [{ kind: "digit", text: "CHR" }, display("warnR"), pb("ATC MSG", "ATC", "MSG"), display("cautR"), pb("SIDE STICK PRIORITY", "", "F/O")],
  mcduL: mcdu("L"),
  mcduR: mcdu("R"),
  rmpL: rmp("L"),
  rmpR: rmp("R"),
  rmp3: rmp("3"),
  acpL: acp(),
  acpR: acp(),
  acp3: acp(),
  lightL: [stud, knob("FLOOD LT", "OFF", "BRT"), knob("INTEG LT", "OFF", "BRT"), stud],
  lightR: [stud, knob("FLOOD LT", "OFF", "BRT"), knob("INTEG LT", "OFF", "BRT"), knob("AIDS", "", ""), stud, stud],
  radar: [toggle("PWS", "OFF", "AUTO"), knob("GAIN", "MIN", "CAL", "MAX"), knob("MODE", "WX", "WX/T", "TURB", "MAP"), knob("TILT", "-15", "0", "+15")],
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
    ...studs(2), ...keys("TO CONFIG|EMER CANC"),
    knob("UPPER DISPLAY", "OFF", "BRT"), stud,
    ...keys("ENG|BLEED|PRESS|ELEC|HYD|FUEL"),
    ...keys("APU|COND|DOOR|WHEEL|F/CTL|ALL"),
    stud,
    knob("LOWER DISPLAY", "OFF", "BRT"), stud, ...keys("CLR|STS|RCL|CLR"),
    stud,
  ],
  // Its master switches and mode selector come with the model.
  engine: [slot, slot, pb("", "FIRE", "FAULT"), slot, pb("", "FIRE", "FAULT")],
  aft: [slot, slot, display("trim"), knob("RUD TRIM", "L", "R"), { kind: "digit", text: "RST" }, { kind: "printer" }, knob("PARK BRK", "OFF", "ON"), slot],
  fuelHyd: [
    pb("PTU", "FAULT", "OFF"),
    pb("RAT MAN ON", "", "", true), pb("ELEC PUMP", "FAULT", "ON"),
    pb("ENG 1 PUMP", "FAULT", "OFF"), pb("ELEC PUMP", "FAULT", "OFF"), pb("ENG 2 PUMP", "FAULT", "OFF"),
    pb("MODE SEL", "FAULT", "MAN"),
    pb("L TK PUMP 1", "FAULT", "OFF"), pb("L TK PUMP 2", "FAULT", "OFF"),
    pb("CTR PUMP 1", "FAULT", "OFF"), pb("X FEED", "OPEN", "ON"), pb("CTR PUMP 2", "FAULT", "OFF"),
    pb("R TK PUMP 1", "FAULT", "OFF"), pb("R TK PUMP 2", "FAULT", "OFF"),
  ],
  fire: [
    { kind: "fire", title: "APU FIRE" },
    pb("AGENT 1", "SQUIB", "DISCH"), pb("AGENT 2", "SQUIB", "DISCH"), pb("AGENT 1", "SQUIB", "DISCH"), pb("AGENT 2", "SQUIB", "DISCH"),
    { kind: "fire", title: "ENG 1 FIRE" }, { kind: "fire", title: "ENG 2 FIRE" },
    pb("AGENT", "SQUIB", "DISCH"),
  ],
  elec: [
    display("bat1"), pb("BAT 1", "FAULT", "OFF"), pb("BAT 2", "FAULT", "OFF"), display("bat2"),
    pb("AC ESS FEED", "FAULT", "ALTN"), pb("GALY & CAB", "FAULT", "OFF"),
    pb("BUS TIE", "", "OFF"),
    pb("IDG 1", "FAULT", "", true), pb("GEN 1", "FAULT", "OFF"), pb("APU GEN", "FAULT", "OFF"),
    pb("EXT PWR", "AVAIL", "ON"), pb("GEN 2", "FAULT", "OFF"), pb("IDG 2", "FAULT", "", true),
  ],
  air: [
    knob("PACK FLOW", "LO", "NORM", "HI"), knob("COCKPIT", "COLD", "HOT"), knob("FWD CABIN", "COLD", "HOT"), knob("AFT CABIN", "COLD", "HOT"),
    pb("HOT AIR", "FAULT", "OFF"),
    pb("PACK 1", "FAULT", "OFF"), pb("PACK 2", "FAULT", "OFF"),
    pb("ENG 1 BLEED", "FAULT", "OFF"), pb("RAM AIR", "", "ON", true), pb("APU BLEED", "FAULT", "ON"),
    knob("X BLEED", "SHUT", "AUTO", "OPEN"), pb("ENG 2 BLEED", "FAULT", "OFF"),
  ],
  lights: [
    pb("WING", "FAULT", "ON"), pb("ENG 1", "FAULT", "ON"), pb("ENG 2", "FAULT", "ON"), pb("PROBE HEAT", "", "ON"),
    toggle("MAN V/S", "UP", "DN"), pb("MODE SEL", "FAULT", "MAN"), knob("LDG ELEV", "AUTO", "", ""), pb("DITCHING", "", "ON", true),
    knob("OVHD INTEG", "OFF", "BRT"), toggle("ICE IND", "ON", "OFF"), toggle("DOME", "BRT", "OFF"), toggle("ANN LT", "TEST", "DIM"),
    toggle("STROBE", "ON", "OFF"), toggle("BEACON", "ON", "OFF"), toggle("WING", "ON", "OFF"), toggle("NAV & LOGO", "2", "OFF"),
    pb("APU MASTER SW", "FAULT", "ON"),
    toggle("RWY TURN OFF", "ON", "OFF"), toggle("LAND L", "ON", "RETR"), toggle("LAND R", "ON", "RETR"), toggle("NOSE", "TO", "OFF"),
    pb("APU START", "AVAIL", "ON"),
    toggle("SEAT BELTS", "ON", "OFF"), toggle("NO SMKG", "ON", "OFF"), pb("EMER EXIT", "", "OFF"), toggle("EMER LT", "ON", "OFF"),
  ],
  blankC: [],
  blankL: [],
  blankR: [],
  leftOps: [
    pb("EMER GEN TEST", "", "", true), pb("MAN ON", "", "", true), pb("GEN 1 LINE", "SMOKE", "OFF"), pb("RAT & EMER GEN", "FAULT", ""),
    pb("TERR", "FAULT", "OFF"), pb("SYS", "FAULT", "OFF"), pb("G/S MODE", "", "OFF"), pb("FLAP MODE", "", "OFF"), pb("LDG FLAP 3", "", "ON"),
    pb("GND CTL", "", "ON"), { kind: "digit", text: "ERASE" }, { kind: "digit", text: "TEST" },
    pb("MASK MAN ON", "", "", true), pb("PASSENGER", "SYS", "ON"), pb("CREW SUPPLY", "", "OFF"),
    { kind: "digit", text: "MECH" }, { kind: "digit", text: "FWD" }, { kind: "digit", text: "AFT" }, pb("EMER", "CALL", "ON"),
    { kind: "digit", text: "RPLNT" },
    knob("WIPER", "OFF", "SLOW", "FAST"),
  ],
  adirs: [
    display("adirs"),
    ...keys("1|2|3"), ...keys("4|5|6"),
    knob("DATA", "TK/GS", "PPOS", "WIND", "HDG"), stud,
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
    pb("DISCH", "SQUIB", "DISCH", true), { kind: "digit", text: "TEST" }, pb("DISCH", "SQUIB", "DISCH", true), pb("FWD", "SMOKE", ""), pb("AFT", "SMOKE", ""),
    pb("BLOWER", "FAULT", "OVRD"), pb("EXTRACT", "FAULT", "OVRD"), pb("CAB FANS", "", "OFF"),
    pb("MAN START 1", "", "ON", true), pb("MAN START 2", "", "ON", true),
    stud,
    knob("WIPER", "OFF", "SLOW", "FAST"),
    { kind: "digit", text: "RPLNT" },
    stud,
  ],
};
