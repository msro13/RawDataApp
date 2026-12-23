// What stands round the A320's panels besides the cabin (a320Cabin.ts):
// where the side consoles go, the plates that close the gaps between the
// user's model and the A350's lining, the landing gear's panel and lever,
// the flap lever and the thrust quadrant's marks. Metres in the cockpit's
// frame (x right, y up from the pedestal's foot, z aft).
import { BufferGeometry, Color, Float32BufferAttribute, Matrix4 } from "three";

import { GEAR_FACE } from "./a320Displays";
import { cutouts, type Kit, panelFrame } from "./a320Kit";
import { a320Levers } from "./a320Layout";
import { BLACK, GUARD, PANEL, SILVER as STEEL } from "./a320Materials";
import type { Hardware } from "./sideGeometry";

type P = readonly [number, number, number];
const NAVY = 0x35475b, SLATE = 0x46586c, DARK = 0x14181d, RIM = 0x0b0d0f, WELL = 0x222c45, RIB = 0x7487a0;

// The A350's side consoles (sides.ts), as far in and down as the cabin's
// walls are (scripts/aircraft/bake-a320-cabin.py).
export const A320_SIDE: P = [0.595, 1.33, 0.931];
const FLOOR = -0.17;

const mirror = (p: P, s: number): P => [p[0] * s, p[1], p[2]];
function facets() {
  const pos: number[] = [], col: number[] = [];
  const ink = new Color();
  // Corners in order round the face, drawn on both its sides, darker
  // where it meets the floor.
  function face(color: number, ...c: P[]) {
    ink.setHex(color);
    for (let i = 1; i < c.length - 1; i++) for (const p of [c[0], c[i], c[i + 1]]) {
      pos.push(...p);
      const k = p[1] === FLOOR ? 0.5 : 1;
      col.push(ink.r * k, ink.g * k, ink.b * k);
    }
  }
  return {
    face,
    both(color: number, ...c: P[]) {
      for (const s of [1, -1]) face(color, ...c.map((p) => mirror(p, s)));
    },
    geometry() {
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      return g;
    },
  };
}

export function lining() {
  const f = facets();
  // The pedestal's plinth, down to the floor: narrower aft, as it is, and
  // clear of the handset and its cord behind it.
  f.both(NAVY, [0.262, 0.06, -0.02], [0.262, 0.06, 0.52], [0.262, FLOOR, 0.52], [0.262, FLOOR, -0.02]);
  f.both(NAVY, [0.262, 0.3, 0.52], [0.2, 0.3, 0.52], [0.2, FLOOR, 0.52], [0.262, FLOOR, 0.52]);
  f.both(NAVY, [0.2, 0.3, 0.52], [0.2, 0.3, 0.735], [0.2, FLOOR, 0.735], [0.2, FLOOR, 0.52]);
  f.face(NAVY, [-0.2, 0.36, 0.735], [0.2, 0.36, 0.735], [0.2, FLOOR, 0.735], [-0.2, FLOOR, 0.735]);
  // The floor out to the walls, and the walls down to it.
  f.face(DARK, [-1.4, FLOOR - 0.002, -0.6], [1.4, FLOOR - 0.002, -0.6], [1.4, FLOOR - 0.002, 1.7], [-1.4, FLOOR - 0.002, 1.7]);
  f.both(NAVY, [0.9, FLOOR, -0.33], [1.27, FLOOR, 0.45], [1.27, 0.8, 0.45], [0.9, 0.86, -0.33]);
  f.both(NAVY, [1.27, FLOOR, 0.45], [1.31, FLOOR, 1.6], [1.31, 0.72, 1.6], [1.27, 0.8, 0.45]);
  // Behind the panels: the main panel's back and what the hood stands on.
  f.face(DARK, [-0.95, 0.9, -0.22], [0.95, 0.9, -0.22], [0.98, 0.3, -0.14], [-0.98, 0.3, -0.14]);
  f.face(DARK, [-0.9, 0.9, -0.42], [0.9, 0.9, -0.42], [0.98, 0.9, -0.1], [-0.98, 0.9, -0.1]);
  // The main panel's outboard ends, to the walls.
  f.both(SLATE, [1.0, 0.86, -0.13], [1.02, 0.86, -0.13], [1.14, 0.3, 0.1], [1.0, 0.36, 0.02]);
  // The cockpit door behind the crew.
  f.face(SLATE, [-1.35, FLOOR, 1.95], [1.35, FLOOR, 1.95], [1.35, 2.1, 1.95], [-1.35, 2.1, 1.95]);
  return f.geometry();
}

// The openings of the pedestal and the main panel the built levers move in.
const flapSlot = cutouts("aft").fittings[1];
export const FLAP_TRAVEL_MM = 64;
const GEAR_LEVER = { x: 138, y: 578 };
export const GEAR_TRAVEL_MM = 38;

export function a320Shell(k: Kit) {
  // The overhead's own box: nothing of the sky between its plates.
  k.solids(panelFrame("fuelHyd", -34), (h) => h.block(-9, -1445, -4, 392, 1128, 4, 4, DARK, 0));
  quadrant(k);
  mainPanel(k);
  aftPedestal(k);
}

function mainPanel(k: Kit) {
  const main = panelFrame("main");
  k.solids(main, (h) => {
    // The landing gear panel fills the main panel's stepped opening.
    h.block(GEAR_FACE.x, -GEAR_FACE.y, -5, GEAR_FACE.w + 2, GEAR_FACE.h + 6, 5.4, 2, PANEL, 0.6);
    h.block(220, -747, -5, 46, 143, 5.4, 3, PANEL, 0.6);
    // The gear lever's slot, in a raised frame.
    h.block(GEAR_LEVER.x + 2, -GEAR_LEVER.y, 0.2, 26, GEAR_TRAVEL_MM + 44, 1.6, 8, PANEL, 0.8);
    h.block(GEAR_LEVER.x, -GEAR_LEVER.y, 1.6, 11, GEAR_TRAVEL_MM + 30, 0.4, 5, RIM, 0);
  }, "main");
  k.on(main);
  const x = GEAR_LEVER.x + 27, y = GEAR_LEVER.y, white = "#eef4f8", red = "#e0301e";
  k.text("UP", x, y + 37, 0.5, 3.4);
  k.text("DOWN", x, y - 37, 0.5, 3.4);
  k.arrow(x, y + 24, 9, 0, 1, white);
  k.patch(x, y + 14, 5.4, 20, white);
  k.arrow(x, y - 24, 9, 0, -1, red);
  k.patch(x, y - 14, 5.4, 20, red);
  // The speed limits' placard, by the brakes' pressures.
  const [px, py] = [222, 474];
  k.box(px, py, 58, 66, 0.6, white);
  k.text("LIMIT SPD (IAS)", px, py + 27, 0.5, 3.4);
  k.rule(px - 26, py + 22.5, px + 26, py + 22.5, 0.5, white);
  ([
    ["VLE", "280 KT / M.67"], ["VLO", "EXT 250 KT"], ["", "RET 220 KT"], ["VFE 1", "230 KT"], ["1+F", "215 KT"], ["2", "200 KT"], ["3", "185 KT"], ["FULL", "177 KT"],
  ] as const).forEach(([name, limit], i) => {
    k.text(name, px - 25, py + 17.5 - i * 6.2, 0.5, 3.2, white, "left");
    k.text(limit, px + 25, py + 17.5 - i * 6.2, 0.5, 3.2, white, "right");
  });
  // The engines' mode selector, the model's own, has its pointer's line.
  k.solids(panelFrame("engine"), (h) => h.block(-3, 423, 32.6, 1.4, 11, 0.8, 0.4, RIM, 0));
  // Under the pilots' displays: a ribbed footrest at each side, and the
  // table folded away between them.
  k.solids(main, (h) => {
    for (const s of [-1, 1]) {
      for (const at of [340, 724]) {
        h.block(s * at, -500, -40, 132, 88, 26, 6, WELL, 2);
        h.block(s * at, -520, -14, 126, 34, 10, 3, WELL, 1.6);
        for (let i = 0; i < 6; i++) h.block(s * at, -533 + i * 5.4, -4, 120, 3, 1.6, 0.8, RIB, 0.5);
      }
      h.block(s * 534, -505, -40, 168, 98, 34, 6, WELL, 2);
      h.block(s * 534, -478, -6, 152, 2, 0.8, 0.4, RIB, 0);
    }
  });
  // The small air outlet over each big one.
  for (const s of [1, -1]) {
    k.solids(panelFrame(s > 0 ? "ventR" : "ventL"), (h) => {
      const at = s * 846;
      h.disc(at, -626, -8, 38, 7, SLATE, 1, 32);
      h.disc(at, -626, -1, 26, 4, BLACK, 2, 24);
      h.disc(at, -626, 3, 11, 5, DARK, 2);
    });
  }
}

// The gravity gear extension's red crank, over the model's own hub.
function aftPedestal(k: Kit) {
  const aft = panelFrame("aft"), [x, y] = [-3, -770];
  k.solids(aft, (h) => {
    h.block(x, -y + 6, 14, 24, 62, 11, 5, GUARD, 2.4);
    h.disc(x, -y, 0, 10, 15, RIM, 1);
  });
  k.on(aft);
  ["GRAVITY", "GEAR", "EXTN"].forEach((t, i) => k.text(t, x, y + 14 - i * 6, 25.2, i ? 5 : 3.4, "#fff3ee", "center", 21));
  k.text("PULL &", x, y - 18, 25.2, 3, "#fff3ee");
  k.text("TURN", x, y - 22.4, 25.2, 3, "#fff3ee");
}

// The thrust levers' detents and the trim wheels' scale, written round the
// quadrant, whose middle is a little left of the pedestal's.
const MID = -2.5;
const DETENTS: readonly [string, number][] = [["TO", 1], ["FLX", 35 / 45], ["CL", 25 / 45], ["0", 0]];
function quadrant(k: Kit) {
  const { pivot, radius, at } = a320Levers;
  const angle = (thrust: number) => at({ thrust, flaps: 0, speedbrake: 0, gearDown: true }).thrust;
  // At an angle round the shaft, aft of its top: across the deck, forward
  // along the arc, out of it.
  const on = (a: number, r = radius) => {
    const sin = Math.sin(a), cos = Math.cos(a);
    k.on(new Matrix4().set(0.001, 0, 0, MID / 1000, 0, 0.001 * sin, 0.001 * cos, pivot.y + r * cos, 0, -0.001 * cos, 0.001 * sin, pivot.z + r * sin, 0, 0, 0, 1));
  };
  const round = (x: number, from: number, to: number, wide: number, ink: string) => {
    const n = Math.max(1, Math.round(Math.abs(to - from) / 0.07)), step = (to - from) / n;
    for (let i = 0; i < n; i++) {
      on(from + (i + 0.5) * step);
      const half = (radius * 1000 * Math.abs(step)) / 2;
      k.rule(x, -half, x, half, wide, ink, 0.6);
    }
  };
  const white = "#eef4f8", yellow = "#e6d32e", green = "#7bc62d";
  for (const s of [-1, 1]) {
    for (const [name, thrust] of DETENTS) {
      on(angle(thrust));
      k.text(name, s * 60, 0, 0.6, 3.6, white, "center", 12);
      k.arrow(s * 52, 0, 2.6, -s, 0, white, 0.6);
    }
    on(angle(1) + 0.05);
    k.text("GA", s * 60, 0, 0.6, 3.6);
    on(angle(35 / 45) + 0.05);
    k.text("MCT", s * 60, 0, 0.6, 3.6);
    // Autothrust's range, and the reversers' hatching.
    [..."A/THR"].forEach((t, i) => {
      on(angle(25 / 45) + 0.12 + i * 0.055);
      k.text(t, s * 60, 0, 0.6, 4.4);
    });
    round(s * 67, angle(25 / 45), angle(0), 0.6, white);
    const [from, to] = [angle(0) + 0.05, angle(-1)];
    round(s * 55, from, to, 0.7, yellow);
    for (let i = 0; i < 6; i++) {
      on(from + ((to - from) * (i + 0.5)) / 6);
      k.rule(s * 55, -1.6, s * 65, 1.6, 0.7, yellow, 0.6);
    }
    on(to + 0.05);
    k.text("FULL", s * 60, 0, 0.6, 3.6, yellow);
    // The stabiliser's trim: three units up, forward, to three down.
    const trim = (unit: number) => -0.12 - unit * 0.17;
    round(s * 78, trim(3), trim(-3), 0.6, white);
    round(s * 76.6, trim(1), trim(-3), 1.2, green);
    for (let u = -3; u <= 3; u++) {
      on(trim(u));
      k.rule(s * 74, 0, s * 78, 0, 0.6, white, 0.6);
      k.text(String(Math.abs(u)), s * 71.4, 0, 0.6, 3.8);
    }
  }
}

// The moving parts, each in its own frame.
export function gearLever(h: Hardware) {
  h.block(0, 0, 0, 6, 9, 30, 2, STEEL, 1);
  // Its knob is a wheel.
  h.at(-9, 0, 34, "Y", Math.PI / 2, () => {
    h.disc(0, 0, 0, 14, 18, DARK, 4);
    h.disc(0, 0, -0.6, 6, 19.2, STEEL, 1);
  });
}
export const gearLeverAt = panelFrame("main").multiply(new Matrix4().makeTranslation(GEAR_LEVER.x, GEAR_LEVER.y + GEAR_TRAVEL_MM / 2, 0));

export function flapLever(h: Hardware) {
  h.block(0, 0, -20, 7, 12, 58, 2, STEEL, 1);
  h.block(0, 2, 34, 34, 24, 10, 6, BLACK, 3);
  h.block(0, -1, 42, 30, 17, 13, 6, BLACK, 4);
}
export const flapLeverAt = panelFrame("aft").multiply(new Matrix4().makeTranslation(flapSlot.x, flapSlot.y + FLAP_TRAVEL_MM / 2, 0));
