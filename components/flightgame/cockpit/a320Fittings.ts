// The knobs, pushbuttons, keys and covers in the A320 model's cutouts, by
// the table in a320Panels.ts, each with its own name and legends. The live
// ones (kind "display") are left to a320Displays.ts, which gets only their
// dark recess here; what is printed on the panels between them is in
// a320Markings.ts.
import { cutouts, type Kit, panelFrame, type Cutout, type PanelName, PRINT_MM } from "./a320Kit";
import { DU_GLASS, EXTRAS, FITTINGS, isCap, isUnit, type Fitting, type Knob } from "./a320Panels";
import { FRAME, GREY, GUARD, IVORY, PANEL, SILVER } from "./a320Materials";
import type { Hardware, Point } from "./sideGeometry";

const CAP = 0x1b1f23, BEZEL = 0x22272c, KEY = 0x24292e, RIM = 0x0b0d0f, GRIP = 0x23272b, SHADE = 0x3b4750;
const FIRE = 0x86190f, BUTTON = 0x16191c;
const WHITE = "#eef4f8";
// A pushbutton's legends with their lights out, still to be read.
export const LEGEND = { amber: "#b08a2e", white: "#aeb5b8", blue: "#5580c4", green: "#62a552", red: "#b8482f" };
const OF_WORD: Record<string, keyof typeof LEGEND> = {
  FAULT: "amber", DISCH: "amber", "ON BAT": "amber", CALL: "amber", HOT: "amber", "G/S": "amber",
  SMOKE: "red", FIRE: "red", AUTO: "red", LAND: "red", GPWS: "red", CAPT: "green", "F/O": "green", OPEN: "green", AVAIL: "green",
};
// What the frame round a legend's lower half means: a state chosen.
const BOXED = /^(OFF|ON|MAN|ALTN|OVRD|DISCH|G\/S)$/;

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

const radii: Partial<Record<Knob["look"], number>> = {
  radio: 9, volume: 4.8, speed: 9, heading: 9, altitude: 10, vs: 8, trim: 11, temperature: 8.5,
};
const knobRadius = (k: Knob, c: Cutout) => radii[k.look] ?? (c.w > 11 ? 7.6 : 5.4);
const markAngle = (k: Knob, i: number) => {
  const [from, to] = k.sweep ?? [0, 0], n = k.marks?.length ?? 0;
  return ((n > 1 ? from + ((to - from) * i) / (n - 1) : (from + to) / 2) * Math.PI) / 180;
};
// Where a knob points, radians round from its top.
const pointer = (k: Knob) => (k.set === undefined ? ((k.sweep ? (k.sweep[0] + k.sweep[1]) / 2 : 0) * Math.PI) / 180 : markAngle(k, k.set));

// A round knob with finger flutes round it.
function fluted(h: Hardware, r: number, deep: number, high: number, ink: number) {
  const ring = (k: number): Point[] =>
    Array.from({ length: 24 }, (_, i) => {
      const a = (i * Math.PI) / 12, q = k * (i % 2 ? r : r * deep);
      return [q * Math.cos(a), q * Math.sin(a)];
    });
  h.loft(0, 0, [[0, ring(1)], [high - 1.2, ring(0.95)], [high, ring(0.84)]], ink);
}

export function knob(h: Hardware, k: Knob, c: Cutout) {
  const r = knobRadius(k, c);
  h.at(c.x, -c.y, 0, "Z", pointer(k), () => {
    switch (k.look) {
      case "temperature":
      case "trim":
      case "selector":
        h.disc(0, 0, -0.5, r + 0.7, 0.9, SHADE, 0.3, 16);
        h.disc(0, 0, 0, r, 2.6, IVORY, 0.8);
        h.block(0, r * 0.18, 2.4, r * 0.88, r * 2.3, r * 1.15, r * 0.4, IVORY, 1.1);
        h.block(0, -r * 0.42, 2.4 + r * 1.15, 1, r * 0.95, 0.12, 0.1, RIM, 0);
        break;
      case "dial":
        h.disc(0, 0, 0, r + 0.8, 1, SHADE, 0);
        h.at(0, 0, 1, "Z", 0, () => fluted(h, r, 0.93, r * 1.15, IVORY));
        h.block(0, -r * 0.4, 1 + r * 1.15, 0.9, r * 0.75, 0.12, 0.1, RIM, 0);
        break;
      case "volume":
        h.disc(0, 0, 0, r + 1.4, 1, RIM, 0, 12);
        h.spindle(0, 0, 1, [[0, r], [7.4, r * 0.9], [8.4, r * 0.74]], GRIP, 12);
        h.block(0, -r * 0.44, 9.4, 0.8, r * 0.6, 0.12, 0.1, 0xe9eef1, 0);
        break;
      case "speed":
      case "heading":
      case "altitude":
      case "vs": {
        // The altitude increment ring stays at the panel behind the grip.
        const alt = k.look === "altitude";
        h.disc(0, 0, 0, r + 1.8, 1.6, SHADE, 0.4);
        if (alt) {
          h.at(0, 0, 1.6, "Z", 0, () => fluted(h, 12, 0.92, 4, GREY));
          h.at(0, 0, 5.6, "Z", -0.72, () => h.block(0, -9.7, 0, 1.4, 2.4, 0.3, 0.2, RIM, 0));
        }
        const base = alt ? 7 : 3;
        h.disc(0, 0, 1.6, 6, base - 1.6, RIM, 0);
        if (k.look === "vs") {
          h.spindle(0, 0, base, [[0, 8], [2, 8], [4, 6], [10, 6], [12, 8], [14, 8], [15, 7]], IVORY);
          h.disc(0, 0, base + 15, 4, 0.4, GREY, 0.2);
        } else if (k.look === "speed") {
          h.spindle(0, 0, base, [[0, r], [3, r], [9, 8], [12, 8], [13, 7]], GREY, 16);
          h.disc(0, 0, base + 13, 5.6, 0.5, IVORY, 0.3);
        } else {
          h.at(0, 0, base, "Z", 0, () => fluted(h, r, alt ? 0.93 : 0.82, 13, IVORY));
        }
        break;
      }
      case "radio":
        h.disc(0, 0, 0, r + 1.4, 1, SHADE, 0);
        h.spindle(0, 0, 1, [[0, r], [7, r], [8, r - 0.8]], GREY);
        h.disc(0, 0, 9, 6.4, 0.8, SHADE, 0.2);
        h.at(0, 0, 9.8, "Z", 0, () => fluted(h, r * 0.68, 0.88, 8, IVORY));
        break;
    }
  });
}

// The hinged cover over a guarded button, its pins at the top.
function cover(h: Hardware, x: number, y: number, c: Cutout, ink: number) {
  const w = c.w * 0.82, long = Math.min(c.h, 27) - 3;
  for (const s of [-1, 1]) h.disc(x + s * w * 0.47, y - long * 0.5, 1.5, 1.7, 5.5, SILVER, 0.4, 10);
  h.block(x, y - long * 0.5, 1.5, w * 0.62, 3.6, 6, 1, ink, 0.6);
  h.block(x, y - 0.5, 1.5, w, long - 3, 7, 1.6, ink, 1.2);
  h.block(x, y + long * 0.5 - 0.6, 1.5, w * 0.5, 3.6, 6, 1.2, ink, 0.8);
}

// Bevel outside the aperture, leaving the live glass at its original depth.
function bezel(h: Hardware, { x, y, w, h: height }: Cutout, lip: number) {
  for (const sign of [-1, 1]) {
    h.block(x, -y + sign * (height + lip) / 2, 0, w + 2 * lip, lip, 1.6, 0.5, BEZEL, 0.45);
    h.block(x + sign * (w + lip) / 2, -y, 0, lip, height, 1.6, 0.5, BEZEL, 0.45);
  }
}

export function toggleArm(h: Hardware, r: number) {
  h.spindle(0, 0, 0, [[0, r * 0.3], [r * 1.4, r * 0.3], [r * 2, r * 0.5], [r * 2.7, r * 0.52], [r * 2.9, r * 0.36]], SILVER, 12);
}

function fill(h: Hardware, f: Fitting, c: Cutout, moving = false, parked = false) {
  // The hardware's second axis runs down the panel.
  const x = c.x, y = -c.y;
  switch (f.kind) {
    case "pb": {
      h.block(x, y, -5, c.w - 0.4, c.h - 0.4, 6.5, 0.8, RIM, 0.3);
      const size = Math.min(c.w, c.h) - 2;
      if (f.guard === "red" || f.guard === "black") {
        cover(h, x, y, c, f.guard === "red" ? GUARD : CAP);
        break;
      }
      h.block(x, y, 1.5, c.w - 2, Math.min(size, c.h - 2), 3, 0.8, CAP, 0.5);
      if (f.guard) {
        // A wire or a clear plastic lid's rim, split down the middle.
        const ink = f.guard === "wire" ? GUARD : KEY;
        for (const s of [-1, 0, 1]) h.block(x + (s * (c.w - 1.6)) / 2, y, 4.5, 1, size + 1, 2, 0.3, ink, 0);
        for (const s of f.guard === "wire" ? [-1, 0, 1] : [-1, 1]) h.block(x, y + (s * (size + 0.6)) / 2, 4.5, c.w - 1.6, 1, 2, 0.3, ink, 0);
      }
      break;
    }
    case "key":
      h.block(x, y, -4, c.w - 0.2, c.h - 0.2, 4.4, 0.5, RIM, 0);
      h.block(x, y, 0, c.w - 1.2, c.h - 1.2, 2.6, 0.7, f.mark === "red" ? FIRE : KEY, 0.5);
      break;
    case "digit":
      h.disc(x, y, -1, c.w / 2, 1.4, RIM, 0, 12);
      h.disc(x, y, 0, c.w / 2 - 0.6, 2.6, KEY, 0.5, 12);
      break;
    case "push": {
      const r = c.w / 2;
      h.disc(x, y, -1, r + 0.4, 2.4, BEZEL, 0.6);
      h.disc(x, y, 1.4, r * 0.62, 0.5, RIM, 0, 12);
      h.disc(x, y, 1.5, r * 0.5, 1.8, BUTTON, 0.5, 12);
      break;
    }
    case "knob":
      if (!moving) knob(h, f, c);
      break;
    case "toggle": {
      const r = c.w > 8 ? 5 : 2.9;
      if (parked) h.disc(x, y, -1, c.w / 2 + 0.4, 1.2, RIM, 0, 20);
      h.disc(x, y, 0, r, 1.6, SILVER, 0.4, 6);
      h.disc(x, y, 1.6, r * 0.72, 1, SHADE, 0.3, 12);
      // The lever leans up its panel: the first of its marks.
      const down = parked && ["BEACON", "WING", "RWY TURN OFF", "LAND L", "LAND R", "NOSE", "ICE IND", "DOME"].includes(f.title);
      if (!moving) h.at(x, y, 2, "X", down ? -0.42 : parked && f.title === "ANN LT" ? 0 : 0.42, () => toggleArm(h, r));
      break;
    }
    case "fire": {
      // The red frame hinged at its top, the wide button under it.
      const w = c.w - 5, d = c.h - 9;
      h.block(x, y, -6, c.w - 0.4, c.h - 0.4, 6, 1.5, RIM, 0.3);
      h.block(x, y, 0, w - 8, d - 7, 5, 1.2, FIRE, 0.8);
      for (const s of [-1, 1]) {
        h.block(x + (s * (w - 4)) / 2, y, 0, 4, d, 8.5, 1, GUARD, 1);
        h.block(x, y + (s * (d - 3.4)) / 2, 0, w - 1, 3.4, 8.5, 1, GUARD, 1);
      }
      h.block(x, y - d / 2 - 1.6, 0, w * 0.44, 4.6, 7, 1.6, KEY, 1);
      h.block(x, y + d / 2 + 1.6, 0, w * 0.24, 6, 7, 2.6, GUARD, 1);
      h.disc(x, y + d / 2 + 1.8, 7, 1.5, 0.5, RIM, 0, 10);
      break;
    }
    case "cover":
      h.block(x, y, -5, c.w - 0.6, c.h - 0.6, 5.4, 2, PANEL, 0.6);
      break;
    case "grille":
      // The outboard air outlet, its vanes across a round mouth.
      h.block(x, y, -6, c.w - 1, c.h - 1, 4, 30, FRAME, 0.8);
      h.disc(x, y, -2, 47, 4, SHADE, 1, 40);
      h.disc(x, y, 2, 41, 1.5, RIM, 0, 40);
      for (let i = -4; i <= 4; i++) h.block(x, y + i * 8.4, 3.5, 2 * Math.sqrt(40 * 40 - (i * 8.4) ** 2), 2.2, 4, 0.8, SHADE, 0.4);
      h.block(x, y, 6, 3, 78, 3, 1, SHADE, 0.4);
      h.disc(x, y, 7, 7, 5, GRIP);
      break;
    case "printer":
      h.block(x, y, -5, c.w - 0.6, c.h - 0.6, 7, 2, RIM, 0.8);
      h.block(x, y - 9, 2, c.w - 12, 10, 1.4, 1, KEY, 0.5);
      h.at(x, y + 5, 2, "X", 0.9, () => h.block(0, 0, 0, c.w * 0.8, 0.4, 11, 0.1, 0xe9edf0, 0));
      break;
    case "handle":
      // Pulled and turned: a black bar with a tongue at its side.
      h.disc(x, y, 0, 12, 3, SHADE, 1);
      h.disc(x, y, 3, 6, 9, RIM, 0.5, 12);
      h.block(x, y, 12, 17, 58, 12, 3, CAP, 2.4);
      h.block(x + 15, y + 5, 14, 18, 8, 7, 3.5, CAP, 1.6);
      break;
    case "slot":
      h.block(x, y, -14, c.w + 3, c.h + 3, 1, 1, RIM, 0);
      break;
    case "stud":
      h.disc(x, y, 0, c.w / 2 - 0.2, 1, SILVER, 0.3, 12);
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
        if (/^(fcu|mcdu|isis|clock|rmp|bat|trim|atc)/.test(f.id)) bezel(h, c, c.h > 40 ? 2.6 : 1.5);
        h.block(x, y, -6, c.w + 1, c.h + 1, 4, 1, RIM, 0);
      }
      break;
  }
}

const titleSize = (c: Cutout) => (c.w > 11.5 ? 3 : 2.3);

// A knob's scale round it, and its names.
function scale(k: Kit, f: Knob, c: Cutout) {
  const marks = f.marks ?? [], r = knobRadius(f, c);
  const size = f.look === "trim" ? 3.6 : f.look === "temperature" ? 3 : r < 7 ? 1.8 : 2.2;
  if (marks.length < 2) return;
  const at = (a: number, d: number): [number, number] => [c.x + Math.sin(a) * d, c.y + Math.cos(a) * d];
  const first = markAngle(f, 0), last = markAngle(f, marks.length - 1);
  const steps = Math.ceil(Math.abs(last - first) / 0.3);
  if (f.look !== "volume" || marks.length > 2) {
    k.path(WHITE, 0.35, ...Array.from({ length: steps + 1 }, (_, i) => at(first + ((last - first) * i) / steps, r + 2.2)));
  }
  if (f.look === "temperature" || (f.look === "dial" && marks.length === 2)) {
    for (let i = 1; i < 16; i++) {
      if (f.look === "temperature" && i % 4 === 0) continue;
      const a = first + (last - first) * i / 16;
      k.rule(...at(a, r + 2.2), ...at(a, r + (i % 4 ? 3.2 : 4)), 0.42, WHITE);
    }
  }
  marks.forEach((t, i) => {
    const a = markAngle(f, i), s = Math.sin(a);
    k.rule(...at(a, r + 1.8), ...at(a, r + 3.8), 0.5, WHITE);
    const d = r + (f.look === "trim" ? 6.5 : 5.2);
    k.text(t, c.x + s * d, c.y + Math.cos(a) * d, PRINT_MM, size, WHITE, s > 0.3 ? "left" : s < -0.3 ? "right" : "center", 12);
  });
}

function letter(k: Kit, f: Fitting, c: Cutout, parked = false) {
  const over = c.y + c.h / 2;
  const lines = (title: string, y: number, size: number, max: number) =>
    title.split("\n").reverse().forEach((t, i) => k.text(t, c.x, y + i * size * 1.25, PRINT_MM, size, WHITE, "center", max));
  switch (f.kind) {
    case "pb": {
      lines(f.title, over + 2.8, titleSize(c), 30);
      if (f.auto) k.column("AUTO", c.x + c.w / 2 + 3, c.y, PRINT_MM, 2.4);
      if (f.guard === "red" || f.guard === "black") break;
      if (c.h >= 14) k.rule(c.x - c.w / 2 + 2, c.y, c.x + c.w / 2 - 2, c.y, 0.55, "#0b0d0f", 4.6);
      const z = 4.65, small = c.w < 18.5 || c.h < 16;
      const size = small ? 2.9 : 3.5;
      const half = (t: string, y: number) => {
        const ink = parked ? "#424950" : LEGEND[OF_WORD[t] ?? (t === "ON" && f.blue ? "blue" : "white")];
        k.text(t, c.x, y, z, size, ink, "center", c.w - 5);
        if (BOXED.test(t)) k.box(c.x, y, Math.min(c.w - 3.6, t.length * size * 0.72 + 2.6), size * 1.4, 0.3, ink, z);
      };
      if (c.h < 14) return half(f.upper!, c.y);
      // A half with nothing to say has two dots.
      if (f.upper) half(f.upper, c.y + 3.9);
      else for (const s of [-1, 1]) k.patch(c.x + s * 2.6, c.y + 3.9, 1.5, 1.5, LEGEND.white, z);
      if (f.lower) half(f.lower, c.y - 3.7);
      else for (const s of [-1, 1]) k.patch(c.x + s * 2.6, c.y - 3.9, 1.5, 1.5, LEGEND.white, z);
      break;
    }
    case "key": {
      const words = f.text.split(" ");
      const bars = f.mark === "bars" || f.mark === "lit";
      const size = bars ? Math.min(3.4, c.h * 0.33) : words.length > 1 ? Math.min(3.2, c.h * 0.32) : Math.min(5, c.h * 0.46);
      const mid = c.y - (bars ? c.h * 0.17 : 0);
      words.forEach((t, i) => k.text(t, c.x, mid + ((words.length - 1) / 2 - i) * size * 1.12, 2.7, size, WHITE, "center", c.w - 2.4));
      if (bars) for (let i = 0; i < 3; i++) k.patch(c.x, c.y + c.h * 0.12 + i * 1, c.w - 6, 0.55, f.mark === "lit" ? "#5fd35a" : "#c9d0d4", 2.7);
      if (f.mark?.startsWith("lamp")) k.patch(c.x - c.w / 2 - 1.6, c.y, 1.7, 1.7, f.mark === "lampLit" ? "#7df06a" : "#1f3a24");
      break;
    }
    case "digit":
      k.text(f.text, c.x, c.y, 2.7, f.text.length > 1 ? 2.6 : 4.6, WHITE, "center", c.w - 1.8);
      break;
    case "push":
      lines(f.title, over + 2.4, c.w >= 10 ? 2.6 : 2.1, 26);
      break;
    case "knob": {
      scale(k, f, c);
      if (f.look === "trim") {
        lines(f.title, c.y + 28, 4.8, 34);
        for (const s of [-1, 1]) k.text("NOSE", c.x + s * 12, c.y + 20, PRINT_MM, 3.5);
        break;
      }
      const r = knobRadius(f, c), marks = f.marks ?? [];
      // Over its marks, where one stands at the top.
      const topped = marks.some((t, i) => t && Math.cos(markAngle(f, i)) > 0.8);
      if (f.title) lines(f.title, c.y + r + (topped ? 9 : marks.length ? 5.4 : 3.2), r < 7 ? 2.1 : 2.7, 28);
      break;
    }
    case "toggle": {
      const marks = f.marks ?? [];
      const r = c.w > 8 ? 5 : 2.9;
      marks.forEach((t, i) => {
        const y = c.y + (marks.length === 3 ? (1 - i) * 7 : (1 - 2 * i) * r * 0.9);
        k.text(t, c.x + r + 1.6, y, PRINT_MM, marks.length === 3 ? 3 : 2, WHITE, "left", marks.length === 3 ? 14 : 9);
      });
      if (f.title) lines(f.title, over + (c.w > 8 ? 7.4 : 4.6), c.w > 8 ? 2.6 : 1.7, 27);
      break;
    }
    case "fire": {
      const ink = "#2a0a06", [name, number] = f.title.split(" ");
      k.text(name, c.x - 12, c.y + 1.5, 5.1, number ? 4 : 7, ink);
      if (number) k.text(number, c.x, c.y + 2, 5.1, 9, ink);
      k.text("FIRE", c.x + 12.5, c.y + 1.5, 5.1, 4, ink);
      k.text("PUSH", c.x, c.y - 6.4, 5.1, 3.2, ink);
      break;
    }
    case "handle":
      k.column(f.title, c.x, c.y, 24.2, 4.6, 5.6);
      break;
  }
}

// What stands out of the panel, millimetres across and down, and how much
// further than a button's its shadow reaches.
function standing(f: Fitting, c: Cutout): [[number, number] | null, number] {
  switch (f.kind) {
    case "knob": {
      const r = knobRadius(f, c) + 1;
      return [[r * 2, r * 2], f.look === "volume" ? 1.25 : 1.4];
    }
    case "toggle": {
      const r = c.w > 8 ? 5.6 : 3.4;
      return [[r * 2, r * 2], 1.3];
    }
    case "pb":
    case "key":
    case "digit":
    case "fire":
    case "push":
    case "printer":
      return [[c.w, c.h], 1];
    case "handle":
      return [[20, 62], 1.35];
    case "display":
      return f.id !== "gear" && (isUnit(f.id) || isCap(f.id) || c.round) ? [[c.w + 2, c.h + 2], 0.94] : [null, 1];
    default:
      return [null, 1];
  }
}

// A stationary exercise can mount a selector or switch arm separately.
// The live deck still merges every fitting into the same mesh.
export type MovingParts = (panel: PanelName, index: number, f: Fitting, c: Cutout) => boolean;

export function a320Fittings(k: Kit, moving?: MovingParts) {
  for (const name of Object.keys(FITTINGS) as PanelName[]) {
    const at = panelFrame(name);
    const { fittings, screws } = cutouts(name);
    const all: [Fitting, Cutout][] = [
      ...fittings.map((c, i): [Fitting, Cutout] => [FITTINGS[name][i], c]),
      ...(EXTRAS[name] ?? []).map(([f, x, y, w, h]): [Fitting, Cutout] => [f, { x, y, w, h, round: w === h && f.kind !== "pb" }]),
    ];
    k.on(at);
    // Clear the baked face with the entire screw head, including its slot.
    const head = 0.7;
    k.solids(at, (h) => {
      all.forEach(([f, c], i) => fill(h, f, c, moving?.(name, i, f, c), !!moving));
      for (const c of screws) h.disc(c.x, -c.y, -0.5, c.w / 2 + 0.5, head + 0.5, SILVER, 0.25, 10);
    }, name);
    // Their slots, each as it was left.
    screws.forEach((c, i) => {
      const a = i * 2.4, dx = Math.cos(a) * c.w * 0.32, dy = Math.sin(a) * c.w * 0.32;
      k.rule(c.x - dx, c.y - dy, c.x + dx, c.y + dy, 0.6, "#20272d", head + 0.1);
    });
    for (const [f, c] of all) {
      letter(k, f, c, !!moving);
      const [size, high] = standing(f, c);
      if (size) k.shadow(c.x, c.y, size[0], size[1], f.kind === "knob" || f.kind === "toggle" || f.kind === "digit" || f.kind === "push", high);
    }
  }
}
