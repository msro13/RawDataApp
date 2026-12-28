// The debrief's picture of the flight (ProfileChart.tsx draws it): the
// height against the time since the engine failed, the two heights the
// procedure turns on, and the moments that count, where they were flown.
// Pure geometry and words, tested in components/__tests__/efato.test.ts.
import { crosses, overlaps, type Label, type Point } from "@/components/flightgame/landing/runwayTrace";
import type { EfatoWorld, Moment, Sample } from "@/sim/efato/game";
import type { EfatoScore, Judged } from "@/sim/efato/score";
import { engineNo, TAKEOFF } from "@/sim/efato/technique";

// An item of the debrief: all its points, some, or less than half.
export type Tone = "good" | "fair" | "poor" | "info";
export const toneOf = (i: Pick<Judged, "points" | "of">): Tone => (i.points >= i.of ? "good" : i.points * 2 >= i.of ? "fair" : "poor");

export type FlightMoment = Moment & {
  key: string;
  said: string; // in full, under a finger
  label?: string; // on the picture: the few the procedure turns on
  quiet?: boolean; // not judged: read under a finger only, no dot
  tone: Tone;
};

export function momentsOf(w: EfatoWorld, score: EfatoScore): FlightMoment[] {
  const { marks: m, ecam: e, plan } = w;
  const no = engineNo(plan.side);
  const tone = (id: string): Tone => {
    const item = score.items.find((i) => i.id === id);
    return item ? toneOf(item) : "info";
  };
  const all: (Omit<FlightMoment, keyof Moment> & { at: Moment | null })[] = [
    { key: "fail", at: m.fail, said: `Engine ${no} fails`, tone: "info", quiet: true },
    { key: "liftoff", at: m.liftoff, said: "Airborne", tone: "info", quiet: true },
    { key: "gear", at: m.gear, said: "Gear up", tone: tone("gear") },
    { key: "ap", at: m.ap, said: "AP engaged", tone: tone("ap"), label: "AP" },
    { key: "mayday", at: m.mayday, said: "Mayday", tone: tone("mayday") },
    { key: "ecam", at: m.ecam, said: "ECAM actions", tone: tone("ecam"), label: "ECAM" },
    { key: "secured", at: e.secured, said: "Engine secured", tone: tone("engine") === "good" ? tone("secure") : tone("engine"), label: "Secured" },
    { key: "level", at: m.level, said: "Level off", tone: tone("level"), label: "Level off" },
    { key: "flaps1", at: m.flaps1, said: "Flaps 1", tone: tone("flaps") },
    { key: "flaps0", at: m.flaps0, said: "Flaps 0", tone: tone("flaps") },
    { key: "climb", at: m.climb, said: "Open climb", tone: tone("climb"), label: "Climb" },
    { key: "mct", at: m.mct, said: "MCT set", tone: tone("climb"), quiet: true },
    { key: "afterTo", at: m.afterTo, said: "After take-off checklist", tone: tone("status") },
  ];
  return all.flatMap(({ at, ...rest }) => (at ? [{ ...rest, t: at.t, ft: at.ft, kt: at.kt }] : [])).sort((x, y) => x.t - y.t);
}

// ---- The picture ----

export const PLOT_H = 168;
export const AXIS_H = 18; // the minutes, under it
const PAD = { left: 6, right: 8, top: 22 };
const STEP_PX = 3; // no shorter strokes
const LABEL_H = 15;
// The labels' 12 pt words, allowing for capitals.
const widthOf = (text: string) => Math.ceil([...text].reduce((w, c) => w + (/[A-Z]/.test(c) ? 9 : 6.8), 3));

export type Named = { at: Label; text: string };
export type Profile = {
  line: Point[];
  x: (t: number) => number;
  y: (ft: number) => number;
  dots: (FlightMoment & Point)[];
  labels: (Named & { key: string })[];
  // The heights the manuals turn on, each with its name.
  levels: (Named & { key: string; y: number })[];
  fail: (Named & { x: number }) | null; // the failure, a line down the picture
  minutes: { x: number; text: string }[];
  from: number; // the failure's time, or the start's
};

export function profileOf(trace: readonly Sample[], moments: readonly FlightMoment[], width: number): Profile | null {
  if (trace.length < 2) return null;
  const t0 = trace[0].t;
  const t1 = trace[trace.length - 1].t;
  const top = Math.max(TAKEOFF.eoAccFt + 200, ...trace.map((s) => s.ft));
  const x = (t: number) => PAD.left + ((t - t0) / (t1 - t0)) * (width - PAD.left - PAD.right);
  const y = (ft: number) => PLOT_H - (Math.max(0, ft) / top) * (PLOT_H - PAD.top);
  const line: Point[] = [];
  trace.forEach((s, i) => {
    const p = { x: x(s.t), y: y(s.ft) };
    const last = line[line.length - 1];
    if (!last || p.x - last.x >= STEP_PX || i === trace.length - 1) line.push(p);
  });
  const inside = (l: Label) => l.x >= 0 && l.x + l.w <= width && l.y >= 0 && l.y + l.h <= PLOT_H;

  const failed = moments.find((m) => m.key === "fail");
  let fail: Profile["fail"] = null;
  if (failed) {
    const w = widthOf(failed.said);
    const fx = x(failed.t);
    const right: Label = { x: fx + 6, y: 0, w, h: LABEL_H, align: "left" };
    fail = { x: fx, text: failed.said, at: inside(right) ? right : { ...right, x: fx - 6 - w, align: "right" } };
  }

  // What each height is for, unless its moment on the line says it.
  const named = (key: string, name: string) => (moments.some((m) => m.key === key) ? "" : `, ${name}`);
  const levels = [
    { key: "ecam", ft: TAKEOFF.ecamMinFt, text: `${TAKEOFF.ecamMinFt} ft${named("ecam", "ECAM")}` },
    { key: "acc", ft: TAKEOFF.eoAccFt, text: `${TAKEOFF.eoAccFt.toLocaleString("en-US")} ft${named("level", "level off")}` },
  ].map(({ key, ft, text }) => {
    const w = widthOf(text);
    const at = y(ft);
    const right: Label = { x: width - PAD.right - w, y: at - LABEL_H - 1, w, h: LABEL_H, align: "right" };
    const left: Label = { ...right, x: PAD.left, align: "left" };
    // Clear of the line flown and of the failure's.
    const free = (l: Label) => !crosses(l, line) && !(fail && fail.x > l.x - 4 && fail.x < l.x + l.w + 2);
    const places = [...(fail ? [{ ...left, x: fail.x + 6 }] : []), left, right, { ...right, y: at + 5 }];
    return { key, y: at, text, at: places.find(free) ?? left };
  });

  // A dot's name beside it: over its left, or under its right, where a
  // climb leaves room; one with none is read under a finger.
  const dots = moments.filter((m) => !m.quiet).map((m) => ({ ...m, x: x(m.t), y: y(m.ft) }));
  const labels: Profile["labels"] = [];
  for (const d of dots) {
    if (!d.label) continue;
    const w = widthOf(d.label);
    const h = LABEL_H;
    const places: Label[] = [
      { x: d.x - 6 - w, y: d.y - h - 3, w, h, align: "right" },
      { x: d.x + 9, y: d.y + 3, w, h, align: "left" },
      { x: d.x + 9, y: d.y - 3, w, h, align: "left" },
      { x: d.x - w / 2, y: d.y - h - 9, w, h, align: "center" },
      { x: d.x - w / 2, y: d.y + 9, w, h, align: "center" },
      { x: d.x - w, y: d.y + 14, w, h, align: "right" },
      { x: d.x + 5, y: d.y - h - 15, w, h, align: "left" },
      { x: d.x - w - 5, y: d.y + 17, w, h, align: "right" },
    ];
    const taken: Label[] = [
      ...levels.map((l) => l.at),
      ...labels.map((l) => l.at),
      ...(fail ? [fail.at, { x: fail.x - 2, y: 0, w: 4, h: PLOT_H, align: "center" as const }] : []),
      ...dots.filter((o) => o.key !== d.key).map((o): Label => ({ x: o.x - 6, y: o.y - 6, w: 12, h: 12, align: "center" })),
    ];
    const at = places.find((l) => inside(l) && !crosses(l, line) && !taken.some((t) => overlaps(l, t)));
    if (at) labels.push({ key: d.key, text: d.label, at });
  }

  const from = failed?.t ?? t0;
  const minutes: Profile["minutes"] = [];
  for (let n = 1; from + n * 60 < t1; n++) minutes.push({ x: x(from + n * 60), text: n === 1 ? "1 min" : `${n}` });
  return { line, x, y, dots, labels, levels, fail, minutes, from };
}

// ---- Under a finger ----

export type Reading = Point & { clock: string; ft: string; kt: string; said: string | null };
const NEAR_PX = 7; // of a moment

const clockOf = (s: number) => `${s < 0 ? "−" : "+"}${Math.floor(Math.abs(s) / 60)}:${String(Math.floor(Math.abs(s) % 60)).padStart(2, "0")}`;

// The flight at a place across the picture: on a moment when one is near.
export function readingAt(p: Profile, trace: readonly Sample[], moments: readonly FlightMoment[], px: number): Reading {
  const off = (m: FlightMoment) => Math.abs(p.x(m.t) - px);
  const near = moments.reduce<FlightMoment | null>((best, m) => (off(m) <= NEAR_PX && (!best || off(m) < off(best)) ? m : best), null);
  const s: Sample = near ?? trace.reduce((best, o) => (Math.abs(p.x(o.t) - px) < Math.abs(p.x(best.t) - px) ? o : best), trace[0]);
  return {
    x: p.x(s.t),
    y: p.y(s.ft),
    clock: clockOf(s.t - p.from),
    ft: `${Math.max(0, Math.round(s.ft)).toLocaleString("en-US")} ft`,
    kt: `${Math.round(s.kt)} kt`,
    said: near?.said ?? null,
  };
}

// The picture in words, for VoiceOver.
export function profileLabel(moments: readonly FlightMoment[]): string {
  const from = moments.find((m) => m.key === "fail")?.t ?? 0;
  const said = moments.filter((m) => m.label || m.key === "fail").map((m) => `${m.said} at ${Math.max(0, Math.round(m.ft))} feet, ${Math.round(m.t - from)} seconds`);
  return `The height flown, from the failure. ${said.join(". ")}.`;
}
