// What is alive on the A320 deck, besides the pilots' PFDs and NDs (the
// game's own, A320Glass.tsx): the E/WD and the SD, the FCU's windows and
// lights, the standby instrument, the clock, the DDRMI, the gear panel,
// the MCDUs and the radios. Each is painted in millimetres of its opening
// on a shared sheet, and only when what it shows changes; the sheets are
// drawn as one mesh each.
import { BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Mesh, MeshBasicMaterial, type Scene, SRGBColorSpace, Vector3 } from "three";

import { COLORS, FCU } from "../theme";
import { cutouts, panelFrame, type PanelName } from "./a320Kit";
import { DU_GLASS, EXTRAS, FITTINGS, isCap, isUnit } from "./a320Panels";
import type { Readings } from "./instruments";

type Pen = CanvasRenderingContext2D;
type Paint = (c: Pen, w: number, h: number, d: Readings) => void;
// `plate`: painted straight on the panel, which shows between its lights.
type Face = { paint: Paint; key: (d: Readings) => string; res?: number; plate?: boolean };
type Place = { panel: PanelName; x: number; y: number; w: number; h: number; z: number };

const { green, cyan, white, amber, red, grey, yellow } = COLORS;
const OFF = "#3d444b"; // an unlit legend
const MONO = '"B612 Mono", Menlo, monospace';
const SANS = '"Helvetica Neue", Arial, sans-serif';
const rad = Math.PI / 180;

function put(c: Pen, text: string, x: number, y: number, size: number, ink: string = white, align: CanvasTextAlign = "center", face = MONO) {
  c.fillStyle = ink;
  c.font = `600 ${size}px ${face}`;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(text, x, y);
}
function line(c: Pen, ink: string, width: number, ...points: [number, number][]) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
function arc(c: Pen, x: number, y: number, r: number, from: number, to: number, ink: string, width = 0.8) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.beginPath();
  c.arc(x, y, r, from * rad, to * rad);
  c.stroke();
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const pad = (n: number, w = 2) => String(Math.floor(n)).padStart(w, "0");
const gearText = (p: number) => (p >= 0.99 ? "DN" : p <= 0.01 ? "UP" : "TRANSIT");

// --- E/WD and SD -------------------------------------------------------------

// The simulation gives N1 alone; the other engine figures follow it, near
// a CFM56's on the approach.
export function engineFigures(n1: number) {
  return {
    egt: Math.round(395 + Math.max(0, n1 - 19) * 4.6),
    n2: 59.5 + Math.max(0, n1 - 19) * 0.46,
    ff: Math.round((300 + Math.max(0, n1 - 19) ** 2 * 0.42) / 20) * 20,
  };
}

function gauge(c: Pen, x: number, y: number, r: number, k: number, text: string, redFrom: number) {
  const a0 = 160, a1 = 360 + 20;
  const at = (v: number) => a0 + (a1 - a0) * clamp(v, 0, 1);
  arc(c, x, y, r, a0, at(redFrom), white);
  arc(c, x, y, r, at(redFrom), a1, red, 1.6);
  const a = at(k) * rad;
  line(c, green, 1.1, [x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25], [x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 1.08]);
  put(c, text, x + r * 0.35, y + r * 0.42, 6.4, green);
}

const ewd: Paint = (c, w, _h, d) => {
  const mid = w * 0.36;
  [w * 0.17, w * 0.55].forEach((x, i) => {
    const n1 = d.engines?.[i].n1 ?? d.panel.n1Pct;
    const f = d.engines ? { ...d.engines[i], egt: d.engines[i].egtC } : engineFigures(n1);
    gauge(c, x, 24, 15, n1 / 110, n1.toFixed(1), 0.93);
    gauge(c, x, 57, 12, (f.egt - 200) / 800, String(f.egt), 0.9);
    put(c, f.n2.toFixed(1), x, 77, 6, green);
    put(c, String(f.ff), x, 87, 6, green);
  });
  for (const [t, u, y] of [["N1", "%", 20], ["EGT", "°C", 54], ["N2", "%", 77], ["FF", "KG/H", 86]] as const) {
    put(c, t, mid, y, 5.4);
    if (u === "KG/H") put(c, u, mid + 1, y + 4.8, 3.4, cyan);
    else put(c, u, mid, y + 5.2, 3.8, cyan);
  }
  put(c, "FOB :", w * 0.12, 100, 5.4);
  put(c, "5340", w * 0.32, 100, 6.4, green);
  put(c, "KG", w * 0.46, 100, 4.6, cyan);
  // Slats and flaps: the surfaces along their two tracks.
  const sx = w * 0.8, sy = 74, a = d.a320;
  const slat = (a?.slatIdx ?? 0) / 3, flap = (a?.flapIdx ?? 0) / 4;
  put(c, "S", sx - 21, sy - 7, 5);
  put(c, "F", sx + 21, sy - 7, 5);
  c.fillStyle = grey;
  c.fillRect(sx - 5, sy - 3, 10, 5);
  const ink = a?.confMoving ? cyan : green;
  for (let i = 1; i <= 3; i++) arc(c, sx - 6 - i * 4.6, sy + i * 2.4, 0.7, 0, 360, white, 0.6);
  for (let i = 1; i <= 4; i++) arc(c, sx + 6 + i * 4, sy + i * 2.6, 0.7, 0, 360, white, 0.6);
  line(c, green, 1.6, [sx - 5, sy], [sx - 6 - slat * 13.8, sy + slat * 7.2]);
  line(c, green, 1.6, [sx + 5, sy], [sx + 6 + flap * 16, sy + flap * 10.4]);
  put(c, d.panel.conf, sx, sy + 13, 7.4, ink);
  line(c, white, 0.8, [3, 106], [w * 0.6, 106]);
  line(c, white, 0.8, [w * 0.66, 106], [w - 3, 106]);
  line(c, white, 0.8, [w * 0.63, 110], [w * 0.63, 162]);
  // Warnings first, the failures' lines, then the landing memo.
  const rows: [string, string][] = [];
  if (a?.overspeed) rows.push(["OVER SPEED", red], [` -${a.overspeed.limit}.....${a.overspeed.value}`, cyan]);
  if (a?.gearNotDown) rows.push(["L/G GEAR NOT DOWN", red]);
  for (const l of a?.ecam ?? []) {
    rows.push([l.value ? `${l.text}....${l.value}` : l.text, l.kind === "condition" ? white : l.kind === "action" ? cyan : amber]);
  }
  if (rows.length) rows.slice(0, 7).forEach(([t, ink], i) => put(c, t.slice(0, 26), 4, 114 + i * 7.6, 5.4, ink, "left"));
  else {
    const memo: [string, string, boolean][] = [
      ["LDG GEAR", "DN", d.panel.gearPos >= 0.99],
      ["SIGNS", "ON", true],
      ["CABIN", "READY", true],
      ["SPLRS", "ARM", !!a?.armed],
      ["FLAPS", "FULL", d.panel.conf === "FULL"],
    ];
    put(c, "LDG", 4, 114, 5.8, green, "left");
    memo.forEach(([t, v, done], i) => {
      const y = 114 + i * 8.6;
      put(c, t, 22, y, 5.8, green, "left");
      put(c, done ? v : "." .repeat(12 - t.length - v.length) + v, 22 + 3.5 * (t.length + 1), y, 5.8, done ? green : cyan, "left");
    });
  }
  if (d.speedbrake > 0.02) put(c, "SPEED BRK", w * 0.68, 114, 5.8, d.panel.n1Pct > 50 ? amber : green, "left");
  put(c, "AP " + (d.fcu.lights.AP1 || d.fcu.lights.AP2 ? "ON" : "OFF"), w * 0.68, 122.6, 5.8, d.fcu.lights.AP1 || d.fcu.lights.AP2 ? green : grey, "left");
};
const ewdKey = (d: Readings) => JSON.stringify([d.panel, d.engines, d.a320, d.speedbrake > 0.02, d.fcu.lights.AP1 || d.fcu.lights.AP2]);

const wheel: Paint = (c, w, _h, d) => {
  put(c, "WHEEL", w / 2, 8, 6.4);
  line(c, white, 0.6, [w / 2 - 12, 12], [w / 2 + 12, 12]);
  const g = d.panel.gearPos, a = d.a320;
  const legs: [number, number][] = [[w / 2, 34], [w * 0.2, 62], [w * 0.8, 62]];
  legs.forEach(([x, y], i) => {
    // Two triangles a leg, green locked down, red in transit.
    for (const s of [-1, 1]) {
      const ink = g >= 0.99 ? green : g > 0.01 ? red : OFF;
      c.fillStyle = ink;
      c.beginPath();
      c.moveTo(x + s * 5 - 4, y - 4);
      c.lineTo(x + s * 5 + 4, y - 4);
      c.lineTo(x + s * 5, y + 4);
      c.fill();
    }
    line(c, g > 0.01 && g < 0.99 ? amber : green, 0.9, [x - 14, y - 8], [x - 3, y - 8]);
    line(c, g > 0.01 && g < 0.99 ? amber : green, 0.9, [x + 3, y - 8], [x + 14, y - 8]);
    if (!i) return;
    for (const s of [-1, 1]) {
      arc(c, x + s * 11, y + 22, 9, 200, 340, green, 0.8);
      put(c, String(45 + i * 5 + (s > 0 ? 5 : 0)), x + s * 11, y + 21, 6, green);
      put(c, String(i * 2 + (s > 0 ? 0 : -1)), x + s * 11, y + 30, 5);
    }
    put(c, "°C", x, y + 21, 4.4, cyan);
    put(c, "REL", x, y + 30, 4.4);
  });
  if (a && a.autobrake !== "OFF") {
    put(c, "AUTO BRK", w / 2, 84, 6, green);
    put(c, a.autobrake, w / 2, 92, 6, green);
  }
  if (d.speedbrake > 0.02 || a?.armed) {
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const x = w / 2 + s * (13 + i * 11), up = d.speedbrake > 0.02 && i > 0 && i < 4;
      line(c, green, 1, [x - 3, 118], [x + 3, 118]);
      if (up) line(c, green, 1, [x, 118], [x, 109], [x - 2, 112], [x, 109], [x + 2, 112]);
    }
  }
  line(c, white, 0.8, [3, 139], [w - 3, 139]);
  const now = clock(d);
  put(c, "TAT  +18 °C", 5, 147, 5.4, green, "left");
  put(c, "SAT  +15 °C", 5, 156, 5.4, green, "left");
  put(c, `${pad(now.h)} H ${pad(now.m)}`, w / 2 + 6, 156, 5.4, green);
  put(c, "GW  61400 KG", w - 4, 147, 5.4, green, "right");
};

// The day's UTC, and the flight's elapsed time.
function clock(d: Readings) {
  const t = new Date(), et = Math.max(0, d.pose.simSeconds ?? 0);
  return { h: t.getUTCHours(), m: t.getUTCMinutes(), s: t.getUTCSeconds(), et };
}

// --- The centre panel ----------------------------------------------------------

const isis: Paint = (c, w, h, { pose, altFt, stbyKt }) => {
  const m = 5, x0 = w / 2, y0 = h * 0.47;
  c.fillStyle = "#1c2026";
  c.fillRect(0, 0, w, h);
  c.save();
  c.beginPath();
  c.rect(m, m, w - 2 * m, h - 2 * m - 5);
  c.clip();
  c.save();
  c.translate(x0, y0);
  c.rotate(-pose.bankDeg * rad);
  c.translate(0, pose.pitchDeg * 1.15);
  c.fillStyle = COLORS.sky;
  c.fillRect(-100, -200, 200, 200);
  c.fillStyle = COLORS.ground;
  c.fillRect(-100, 0, 200, 200);
  line(c, white, 0.7, [-100, 0], [100, 0]);
  for (const p of [-20, -10, 10, 20]) {
    line(c, white, 0.6, [-7, -p * 1.15], [7, -p * 1.15]);
    put(c, String(Math.abs(p)), 11, -p * 1.15, 4);
  }
  c.restore();
  c.fillStyle = "#30353c";
  c.fillRect(m, m, 17, h);
  c.fillRect(w - m - 19, m, 19, h);
  const kt = stbyKt ?? pose.iasKt ?? 0;
  for (let v = Math.ceil((kt - 40) / 20) * 20; v <= kt + 40; v += 20) if (v >= 40) put(c, String(v), m + 8, y0 - (v - kt) * 0.8, 5);
  for (let v = Math.ceil((altFt - 700) / 500) * 500; v <= altFt + 700; v += 500) put(c, pad(Math.abs(v) / 100, 3), w - m - 9, y0 - (v - altFt) * 0.045, 5);
  c.fillStyle = COLORS.black;
  c.fillRect(m, y0 - 5, 18, 10);
  c.fillRect(w - m - 23, y0 - 5, 23, 10);
  c.strokeStyle = yellow;
  c.lineWidth = 0.6;
  c.strokeRect(m, y0 - 5, 18, 10);
  c.strokeRect(w - m - 23, y0 - 5, 23, 10);
  put(c, String(Math.round(kt)), m + 9, y0 + 0.4, 7, green);
  put(c, String(Math.round(altFt / 10) * 10), w - m - 11.5, y0 + 0.4, 6.4, green);
  line(c, yellow, 1.4, [x0 - 13, y0], [x0 - 6, y0], [x0 - 6, y0 + 3]);
  line(c, yellow, 1.4, [x0 + 13, y0], [x0 + 6, y0], [x0 + 6, y0 + 3]);
  c.restore();
  put(c, "1013", x0, h - 6.2, 5.6, cyan);
};

const clockFace: Paint = (c, w, h, d) => {
  const now = clock(d);
  c.fillStyle = "#1c2026";
  c.fillRect(0, 0, w, h);
  const box = (y: number, size: number, text: string, name: string, bw: number) => {
    c.fillStyle = "#07090b";
    c.fillRect((w - bw) / 2, y - size * 0.75, bw, size * 1.5);
    put(c, text, w / 2, y + 0.4, size, green);
    put(c, name, w / 2, y - size * 0.75 - 3, 3.6, white, "center", SANS);
  };
  box(18, 10, `${pad((now.et / 60) % 100)}:${pad(now.et % 60)}`, "CHR", 42);
  box(43, 11, `${pad(now.h)}:${pad(now.m)}:${pad(now.s)}`, "UTC", 58);
  box(68, 10, `${pad((now.et / 3600) % 100)}:${pad((now.et / 60) % 60)}`, "ET", 42);
};

const ddrmi: Paint = (c, w, h, d) => {
  c.fillStyle = "#1c2026";
  c.fillRect(0, 0, w, h);
  for (const [x, t] of [[w * 0.26, "1"], [w * 0.74, "2"]] as const) {
    c.fillStyle = "#07090b";
    c.fillRect(x - 14, 7, 28, 9);
    put(c, d.nd.dmeNm.toFixed(1), x, 11.8, 7, amber);
    put(c, `DME ${t}`, x, 4, 3.4, white, "center", SANS);
  }
  const y = h * 0.56, r = 34, hdg = d.pose.headingDeg;
  c.save();
  c.translate(w / 2, y);
  arc(c, 0, 0, r + 2, 0, 360, "#07090b", 5);
  c.save();
  c.rotate(-hdg * rad);
  for (let a = 0; a < 360; a += 10) {
    line(c, white, 0.6, [0, -r], [0, -r + (a % 30 ? 2.6 : 4.4)]);
    if (a % 30 === 0) put(c, a % 90 ? String(a / 10) : "NESW"[a / 90], 0, -r + 8.4, 5.4, white, "center", SANS);
    c.rotate(10 * rad);
  }
  c.restore();
  // Both needles on the runway's beacon, 2 the double one.
  c.rotate(((d.nd.to?.brgDeg ?? hdg) - hdg) * rad);
  line(c, green, 1.4, [0, 24], [0, -24], [-3, -18], [0, -24], [3, -18]);
  c.restore();
  c.fillStyle = yellow;
  c.fillRect(w / 2 - 0.6, y - r - 6, 1.2, 5);
  put(c, "VOR 1", w * 0.2, h - 6, 4, white, "center", SANS);
  put(c, "VOR 2", w * 0.8, h - 6, 4, white, "center", SANS);
};

const brakePsi = (d: Readings) => Math.round((d.brakePsi ?? 0) / 50) * 50;
const brakes: Paint = (c, w, h, d) => {
  // The accumulator full, no pressure on the alternate brakes unless said.
  c.fillStyle = "#101316";
  c.fillRect(0, 0, w, h);
  put(c, "ACCU PRESS", w / 2, h * 0.4, 4, white, "center", SANS);
  put(c, "BRAKES", w / 2, h * 0.93, 4, white, "center", SANS);
  put(c, "PSI ×1000", w / 2, h * 0.6, 3.4, white, "center", SANS);
  arc(c, w / 2, h * 0.36, 22, 200, 340, green, 2.4);
  const a = 322 * rad;
  line(c, white, 1.3, [w / 2, h * 0.36], [w / 2 + Math.cos(a) * 21, h * 0.36 + Math.sin(a) * 21]);
  for (const s of [-1, 1]) {
    const x = w / 2 + s * 14;
    arc(c, x, h * 0.74, 10, s > 0 ? -70 : 110, s > 0 ? 70 : 250, white, 1.2);
    // From nothing at the foot to 3,000 psi at the top.
    const a = (72 - 144 * Math.min(1, brakePsi(d) / 3000)) * rad;
    line(c, white, 1.3, [x - s * 4, h * 0.74], [x + s * Math.cos(a) * 9.5, h * 0.74 + Math.sin(a) * 9.5]);
  }
};

// Three lights and the AUTO BRK pushbuttons, over the panel's own plate.
export const GEAR_FACE = { x: 159, y: 772, w: 70, h: 88 };
const gear: Paint = (c, w, h, d) => {
  const g = d.panel.gearPos, a = d.a320;
  put(c, "LDG GEAR", w / 2, 5, 4.6, white, "center", SANS);
  for (let i = 0; i < 3; i++) {
    const x = w / 2 + (i - 1) * 22;
    c.fillStyle = "#101316";
    c.fillRect(x - 9.5, 10, 19, 22);
    put(c, "UNLK", x, 15.5, 4.6, g > 0.01 && g < 0.99 ? red : OFF, "center", SANS);
    line(c, g >= 0.99 ? green : OFF, 1.1, [x - 5, 21], [x + 5, 21], [x, 29], [x - 5, 21]);
  }
  put(c, "AUTO BRK", w / 2, 42, 4.6, white, "center", SANS);
  (["LO", "MED", "MAX"] as const).forEach((mode, i) => {
    const x = w / 2 + (i - 1) * 22, on = a?.autobrake === mode;
    c.fillStyle = "#101316";
    c.fillRect(x - 9.5, 53, 19, 20);
    put(c, mode, x, 49, 4.2, white, "center", SANS);
    put(c, "DECEL", x, 59, 4.4, on && a?.decel ? green : OFF, "center", SANS);
    put(c, "ON", x, 67.4, 5, on ? cyan : OFF, "center", SANS);
  });
};

// --- The glareshield ------------------------------------------------------------

const fcuWindows: Paint = (c, w, h, { fcu: f }) => {
  // The knobs' centres on the panel (a320Panels.ts), from the strip's left.
  const left = -11.1 - w / 2;
  const at = (x: number) => x - left;
  c.fillStyle = FCU.lcd;
  c.fillRect(0, 0, w, h);
  const field = (x: number, name: string, text: string, dot = false) => {
    put(c, name, at(x), 3, 3.1, FCU.digit, "center", SANS);
    put(c, text, at(x), 10, 9.4, FCU.digit);
    if (dot) {
      c.fillStyle = FCU.digit;
      c.beginPath();
      c.arc(at(x) + 13.5, 9.6, 1.4, 0, 7);
      c.fill();
    }
  };
  field(-101.5, f.spd.mach ? "MACH" : "SPD", f.spd.text, f.spd.dot);
  field(-56.3, f.trkFpa ? "TRK" : "HDG", f.hdg.text, f.hdg.dot);
  put(c, f.trkFpa ? "TRK" : "HDG", at(-15), 6, 4, FCU.digit, "center", SANS);
  put(c, f.trkFpa ? "FPA" : "V/S", at(-3), 11, 4, FCU.digit, "center", SANS);
  field(34, "ALT", f.alt.text, f.alt.dot);
  field(78, f.trkFpa ? "FPA" : "V/S", f.vs.text);
};
const button = (name: string, on: (d: Readings) => boolean): Face => ({
  key: (d) => String(on(d)),
  paint: (c, w, h, d) => {
    c.fillStyle = FCU.face;
    c.fillRect(0, 0, w, h);
    put(c, name, w / 2, h * 0.34, Math.min(4.4, (w * 1.5) / name.length), white, "center", SANS);
    c.fillStyle = on(d) ? FCU.barOn : FCU.barOff;
    for (let i = 0; i < 3; i++) c.fillRect(w * 0.24, h * 0.6 + i * 1.5, w * 0.52, 0.8);
  },
});
const attention = (name: string, ink: string, on: (d: Readings) => boolean): Face => ({
  key: (d) => String(on(d)),
  paint: (c, w, h, d) => {
    c.fillStyle = on(d) ? ink : "#1a1d20";
    c.fillRect(0, 0, w, h);
    ["MASTER", name].forEach((t, i) => put(c, t, w / 2, h * (0.36 + i * 0.3), 4, on(d) ? "#14100c" : ink + "88", "center", SANS));
  },
});

// --- Windows with figures ----------------------------------------------------------

const lcd = (text: string | ((d: Readings) => string), ink: string = amber): Face => {
  const of = typeof text === "string" ? () => text : text;
  return {
    key: of,
    paint: (c, w, h, d) => {
      c.fillStyle = "#0b0906";
      c.fillRect(0, 0, w, h);
      const t = of(d);
      put(c, t, w / 2, h * 0.54, Math.min(h * 0.78, (w * 1.55) / t.length), ink);
    },
  };
};

const mcdu: Paint = (c, w, h, d) => {
  // The approach page, with the flight's own speeds and distance.
  const row = (h - 8) / 13;
  const cell = (i: number, left: string, right = "", small = false, ink: string = small ? white : cyan, inkR = ink) => {
    const size = row * (small ? 0.72 : 0.92);
    put(c, left, 3, 5 + i * row, size, ink, "left");
    put(c, right, w - 3, 5 + i * row, size, inkR, "right");
  };
  put(c, "APPR", w / 2, 5, row, green);
  cell(1, "QNH", "FINAL", true);
  cell(2, "1013", "ILS", false, cyan, green);
  cell(3, "TEMP", "BARO", true);
  cell(4, "28°", "205", false, cyan);
  cell(5, "MAG WIND", "RADIO", true);
  cell(6, "---°/---", "[  ]");
  cell(7, "DEST", "DIST", true);
  cell(8, d.nd.to?.id ?? "----", (d.nd.to?.distNm ?? d.nd.dmeNm).toFixed(1), false, green);
  cell(9, "GS", "LDG CONF", true);
  cell(10, String(d.nd.gsKt), "FULL*", false, green, cyan);
  cell(11, " PREV", "NEXT ", true);
  cell(12, "<PHASE", "PHASE>", false, white);
};

const terr: Face = {
  res: 2.6,
  plate: true,
  key: () => "",
  paint: (c, w, h) => {
    const y = h * 0.42;
    put(c, "TERR", w / 2, y - 18, 4.4, white, "center", SANS);
    put(c, "ON ND", w / 2, y - 13, 4.4, white, "center", SANS);
    c.fillStyle = "#14171a";
    c.fillRect(w / 2 - 9, y - 9, 18, 18);
    put(c, "ON", w / 2, y + 4, 5, OFF, "center", SANS);
  },
};

const FACES: Record<string, Face> = {
  ewd: { paint: ewd, key: ewdKey, res: 2.9 },
  sd: { paint: wheel, key: (d) => JSON.stringify([d.panel.gearPos, d.a320?.autobrake, d.a320?.armed, d.speedbrake > 0.02, clock(d).m]), res: 2.9 },
  isis: {
    paint: isis,
    key: ({ pose: p, altFt, stbyKt }) => [p.pitchDeg.toFixed(1), p.bankDeg.toFixed(1), Math.round(stbyKt ?? p.iasKt ?? 0), Math.round(altFt / 10)].join(),
    res: 3.4,
  },
  clock: { paint: clockFace, key: (d) => String(clock(d).s), res: 3 },
  ddrmi: { paint: ddrmi, key: (d) => [Math.round(d.pose.headingDeg), d.nd.dmeNm, d.nd.to?.brgDeg].join(), res: 3 },
  brakes: { paint: brakes, key: (d) => String(brakePsi(d)), res: 3 },
  gear: { paint: gear, key: (d) => JSON.stringify([gearText(d.panel.gearPos), d.a320?.autobrake, d.a320?.decel]), res: 4, plate: true },
  terr1: terr,
  terr2: terr,
  fcu: { paint: fcuWindows, key: (d) => JSON.stringify([d.fcu.spd, d.fcu.hdg, d.fcu.trkFpa, d.fcu.alt, d.fcu.vs]), res: 4.6 },
  AP1: button("AP1", (d) => d.fcu.lights.AP1),
  AP2: button("AP2", (d) => d.fcu.lights.AP2),
  ATHR: button("A/THR", (d) => d.fcu.lights.ATHR),
  LOC: button("LOC", (d) => d.fcu.lights.LOC),
  EXPED: button("EXPED", () => false),
  APPR: button("APPR", (d) => d.fcu.lights.APPR),
  fdL: button("FD", (d) => !!d.a320?.fd[0]),
  fdR: button("FD", (d) => !!d.a320?.fd[1]),
  lsL: button("LS", (d) => !!d.a320?.ls),
  lsR: button("LS", (d) => !!d.a320?.ls),
  warnL: attention("WARN", red, (d) => !!d.a320?.warn),
  warnR: attention("WARN", red, (d) => !!d.a320?.warn),
  cautL: attention("CAUT", amber, (d) => !!d.a320?.caut),
  cautR: attention("CAUT", amber, (d) => !!d.a320?.caut),
  baroL: lcd("1013"),
  baroR: lcd("1013"),
  mcduL: { paint: mcdu, key: (d) => [d.nd.to?.id, d.nd.dmeNm, d.nd.to?.distNm, d.nd.gsKt].join(), res: 3 },
  mcduR: { paint: mcdu, key: (d) => [d.nd.to?.id, d.nd.dmeNm, d.nd.to?.distNm, d.nd.gsKt].join(), res: 3 },
  rmpActiveL: lcd("118.100"), rmpStbyL: lcd("121.900"),
  rmpActiveR: lcd("121.500"), rmpStbyR: lcd("119.700"),
  rmpActive3: lcd("ACARS"), rmpStby3: lcd("131.725"),
  squawk: lcd("2000"),
  trim: lcd("L 0.0"),
  bat1: lcd("28.1 V"), bat2: lcd("28.0 V"),
  adirs: lcd("004°11.5N  073°31.7E", green),
};
// The pilots' own displays, drawn by A320Glass.
export const GLASS_IDS = ["pfd1", "nd1", "nd2", "pfd2"] as const;

// Where each live opening is, millimetres on its panel.
export function places(): Map<string, Place> {
  const all = new Map<string, Place>();
  for (const panel of Object.keys(FITTINGS) as PanelName[]) {
    const holes = cutouts(panel).fittings;
    const fitted = [
      ...FITTINGS[panel].map((f, i) => ({ f, ...holes[i] })),
      ...(EXTRAS[panel] ?? []).map(([f, x, y, w, h]) => ({ f, x, y, w, h })),
    ];
    for (const { f, x, y, w, h } of fitted) {
      if (f.kind !== "display") continue;
      const inset = isCap(f.id) ? 2 : 0;
      all.set(f.id, isUnit(f.id)
        ? { panel, x, y, w: DU_GLASS, h: DU_GLASS, z: 0.2 }
        : f.id === "gear"
          ? { panel, ...GEAR_FACE, z: 0.6 }
          : { panel, x, y, w: w - inset, h: h - inset, z: isCap(f.id) ? 4.7 : FACES[f.id]?.plate ? 0.7 : -1.4 });
    }
  }
  return all;
}

const GAP = 6;
function sheet(size: [number, number], ids: string[], at: Map<string, Place>) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = size;
  const c = canvas.getContext("2d")!;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const material = new MeshBasicMaterial({ map, toneMapped: false, side: DoubleSide, transparent: true });
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  const spots = ids.map((id) => ({ id, face: FACES[id], place: at.get(id)! }));
  spots.sort((a, b) => b.place.h * (b.face.res ?? 5) - a.place.h * (a.face.res ?? 5));
  let x = GAP, y = GAP, shelf = 0;
  const p = new Vector3();
  const cells = spots.map(({ id, face, place }) => {
    const res = face.res ?? 5;
    const w = Math.ceil(place.w * res), h = Math.ceil(place.h * res);
    if (x + w + GAP > size[0]) {
      x = GAP;
      y += shelf + GAP;
      shelf = 0;
    }
    if (y + h > size[1]) throw new Error(`The A320's display sheet is full at ${id}`);
    const cell = { face, place, res, x, y, w, h, shown: null as string | null };
    x += w + GAP;
    shelf = Math.max(shelf, h);
    const frame = panelFrame(place.panel);
    const n = pos.length / 3;
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      p.set(place.x + (i - 0.5) * place.w, place.y + (j - 0.5) * place.h, place.z).applyMatrix4(frame);
      pos.push(p.x, p.y, p.z);
      uv.push((cell.x + i * w) / size[0], 1 - (cell.y + (1 - j) * h) / size[1]);
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    return cell;
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = 2; // over the panels' soft shadows
  return {
    mesh,
    update(d: Readings) {
      for (const cell of cells) {
        const key = cell.face.key(d);
        if (key === cell.shown) continue;
        cell.shown = key;
        c.save();
        c.beginPath();
        c.rect(cell.x, cell.y, cell.w, cell.h);
        c.clip();
        c.translate(cell.x, cell.y);
        c.scale(cell.res, cell.res);
        c.clearRect(0, 0, cell.place.w, cell.place.h);
        if (!cell.face.plate) {
          c.fillStyle = "#06080a";
          c.fillRect(0, 0, cell.place.w, cell.place.h);
        }
        cell.face.paint(c, cell.place.w, cell.place.h, d);
        c.restore();
        map.needsUpdate = true;
      }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}

// The standby instruments' sheet changes several times a second; the big
// screens' with the thrust; the rest hardly at all.
const QUICK = ["isis", "ddrmi", "clock"];
const SCREENS = ["ewd", "sd", "mcduL", "mcduR"];

export function a320Displays(cabin: Scene) {
  const at = places();
  const slow = Object.keys(FACES).filter((id) => !QUICK.includes(id) && !SCREENS.includes(id));
  const sheets = [sheet([1024, 512], QUICK, at), sheet([1024, 1024], SCREENS, at), sheet([1024, 1024], slow, at)];
  for (const s of sheets) cabin.add(s.mesh);
  return {
    update: (d: Readings) => sheets.forEach((s) => s.update(d)),
    dispose: () => sheets.forEach((s) => s.dispose()),
  };
}
