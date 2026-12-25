// The ECAM strip in place of the E/WD (a real PFD shows none of this): the
// slats/flaps display, the two N1 dials and the AUTO BRK pushbuttons (in
// the memos' place since 18 Nov 2026, the user), with the L/G GEAR NOT DOWN
// and OVER SPEED warnings over them while they last; across the phone's
// width, the LDG GEAR lights too.
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";

import { GearLights, gearLightsHeight } from "@/components/flightgame/controls/GearLever";
import { detent } from "@/components/flightgame/haptics";
import { FillTri, Poly, sameProps, Seg, tightenDots } from "@/components/flightgame/pfd/prims";
import { alpha, AUTOBRK, COLORS as C, PFD_FONT as FONT, PFD_FONT_BOLD as FONT_BOLD } from "@/components/flightgame/theme";
import { confId } from "@/sim/aircraft/aero";
import { idleFor, leverThrust, n1ForFraction, thrustRatings } from "@/sim/aircraft/engines";
import type { AircraftProfile, AutobrakeMode } from "@/sim/aircraft/profile";
import type { AircraftState } from "@/sim/aircraft/state";
import { autobrakeDecelLit } from "@/sim/aircraft/systems";
import { gearNotDown, type OverspeedLimit } from "@/sim/aircraft/warnings";
import type { EcamLine } from "@/sim/failures/airdata";
import { M_TO_FT } from "@/sim/units";
import { isa } from "@/sim/world/atmosphere";

export type PanelData = {
  n1Pct: number;
  tlaN1Pct?: number; // N1 the thrust levers command (white circle); none in reverse
  reverser: number; // 0 stowed … 1 deployed
  slatIdx: number; // surface positions on the E/WD tracks: slats 0–3, flaps 0–4
  flapIdx: number;
  slatTarget: number;
  flapTarget: number;
  conf: string; // slats/flaps configuration selected
  confMoving: boolean;
  autobrake: AutobrakeMode; // armed: its pushbutton's ON light
  decel: boolean; // its DECEL light
  gearPos: number;
  gearNotDown: boolean;
  overspeed: OverspeedLimit | null; // the OVER SPEED warning and its limit
  // A failure's E/WD lines (UNRELIABLE SPEED: sim/failures/airdata.ts).
  ecam?: readonly EcamLine[];
};

// E/WD index positions: slats 18/22/27°, flaps 10/15/20/40°.
const SLAT_STOPS = [0, 18, 22, 27];
const FLAP_STOPS = [0, 10, 15, 20, 40];

function indexOf(deg: number, stops: number[]): number {
  if (deg <= 0) return 0;
  for (let i = 1; i < stops.length; i++) {
    if (deg <= stops[i]) return i - 1 + (deg - stops[i - 1]) / (stops[i] - stops[i - 1]);
  }
  return stops.length - 1;
}

// Slat and flap angles at a (fractional) position on the configuration ladder.
function surfaces(p: AircraftProfile, pos: number) {
  const rows = [{ slatsDeg: 0, flapsDeg: 0 }, ...(p.highLift?.configs ?? [])];
  const last = rows.length - 1;
  const i = Math.max(0, Math.min(last, Math.floor(pos)));
  const j = Math.min(last, i + 1);
  const f = Math.max(0, Math.min(1, pos - i));
  return {
    slats: rows[i].slatsDeg + f * (rows[j].slatsDeg - rows[i].slatsDeg),
    flaps: rows[i].flapsDeg + f * (rows[j].flapsDeg - rows[i].flapsDeg),
  };
}

// The game's runway is at sea level, so altitude is height. overspeed: the
// OVER SPEED warning, which keeps its own memory (sim/aircraft/warnings.ts).
export function panelData(p: AircraftProfile, s: AircraftState, overspeed: OverspeedLimit | null = null): PanelData {
  const now = surfaces(p, s.confPos);
  const target = surfaces(p, s.confTarget);
  let tlaN1Pct: number | undefined;
  if (s.thrustCmd >= 0) {
    const r = thrustRatings(p, Math.max(s.vTAS, 0), isa(-s.z).rho);
    const T = leverThrust(p, s.thrustCmd, r);
    tlaN1Pct = n1ForFraction(p, T / r.toga, idleFor(p, !s.onGround, s.confPos)) * 100;
  }
  return {
    n1Pct: s.n1 * 100,
    tlaN1Pct,
    reverser: s.reverser,
    slatIdx: indexOf(now.slats, SLAT_STOPS),
    flapIdx: indexOf(now.flaps, FLAP_STOPS),
    slatTarget: indexOf(target.slats, SLAT_STOPS),
    flapTarget: indexOf(target.flaps, FLAP_STOPS),
    conf: confId(p, s.confTarget),
    confMoving: s.confPos !== s.confTarget,
    autobrake: s.autobrake,
    decel: autobrakeDecelLit(p, s),
    gearPos: s.gearPos,
    gearNotDown: gearNotDown(p, s, -s.z * M_TO_FT),
    overspeed,
  };
}

// Dark display glass: a CSS gradient (React Native draws it with
// experimental_backgroundImage, the web with background-image) over a solid
// colour for anything that cannot.
const DISPLAY = {
  backgroundColor: "#12161b",
  [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]:
    "linear-gradient(180deg, #1b2027 0%, #12161b 55%, #0d1014 100%)",
} as ViewStyle;
const DIVIDER = 7; // a divider line and its margins

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// --- Slats and flaps ---------------------------------------------------------

// The E/WD slats/flaps display: the wing section, the slat track down and to
// the left of its leading edge and the flap track down and to the right of
// its trailing edge, a white index per lever position, the surfaces in green
// (the target in cyan while they move) and the configuration below.
export function FlapsDisplay({ w, h, data }: { w: number; h: number; data: PanelData }) {
  const font = Math.max(8.5, Math.min(12, h * 0.16));
  const wingW = Math.min(w * 0.3, 34);
  const wingL = (w - wingW) / 2;
  const wingR = wingL + wingW;
  const wingY = h * 0.3;
  const lead: [number, number] = [wingL, wingY];
  const trail: [number, number] = [wingR, wingY + 1.5];
  const slatDx = (wingL - 8) / 3;
  const flapDx = (w - 6 - wingR - 2) / 4;
  const slat = (i: number): [number, number] => [wingL - 2 - i * slatDx, wingY + 2 + i * h * 0.075];
  const flap = (i: number): [number, number] => [wingR + 2 + i * flapDx, wingY + 3 + i * h * 0.085];
  const along = (f: (i: number) => [number, number], x: number): [number, number] => {
    const i = Math.min(Math.floor(x), 3);
    const [x0, y0] = f(i);
    const [x1, y1] = f(i + 1);
    const t = x - i;
    return [x0 + t * (x1 - x0), y0 + t * (y1 - y0)];
  };
  const dot = (key: string, [x, y]: [number, number], color: string, size: number) => (
    <View
      key={key}
      style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, backgroundColor: color }}
    />
  );
  const surface = (key: string, from: [number, number], to: [number, number]) => (
    <React.Fragment key={key}>
      <Seg k={1} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} w={2.4} color={C.green} />
      {dot(`${key}end`, to, C.green, 4.6)}
    </React.Fragment>
  );
  const slatNow = along(slat, data.slatIdx);
  const flapNow = along(flap, data.flapIdx);
  const textColor = data.confMoving ? C.cyan : C.green;
  const letter = (t: string, x: number) => (
    <Text style={[styles.dispText, { left: x - font * 0.33, top: wingY - font * 1.45, fontSize: font * 0.9, color: C.white }]}>
      {t}
    </Text>
  );
  return (
    <View style={{ width: w, height: h }}>
      {letter("S", slat(1.5)[0])}
      {letter("F", flap(2.5)[0])}
      {[1, 2, 3].map((i) => dot(`s${i}`, slat(i), C.white, 3))}
      {[1, 2, 3, 4].map((i) => dot(`f${i}`, flap(i), C.white, 3))}
      {data.confMoving && data.slatTarget !== data.slatIdx && dot("st", along(slat, data.slatTarget), C.cyan, 4.6)}
      {data.confMoving && data.flapTarget !== data.flapIdx && dot("ft", along(flap, data.flapTarget), C.cyan, 4.6)}
      {data.slatIdx > 0.02 && surface("slat", lead, slatNow)}
      {data.flapIdx > 0.02 && surface("flap", trail, flapNow)}
      <Poly
        k={1}
        w={1.4}
        color={C.white}
        pts={[
          [wingL + 3, wingY - 3.2],
          [wingR - 6, wingY - 3.2],
          trail,
          [wingR - 4, wingY + 3.2],
          [wingL + 4, wingY + 3.2],
          lead,
        ]}
      />
      {data.conf !== "0" && (
        <Text style={[styles.dispText, styles.confText, { top: wingY + h * 0.24, width: w, fontSize: font, color: textColor }]}>
          {data.conf}
        </Text>
      )}
    </View>
  );
}

// --- N1 dials --------------------------------------------------------------

// Pointer angle (degrees clockwise from straight up) for an N1 in percent:
// 20% at lower left, over the top to 100% at upper right, then the red zone.
const angleFor = (n1: number) => -135 + (Math.max(20, Math.min(110, n1)) - 20) * 2.25;
const deg2rad = (d: number) => (d * Math.PI) / 180;

// The dial's sizes for a width: its radius, its centre's height, its font.
function dialLayout(w: number) {
  const r = w * 0.38;
  const cy = r + 4;
  const font = Math.max(8, Math.min(11, r * 0.5));
  const boxH = font * 1.32;
  return { r, cy, font, boxH, height: cy + r * 0.12 + boxH + 2 };
}
const dialHeight = (w: number) => dialLayout(w).height;

export function Dial({ w, n1, tla, reverser }: { w: number; n1: number; tla?: number; reverser: number }) {
  const { r, cy, font, boxH, height } = dialLayout(w);
  const cx = w * 0.42;
  const line = 1.5;
  const at = (n: number, rad: number): [number, number] => [
    cx + rad * Math.sin(deg2rad(angleFor(n))),
    cy - rad * Math.cos(deg2rad(angleFor(n))),
  ];
  const seg = (key: string, a: [number, number], b: [number, number], width: number, color: string) => (
    <Seg key={key} k={1} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} w={width} color={color} />
  );
  const text = n1.toFixed(1);
  const rev = reverser > 0;
  return (
    <View style={{ width: w, height }}>
      {/* 20 to 100%: the left and top quarters of a circle's border, which
          run from −135° to 45°, so the scale is drawn smooth. */}
      <View
        style={[
          styles.arc,
          {
            left: cx - r - line / 2,
            top: cy - r - line / 2,
            width: 2 * r + line,
            height: 2 * r + line,
            borderRadius: r + line / 2,
            borderWidth: line,
          },
        ]}
      />
      {seg("a100", at(100, r), at(104, r), line, C.white)}
      {seg("r1", at(104, r), at(107, r), 2.6, C.red)}
      {seg("r2", at(107, r), at(110, r), 2.6, C.red)}
      {[50, 100].map((n) => (
        <React.Fragment key={n}>
          {seg(`t${n}`, at(n, r), at(n, r * 0.78), line, C.white)}
          <Text
            style={[
              styles.dispText,
              {
                left: at(n, r * 0.55)[0] - 8,
                top: at(n, r * 0.55)[1] - font * 0.42,
                width: 16,
                fontSize: font * 0.72,
                color: C.white,
                textAlign: "center",
              },
            ]}
          >
            {n / 10}
          </Text>
        </React.Fragment>
      ))}
      {tla !== undefined && (
        <View style={[styles.tla, { left: at(tla, r)[0] - 3, top: at(tla, r)[1] - 3 }]} />
      )}
      {rev && (
        <Text
          style={[
            styles.dispText,
            styles.rev,
            {
              left: cx - r * 0.5,
              top: cy - r * 0.62,
              width: r,
              fontSize: font * 0.72,
              color: reverser >= 1 ? C.green : C.amber,
              borderColor: reverser >= 1 ? C.green : C.amber,
            },
          ]}
        >
          REV
        </Text>
      )}
      {seg("needle", at(n1, r * 0.12), at(n1, r * 1.08), 2.2, C.green)}
      <View
        style={[
          styles.readout,
          { left: cx - r * 0.25, top: cy + r * 0.12, width: text.length * 0.65 * font + 5, height: boxH },
        ]}
      >
        <Text style={[styles.dispText, { position: "relative", fontSize: font, lineHeight: boxH, color: C.green, fontFamily: FONT_BOLD }]}>
          {tightenDots(text, -font * 0.12)}
        </Text>
      </View>
    </View>
  );
}

// --- Memos -------------------------------------------------------------------

// Width of a line of B612 Mono text, allowing for glyph widths rounded up to
// whole device pixels at small sizes.
const textWidth = (chars: number, font: number) => chars * (0.65 * font + 0.5);

// An ECAM line: the label, dots, the value, at least 15 characters wide (the
// memo column's width); on two lines if it does not fit.
function dotted(label: string, value: string, font: number, width: number): string {
  const n = Math.max(15, label.length + value.length + 1);
  const one = label + ".".repeat(n - label.length - value.length) + value;
  return textWidth(one.length, font) <= width ? one : `${label}\n${value.padStart(n - 1, ".")}`;
}

// A line broken between its words into lines of `cols` characters at most
// (a word longer than that keeps its own line).
export function wrapWords(text: string, cols: number): string {
  const out: string[] = [];
  let cur = "";
  for (const w of text.split(" ")) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= cols) cur += ` ${w}`;
    else {
      out.push(cur);
      cur = w;
    }
  }
  if (cur) out.push(cur);
  return out.join("\n");
}

// The E/WD's colours for a failure's lines: titles and their notes amber,
// conditions white, actions cyan.
const ECAM_COLOR: Record<EcamLine["kind"], string> = { title: C.amber, note: C.amber, condition: C.white, action: C.cyan };

// The red warnings over the AUTO BRK pushbuttons while they last, then a
// failure's E/WD lines, as many as the column holds: when there are more,
// the E/WD's green arrow under the last.
export function Warnings({
  data,
  font,
  width,
  height,
  narrow = false,
}: {
  data: PanelData;
  font: number;
  width: number;
  height: number;
  // A column beside the PFD (a phone's portrait): a line too long for it
  // breaks between its words, a value goes under its label.
  narrow?: boolean;
}) {
  const lineH = font * 1.32;
  const line = { fontSize: font, lineHeight: lineH };
  const cols = Math.max(4, Math.floor(width / (0.65 * font + 0.5)));
  const fit1 = (t: string) => (narrow ? t.split("\n").map((l) => wrapWords(l, cols)).join("\n") : t);
  const valued = (label: string, value: string) =>
    !narrow
      ? dotted(label, value, font, width)
      : label.length + value.length + 1 > cols
        ? fit1(`${label}\n${value}`)
        : label + ".".repeat(cols - label.length - value.length) + value;
  // The warning on one line if it fits, otherwise split evenly in two.
  const warning = textWidth(17, font) <= width ? "L/G GEAR NOT DOWN" : "L/G GEAR\nNOT DOWN";
  const os = data.overspeed;
  const rows: { text: string; color: string }[] = [];
  if (os) {
    rows.push({ text: fit1("OVER SPEED"), color: C.red });
    rows.push({ text: valued(`-${os.limit}`, os.value), color: C.cyan });
  }
  if (data.gearNotDown) rows.push({ text: fit1(warning), color: C.red });
  for (const l of data.ecam ?? []) {
    rows.push({ text: l.value ? valued(l.text, l.value) : fit1(l.text), color: ECAM_COLOR[l.kind] });
  }
  // In lines (a row may break in two), the arrow taking the last.
  const fit = Math.max(2, Math.floor(height / lineH));
  const lines = (r: { text: string }) => r.text.split("\n").length;
  let shown = rows;
  if (rows.reduce((n, r) => n + lines(r), 0) > fit) {
    shown = [];
    let used = 0;
    for (const r of rows) {
      if (used + lines(r) > fit - 1) break;
      shown.push(r);
      used += lines(r);
    }
  }
  return (
    <View>
      {shown.map((r, i) => (
        <Text key={i} style={[styles.memo, line, { color: r.color }]}>
          {r.text}
        </Text>
      ))}
      {shown.length < rows.length && <OverflowArrow h={lineH} />}
    </View>
  );
}

// The E/WD's overflow arrow: more lines than it shows.
function OverflowArrow({ h }: { h: number }) {
  const w = h * 0.7;
  return (
    <View style={{ width: w, height: h, marginLeft: 1 }}>
      <Seg k={1} x1={w / 2} y1={h * 0.1} x2={w / 2} y2={h * 0.62} w={Math.max(1.4, h * 0.12)} color={C.green} />
      <FillTri k={1} x={w * 0.1} y={h * 0.55} w={w * 0.8} h={h * 0.38} dir="down" color={C.green} />
    </View>
  );
}

// --- AUTO BRK ----------------------------------------------------------------

type PbMode = Exclude<AutobrakeMode, "OFF">;
const PB_MODES: PbMode[] = ["LO", "MED", "MAX"];
// The pushbuttons' column at its narrowest.
const AUTOBRK_MIN_W = 88;

// One AUTO BRK pushbutton: DECEL over a boxed ON, lit as the mode is.
function PbButton({
  mode,
  data,
  unitW,
  unitH,
  font,
  onPress,
  hitSlop,
}: {
  mode: PbMode;
  data: PanelData;
  unitW: number;
  unitH: number;
  font: number;
  onPress?: (mode: PbMode) => void;
  hitSlop: { top: number; bottom: number; left: number; right: number };
}) {
  const on = data.autobrake === mode;
  const decel = on && data.decel;
  return (
    <Pressable
      onPress={() => {
        detent();
        onPress?.(mode);
      }}
      disabled={!onPress}
      hitSlop={hitSlop}
      accessibilityRole="switch"
      accessibilityLabel={`Auto brake ${mode}`}
      accessibilityState={{ checked: on }}
      style={({ pressed }) => [
        styles.pb,
        { width: unitW, height: unitH, borderRadius: Math.max(1.5, unitW * 0.06), transform: [{ scale: pressed ? 0.94 : 1 }] },
      ]}
    >
      <Text style={[styles.pbText, { fontSize: font, lineHeight: font * 1.15, color: decel ? AUTOBRK.decel : alpha(AUTOBRK.decel, AUTOBRK.unlit) }]}>
        DECEL
      </Text>
      <View
        style={[
          styles.pbOn,
          {
            width: unitW * 0.66,
            height: font * 1.45,
            marginTop: unitH * 0.1,
            borderColor: on ? AUTOBRK.on : alpha(AUTOBRK.on, AUTOBRK.unlit),
          },
        ]}
      >
        <Text style={[styles.pbText, { fontSize: font, lineHeight: font * 1.25, color: on ? AUTOBRK.on : alpha(AUTOBRK.on, AUTOBRK.unlit) }]}>
          ON
        </Text>
      </View>
    </Pressable>
  );
}

// The AUTO BRK pushbuttons (decided 18 Nov 2026, the user, from a picture
// of the A320's panel): LO and MED in one frame, MAX in its own, their
// legends above; each a black face with DECEL over a boxed ON. ON lights
// in the armed mode's button, DECEL on the ground while the aircraft
// decelerates at 80 % of its rate (sim/aircraft/systems.ts). A press arms
// the mode, or disarms it when it is the armed one. Each button's touch
// runs the strip's whole height.
export function AutobrakePanel({
  width,
  height,
  data,
  onPress,
}: {
  width: number;
  height: number;
  data: PanelData;
  onPress?: (mode: PbMode) => void;
}) {
  const border = 1;
  const pad = 2; // inside each frame
  const gap = 3; // LO to MED
  const frameGap = clamp(width * 0.06, 4, 12);
  const label = clamp(height * 0.21, 6.5, 11);
  const labelH = Math.ceil(label * 1.15);
  // The AUTO BRK caption over them where the strip is tall (an iPad).
  const caption = height >= 64 ? label : 0;
  const captionH = caption ? Math.ceil(caption * 1.3) : 0;
  // As wide as the column allows, but no wider than a button's shape (on
  // an iPad's long strip they sit in the middle of their column).
  const roomW = Math.max(12, (width - gap - frameGap - 4 * border - 4 * pad) / 3);
  const unitH = Math.max(12, Math.min(roomW * 0.95, height - captionH - labelH - 2 * border - 2 * pad));
  const unitW = Math.min(roomW, unitH * 1.7);
  const font = Math.min(unitW * 0.26, unitH * 0.27);
  const slopTop = captionH + labelH + border + pad + 4;
  const slopBottom = Math.max(4, height - captionH - labelH - 2 * border - 2 * pad - unitH) + 6;
  const unit = (mode: PbMode, i: number) => (
    <PbButton
      key={mode}
      mode={mode}
      data={data}
      unitW={unitW}
      unitH={unitH}
      font={font}
      onPress={onPress}
      hitSlop={{ top: slopTop, bottom: slopBottom, left: i === 1 ? gap / 2 : frameGap / 2, right: i === 0 ? gap / 2 : frameGap / 2 }}
    />
  );
  // Each legend on one line over its button, smaller where the button is
  // narrow (7 Dec 2026, the user: on a phone in landscape MED and MAX broke
  // into ME/D and MA/X); B612 Mono's advance is 0.65 of its size.
  const legendFont = Math.min(label, (unitW - 1) / (3 * 0.65));
  const legend = (mode: PbMode) => (
    <Text key={mode} style={[styles.pbLegend, { width: unitW, fontSize: legendFont, lineHeight: labelH }]} numberOfLines={1}>
      {mode}
    </Text>
  );
  const frame = { borderWidth: border, padding: pad, borderRadius: Math.max(2, unitW * 0.14) };
  return (
    <View style={{ width, height, justifyContent: "center", alignItems: "center" }}>
      {caption > 0 && (
        <Text style={[styles.pbLegend, { width, fontSize: caption, lineHeight: captionH }]}>AUTO BRK</Text>
      )}
      <View style={styles.pbRow}>
        <View>
          <View style={[styles.pbRow, { gap, paddingHorizontal: border + pad }]}>{PB_MODES.slice(0, 2).map(legend)}</View>
          <View style={[styles.pbRow, styles.pbFrame, frame, { gap }]}>{PB_MODES.slice(0, 2).map(unit)}</View>
        </View>
        <View style={{ marginLeft: frameGap }}>
          <View style={[styles.pbRow, { paddingHorizontal: border + pad }]}>{legend("MAX")}</View>
          <View style={[styles.pbRow, styles.pbFrame, frame]}>{unit("MAX", 2)}</View>
        </View>
      </View>
    </View>
  );
}

// The AUTO BRK pushbuttons, or the red warnings over them while they last.
function AutobrakeColumn({
  width,
  height,
  data,
  onPress,
}: {
  width: number;
  height: number;
  data: PanelData;
  onPress?: (mode: PbMode) => void;
}) {
  const ecam = (data.ecam?.length ?? 0) > 0;
  if (data.gearNotDown || data.overspeed || ecam) {
    const text = width - 3;
    // A failure's E/WD lines are longer ("NAV IAS DISCREPANCY") and more:
    // four to the column at least.
    const font = clamp(Math.min((text / (ecam ? 19 : 15) - 0.5) / 0.65, ecam ? height / (4 * 1.32) : 10), 7, 10);
    return (
      <View style={[styles.memos, { width, height }]}>
        <Warnings data={data} font={font} width={text} height={height} />
      </View>
    );
  }
  return <AutobrakePanel width={width} height={height} data={data} onPress={onPress} />;
}

// --- The strip ---------------------------------------------------------------

function Strip({
  width,
  height,
  data,
  memos = true,
  gearLights = false,
  levers = false,
  onAutobrake,
}: {
  width: number;
  height: number;
  data: PanelData;
  memos?: boolean; // the AUTO BRK column, where there is room for it
  onAutobrake?: (mode: PbMode) => void;
  // The full-width strip: flaps, the LDG GEAR lights, the memos, then N1 at
  // the right.
  gearLights?: boolean;
  // With gearLights, in the order of the levers under it (an iPad's
  // landscape, 14 Dec 2026: the thrust quadrant, the speedbrake, the flaps
  // and the gear): N1 at the left, the AUTO BRK column, then the flaps and
  // the LDG GEAR lights.
  levers?: boolean;
}) {
  const pad = 4;
  const innerH = height - 2 * pad;
  if (gearLights) {
    // On a taller strip (an iPad's) the displays grow with it.
    let flapsW = clamp(width * 0.22, 72, Math.max(104, innerH * 1.9));
    // (Over an iPad's levers the lights keep their place a little
    // narrower: the strip is the left console's, an iPad mini's 329 wide.)
    let lightsW = clamp(width * 0.17, levers ? 54 : 60, Math.max(76, innerH * 1.3));
    const dialW = clamp((width * 0.26 - 14) / 2, 38, Math.max(56, innerH * 0.95));
    const n1W = dialW * 2 + 14;
    // A narrow strip (a phone in landscape) keeps room for the AUTO BRK
    // pushbuttons: the LDG GEAR lights give way (the gear lever shows the
    // gear too) and the flaps display narrows. So they do for a failure's
    // E/WD lines.
    if (data.ecam?.length || width - 2 * pad - flapsW - lightsW - n1W - DIVIDER - 4 < AUTOBRK_MIN_W) {
      lightsW = 0;
      flapsW = clamp(width - 2 * pad - n1W - DIVIDER - 4 - AUTOBRK_MIN_W, 60, flapsW);
    }
    const memoW = width - 2 * pad - flapsW - lightsW - n1W - DIVIDER - 4;
    const flaps = <FlapsDisplay key="flaps" w={flapsW} h={innerH} data={data} />;
    const lights =
      lightsW > 0 ? (
        <View key="lights" style={[styles.lights, { width: lightsW }]}>
          <GearLights width={lightsW - 4} gearPos={data.gearPos} />
        </View>
      ) : null;
    const autobrake = <AutobrakeColumn key="abrk" width={memoW} height={innerH} data={data} onPress={onAutobrake} />;
    const n1 = (
      <View key="n1" style={[styles.n1, { width: n1W }, levers ? { marginRight: 4 } : { marginLeft: 4 }]}>
        <Dial w={dialW} n1={data.n1Pct} tla={data.tlaN1Pct} reverser={data.reverser} />
        <View style={styles.n1Label}>
          <Text style={[styles.dispText, { position: "relative", fontSize: 9, color: C.white }]}>N1</Text>
          <Text style={[styles.dispText, { position: "relative", fontSize: 9, color: C.cyan }]}>%</Text>
        </View>
        <Dial w={dialW} n1={data.n1Pct} tla={data.tlaN1Pct} reverser={data.reverser} />
      </View>
    );
    const divider = <View key="divider" style={styles.divider} />;
    return (
      <View style={[styles.strip, DISPLAY, { width, height, padding: pad }]}>
        {levers ? [n1, autobrake, divider, flaps, lights] : [flaps, lights, divider, autobrake, n1]}
      </View>
    );
  }
  const flapsW = memos ? clamp(width * 0.27, 72, 104) : clamp(width * 0.42, 72, 120);
  const dialW = memos
    ? clamp((width * 0.35 - 14) / 2, 38, 64)
    : Math.min(64, (width - flapsW - 2 * pad - DIVIDER - 14) / 2);
  const n1W = dialW * 2 + 14;
  const memoW = width - flapsW - n1W - 2 * pad - 2 * DIVIDER;
  return (
    <View style={[styles.strip, DISPLAY, { width, height, padding: pad }]}>
      <FlapsDisplay w={flapsW} h={innerH} data={data} />
      <View style={styles.divider} />
      <View style={[styles.n1, { width: n1W }]}>
        <Dial w={dialW} n1={data.n1Pct} tla={data.tlaN1Pct} reverser={data.reverser} />
        <View style={styles.n1Label}>
          <Text style={[styles.dispText, { position: "relative", fontSize: 9, color: C.white }]}>N1</Text>
          <Text style={[styles.dispText, { position: "relative", fontSize: 9, color: C.cyan }]}>%</Text>
        </View>
        <Dial w={dialW} n1={data.n1Pct} tla={data.tlaN1Pct} reverser={data.reverser} />
      </View>
      {memos && (
        <>
          <View style={styles.divider} />
          <AutobrakeColumn width={memoW} height={innerH} data={data} onPress={onAutobrake} />
        </>
      )}
    </View>
  );
}

// Redrawn only when what it shows changes.
export const EcamStrip = React.memo(Strip, sameProps);

// --- Beside the PFD -----------------------------------------------------------

// A phone's portrait (21 Dec 2026, the user, on a screenshot: the strip's
// instruments "on the sides of the PFD"): the strip in two display columns
// either side of the PFD, each as wide as the room the PFD leaves. On the
// left the flaps over the LDG GEAR lights, then the red warnings and a
// failure's E/WD lines while they last, and at the foot the N1 dials one
// over the other (on the right until 25 Dec 2026, the user); on the right
// the AUTO BRK pushbuttons one over the other (LO and MED in one frame, MAX
// in its own), as tall as they need (autobrakeColumnHeight): the landing
// gear lever stands under them.
function Column({
  side,
  width,
  height,
  data,
  onAutobrake,
}: {
  side: "left" | "right";
  width: number;
  height: number;
  data: PanelData;
  onAutobrake?: (mode: PbMode) => void;
}) {
  const inner = width - 2 * COLUMN_PAD;
  if (side === "left") {
    // As on the strip, the LDG GEAR lights give way to a failure's E/WD
    // lines (the gear lever shows the gear too), and the flaps shorten.
    const ecam = (data.ecam?.length ?? 0) > 0;
    const flapsH = ecam ? 48 : clamp(inner * 1.35, 48, 84);
    const lightsH = ecam ? 0 : gearLightsHeight(inner);
    const warned = data.gearNotDown || data.overspeed !== null || ecam;
    const font = 7;
    const n1H = 2 * dialHeight(inner) + N1_LABEL_H;
    const memoH = height - 2 * COLUMN_PAD - 2 - flapsH - lightsH - n1H - 2 * RULE_H;
    return (
      <View style={[styles.column, DISPLAY, { width, height, padding: COLUMN_PAD }]}>
        <FlapsDisplay w={inner} h={flapsH} data={data} />
        <View style={[styles.rule, { width: inner }]} />
        {!ecam && <GearLights width={inner} gearPos={data.gearPos} />}
        <View style={[styles.columnMemos, { width: inner }]}>
          {warned && memoH > 2 * font && <Warnings data={data} font={font} width={inner - 1} height={memoH} narrow />}
        </View>
        <View style={[styles.rule, { width: inner }]} />
        <Dial w={inner} n1={data.n1Pct} tla={data.tlaN1Pct} reverser={data.reverser} />
        <View style={styles.n1Row}>
          <Text style={[styles.dispText, { position: "relative", fontSize: 9, color: C.white }]}>N1 </Text>
          <Text style={[styles.dispText, { position: "relative", fontSize: 9, color: C.cyan }]}>%</Text>
        </View>
        <Dial w={inner} n1={data.n1Pct} tla={data.tlaN1Pct} reverser={data.reverser} />
      </View>
    );
  }
  return (
    <View style={[styles.column, DISPLAY, { width, height, padding: COLUMN_PAD }]}>
      <AutobrakeStack width={inner} data={data} onPress={onAutobrake} />
    </View>
  );
}

const COLUMN_PAD = 4;
const COLUMN_GAP = 4;
const RULE_H = 2 * COLUMN_GAP + 1;
const N1_LABEL_H = 14;

function stackLayout(width: number) {
  const border = 1;
  const pad = 2;
  const gap = 3;
  const unitW = Math.max(16, width - 2 * border - 2 * pad);
  const unitH = Math.round(clamp(unitW * 0.62, 18, 30));
  const label = clamp(unitW * 0.2, 6.5, 9);
  const labelH = Math.ceil(label * 1.15);
  const height = labelH + 2 * COLUMN_GAP + 3 * (labelH + unitH) + gap + 4 * (border + pad);
  return { border, pad, gap, unitW, unitH, label, labelH, height };
}

// The right column's height for its width: the AUTO BRK pushbuttons and the
// display's edge round them.
export const autobrakeColumnHeight = (width: number) => stackLayout(width - 2 * COLUMN_PAD - 2).height + 2 * COLUMN_PAD + 4;

// The AUTO BRK pushbuttons one over the other: the caption, LO and MED in
// one frame, MAX in its own, each legend over its button.
function AutobrakeStack({ width, data, onPress }: { width: number; data: PanelData; onPress?: (mode: PbMode) => void }) {
  const { border, pad, gap, unitW, unitH, label, labelH } = stackLayout(width);
  const font = Math.min(unitW * 0.2, unitH * 0.27);
  const frame = { borderWidth: border, padding: pad, borderRadius: Math.max(2, unitW * 0.12) };
  const item = (mode: PbMode) => (
    <View key={mode} style={{ alignItems: "center" }}>
      <Text style={[styles.pbLegend, { width: unitW, fontSize: label, lineHeight: labelH }]} numberOfLines={1}>
        {mode}
      </Text>
      <PbButton
        mode={mode}
        data={data}
        unitW={unitW}
        unitH={unitH}
        font={font}
        onPress={onPress}
        hitSlop={{ top: labelH, bottom: 2, left: pad + border + 2, right: pad + border + 2 }}
      />
    </View>
  );
  return (
    <View style={{ width, alignItems: "center", gap: COLUMN_GAP }}>
      <Text style={[styles.pbLegend, { width, fontSize: label, lineHeight: labelH }]} numberOfLines={1}>
        AUTO BRK
      </Text>
      <View style={[styles.pbFrame, frame, { gap }]}>{(["LO", "MED"] as PbMode[]).map(item)}</View>
      <View style={[styles.pbFrame, frame]}>{item("MAX")}</View>
    </View>
  );
}

// Redrawn only when what it shows changes.
export const EcamColumn = React.memo(Column, sameProps);

const styles = StyleSheet.create({
  strip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#0b0f14",
    borderTopColor: "#2a323d", // its rim lit along the top (21 Dec 2026, the three-dimensional cockpit)
    boxShadow:
      "0px 1px 0px rgba(255, 255, 255, 0.16), 0px 4px 10px rgba(0, 0, 0, 0.55), inset 0px 2px 6px rgba(0, 0, 0, 0.6)",
    overflow: "hidden",
  },
  divider: {
    width: 1,
    alignSelf: "stretch",
    marginHorizontal: (DIVIDER - 1) / 2,
    backgroundColor: C.line,
  },
  n1: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  column: {
    alignItems: "center",
    justifyContent: "flex-start",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#0b0f14",
    borderTopColor: "#2a323d",
    boxShadow:
      "0px 1px 0px rgba(255, 255, 255, 0.16), 0px 4px 10px rgba(0, 0, 0, 0.55), inset 0px 2px 6px rgba(0, 0, 0, 0.6)",
    overflow: "hidden",
  },
  rule: {
    height: 1,
    marginVertical: COLUMN_GAP,
    backgroundColor: C.line,
  },
  columnMemos: {
    flex: 1,
    justifyContent: "center",
    overflow: "hidden",
  },
  n1Row: {
    flexDirection: "row",
    alignItems: "center",
    height: N1_LABEL_H,
  },
  n1Label: {
    alignItems: "center",
    marginTop: -6,
  },
  memos: {
    paddingLeft: 2,
    justifyContent: "center",
  },
  lights: {
    alignItems: "center",
    justifyContent: "center",
  },
  dispText: {
    position: "absolute",
    fontFamily: FONT,
    includeFontPadding: false,
  },
  confText: {
    left: 0,
    textAlign: "center",
    fontFamily: FONT_BOLD,
  },
  rev: {
    textAlign: "center",
    borderWidth: 1,
  },
  arc: {
    position: "absolute",
    borderLeftColor: C.white,
    borderTopColor: C.white,
    borderRightColor: "transparent",
    borderBottomColor: "transparent",
  },
  tla: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: 1.3,
    borderColor: C.white,
  },
  readout: {
    position: "absolute",
    borderWidth: 1,
    borderColor: "#59626d",
    borderRadius: 2,
    backgroundColor: "#0a0c0f",
    alignItems: "center",
    justifyContent: "center",
  },
  memo: {
    fontFamily: FONT,
    includeFontPadding: false,
  },
  pbRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  pbFrame: {
    borderColor: AUTOBRK.legend,
  },
  pb: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: AUTOBRK.face,
    borderWidth: 1,
    borderColor: AUTOBRK.faceEdge,
  },
  pbText: {
    fontFamily: FONT_BOLD,
    includeFontPadding: false,
    textAlign: "center",
  },
  pbOn: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  pbLegend: {
    color: AUTOBRK.legend,
    fontFamily: FONT_BOLD,
    textAlign: "center",
    includeFontPadding: false,
  },
});
