// The circuit breakers' panel aft of the A320's overhead, with the speaker
// under it: rows H to A of fourteen, closed; a plug where there is none.
// The user's model ends before it. Millimetres on the overhead's plane.
import { Matrix4 } from "three";

import { type Kit, panelFrame } from "./a320Kit";
import { BLACK, FRAME, GREY, GUARD, IVORY, PANEL } from "./a320Materials";

const MID = -9, FROM = 1512, TO = 1992, WIDE = 325;
const ROW_A = 1652, ROW = 40, COLUMN = 19.6;
const RIM = 0x0b0d0f, GREEN = 0x2f9a3c, CLIP = 0xd9c21c, STEEL = 0x8b9196;

type Group = readonly [name: string, from: number, to: number];
// Each row from A: the breakers' amps (g: monitored, green; y: clipped; -:
// a plug), what each is for, and the systems over them.
const ROWS: readonly { amps: string; names: string; groups: readonly Group[] }[] = [
  {
    amps: "3g 3g 5g 15g 15g 3 3 3g 3g 3g 3g 3g 3 3g",
    names: "HP FUEL 1|HP FUEL 2|IGN SYS A|FADEC A 1|FADEC A 2|FIRE LOOP A|FIRE LOOP B|LP VLV ENG 1|LP VLV ENG 2|XFR VLV L|XFR VLV R|X FEED|FQI CHAN 1|SMOKE CONFIG",
    groups: [["ENGINE", 1, 7], ["FUEL", 8, 14]],
  },
  {
    amps: "3g 7½g 3g 10g 3g 7½ 7½ 7½g 5 3 7½g 3g - 3",
    names: "MCDU 1|FMGC 1|FAC 1 26VAC|FAC 1 28VDC|FCU 1|SLT CTL|FLP CTL|SEC 1 NORM|THS MOT 2|FCDC 1|ELAC 1 NORM|SLT FLP IND||FUEL PUMP",
    groups: [["AUTO FLT", 1, 5], ["FLIGHT CONTROLS", 6, 12], ["APU", 14, 14]],
  },
  {
    amps: "3g 3 - - - 3 3 - 7½g 3 3g 3 3g 3g",
    names: "CREW OXY|CTL & WARN||||ACTUATION|ACTUATION||LGCIU SYS 1|Y BRK PRESS|||FIRE VLV G|FIRE VLV Y",
    groups: [["OXYGEN", 1, 8], ["L/G", 9, 10], ["HYD", 13, 14]],
  },
  {
    amps: "3 3y 3g 7½ 3 7½ 3g - 3 3g 3 3g 3g -",
    names: "RAIN RPLNT|PITOT 1|PHC 1|AOA 1|SPLY|AVNCS CTL|AVNCS CTL||CAB PRESS 1|RAM AIR|ENG 1 MONG|ENG 1 CTL|HYD PRESS|",
    groups: [["ANTI ICE", 1, 4], ["AIR COND", 5, 10], ["AIR BLEED", 11, 12], ["COM", 13, 14]],
  },
  {
    amps: "5g 3g 5g 3g 5g 3g 3g 3g 3g 3g 5g 3g 3 3",
    names: "|FWC 1|PFD CAPT|PFD SWTG|ECAM UPPER|ECAM SWTG|DMC 3 SWTG|RLY BOX|ADIRU 3|DMC 3 STBY|DMC 1|ECAM CTL|CVR CTL|CVR SPLY",
    groups: [["FWS", 2, 2], ["EIS", 3, 12], ["COM", 13, 14]],
  },
  {
    amps: "3 3 3 3 3 3 3y - 3g 3 3 3 3 3g",
    names: "|26 VAC|SYNC BUS|SPLY 1|28 VDC|ADIRU 1|AOA 1||ADIRU 3|LOUD SPKR|CLOCK|STBY HORIZON|VOR RMI|STBY ALTM",
    groups: [["SDAC", 2, 5], ["NAV & PROBES", 6, 9], ["NAV", 12, 14]],
  },
  {
    amps: "- 3g 3g 5g 5g 3 3 3 10 3 5 3g 3g 3g",
    names: "|CIDS DIR|DEU B|DEU A 1|DEU A 2|ACP CAPT|ACP F/O|FLT INTPH|VHF 1|RMP 1|ATC 1|ILS 1|VOR 1|DME 1",
    groups: [["COM", 2, 10], ["NAV", 11, 14]],
  },
  {
    amps: "- - 5 3 7½g 7½g 3g 3 - 3g 3 - - 3",
    names: "||XFMR ESS|STBY COMP|EMER LT|CABIN|CABIN|CKPT DOME||LT CTL|AC BUS||| ADF 1",
    groups: [["LIGHTING", 3, 8], ["ELEC", 10, 11], ["NAV", 14, 14]],
  },
];

export function a320Breakers(k: Kit) {
  // The housing rises a little toward its aft end.
  const at = panelFrame("fuelHyd", 5)
    .multiply(new Matrix4().makeTranslation(0, 1500, 0))
    .multiply(new Matrix4().makeRotationX(0.0182))
    .multiply(new Matrix4().makeTranslation(0, -1500, 0));
  const column = (i: number) => MID + (i - 6.5) * COLUMN;
  k.on(at);
  k.solids(at, (h) => {
    h.block(MID, -(FROM + 52), -6, WIDE, 104, 6, 2, PANEL, 0.6);
    h.block(MID, -(FROM + 106 + (TO - FROM - 106) / 2), -6, WIDE, TO - FROM - 108, 6, 2, PANEL, 0.6);
    for (const s of [-1, 1]) h.block(MID + s * (WIDE / 2 + 38), -((FROM + TO) / 2), -7, 72, TO - FROM, 5, 2, FRAME, 0.6);
    ROWS.forEach(({ amps }, row) => {
      const y = -(ROW_A + row * ROW);
      h.block(MID, y, 0, COLUMN * 14 + 8, 20, 0.5, 1, RIM, 0);
      amps.split(" ").forEach((a, i) => {
        const x = column(i);
        if (a === "-") return h.disc(x, y, 0.5, 8.2, 3, STEEL, 1.4, 14);
        h.disc(x, y, 0.5, 8.4, 3.2, a.endsWith("y") ? CLIP : BLACK, 0.8, 14);
        h.disc(x, y, 3.7, 5, 4.4, a.endsWith("g") ? GREEN : BLACK, 0.7, 12);
      });
    });
    h.block(MID, -(TO - 14), 0, 108, 18, 0.8, 2, GUARD, 0.3);
    // The loudspeaker, the microphone, and the audio switching's selector.
    const y = -(FROM + 52);
    h.spindle(MID, y, 0, [[0, 41], [3, 41], [5, 37]], IVORY, 40);
    h.spindle(MID, y, 0, [[0, 33], [7, 33], [8.4, 30]], RIM, 40);
    h.disc(MID, y, 8, 26, 1, GREY, 0.4, 32);
    h.disc(MID - 112, y, 0, 13, 2.4, IVORY, 0.8);
    h.block(MID - 76, y, 0, 17, 17, 3.4, 1, RIM, 0.6);
    h.disc(MID + 112, y, 0, 7.6, 2.6, IVORY, 0.8);
    h.block(MID + 112, y + 1.4, 2.4, 6.7, 17.5, 8.8, 3, IVORY, 1.1);
    h.block(MID + 112, y - 3.2, 11.2, 1, 7.2, 0.12, 0.1, RIM, 0);
  });
  ROWS.forEach(({ amps, names, groups }, row) => {
    const y = ROW_A + row * ROW;
    amps.split(" ").forEach((a, i) => {
      if (a !== "-") k.text(a.replace(/[gy]/, ""), column(i), y, 8.2, 3.4, "#dfe5e2");
    });
    names.split("|").forEach((name, i) => {
      const [first, ...rest] = name.trim().split(" ");
      k.text(first, column(i), y + (rest.length ? 14.6 : 12.6), 0.35, 1.9, undefined, "center", COLUMN - 1.5);
      k.text(rest.join(" "), column(i), y + 12.2, 0.35, 1.9, undefined, "center", COLUMN - 1.5);
    });
    for (const [name, from, to] of groups) {
      const a = column(from - 1) - 8, b = column(to - 1) + 8, mid = (a + b) / 2, half = name.length * 1.5 + 2;
      k.text(name, mid, y + 19.6, 0.35, 3.6);
      if (b - a < 2 * half + 4) continue;
      k.path("#eef4f8", 0.5, [a, y + 18], [a, y + 19.6], [mid - half, y + 19.6]);
      k.path("#eef4f8", 0.5, [mid + half, y + 19.6], [b, y + 19.6], [b, y + 18]);
    }
    for (const s of [-1, 1]) k.text("ABCDEFGH"[row], MID + s * (COLUMN * 7 + 12), y, 0.35, 5);
  });
  for (let i = 0; i < 14; i++) k.text(String(i + 1), column(i), ROW_A - 15, 0.35, 4);
  k.text("HIGH VOLTAGE INSIDE", MID, TO - 14, 1.2, 6);
  const y = FROM + 52;
  k.text("TOILET", MID - 76, y + 12, 0.35, 2.7);
  k.text("OCCPD", MID - 76, y + 2, 3.7, 3.4, "#62a552");
  k.box(MID + 112, y + 3, 78, 54, 0.6, "#eef4f8");
  for (const [t, dx, dy, size] of [["AUDIO SWITCHING", 0, 24, 2.8], ["NORM", 0, 16, 2.4], ["CAPT 3", -17, 10, 2.4], ["F/O 3", 17, 10, 2.4]] as const) {
    k.text(t, MID + 112 + dx, y + dy, 0.35, size);
  }
}
