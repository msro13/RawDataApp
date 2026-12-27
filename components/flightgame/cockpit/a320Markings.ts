// What is printed on the A320's panels between their buttons: the systems'
// names, the white rules between them, and the overhead's green lines from
// pump to user and from generator to bus. Millimetres on each panel.
import { type Kit, panelFrame, type PanelName, PRINT_MM } from "./a320Kit";

const WHITE = "#eef4f8", GREEN = "#56b84a";
const LINE = 1.15, BUS = 1.7;
type P = [number, number];

type Pen = ReturnType<typeof pen>;
function pen(k: Kit) {
  const title = (t: string, x: number, y: number, size = 3.8) => k.text(t, x, y, PRINT_MM, size, WHITE);
  return {
    title,
    small: (t: string, x: number, y: number, size = 2.7) => title(t, x, y, size),
    down: (t: string, x: number, y: number, size = 5.4, step = size * 1.3) => k.column(t, x, y, PRINT_MM, size, step),
    rule: (...p: P[]) => k.path(WHITE, 0.8, ...p),
    green: (...p: P[]) => k.path(GREEN, LINE, ...p),
    bus: (...p: P[]) => k.path(GREEN, BUS, ...p),
    // Up, down, left or right, its point at x, y.
    tip: (x: number, y: number, dx: number, dy: number) => k.arrow(x - dx * 3.4, y - dy * 3.4, 3.4, dx, dy, GREEN),
    // A user or a bus: its name in a white frame.
    named: (t: string, x: number, y: number) => {
      k.text(t, x, y, PRINT_MM, 3, WHITE);
      k.box(x, y, t.length * 2.05 + 5, 6, 0.6, WHITE);
    },
    // The bracket over what feeds a line, its legs down to the names.
    bracket: (from: number, to: number, y: number, ink = GREEN) => k.path(ink, ink === GREEN ? LINE : 0.6, [from, y - 4], [from, y], [to, y], [to, y - 4]),
  };
}

const PRINT: Partial<Record<PanelName, (p: Pen, k: Kit) => void>> = {
  fire(p) {
    for (const x of [-46, 28]) p.rule([x, 1436], [x, 1366]);
    p.title("ENG 1", -104, 1423, 6);
    p.title("ENG 2", 87, 1423, 6);
    p.rule([-168, 1365], [150, 1365]);
  },
  fuelHyd(p) {
    const [L, M, R] = [-104, -9, 87];
    // Hydraulics: the pumps to their systems, the PTU between two.
    p.named("GREEN", L, 1354);
    p.named("BLUE", M, 1354);
    p.named("YELLOW", R, 1354);
    p.bracket(L - 14, L + 14, 1326);
    p.green([L, 1326], [L, 1347]);
    p.green([M, 1326], [M, 1347]);
    p.bracket(R - 14, R + 14, 1326);
    p.green([R, 1326], [R, 1347]);
    for (const x of [L, M, R]) p.tip(x, 1350, 0, 1);
    p.green([L, 1344.5], [M - 4, 1344.5]);
    p.green([M + 4, 1344.5], [36, 1344.5]);
    p.green([50, 1344.5], [R, 1344.5]);
    p.tip(L + 14, 1344.5, -1, 0);
    p.tip(M + 18, 1344.5, -1, 0);
    p.tip(R - 10, 1344.5, 1, 0);
    p.green([-44, 1339], [M, 1339]);
    p.tip(-24, 1339, 1, 0);
    p.green([117, 1334], [117, 1338], [R, 1338]);
    p.tip(R + 9, 1338, -1, 0);
    p.rule([-168, 1297], [150, 1297]);
    // Fuel: the tanks' pumps to the engines, across the feed valve.
    p.named("ENG 1", L, 1290.5);
    p.named("APU", -37, 1290.5);
    p.named("ENG 2", R, 1290.5);
    p.green([L, 1276], [M - 11, 1276]);
    p.green([M + 11, 1276], [R, 1276]);
    p.green([L, 1270.5], [L, 1284]);
    p.green([R, 1270.5], [R, 1284]);
    p.green([-37, 1276], [-37, 1284]);
    for (const x of [L, -37, R]) p.tip(x, 1287, 0, 1);
    p.bracket(-130, -78, 1270.5);
    p.bracket(61, 113, 1270.5);
    p.small("L TK PUMPS", L, 1267);
    p.small("R TK PUMPS", R, 1267);
    p.green([-31, 1276], [-31, 1270], [-51, 1270], [-51, 1262], [-78, 1262]);
    p.tip(-68, 1262, -1, 0);
    p.green([14, 1276], [14, 1270], [34, 1270], [34, 1262], [61, 1262]);
    p.tip(51, 1262, 1, 0);
    p.small("CTR TK", -37, 1266.4, 2.4);
    p.small("CTR TK", 20, 1266.4, 2.4);
    for (const x of [143, -163]) {
      p.down("HYD", x, 1326);
      p.down("FUEL", x, 1264);
    }
  },
  elec(p) {
    const [L, R] = [-103, 87];
    p.small("BAT 1", -64, 1222.6);
    p.small("BAT 2", 24, 1222.6);
    p.small("BAT", -20, 1222.6);
    p.named("DC BUS 1", L, 1221);
    p.named("DC BUS 2", R, 1221);
    p.named("AC BUS 1", L, 1192);
    p.named("AC BUS 2", R, 1192);
    p.named("AC ESS BUS", -9, 1192);
    for (const x of [L, R]) {
      p.bus([x, 1195], [x, 1214]);
      p.tip(x, 1217, 0, 1);
      p.tip(x, 1209, 0, 1);
      p.green([x, 1189], [x, 1165]);
      p.bracket(x - 13, x + 13, 1165);
    }
    p.bus([L + 11, 1192], [-26, 1192]);
    p.tip(-22.5, 1192, 1, 0);
    p.bus([47, 1192], [8, 1192]);
    p.tip(4.5, 1192, -1, 0);
    p.bus([70, 1192], [76, 1192]);
    p.green([L, 1171], [-21, 1171]);
    p.green([9, 1171], [R, 1171]);
    p.green([-38, 1147], [-14, 1147], [-14, 1151]);
    p.green([21, 1147], [-4, 1147], [-4, 1151]);
    p.green([-124, 1147], [-115, 1147]);
    p.green([98, 1147], [107, 1147]);
    p.rule([-168, 1131], [150, 1131]);
    for (const x of [143, -163]) p.down("ELEC", x, 1180);
  },
  air(p, k) {
    const [L, R] = [-103, 87];
    p.small("ANTI ICE", L, 1084, 3.6);
    p.small("X BLEED", 42, 1072, 3.2);
    for (const [t, x] of [["COCKPIT", -59], ["FWD CABIN", -9], ["AFT CABIN", 42]] as const) {
      p.named(t, x, 1115);
      p.green([x, 1085], [x, 1079]);
    }
    p.named("PACK 1", L, 1071.5);
    p.named("PACK 2", R, 1071.5);
    p.green([L, 1075], [L, 1079], [R, 1079], [R, 1075]);
    p.green([L, 1055], [L, 1066]);
    p.green([R, 1055], [R, 1066]);
    p.tip(L, 1068, 0, 1);
    p.tip(R, 1068, 0, 1);
    // The bleed duct crosses the ram air feed without joining it.
    p.green([L, 1062.5], [-58, 1062.5], [-57, 1064.5], [-55, 1065.5], [-53, 1064.5], [-52, 1062.5], [38, 1062.5]);
    p.green([46, 1062.5], [R, 1062.5]);
    p.green([-55, 1055], [-55, 1063.5]);
    p.green([-55, 1067.5], [-55, 1076]);
    p.tip(-55, 1077, 0, 1);
    p.green([-9, 1055], [-9, 1062]);
    p.tip(-9, 1061, 0, 1);
    p.green([-32, 1055.5], [-32, 1062]);
    p.tip(-32, 1061, 0, 1);
    for (const x of [-79, 65]) {
      p.tip(x, 1057, 0, -1);
      p.small("START", x, 1054.6, 2.2);
    }
    p.small("GND HP", -32, 1053, 2.2);
    k.path(GREEN, LINE, ...Array.from({ length: 13 }, (_, i): P => [42 + 3.6 * Math.cos((i * Math.PI) / 6), 1062.5 + 3.6 * Math.sin((i * Math.PI) / 6)]));
    p.rule([-168, 1023], [150, 1023]);
    for (const x of [143, -163]) p.down("AIR COND", x, 1072, 5, 6.4);
  },
  lights(p) {
    p.title("ANTI ICE", -100, 1010);
    p.small("PROBE/WINDOW", -10, 1006);
    p.small("HEAT", -10, 1001.8);
    p.title("CABIN PRESS", 78, 1010);
    p.rule([-168, 959], [150, 959]);
    for (const x of [-33, 14]) p.rule([x, 1015], [x, 882]);
    p.title("EXT LT", -100, 954.5);
    p.title("APU", -10, 954.5);
    p.title("INT LT", 78, 954.5);
    p.rule([14, 920], [150, 920]);
    p.title("SIGNS", 84, 916.5, 3.4);
  },
  leftOps(p) {
    p.title("EVAC", -121, 1222);
    for (const y of [1186.5, 1134, 1093.5, 1057, 1008.5, 969]) p.rule([-196, y], [-56, y]);
    p.title("EMER ELEC PWR", -128, 1181.5);
    p.title("GPWS", -110, 1129);
    p.title("RCDR", -92, 1088.5);
    p.title("OXYGEN", -98, 1052.5);
    p.title("CALLS", -112, 1003.5);
    p.rule([-160, 1177], [-160, 1141]);
    p.rule([-165.5, 1130], [-165.5, 1097]);
    p.rule([-91, 1051], [-91, 1012]);
  },
  rightOps(p, k) {
    for (const y of [1101, 1054, 1015, 967]) p.rule([40, y], [178, y]);
    p.title("CARGO HEAT", 150, 1166);
    p.title("CARGO SMOKE", 109, 1096);
    p.title("VENTILATION", 104, 1050);
    p.title("ENG", 109, 1010.5);
    p.rule([134, 1051], [134, 1019]);
    p.small("MAN START", 77, 1006);
    p.small("N1 MODE", 142, 1006);
    for (const [a, b, half] of [[56, 98, 9.5], [121, 164, 8]]) {
      const mid = (a + b) / 2;
      k.path(WHITE, 0.6, [a, 1003], [a, 1006], [mid - half, 1006]);
      k.path(WHITE, 0.6, [mid + half, 1006], [b, 1006], [b, 1003]);
    }
  },
  adirs(p) {
    p.title("ADIRS", -126, 1443.6);
    p.rule([-196, 1306], [-56, 1306]);
    p.bracket(-192, -112, 1422, WHITE);
    p.small("DISPLAY", -152, 1419, 2.4);
  },
  fltL: (p) => p.title("FLT CTL", -126, 1271.5),
  fltR: (p) => p.title("FLT CTL", 109, 1215.5),
  switching: (p) => p.title("SWITCHING", -3, 52.5),
  ecam: (p) => p.title("ECAM", -86, -9),
  atc: (p) => {
    p.down("ATC", 119, -418, 3.4);
    p.down("TCAS", 250, -424, 3.4);
  },
  fcu(p, k) {
    p.small("SPD", -128, 877.5, 2.2);
    p.small("MACH", -128, 874.6, 2.2);
    p.small("HDG", -21, 888, 2.2);
    p.small("TRK", -21, 885, 2.2);
    p.small("V/S", -1.5, 888, 2.2);
    p.small("FPA", -1.5, 885, 2.2);
    p.small("METRIC", 60, 878, 2.2);
    p.small("ALT", 60, 875, 2.2);
    p.small("100", 23, 886, 2.4);
    p.small("1000", 47, 886, 2.4);
    p.small("UP", 102, 883, 2.4);
    p.small("DN", 102, 863, 2.4);
    ["PUSH", "TO", "LEVEL", "OFF"].forEach((t, i) => p.small(t, 109, 877 - i * 3, 2));
    p.rule([-36, 896], [-36, 838]);
    p.rule([15, 896], [15, 838]);
    // The heading knob's blue triangle, on its face.
    const z = 16.2;
    k.rule(-60, 870.6, -52, 870.6, 0.8, "#2f62c9", z);
    k.rule(-60, 870.6, -56, 877.4, 0.8, "#2f62c9", z);
    k.rule(-52, 870.6, -56, 877.4, 0.8, "#2f62c9", z);
  },
  efisL: (p) => receivers(p, [-216, -166], -240),
  efisR: (p) => receivers(p, [144, 194], 218),
  aft(p, k) {
    // The two levers' detents beside their slots.
    for (const s of [-1, 1]) {
      const align = s < 0 ? "right" : "left";
      const brake = -87 + s * 14, flap = 80 + s * 11;
      p.rule([brake, -534], [brake, -604]);
      ["RET", "", "1/2", "", "FULL"].forEach((t, i) => {
        const y = -534 - 17.5 * i;
        p.rule([brake, y], [brake - s * 5, y]);
        if (t) k.text(t, brake + s * 2, y, PRINT_MM, 3.8, WHITE, align);
      });
      p.rule([flap, -533], [flap, -597]);
      ["0", "1", "2", "3", "FULL"].forEach((t, i) => {
        const y = -533 - 16 * i;
        p.rule([flap, y], [flap - s * 4, y]);
        k.text(t, flap + s * 2, y, PRINT_MM, 3.8, WHITE, align);
      });
    }
    p.title("SPEED", -146, -565, 5.4);
    p.title("BRAKE", -146, -571.5, 5.4);
    p.title("FLAPS", 142, -569, 5.4);
    p.small("GROUND SPOILER ARMED", -87, -525, 2.6);
    k.box(-87, -525, 48, 5, 0.5, WHITE);
    p.small("+  −", -46, -576, 3.2);
    p.small("20°", -46, -581, 3.2);
    p.rule([-46, -622], [41, -622]);
    p.title("COCKPIT DOOR", -148, -627, 3.4);
    p.title("PARKING BRK", -24, -676, 3.6);
    p.small("PULL & TURN", -24, -682);
    k.path(WHITE, 0.6, ...Array.from({ length: 9 }, (_, i): P => [15 + 36 * Math.sin((i * Math.PI) / 16), -703 + 36 * Math.cos((i * Math.PI) / 16)]));
    p.small("OFF", 9, -667, 2.4);
    p.small("ON", 52, -706.5, 2.4);
  },
};
function receivers(p: Pen, x: number[], rule: number) {
  x.forEach((at, i) => {
    p.small(String(i + 1), at, 856.5, 2);
    p.small("ADF", at - 10, 848, 2.2);
    p.small("VOR", at + 10, 848, 2.2);
    p.small("OFF", at, 839.5, 2.2);
  });
  p.rule([rule, 915], [rule, 838]);
}
// Round the model's own engine switches: the words, millimetres on their
// panel.
const ENGINE: readonly [string, number, number, number][] = [
  ["ENG", -3, -379, 3.6], ["MASTER 1", -30, -379, 2.6], ["MASTER 2", 25, -379, 2.6],
  ["1", -35.6, -442, 3.4], ["2", 30.6, -442, 3.4],
  ["ON", -47, -389, 2.4], ["OFF", -47, -403, 2.4], ["ON", 43, -389, 2.4], ["OFF", 43, -403, 2.4],
  ["MODE", -3, -405.5, 2.4], ["NORM", -3, -409, 2.4], ["CRANK", -20, -414, 2.4], ["IGN", 14, -412.5, 2.4], ["START", 15, -415.5, 2.4],
];

export function a320Markings(k: Kit) {
  const p = pen(k);
  for (const name of Object.keys(PRINT) as PanelName[]) {
    k.on(panelFrame(name));
    PRINT[name]!(p, k);
  }
  k.on(panelFrame("engine"));
  for (const [t, x, y, size] of ENGINE) p.small(t, x, y, size);
}
