// The knobs, pushbuttons, keys and covers in the A320 model's cutouts, by
// the table in a320Panels.ts. The live ones (kind "display") are left to
// a320Displays.ts, which gets only their dark recess here.
import { cutouts, type Kit, panelFrame, type Cutout, type PanelName } from "./a320Kit";
import { DU_GLASS, FITTINGS, isCap, isUnit, type Fitting } from "./a320Panels";
import type { Hardware } from "./sideGeometry";

export const PANEL = 0x667887, FRAME = 0x55636f, BLACK = 0x14171a;
const CAP = 0x1b1f23, BEZEL = 0x22272c, KEY = 0x2a2f34, RIM = 0x0b0d0f, GRIP = 0x23272b, SILVER = 0xb4bdc3, RED = 0xb52a21, SHADE = 0x3b4750;
const WHITE = "#eef4f8", UNLIT = "#59636b";

// A knob's marks spread over this arc, its pointer on the middle one.
const ARC_DEG = 100;

// A display unit: its tray fills the opening, the bezel stands proud of
// the panel round a square glass (DU_GLASS).
function unit(h: Hardware, x: number, y: number, c: Cutout) {
  h.block(x, y, -6, c.w - 0.6, c.h - 0.6, 5, 2, RIM, 0.4);
  const side = (c.w - DU_GLASS) / 2, end = (c.h - DU_GLASS) / 2;
  for (const s of [-1, 1]) {
    h.block(x + (s * (DU_GLASS + side)) / 2, y, -2, side - 0.4, c.h - 0.6, 5, 1.2, BEZEL, 0.9);
    h.block(x, y + (s * (DU_GLASS + end)) / 2, -2, DU_GLASS + 1, end - 0.4, 5, 1.2, BEZEL, 0.9);
  }
}

function fill(h: Hardware, f: Fitting, c: Cutout) {
  // The hardware's second axis runs down the panel.
  const x = c.x, y = -c.y;
  switch (f.kind) {
    case "pb": {
      h.block(x, y, -5, c.w - 0.4, c.h - 0.4, 6.5, 0.8, RIM, 0.3);
      if (f.guard) {
        // The guard's frame and its red cover, over the button.
        h.block(x, y, 1.5, c.w - 1.5, c.h - 1.5, 5.5, 1, RED, 0.8);
        h.block(x, y - c.h * 0.36, 7, c.w - 3, 2.4, 1.6, 0.6, RED, 0.4);
      } else {
        h.block(x, y, 1.5, Math.min(c.w, c.h) - 2, Math.min(c.w, c.h) - 2, 3, 0.8, CAP, 0.5);
      }
      break;
    }
    case "key":
      h.block(x, y, -4, c.w - 0.2, c.h - 0.2, 4.4, 0.5, RIM, 0);
      h.block(x, y, 0, c.w - 1.2, c.h - 1.2, 2.6, 0.7, KEY, 0.5);
      break;
    case "digit":
      h.disc(x, y, -4, c.w / 2, 4.4, RIM, 0);
      h.disc(x, y, 0, c.w / 2 - 0.6, 2.6, KEY);
      break;
    case "knob": {
      const r = f.big ? 8.5 : c.w > 11 ? 7.6 : 5.2;
      h.disc(x, y, 0, r + 1.6, 1, SHADE);
      if (f.big) {
        // The RMP's dual selector.
        h.spindle(x, y, 1, [[0, r], [7, r], [8, r - 1]], GRIP);
        h.spindle(x, y, 9, [[0, r * 0.62], [8, r * 0.6], [9, r * 0.5]], GRIP);
      } else {
        h.spindle(x, y, 1, [[0, r], [2, r], [3, r * 0.86], [11, r * 0.8], [12.4, r * 0.66]], GRIP);
        h.block(x, y, 9, r * 0.62, r * 1.72, 4.6, r * 0.3, GRIP, 0.8);
        h.block(x, y - r * 0.45, 13.4, 0.9, r * 0.66, 0.35, 0.2, 0xe9eef1, 0);
      }
      break;
    }
    case "toggle": {
      const r = c.w > 8 ? 5 : 2.9;
      h.disc(x, y, 0, r, 1.6, SILVER);
      h.disc(x, y, 1.6, r * 0.72, 1, SHADE);
      // The lever leans up its panel: the first of its marks.
      h.at(x, y, 2, "X", 0.42, () => {
        h.spindle(0, 0, 0, [[0, r * 0.3], [r * 1.4, r * 0.3], [r * 2, r * 0.5], [r * 2.7, r * 0.52], [r * 2.9, r * 0.36]], SILVER);
      });
      break;
    }
    case "fire":
      h.block(x, y, -6, c.w - 0.4, c.h - 0.4, 6, 1.5, RIM, 0.3);
      h.block(x, y, 0, c.w - 9, c.h - 9, 8, 3, RED, 1.4);
      h.block(x, y - c.h * 0.42, 0, c.w * 0.4, 3, 10, 1, RED, 0.6);
      break;
    case "cover":
      h.block(x, y, -5, c.w - 0.6, c.h - 0.6, 5.4, 2, PANEL, 0.6);
      break;
    case "grille":
      // The outboard air outlet, its vanes across a round mouth.
      h.block(x, y, -6, c.w - 1, c.h - 1, 4, 30, FRAME, 0.8);
      h.disc(x, y, -2, 47, 4, SHADE);
      h.disc(x, y, 2, 41, 1.5, RIM);
      for (let i = -4; i <= 4; i++) h.block(x, y + i * 8.4, 3.5, 2 * Math.sqrt(40 * 40 - (i * 8.4) ** 2), 2.2, 4, 0.8, SHADE, 0.4);
      h.block(x, y, 6, 3, 78, 3, 1, SHADE, 0.4);
      h.disc(x, y, 7, 7, 5, GRIP);
      break;
    case "printer":
      h.block(x, y, -5, c.w - 0.6, c.h - 0.6, 5, 2, FRAME, 0.6);
      h.block(x, y + 4, 0, c.w * 0.76, 6, 0.4, 1, RIM, 0);
      h.at(x, y + 4, 0, "X", 1.1, () => h.block(0, 0, 0, c.w * 0.68, 0.4, 15, 0.1, 0xe9edf0, 0));
      break;
    case "slot":
      h.block(x, y, -14, c.w + 3, c.h + 3, 1, 1, RIM, 0);
      break;
    case "stud":
      h.disc(x, y, -2, c.w / 2 - 0.2, 3, SILVER);
      h.block(x, y, 1, c.w * 0.7, 0.9, 0.12, 0.2, SHADE, 0);
      break;
    case "display":
      if (f.id === "gear") break; // a320Shell.ts, with its lever
      if (f.id.startsWith("terr")) {
        h.block(x, y, -5, c.w - 0.6, c.h - 0.6, 5.4, 2, PANEL, 0.6);
      } else if (isCap(f.id)) {
        h.block(x, y, -5, c.w - 0.4, c.h - 0.4, 6.5, 0.8, RIM, 0.3);
        h.block(x, y, 1.5, c.w - 1.4, c.h - 1.4, 3, 0.8, CAP, 0.5);
      } else if (isUnit(f.id)) {
        unit(h, x, y, c);
      } else if (c.round) {
        h.disc(x, y, -6, c.w / 2 - 0.2, 4, RIM, 0);
      } else {
        h.block(x, y, -6, c.w + 1, c.h + 1, 4, 1, RIM, 0);
      }
      break;
  }
}

const titleSize = (c: Cutout) => (c.w > 11.5 ? 2.7 : 2.1);

function letter(k: Kit, f: Fitting, c: Cutout) {
  const over = c.y + c.h / 2;
  const lines = (title: string, y: number, size: number, max: number) =>
    title.split("\n").reverse().forEach((t, i) => k.text(t, c.x, y + i * size * 1.25, 0.35, size, WHITE, "center", max));
  switch (f.kind) {
    case "pb": {
      lines(f.title, over + 2.8, titleSize(c), 30);
      const z = f.guard ? 7.15 : 4.65;
      // Lights out in flight: the legends only just show.
      if (f.upper) k.text(f.upper, c.x, c.y + 3.6, z, 3.6, f.guard ? "#d98d86" : UNLIT, "center", 14.5);
      if (f.lower) k.text(f.lower, c.x, c.y - 3.6, z, 3.6, f.guard ? "#d98d86" : UNLIT, "center", 14.5);
      break;
    }
    case "key": {
      const words = f.text.split(" ");
      const size = words.length > 1 ? Math.min(3.2, c.h * 0.32) : Math.min(5, c.h * 0.46);
      words.forEach((t, i) => k.text(t, c.x, c.y + ((words.length - 1) / 2 - i) * size * 1.12, 2.7, size, WHITE, "center", c.w - 2.4));
      break;
    }
    case "digit":
      k.text(f.text, c.x, c.y, 2.7, f.text.length > 1 ? 2.6 : 4.6, WHITE, "center", c.w - 1.8);
      break;
    case "knob": {
      const marks = f.marks ?? [];
      const small = c.w <= 11;
      const r = small ? 9 : 13;
      marks.forEach((t, i) => {
        const a = ((i / Math.max(1, marks.length - 1) - 0.5) * ARC_DEG * Math.PI) / 180;
        const s = Math.sin(a);
        k.text(t, c.x + s * r, c.y + Math.cos(a) * r, 0.35, small ? 1.8 : 2.1, WHITE, s > 0.3 ? "left" : s < -0.3 ? "right" : "center", 12);
      });
      if (f.title) lines(f.title, marks.length ? c.y + r + 4.6 : small ? c.y - 7.6 : over + 4.6, small ? 1.9 : 2.7, 28);
      break;
    }
    case "toggle": {
      const [up, down] = f.marks ?? [];
      const r = c.w > 8 ? 5 : 2.9;
      if (up) k.text(up, c.x + r + 1.6, c.y + r * 0.9, 0.35, 2, WHITE, "left", 9);
      if (down) k.text(down, c.x + r + 1.6, c.y - r * 0.9, 0.35, 2, WHITE, "left", 9);
      if (f.title) lines(f.title, over + (c.w > 8 ? 7.4 : 4.6), c.w > 8 ? 2.6 : 1.7, 27);
      break;
    }
    case "fire":
      k.text(f.title, c.x, c.y, 8.2, 6.4, "#ffe9e6", "center", c.w - 14);
      break;
  }
}

// The overhead's groups and the few instruments' names, on the bare panel.
const HEADINGS: Partial<Record<PanelName, readonly [string, number, number][]>> = {
  fuelHyd: [["HYD", -140, 1190], ["FUEL", -140, 1112]],
  fire: [["FIRE", -9, 1217]],
  elec: [["ELEC", 118, 1066]],
  air: [["AIR COND", -90, 956]],
  lights: [["ANTI ICE", -93, 844], ["CABIN PRESS", 80, 857], ["INT LT", 78, 812], ["EXT LT", -98, 806], ["SIGNS", 78, 766], ["APU", -10, 803]],
  leftOps: [["EMER ELEC PWR", -144, 1026], ["GPWS", -144, 976], ["RCDR", -190, 919], ["OXYGEN", -190, 878], ["CALLS", -185, 850]],
  adirs: [["ADIRS", -170, 1268]],
  fltL: [["FLT CTL", -190, 1098]],
  fltR: [["FLT CTL", 127, 1061]],
  rightOps: [["CARGO HEAT", 127, 1006], ["CARGO SMOKE", 128, 946], ["VENTILATION", 142, 898], ["ENG", 140, 835]],
  switching: [["SWITCHING", -3, 48]],
  atc: [["ATC / TCAS", 215, -424]],
  radar: [["RADAR", -140, -396]],
  aft: [["SPEED BRAKE", -150, -538], ["FLAPS", 140, -538]],
};
// Round the model's own engine switches, by the openings they stand in.
const ENGINE_MARKS: readonly [string, number, number, number][] = [
  // the words, the opening, millimetres right of it and over it
  ["ENG MASTER", 3, 0, 26], ["ON", 0, 12, 4], ["OFF", 0, 12, -7], ["ON", 1, -12, 4], ["OFF", 1, -12, -7],
  ["CRANK", 3, -18, 6], ["NORM", 3, 0, 16], ["IGN", 3, 18, 8], ["START", 3, 18, 5],
];
const LEVER_MARKS: readonly [string, number, number, "left" | "right"][] = [
  ["RET", -98, -533, "right"], ["1/2", -98, -569, "right"], ["FULL", -98, -605, "right"],
  ...["0", "1", "2", "3", "FULL"].map((t, i): [string, number, number, "left"] => [t, 90, -533 - i * 18, "left"]),
];

export function a320Fittings(k: Kit) {
  for (const name of Object.keys(FITTINGS) as PanelName[]) {
    const at = panelFrame(name);
    const { fittings, screws } = cutouts(name);
    const table = FITTINGS[name];
    k.on(at);
    k.solids(at, (h) => {
      fittings.forEach((c, i) => fill(h, table[i], c));
      for (const c of screws) {
        h.disc(c.x, -c.y, -3, c.w / 2 - 0.1, 3.1, SILVER, 0);
        h.block(c.x, -c.y, 0.1, c.w * 0.6, 0.6, 0.1, 0.1, SHADE, 0);
      }
    });
    fittings.forEach((c, i) => letter(k, table[i], c));
    for (const [t, x, y] of HEADINGS[name] ?? []) k.text(t, x, y, 0.35, 4.4);
    if (name === "engine") for (const [t, i, dx, dy] of ENGINE_MARKS) k.text(t, fittings[i].x + dx, fittings[i].y + dy, 0.35, dy > 20 ? 3.4 : 2.4);
    if (name === "aft") for (const [t, x, y, side] of LEVER_MARKS) k.text(t, x, y, 0.35, 3.4, WHITE, side);
  }
}
