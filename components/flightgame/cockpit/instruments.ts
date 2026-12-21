import type { OutsidePose } from "../outside/scene";
import type { FcuView } from "../fcu/display";
import type { NdData } from "../nd/GameNavDisplay";
import type { PanelData } from "../Ecam";

// What the 3D cockpit shows. Only values shown in the 3D view cross the
// native web view bridge: the pose, altitude and V/S about 30 times a
// second, the rest (Gauges) when it changes (feed.ts).
export type Readings = {
  pose: OutsidePose;
  altFt: number;
  vsFpm: number;
  fcu: FcuView;
  nd: Pick<NdData, "gsKt" | "tasKt" | "dmeNm" | "to">;
  panel: Pick<PanelData, "n1Pct" | "gearPos" | "conf">;
  thrust: number;
  stick?: { side: 1 | 2; roll: number; pitch: number };
  flaps: number;
  speedbrake: number;
  gearDown: boolean;
  lateral: string;
  vertical: string;
};

export type Gauges = Omit<Readings, "pose" | "altFt" | "vsFpm">;

type Pen = CanvasRenderingContext2D;
const white = "#e9f8ff", green = "#47ff9a", cyan = "#45ddff", amber = "#ffb556", yellow = "#ffe652";
const rad = Math.PI / 180;
const heading = (v: number) => ((Math.round(v) % 360 + 360) % 360).toString().padStart(3, "0");

export function label(c: Pen, text: string, x: number, y: number, size = 21, ink = white) {
  c.fillStyle = ink;
  c.font = 'bold ' + size + 'px monospace';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, x, y);
}

function arc(c: Pen, x: number, y: number, r: number, from: number, to: number, ink = white) {
  c.beginPath();
  c.arc(x, y, r, from * rad, to * rad);
  c.strokeStyle = ink;
  c.lineWidth = 2;
  c.stroke();
}

export function primary(c: Pen, d: Readings) {
  const { pitchDeg, bankDeg, headingDeg, iasKt = 0 } = d.pose;
  label(c, d.lateral, 95, 28, 22, green);
  label(c, d.vertical, 254, 28, 22, green);
  label(c, d.fcu.lights.AP1 ? "AP 1" : d.fcu.lights.AP2 ? "AP 2" : "", 435, 28);
  c.save();
  c.translate(244, 249);
  arc(c, 0, 0, 147, 0, 360);
  c.clip();
  c.rotate(-bankDeg * rad);
  c.translate(0, pitchDeg * 6);
  c.fillStyle = "#2189da";
  c.fillRect(-200, -900, 400, 900);
  c.fillStyle = "#976140";
  c.fillRect(-200, 0, 400, 900);
  for (let a = -40; a <= 40; a += 5) {
    const w = a === 0 ? 160 : a % 10 ? 22 : 52;
    c.fillStyle = white;
    c.fillRect(-w, a * 6, 2 * w, 2);
    if (w === 52) for (const sign of [-1, 1]) label(c, String(Math.abs(a)), sign * 72, a * 6, 17);
  }
  c.restore();
  c.fillStyle = yellow;
  for (const x of [98, 314]) c.fillRect(x, 245, 76, 8);
  c.fillRect(239, 244, 10, 10);
  for (let a = -60; a <= 60; a += 10) {
    c.save();
    c.translate(244, 249);
    c.rotate(a * rad);
    c.fillRect(-2, -164, 4, a % 30 ? 6 : 14);
    c.restore();
  }
  for (const [x, value, step, width] of [[43, iasKt, 10, 78], [450, d.altFt, 100, 105]]) {
    c.fillStyle = "#445267";
    c.fillRect(x - width / 2, 78, width, 342);
    for (let n = -3; n <= 3; n++) {
      const v = (Math.round(value / step) + n) * step;
      if (v >= 0) label(c, String(v), x, 249 + (value - v) / step * 44, 21);
    }
    c.fillStyle = "#02060b";
    c.fillRect(x - width / 2, 227, width, 44);
    label(c, String(Math.round(value)), x, 249, 28, green);
  }
  label(c, "V/S " + Math.round(d.vsFpm / 10) * 10, 434, 445, 18, green);
  for (let i = -2; i <= 2; i++) label(c, heading(headingDeg + i * 10), 243 + i * 73, 480, 23, i ? white : yellow);
}

export function navigation(c: Pen, d: Readings) {
  const { gsKt, tasKt, to, dmeNm } = d.nd;
  label(c, "GS " + Math.round(gsKt) + " TAS " + Math.round(tasKt), 102, 24, 21, green);
  label(c, to ? to.id + " " + to.distNm.toFixed(1) : "DME " + dmeNm.toFixed(1), 413, 24, 21, cyan);
  c.save();
  c.translate(256, 424);
  for (const r of [90, 180, 270, 360]) {
    c.setLineDash(r === 360 ? [] : [7, 9]);
    arc(c, 0, 0, r, 225, 315, r === 360 ? white : "#6797ac");
  }
  const hdg = d.pose.headingDeg;
  for (let i = -8; i <= 8; i++) {
    const h = Math.round(hdg / 5) * 5 + i * 5;
    c.save();
    c.rotate((h - hdg) * rad);
    c.fillStyle = white;
    c.fillRect(-1, -360, 2, h % 10 ? 8 : 15);
    if (!(h % 10)) label(c, heading(h), 0, -326, 20);
    c.restore();
  }
  if (to) {
    c.save();
    c.rotate((to.brgDeg - hdg) * rad);
    c.fillStyle = green;
    c.fillRect(-2, -279, 4, 279);
    label(c, to.id, 0, -295, 22, green);
    c.restore();
  }
  c.fillStyle = yellow;
  c.fillRect(-3, -28, 6, 51);
  c.fillRect(-30, -10, 60, 5);
  c.fillRect(-12, 16, 24, 5);
  c.restore();
}

export function engines(c: Pen, { panel }: Readings) {
  label(c, "N1  %", 256, 42, 23, cyan);
  for (const x of [130, 382]) {
    arc(c, x, 179, 97, 147, 366);
    c.save();
    c.translate(x, 179);
    c.rotate((147 + 2 * panel.n1Pct) * rad);
    c.fillStyle = green;
    c.fillRect(0, -2, 100, 4);
    c.restore();
    label(c, panel.n1Pct.toFixed(1), x, 221, 36, green);
  }
  c.fillStyle = white;
  c.fillRect(14, 271, 484, 2);
  label(c, "FLAPS   " + panel.conf, 256, 326, 29, green);
  label(c, "L/G   " + (panel.gearPos >= 0.99 ? "DOWN" : panel.gearPos <= 0.01 ? "UP" : "TRANSIT"), 256, 388, 29, green);
}

export function guidance(c: Pen, { fcu }: Readings) {
  c.fillStyle = "#52677b";
  c.fillRect(0, 0, 1024, 192);
  const fields = [fcu.spd.text, fcu.hdg.text, fcu.alt.text, fcu.vs.text];
  [fcu.spd.mach ? "MACH" : "SPD", fcu.trkFpa ? "TRK" : "HDG", "ALT", fcu.trkFpa ? "FPA" : "V/S"].forEach((name, i) => {
    const x = i * 256 + 128;
    c.fillStyle = "#111921";
    c.fillRect(x - 99, 8, 198, 84);
    label(c, name, x, 26, 19, amber);
    label(c, fields[i], x, 65, 44, amber);
  });
}

export function selectors(c: Pen) {
  c.fillStyle = "#52677b";
  c.fillRect(0, 0, 1024, 192);
  ["CSTR", "WPT", "VOR.D", "NDB", "ARPT", "FD", "LS"].forEach((name, i) => {
    const x = 89 + i * 141;
    c.fillStyle = "#131a24";
    c.fillRect(x - 59, 7, 118, 49);
    label(c, name, x, 32, 29);
  });
  for (const [i, name] of ["BARO", "MODE", "RANGE"].entries()) {
    const x = 512 + (i - 1) * 317;
    label(c, name, x, 78, 24);
    for (let a = -70; a <= 70; a += 20) {
      c.fillRect(x + 95 * Math.sin(a * rad), 167 - 66 * Math.cos(a * rad), 6, 8);
    }
  }
}

export function annunciators(c: Pen) {
  for (const [i, name] of ["MASTER WARN", "MASTER CAUT"].entries()) {
    c.fillStyle = "#202833";
    c.fillRect(25, 16 + i * 250, 462, 230);
    label(c, name, 256, 130 + i * 250, 60, i ? "#e4ac63" : "#df706c");
  }
}

export function keyPanel(c: Pen, d: Readings) {
  c.fillStyle = "#435568";
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = "#050b11";
  c.fillRect(66, 12, 380, 221);
  label(c, "PROG", 256, 44, 28);
  label(c, "TO", 124, 92, 23);
  label(c, "DIST", 362, 92, 23);
  label(c, d.nd.to?.id ?? "DME", 142, 128, 30, green);
  label(c, (d.nd.to?.distNm ?? d.nd.dmeNm).toFixed(1), 359, 128, 30, green);
  label(c, "HDG  " + heading(d.pose.headingDeg), 256, 191, 30, cyan);
  for (const x of [14, 454]) for (let i = 0; i < 6; i++) {
    c.fillStyle = "#19222d";
    c.fillRect(x, 21 + i * 36, 44, 25);
  }
  const keys = "123ABCDE456FGHIJ789KLMNO.0±PQRST←↑↓UVWXY";
  for (let i = 0; i < keys.length; i++) {
    const x = 32 + (i % 8) * 61 + (i % 8 >= 3 ? 17 : 0);
    const y = 269 + 53 * Math.floor(i / 8);
    c.fillStyle = "#141e29";
    c.fillRect(x - 23, y - 22, 46, 44);
    label(c, keys[i], x, y, 25);
  }
}
