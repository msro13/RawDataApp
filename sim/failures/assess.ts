// The debrief after a failure: each memory item with its time or what was
// done, then how the aircraft came out of it, scored as the landing report
// is (sim/game/score.ts: 100 less the points lost; a crash is 0). The bands
// are the game's estimates.
import { beyond, scoreOf, sinkItem, verdict, type ReportItem, type Verdict } from "../game/score";
import { DRILLS, precautionMiss, precautionsDone, WS_AHEAD_NOT_FLOWN, WS_AHEAD_PRECAUTIONS } from "./catalog";
import type { ItemSpec, ItemState } from "./check";
import type { EgpwsRun, FailureRun, GpwsRun, SpeedRun, StallRun } from "./engine";
import { SPEED_MSA_FT } from "./airdata";
import { OVERSPEED_KT } from "../aircraft/warnings";
import { ALIM_FT, EXCESS_FPM, TA_MANOEUVRE_FPM, type TcasRun } from "./tcas";
import { RA_GREEN_TOP_FPM } from "../world/traffic";
import { CALLOUT_TEXT, type FailureId } from "./types";
import { LOW_GS_KT, MAX_BRK_PSI, MAX_BRK_TOLERANCE_PSI, type BrakeRun } from "./brakes";
import { MALE_36_LDA_M } from "../world/runways";

export type FailureReport = {
  failure: FailureId; // the drill whose items were asked for
  // W/S AHEAD that stayed amber: its precautions, scored on their own
  // (since 1 Dec 2026; its best is kept apart from the warning's).
  variant?: "caution";
  title: string; // "WINDSHEAR"
  score: number;
  grade: string;
  crashed: boolean;
  items: ReportItem[];
};

export function failureGrade(score: number): string {
  if (score >= 90) return "Textbook";
  if (score >= 75) return "Good";
  if (score >= 60) return "Satisfactory";
  if (score >= 40) return "Marginal";
  return "Unsafe";
}

const secs = (t: number) => `${t.toFixed(1)} s`;
const ft = (v: number) => `${Math.round(v).toLocaleString("en-GB")} ft`;

// A reach item: good within goodS, fair within fairS, poor later or never;
// late loses in proportion up to the item's points.
function reachItem(sp: ItemSpec, st: ItemState, label: string, none: string): ReportItem {
  const pts = sp.points ?? 0;
  const good = sp.goodS ?? 2;
  const fair = sp.fairS ?? 2 * good;
  if (st.doneT === null) return { label, value: none, verdict: "poor", lost: pts, ref: sp.ref };
  const t = st.doneT;
  return {
    label,
    value: secs(t),
    verdict: verdict(t, [0, good], [0, fair]),
    lost: t <= good ? 0 : Math.min(pts, (pts * (t - good)) / Math.max(fair - good, 0.1) / 2),
    ref: sp.ref,
  };
}

function itemOf(sp: ItemSpec, st: ItemState | undefined, run: FailureRun): ReportItem | null {
  // As the QRH prints a line: the item, dots, the action.
  const label = sp.id === "callout" ? `"${sp.value}"` : `${sp.item} .... ${sp.value}`;
  const ref = sp.ref;
  const info = (value: string): ReportItem => ({ label, value, verdict: "info", lost: 0, ref });
  if (!st) return null;
  if (!st.applies) return info("not engaged");
  switch (sp.kind) {
    case "info":
      return info("not checked");
    case "reach":
      if (sp.id === "callout") {
        // One call: a wrong one, named, costs the callout's points.
        const rightCall = run.onsetBy ? DRILLS[run.onsetBy].callout : null;
        if (run.called !== null && run.called !== rightCall) {
          return { label, value: `"${CALLOUT_TEXT[run.called]}" called`, verdict: "poor", lost: sp.points ?? 0, ref };
        }
        return reachItem(sp, st, label, "not made");
      }
      return reachItem(sp, st, label, sp.id === "toga" ? "not set" : "not done");
    case "keep":
      return st.broken
        ? {
            label,
            value: sp.id === "ap" ? "disconnected" : "changed in the shear",
            verdict: "poor",
            lost: sp.points ?? 0,
            ref,
          }
        : { label, value: sp.id === "ap" ? "kept on" : "unchanged", verdict: "good", lost: 0, ref };
    case "measure":
      return measureItem(sp, label, run);
  }
}

function measureItem(sp: ItemSpec, label: string, run: FailureRun): ReportItem {
  const pts = sp.points ?? 0;
  const ref = sp.ref;
  switch (sp.id) {
    case "srs": {
      if (run.srsN <= 0) return { label, value: "no TOGA", verdict: "poor", lost: pts, ref };
      const mean = run.srsErrSum / run.srsN;
      return {
        label,
        value: `pitch within ${mean.toFixed(1)}° of the FD`,
        verdict: verdict(mean, [0, 3], [0, 6]),
        lost: beyond(mean, 0, 3, pts / 6, pts),
        ref,
      };
    }
    case "recover": {
      const ok = run.vsFpm > 0 && !run.crashed && run.tdT === null;
      return ok
        ? { label, value: `climbing at ${Math.round(run.vsFpm / 100) * 100} fpm`, verdict: "good", lost: 0, ref }
        : { label, value: run.tdT !== null ? "landed in the shear" : "not climbing", verdict: "poor", lost: pts, ref };
    }
    case "avoid":
      return run.shearEntered
        ? { label, value: "flown into the shear", verdict: "poor", lost: pts, ref }
        : { label, value: "avoided", verdict: "good", lost: 0, ref };
    // The go-around's configuration, provided the shear is not entered
    // (PRO-ABN-80 p.408): in it, the configuration stays.
    case "flaps": {
      const f = run.flapsStep;
      if (f === null) {
        return run.shearEntered
          ? { label, value: "kept (in the shear)", verdict: "info", lost: 0, ref }
          : { label, value: "not retracted", verdict: "poor", lost: pts, ref };
      }
      if (f.inShear) return { label, value: "retracted in the shear", verdict: "poor", lost: pts, ref };
      if (f.steps > 1) return { label, value: `${f.steps} steps at ${secs(f.t)}`, verdict: "fair", lost: pts / 2, ref };
      return { label, value: `one step at ${secs(f.t)}`, verdict: "good", lost: 0, ref };
    }
    case "gear": {
      const g = run.gearUp;
      if (g === null) {
        return run.shearEntered
          ? { label, value: "kept (in the shear)", verdict: "info", lost: 0, ref }
          : { label, value: "not raised", verdict: "poor", lost: pts, ref };
      }
      if (g.inShear) return { label, value: "raised in the shear", verdict: "poor", lost: pts, ref };
      if (!g.climbing) return { label, value: "raised before positive climb", verdict: "poor", lost: pts, ref };
      return { label, value: `up at ${secs(g.t)}`, verdict: "good", lost: 0, ref };
    }
    default:
      return { label, value: "–", verdict: "info", lost: 0, ref };
  }
}

// How low the escape took the aircraft: in the shear the lowest height
// (good at or above 150 ft, fair above 75 ft); ahead of it the height lost after the alert
// (good within 150 ft).
function heightItem(run: FailureRun): ReportItem {
  const min = Number.isFinite(run.minRaFt) ? run.minRaFt : run.onsetRaFt;
  if (run.onsetBy === "WS_AHEAD") {
    const lost = Math.max(0, run.onsetRaFt - min);
    return {
      label: "Height lost",
      value: ft(lost),
      verdict: verdict(lost, [0, 150], [0, 300]),
      lost: beyond(lost, 0, 150, 0.06, 15),
    };
  }
  return {
    label: "Lowest height",
    value: `${ft(min)} RA`,
    verdict: verdict(min, [150, Infinity], [75, Infinity]),
    lost: beyond(min, 150, Infinity, 0.2, 15),
  };
}

// The W/S AHEAD amber precautions as they stood at the gate (QRH p.114):
// in a run that turned red they weigh little, in one that stayed a caution
// they are the drill.
function precautionItems(run: FailureRun, caution: boolean): ReportItem[] {
  const g = run.gate;
  if (g === null) return [];
  const at = run.onsetT !== null ? "at the warning" : `at ${ft(run.gateRaFt)}`;
  const done = precautionsDone(g);
  const items: ReportItem[] = WS_AHEAD_PRECAUTIONS.map((p) => {
    const pts = caution ? p.pointsCaution : p.points;
    const label = `${p.item} .... ${p.value}`;
    return done[p.id]
      ? { label, value: `done ${at}`, verdict: "good", lost: 0, ref: p.ref }
      : { label, value: `${precautionMiss(p.id, g)} ${at}`, verdict: "poor", lost: pts, ref: p.ref };
  });
  return caution
    ? [...WS_AHEAD_NOT_FLOWN.map((n): ReportItem => ({ label: `${n.item} .... ${n.value}`, value: "not flown here", verdict: "info", lost: 0, ref: n.ref })), ...items]
    : items;
}

// A W/S AHEAD that stayed amber: the precautions, then the landing or the
// go-around flown instead (delaying the landing, as the QRH allows).
function cautionReport(run: FailureRun): FailureReport {
  const items: ReportItem[] = precautionItems(run, true);
  if (run.cautionTogaT !== null && run.tdT === null) {
    items.push({ label: "GO-AROUND (delay the landing)", value: "flown", verdict: "good", lost: 0, ref: "QRH p.114" });
  } else if (run.tdSinkFpm !== null) {
    items.push(sinkItem(run.tdSinkFpm, "Touchdown"));
  } else {
    items.push({ label: "Landing", value: "not made", verdict: "info", lost: 0 });
  }
  const crashed = run.crashed;
  if (crashed) items.push({ label: "Ground contact", value: crashValue(run), verdict: "poor", lost: 100 });
  const score = scoreOf(items, crashed);
  return {
    failure: "WS_AHEAD",
    variant: "caution",
    title: "WINDSHEAR AHEAD (caution)",
    score,
    grade: crashed ? "Crash" : failureGrade(score),
    crashed,
    items,
  };
}

const crashValue = (run: FailureRun) => (run.shortOfRunway ? "short of the runway" : "crash");

// ---- The TCAS drill ----

const fpm = (v: number) => `${(Math.round(v / 100) * 100).toLocaleString("en-GB")} fpm`;

// A time since the RA: good within goodS, fair within fairS, else poor, as
// a reach item; done before the RA (the AP off at the TA) counts as at once.
function sinceRa(sp: ItemSpec, t: number | null, label: string, none: string): ReportItem {
  return reachItem(sp, { applies: true, doneT: t, broken: false }, label, none);
}

function tcasItem(sp: ItemSpec, st: ItemState | undefined, tc: TcasRun, run: FailureRun): ReportItem | null {
  const label = sp.id === "callout" ? `"${sp.value}"` : `${sp.item} .... ${sp.value}`;
  const ref = sp.ref;
  const pts = sp.points ?? 0;
  const info = (value: string): ReportItem => ({ label, value, verdict: "info", lost: 0, ref });
  const ra = tc.raT !== null;
  switch (sp.id) {
    case "callout":
      return itemOf(sp, st, run);
    case "taNoManoeuvre": {
      const moved = tc.togaBeforeRa || tc.taDevFpm > TA_MANOEUVRE_FPM;
      if (!moved) return { label, value: "none", verdict: "good", lost: 0, ref };
      return {
        label,
        value: tc.togaBeforeRa ? "TOGA set on the TA" : `V/S changed ${fpm(tc.taDevFpm)} on the TA`,
        verdict: "poor",
        lost: pts,
        ref,
      };
    }
    case "apOff":
      if (!ra) return info("no RA");
      if (!tc.apAtRa) return info(tc.apOffT === 0 ? "off before the RA" : "not engaged");
      return sinceRa(sp, tc.apOffT, label, "kept on");
    case "fdsOff":
      if (!ra) return info("no RA");
      if (!tc.fdsAtRa) return info("off before the RA");
      return sinceRa(sp, tc.fdsOffT, label, "kept on");
    case "green":
      if (!ra) return info("no RA");
      return sinceRa(sp, tc.greenT, label, "not reached");
    case "red": {
      if (!ra) return info("no RA");
      const over = tc.maxVsFpm - RA_GREEN_TOP_FPM;
      const excessive = over > EXCESS_FPM;
      const red = tc.redS;
      if (red < 1 && !excessive) return { label, value: "in the green", verdict: "good", lost: 0, ref };
      const value = [red >= 1 ? `${red.toFixed(0)} s in the red` : "", excessive ? `up to ${fpm(tc.maxVsFpm)}` : ""]
        .filter(Boolean)
        .join(", ");
      const fair = red < 4 && over <= 2 * EXCESS_FPM;
      return { label, value, verdict: fair ? "fair" : "poor", lost: fair ? pts / 2 : pts, ref };
    }
    case "warnings":
      if (tc.alphaProtS > 0) return { label, value: `α-prot ${secs(tc.alphaProtS)}`, verdict: "fair", lost: 0, ref };
      return { label, value: "none", verdict: "good", lost: 0, ref };
    case "atc":
      return info("not flown here");
    case "goAround":
      if (!ra) return info("no RA");
      if (tc.sense !== "CLIMB") return info("DESCEND RA");
      return sinceRa(sp, tc.togaT, label, "not flown");
    case "resume":
      return info(tc.clearT !== null ? "clear of conflict" : "not reached");
    default:
      return info("–");
  }
}

// The separation at the closest point, against the RA's aim (ALIM): good at
// or above it, fair from half of it; a collision is a crash.
function separationItem(tc: TcasRun): ReportItem {
  const sep = Number.isFinite(tc.sepAtCpaFt) ? tc.sepAtCpaFt : 0;
  const range = Number.isFinite(tc.minRangeM) ? tc.minRangeM : 0;
  return {
    label: "Vertical separation at the closest point",
    value: `${ft(sep)}, ${(range / 1852).toFixed(2)} NM apart`,
    verdict: verdict(sep, [ALIM_FT, Infinity], [ALIM_FT / 2, Infinity]),
    lost: beyond(sep, ALIM_FT, Infinity, 20 / ALIM_FT, 20),
    ref: "FCTM SI-060 p.332",
  };
}

function tcasReport(run: FailureRun): FailureReport {
  const drill = DRILLS.TCAS_RA;
  const tc = run.tcas!;
  const items: ReportItem[] = [];
  for (const sp of drill.items) {
    const it = tcasItem(sp, run.items[sp.id], tc, run);
    if (it) items.push(it);
  }
  if (tc.raT !== null || Number.isFinite(tc.sepAtCpaFt)) items.push(separationItem(tc));
  const crashed = run.crashed;
  if (crashed) {
    items.push(
      tc.collided
        ? { label: "Collision", value: "with the traffic", verdict: "poor", lost: 100 }
        : { label: "Ground contact", value: crashValue(run), verdict: "poor", lost: 100 }
    );
  }
  const score = scoreOf(items, crashed);
  return {
    failure: "TCAS_RA",
    title: tc.sense === "DESCEND" ? "TCAS RA (DESCEND)" : tc.raT !== null ? "TCAS RA (CLIMB)" : "TCAS TA",
    score,
    grade: crashed ? (tc.collided ? "Collision" : "Crash") : failureGrade(score),
    crashed,
    items,
  };
}

export function failureReport(run: FailureRun): FailureReport | null {
  if (run.egpws) return egpwsReport(run, run.egpws);
  if (run.stall) return run.onsetBy === "STALL" && run.done ? stallReport(run, run.stall) : null;
  if (run.speed) return run.onsetBy === "UNRELIABLE_SPEED" && run.done ? speedReport(run, run.speed) : null;
  if (run.gpws) return run.onsetT !== null ? gpwsReport(run) : null;
  if (run.onsetBy === "LOSS_OF_BRAKING") return run.brk ? brakingReport(run, run.brk) : null;
  if (run.onsetBy === "TCAS_RA") return run.tcas ? tcasReport(run) : null;
  if (run.onsetBy === null) return run.amberT !== null && run.done ? cautionReport(run) : null;
  const drill = DRILLS[run.onsetBy];
  const items: ReportItem[] = precautionItems(run, false);
  for (const sp of drill.items) {
    const it = itemOf(sp, run.items[sp.id], run);
    if (it) items.push(it);
  }
  items.push(heightItem(run));
  if (run.alphaProtS > 0) {
    items.push({ label: "In α-prot", value: secs(run.alphaProtS), verdict: "info", lost: 0 });
  }
  const crashed = run.crashed;
  if (crashed) items.push({ label: "Ground contact", value: crashValue(run), verdict: "poor", lost: 100 });
  const score = scoreOf(items, crashed);
  return {
    failure: run.onsetBy,
    title: drill.title,
    score,
    grade: crashed ? "Crash" : failureGrade(score),
    crashed,
    items,
  };
}

// ---- LOSS OF BRAKING ----

const psi = (v: number) => `${(Math.round(v / 50) * 50).toLocaleString("en-GB")} PSI`;
const metres = (v: number) => `${Math.round(v / 10) * 10 >= 1000 ? (Math.round(v / 10) * 10).toLocaleString("en-GB") : Math.round(v / 10) * 10} m`;
// The runway left at the stop: good from 1,000 m, fair from 400 m
// (estimates: on Malé's 3,106 m, the alternate braking at 1,000 PSI leaves
// about 1,850 m, the parking brake's short applications about 1,200 m, MAX
// REV alone about 650 m).
export const RUNWAY_LEFT_GOOD_M = 1000;
export const RUNWAY_LEFT_FAIR_M = 400;
const BURST_POINTS = 20;

// An item done before one above it in the QRH's order: out of order.
const outOfOrder = (it: ReportItem, pts: number, before: string): ReportItem => ({
  ...it,
  value: `${it.value}, before ${before}`,
  verdict: it.verdict === "poor" ? "poor" : "fair",
  lost: Math.max(it.lost, pts / 2),
});

function brakingItem(sp: ItemSpec, run: FailureRun, b: BrakeRun): ReportItem | null {
  const label = sp.id === "callout" ? `"${sp.value}"` : `${sp.item} .... ${sp.value}`;
  const ref = sp.ref;
  const pts = sp.points ?? 0;
  const timed = (t: number | null, none: string) => reachItem(sp, { applies: true, doneT: t, broken: false }, label, none);
  const alternate = run.plan.brakes?.alternate ?? true;
  switch (sp.id) {
    case "callout":
      return itemOf(sp, run.items[sp.id], run);
    case "rev":
      return timed(b.revMaxT, "not selected");
    case "release":
      if (b.switchT === null) return { label, value: "no switch", verdict: "info", lost: 0, ref };
      return b.pedalsAtSwitch <= 0.05
        ? { label, value: "released first", verdict: "good", lost: 0, ref }
        : {
            label,
            value: `still pressed: ${psi(b.psiAtSwitch)} at once`,
            verdict: "poor",
            lost: pts,
            ref,
          };
    case "askid": {
      const it = timed(b.switchT, "not switched off");
      if (b.switchT !== null && (b.revMaxT === null || b.revMaxT > b.switchT)) return outOfOrder(it, pts, "REV MAX");
      return it;
    }
    case "press": {
      if (b.switchT === null) return { label, value: "no alternate braking", verdict: "poor", lost: pts, ref };
      const after = b.pressT === null ? null : b.pressT - b.switchT;
      const it = reachItem(sp, { applies: true, doneT: after, broken: false }, label, "not pressed");
      return after === null ? it : { ...it, value: `${it.value} after the switch` };
    }
    case "maxPsi": {
      if (b.switchT === null) return { label, value: "no alternate braking", verdict: "info", lost: 0, ref };
      if (!alternate) {
        return { label, value: b.pressT === null ? "alternate braking lost" : "no pressure: alternate braking lost", verdict: "info", lost: 0, ref };
      }
      if (b.pressT === null) return { label, value: "not braked", verdict: "info", lost: 0, ref };
      const value = `up to ${psi(b.altPsiMax)} above ${LOW_GS_KT} kt`;
      if (b.altPsiMax <= MAX_BRK_PSI + MAX_BRK_TOLERANCE_PSI) return { label, value, verdict: "good", lost: 0, ref };
      const fair = b.overS < 2;
      return {
        label,
        value: `${value}, ${b.overS.toFixed(1)} s over`,
        verdict: fair ? "fair" : "poor",
        lost: fair ? pts / 2 : pts,
        ref,
      };
    }
    case "park": {
      if (alternate) {
        return b.parkT === null
          ? { label, value: "not needed: alternate braking", verdict: "good", lost: 0, ref }
          : { label, value: "used with alternate braking available", verdict: "poor", lost: pts, ref };
      }
      if (b.parkT === null) return { label, value: "not used", verdict: "poor", lost: pts, ref };
      const apps = b.sys.apps;
      const it: ReportItem = {
        label,
        value: `${apps} application${apps === 1 ? "" : "s"}, the first at ${Math.round(b.parkFirstKt ?? 0)} kt`,
        verdict: "good",
        lost: 0,
        ref,
      };
      if (b.switchT === null || b.parkT < b.switchT) return outOfOrder(it, pts, "A/SKID & N/W STRG OFF");
      return it;
    }
    default:
      return null;
  }
}

function brakingReport(run: FailureRun, b: BrakeRun): FailureReport {
  const drill = DRILLS.LOSS_OF_BRAKING;
  const items: ReportItem[] = [];
  for (const sp of drill.items) {
    const it = brakingItem(sp, run, b);
    if (it) items.push(it);
  }
  items.push(
    b.burstKt !== null
      ? {
          label: "Tyres",
          value: `burst: wheels locked at ${Math.round(b.burstKt)} kt`,
          verdict: "poor",
          lost: BURST_POINTS,
          ref: "QRH p.65",
        }
      : { label: "Tyres", value: "intact", verdict: "good", lost: 0, ref: "QRH p.65" }
  );
  if (b.stopT !== null && b.stopDistM !== null) {
    const left = MALE_36_LDA_M - b.stopDistM;
    const rolled = b.tdDistM !== null ? b.stopDistM - b.tdDistM : b.stopDistM;
    items.push({
      label: "Stop",
      value: `in ${Math.round(b.stopT)} s, ${metres(rolled)} from the touchdown, ${metres(left)} of runway left`,
      verdict: verdict(left, [RUNWAY_LEFT_GOOD_M, Infinity], [RUNWAY_LEFT_FAIR_M, Infinity]),
      lost: beyond(left, RUNWAY_LEFT_GOOD_M, Infinity, 20 / (RUNWAY_LEFT_GOOD_M - RUNWAY_LEFT_FAIR_M), 25),
    });
  } else if (b.excursion === null && !run.crashed) {
    items.push({ label: "Stop", value: run.quietS > 0 ? "airborne again" : "not stopped", verdict: "poor", lost: 25 });
  }
  const crashed = run.crashed;
  if (crashed) {
    items.push({
      label: b.excursion !== null ? "Runway excursion" : "Ground contact",
      value: b.excursion === "end" ? "off the runway's end" : b.excursion === "side" ? "off the runway's side" : crashValue(run),
      verdict: "poor",
      lost: 100,
    });
  }
  const score = scoreOf(items, crashed);
  return {
    failure: "LOSS_OF_BRAKING",
    title: run.plan.brakes?.alternate === false ? "LOSS OF BRAKING (no alternate)" : "LOSS OF BRAKING",
    score,
    grade: crashed ? (b.excursion !== null ? "Excursion" : "Crash") : failureGrade(score),
    crashed,
    items,
  };
}

// ---- EGPWS ----

// The least height above the terrain ahead (the highest along the track
// within the look-ahead) from the first alert: good from 200 ft, fair from
// 100 ft (estimates: the look-ahead warns of less than 100 ft, terrain.ts;
// the memory items 1.5 s after the warning keep about 240 ft, 4 s about
// 180 ft). Full back stick held: good for 90% of the warning,
// fair for 60%. Wings level: good under 10° of bank, fair under 20°.
// On the caution alone the descent stopped: good within 5 s, fair 10 s.
export const CLEAR_GOOD_FT = 200;
export const CLEAR_FAIR_FT = 100;
const CLEAR_POINTS = 25;
const HELD_GOOD = 0.9;
const HELD_FAIR = 0.6;
const BANK_GOOD_DEG = 10;
const BANK_FAIR_DEG = 20;
const LEVEL_GOOD_S = 5;
const LEVEL_FAIR_S = 10;
const LEVEL_POINTS = 30;
const EGPWS_REF = "PRO-ABN-34 p.278; QRH p.78";

function egpwsItem(sp: ItemSpec, run: FailureRun, g: EgpwsRun): ReportItem | null {
  const label = `${sp.item} .... ${sp.value}`;
  const pts = sp.points ?? 0;
  const ref = sp.ref;
  switch (sp.id) {
    case "hold": {
      if (g.fullBackT === null) return { label, value: "never full back", verdict: "poor", lost: pts, ref };
      const share = g.spanS > 0 ? g.heldS / g.spanS : 1;
      const value = `${Math.round(share * 100)}% of the warning`;
      if (share >= HELD_GOOD) return { label, value, verdict: "good", lost: 0, ref };
      return share >= HELD_FAIR
        ? { label, value, verdict: "fair", lost: pts / 2, ref }
        : { label, value, verdict: "poor", lost: pts, ref };
    }
    case "bank": {
      const value = `up to ${Math.round(g.maxBankDeg)}°`;
      if (g.maxBankDeg < BANK_GOOD_DEG) return { label, value, verdict: "good", lost: 0, ref };
      return g.maxBankDeg < BANK_FAIR_DEG
        ? { label, value, verdict: "fair", lost: pts / 2, ref }
        : { label, value, verdict: "poor", lost: pts, ref };
    }
    default:
      return itemOf(sp, run.items[sp.id], run);
  }
}

function clearanceItem(g: EgpwsRun): ReportItem {
  const min = Number.isFinite(g.minClearFt) ? g.minClearFt : 0;
  return {
    label: "Over the terrain ahead",
    value: min < 0 ? "below it" : `${ft(min)} at the least`,
    verdict: verdict(min, [CLEAR_GOOD_FT, Infinity], [CLEAR_FAIR_FT, Infinity]),
    lost: beyond(min, CLEAR_GOOD_FT, Infinity, 20 / (CLEAR_GOOD_FT - CLEAR_FAIR_FT), CLEAR_POINTS),
  };
}

const terrainContact = (): ReportItem => ({
  label: "Ground contact",
  value: "flown into the terrain",
  verdict: "poor",
  lost: 100,
});

function egpwsReport(run: FailureRun, g: EgpwsRun): FailureReport | null {
  if (run.onsetBy === null) {
    // The caution alone: the descent stopped before the warning came.
    if (g.cautionT === null || !run.done) return null;
    const items: ReportItem[] = [
      g.levelT === null
        ? { label: "TERRAIN AHEAD .... STOP DESCENT", value: "not done", verdict: "poor", lost: LEVEL_POINTS, ref: EGPWS_REF }
        : {
            label: "TERRAIN AHEAD .... STOP DESCENT",
            value: secs(g.levelT),
            verdict: verdict(g.levelT, [0, LEVEL_GOOD_S], [0, LEVEL_FAIR_S]),
            lost: beyond(g.levelT, 0, LEVEL_GOOD_S, LEVEL_POINTS / 2 / (LEVEL_FAIR_S - LEVEL_GOOD_S), LEVEL_POINTS),
            ref: EGPWS_REF,
          },
      clearanceItem(g),
    ];
    if (run.crashed) items.push(terrainContact());
    const score = scoreOf(items, run.crashed);
    return {
      failure: "EGPWS",
      variant: "caution",
      title: "EGPWS: TERRAIN AHEAD (caution)",
      score,
      grade: run.crashed ? "Crash" : failureGrade(score),
      crashed: run.crashed,
      items,
    };
  }
  const drill = DRILLS.EGPWS;
  const items: ReportItem[] = [];
  for (const sp of drill.items) {
    const it = egpwsItem(sp, run, g);
    if (it) items.push(it);
  }
  items.push(clearanceItem(g));
  if (g.warnEndT !== null) items.push({ label: "Warning", value: `for ${secs(g.warnEndT)}`, verdict: "info", lost: 0 });
  if (run.alphaProtS > 0) items.push({ label: "In α-prot", value: secs(run.alphaProtS), verdict: "info", lost: 0 });
  const crashed = run.crashed;
  if (crashed) items.push(terrainContact());
  const score = scoreOf(items, crashed);
  return {
    failure: "EGPWS",
    title: drill.title,
    score,
    grade: crashed ? "Crash" : failureGrade(score),
    crashed,
    items,
  };
}

// The approach at 500 ft (FCTM NO-120: stabilised by 500 ft in VMC, else a
// go-around): on the glideslope within a dot, the V/S not beyond 1,000 fpm
// down; a go-around flown counts.
function stableItem(sp: ItemSpec, tr: GpwsRun, run: FailureRun): ReportItem {
  const label = `${sp.item} .... ${sp.value}`;
  const pts = sp.points ?? 0;
  const a = tr.at500;
  if (run.togaT !== null && (a === null || a.toga || run.tdT === null)) {
    return { label, value: "go-around flown", verdict: "good", lost: 0, ref: sp.ref };
  }
  if (a === null) return { label, value: "not reached", verdict: "info", lost: 0, ref: sp.ref };
  const ok = a.vsFpm >= -1000 && a.gsDots !== null && Math.abs(a.gsDots) <= 1;
  const value = `at 500 ft: ${fpmOf(a.vsFpm)}${a.gsDots !== null ? `, ${a.gsDots.toFixed(1)} dot ${a.gsDots >= 0 ? "low" : "high"}` : ""}`;
  return ok
    ? { label, value: `${value}, landed`, verdict: "good", lost: 0, ref: sp.ref }
    : { label, value: `${value}, landed unstabilised`, verdict: "poor", lost: pts, ref: sp.ref };
}

const fpmOf = (v: number) => `${(Math.round(v / 100) * 100).toLocaleString("en-GB")} fpm`;

function gpwsItem(sp: ItemSpec, st: ItemState | undefined, run: FailureRun, tr: GpwsRun): ReportItem | null {
  const label = `${sp.item} .... ${sp.value}`;
  const ref = sp.ref;
  const pts = sp.points ?? 0;
  const timed = (t: number | null, none: string) => reachItem(sp, { applies: true, doneT: t, broken: false }, label, none);
  switch (sp.id) {
    case "silence":
      return timed(tr.silencedT, "not silenced");
    case "noPullUp":
      return tr.pullUp
        ? { label, value: "PULL UP reached", verdict: "poor", lost: pts, ref }
        : { label, value: "not reached", verdict: "good", lost: 0, ref };
    case "onBeam":
      return timed(tr.onBeamT, "not regained");
    case "stable":
      return stableItem(sp, tr, run);
    case "flaps": {
      if (run.togaT === null) return { label, value: "no go-around", verdict: "info", lost: 0, ref };
      if (tr.flapsStepT === null) return { label, value: "not retracted", verdict: "poor", lost: pts, ref };
      if (tr.flapsSteps > 1) return { label, value: `${tr.flapsSteps} steps at ${secs(tr.flapsStepT)}`, verdict: "fair", lost: pts / 2, ref };
      return { label, value: `one step at ${secs(tr.flapsStepT)}`, verdict: "good", lost: 0, ref };
    }
    case "climb":
      return tr.climbT !== null
        ? { label, value: `at ${secs(tr.climbT)}`, verdict: "good", lost: 0, ref }
        : { label, value: run.tdT !== null ? "landed" : "not climbing", verdict: "poor", lost: pts, ref };
    default:
      return itemOf(sp, st, run);
  }
}

// A GPWS caution drill: what was done after the alert.
function gpwsReport(run: FailureRun): FailureReport {
  const tr = run.gpws!;
  const drill = DRILLS[run.onsetBy ?? run.plan.id];
  const items: ReportItem[] = [];
  for (const sp of drill.items) {
    const it = gpwsItem(sp, run.items[sp.id], run, tr);
    if (it) items.push(it);
  }
  const crashed = run.crashed;
  if (crashed) items.push({ label: "Ground contact", value: crashValue(run), verdict: "poor", lost: 100 });
  const score = scoreOf(items, crashed);
  return { failure: drill.id, title: drill.title, score, grade: crashed ? "Crash" : failureGrade(score), crashed, items };
}

// ---- STALL RECOVERY ----

// The height lost from the warning to the lowest point: good within 500 ft,
// fair within 1,000 ft (the game's estimates: from 5,000 ft clean, pushing
// within a second or two and the thrust as the warning stops loses about
// 200 ft; letting it stall for 5 s, about 650 ft; hands off, all of it).
export const STALL_LOST_GOOD_FT = 500;
export const STALL_LOST_FAIR_FT = 1000;
const STALL_LOST_POINTS = 15;
// The recovery's pull: good up to 2.0 g, a secondary stall poor.
export const STALL_NZ_GOOD = 2.0;
// FLAP 1 after out of the stall: good within 10 s, fair within 20 s.
const FLAP1_GOOD_S = 10;
const FLAP1_FAIR_S = 20;

function stallItem(sp: ItemSpec, run: FailureRun, st: StallRun): ReportItem | null {
  const label = `${sp.item} .... ${sp.value}`;
  const pts = sp.points ?? 0;
  const ref = sp.ref;
  switch (sp.id) {
    // When out of the stall (no longer any indication), not before: TOGA in
    // the stall adds a nose-up moment (FCTM AO-020 p.246).
    case "thrust":
      if (st.thrustT === null) return { label, value: "left at idle", verdict: "poor", lost: pts, ref };
      if (st.togaInStall) return { label, value: "TOGA in the stall", verdict: "poor", lost: pts, ref };
      return st.thrustInStall
        ? { label, value: `in the stall, at ${secs(st.thrustT)}`, verdict: "fair", lost: pts / 2, ref }
        : { label, value: `out of the stall, at ${secs(st.thrustT)}`, verdict: "good", lost: 0, ref };
    case "path": {
      if (st.outT === null || run.crashed)
        return { label, value: st.outT === null ? "still stalled" : "not recovered", verdict: "poor", lost: pts, ref };
      if (st.secondT !== null) return { label, value: "stalled again", verdict: "poor", lost: pts, ref };
      const value = `${st.maxNzOut.toFixed(1)} g at most`;
      return st.maxNzOut > STALL_NZ_GOOD
        ? { label, value, verdict: "fair", lost: pts / 2, ref }
        : { label, value, verdict: "good", lost: 0, ref };
    }
    case "flap1": {
      if (!run.onsetConfig || run.onsetConfig.flapsLever > 0)
        return { label, value: "not clean", verdict: "info", lost: 0, ref };
      if (st.flap1T === null || st.outT === null)
        return { label, value: "not selected", verdict: "poor", lost: pts, ref };
      const after = Math.max(0, st.flap1T - st.outT);
      return {
        label,
        value: st.flap1T < st.outT ? "in the stall" : `${secs(after)} after`,
        verdict: st.flap1T < st.outT ? "fair" : verdict(after, [0, FLAP1_GOOD_S], [0, FLAP1_FAIR_S]),
        lost: st.flap1T < st.outT ? pts / 2 : after <= FLAP1_GOOD_S ? 0 : after <= FLAP1_FAIR_S ? pts / 2 : pts,
        ref,
      };
    }
    default:
      return itemOf(sp, run.items[sp.id], run);
  }
}

function stallReport(run: FailureRun, st: StallRun): FailureReport {
  const drill = DRILLS.STALL;
  const items: ReportItem[] = [];
  for (const sp of drill.items) {
    const it = stallItem(sp, run, st);
    if (it) items.push(it);
  }
  const lost = Math.max(0, st.onsetAltFt - (Number.isFinite(st.minAltFt) ? st.minAltFt : st.onsetAltFt));
  items.push({
    label: "Height lost",
    value: ft(lost),
    verdict: verdict(lost, [0, STALL_LOST_GOOD_FT], [0, STALL_LOST_FAIR_FT]),
    lost: beyond(
      lost,
      0,
      STALL_LOST_GOOD_FT,
      STALL_LOST_POINTS / 2 / (STALL_LOST_FAIR_FT - STALL_LOST_GOOD_FT),
      STALL_LOST_POINTS,
    ),
  });
  if (st.stalledS > 0) items.push({ label: "Stalled", value: `for ${secs(st.stalledS)}`, verdict: "info", lost: 0 });
  const crashed = run.crashed;
  if (crashed) items.push({ label: "Ground contact", value: "flown into the ground", verdict: "poor", lost: 100 });
  const score = scoreOf(items, crashed);
  return {
    failure: "STALL",
    title: drill.title,
    score,
    grade: crashed ? "Crash" : failureGrade(score),
    crashed,
    items,
  };
}
export const VERDICTS: readonly Verdict[] = ["good", "fair", "poor", "info"];

// ---- UNRELIABLE SPEED ----

// The memory pitch and thrust: set within PT_GOOD_S of the alert (half the
// points lost by PT_FAIR_S), held within PT_HOLD_GOOD_DEG over its first
// seconds (half lost by PT_HOLD_FAIR_DEG). The level off: within
// SPEED_LEVEL_GOOD_S of the memory pitch, fair to SPEED_LEVEL_FAIR_S (FCTM AO-034
// p.278: without delay once stable; flying the memory values for long can
// exceed the speed limits). The stall warning stopped within
// STALL_RESPECT_GOOD_S, fair within STALL_RESPECT_FAIR_S, and no stall.
// The true speed: over the limit by the warning's margin tolerated, then a
// point a knot up to OVER_POINTS. A false OVERSPEED followed: FALSE_OS_POINTS.
// Below the MSA: MSA_POINTS. Estimates.
const PT_GOOD_S = 10;
const PT_FAIR_S = 20;
const PT_HOLD_GOOD_DEG = 1.5;
const PT_HOLD_FAIR_DEG = 3;
const SPEED_LEVEL_GOOD_S = 35;
const SPEED_LEVEL_FAIR_S = 60;
const STALL_RESPECT_GOOD_S = 3;
const STALL_RESPECT_FAIR_S = 6;
const OVER_POINTS = 15;
const FALSE_OS_POINTS = 10;
const MSA_POINTS = 20;

const THRUST_TEXT = { TOGA: "TOGA", CLB: "CLB", IDLE: "idle", OTHER: "the levers between detents", LOCKED: "the thrust locked" } as const;
const lostTo = (lost: number, pts: number): Verdict => (lost <= 0 ? "good" : lost <= pts / 2 ? "fair" : "poor");

function speedItem(sp: ItemSpec, run: FailureRun, st: SpeedRun): ReportItem | null {
  const pts = sp.points ?? 0;
  const ref = sp.ref;
  const state = run.items[sp.id];
  switch (sp.id) {
    case "pitchThrust": {
      const tg = st.target ?? { pitchDeg: 10, thrust: "CLB" };
      const label = `PITCH/THRUST .... ${tg.pitchDeg}°/${tg.thrust}`;
      if (st.ptT === null) {
        const value =
          st.pitchT === null || st.pitchThrust === null
            ? "not set"
            : `${tg.pitchDeg}° with ${THRUST_TEXT[st.pitchThrust]}, not ${tg.thrust}`;
        return { label, value, verdict: "poor", lost: pts, ref };
      }
      const mean = st.ptN > 0 ? st.ptErrSum / st.ptN : 0;
      const lost =
        beyond(st.ptT, 0, PT_GOOD_S, pts / 2 / (PT_FAIR_S - PT_GOOD_S), pts / 2) +
        beyond(mean, 0, PT_HOLD_GOOD_DEG, pts / 2 / (PT_HOLD_FAIR_DEG - PT_HOLD_GOOD_DEG), pts / 2);
      return { label, value: `at ${secs(st.ptT)}, held within ${mean.toFixed(1)}°`, verdict: lostTo(lost, pts), lost, ref };
    }
    case "flaps": {
      const label = `${sp.item} .... ${sp.value}`;
      if (!state) return null;
      return state.broken
        ? { label, value: "changed", verdict: "poor", lost: pts, ref }
        : { label, value: "kept", verdict: "good", lost: 0, ref };
    }
    case "apfd":
    case "athr": {
      const label = `${sp.item} .... ${sp.value}`;
      if (!state) return null;
      if (state.doneT === null) {
        return { label, value: sp.id === "apfd" ? "FDs left on" : "thrust left locked", verdict: "poor", lost: pts, ref };
      }
      return itemOf(sp, state, run);
    }
    case "gear":
    case "speedbrakes":
      // Already as the items want them at the alert.
      if (state && !state.applies) {
        const value = sp.id === "gear" ? "already up" : "already retracted";
        return { label: `${sp.item} .... ${sp.value}`, value, verdict: "info", lost: 0, ref };
      }
      return itemOf(sp, state, run);
    case "level": {
      const label = `${sp.item} .... ${sp.value}`;
      const lv = st.level;
      if (lv === null) return { label, value: "not level", verdict: "poor", lost: pts, ref };
      if (lv.altFt < SPEED_MSA_FT) {
        return { label, value: `at ${ft(lv.altFt)}, below the MSA`, verdict: "poor", lost: pts, ref };
      }
      const after = lv.t - (st.ptT ?? 0);
      const v = verdict(after, [0, SPEED_LEVEL_GOOD_S], [0, SPEED_LEVEL_FAIR_S]);
      return {
        label,
        value: `at ${ft(lv.altFt)}, ${secs(Math.max(0, after))} after ${st.ptT === null ? "the alert" : "the memory pitch"}`,
        verdict: v,
        lost: v === "good" ? 0 : v === "fair" ? pts / 2 : pts,
        ref,
      };
    }
    case "stall": {
      const label = `${sp.item} .... ${sp.value}`;
      if (st.stallFirstT === null) return { label, value: "not triggered", verdict: "good", lost: 0, ref };
      if (st.stalledS > 0) return { label, value: `stalled for ${secs(st.stalledS)}`, verdict: "poor", lost: pts, ref };
      if (st.stallEndT === null) return { label, value: "still sounding", verdict: "poor", lost: pts, ref };
      const dur = st.stallEndT - st.stallFirstT;
      const v = verdict(dur, [0, STALL_RESPECT_GOOD_S], [0, STALL_RESPECT_FAIR_S]);
      return { label, value: `stopped in ${secs(dur)}`, verdict: v, lost: v === "good" ? 0 : v === "fair" ? pts / 2 : pts, ref };
    }
    default:
      return itemOf(sp, state, run);
  }
}

function speedReport(run: FailureRun, st: SpeedRun): FailureReport {
  const drill = DRILLS.UNRELIABLE_SPEED;
  const items: ReportItem[] = [];
  for (const sp of drill.items) {
    const it = speedItem(sp, run, st);
    if (it) items.push(it);
  }
  // The level off's pitch and thrust against the QRH's table.
  const lv = st.level;
  if (lv !== null) {
    items.push({
      label: `Level off pitch/thrust (QRH ${lv.table.conf}, ${lv.table.speed}: ${lv.table.pitchDeg.toFixed(1)}°/${lv.table.n1Pct.toFixed(1)}%)`,
      value: `${lv.pitchDeg.toFixed(1)}°/${(lv.n1 * 100).toFixed(1)}% at ${Math.round(lv.casKt)} kt`,
      verdict: "info",
      lost: 0,
      ref: "PRO-ABN-34 p.305; QRH p.71",
    });
  }
  // The true speed, on the standby airspeed: over its limit by less than
  // the warning's margin is no exceedance the FWC would call.
  const over = st.overTrueKt;
  const limit = st.overLimit ?? "VFE";
  items.push(
    over <= OVERSPEED_KT
      ? { label: "Speed (standby)", value: over <= 0 ? "within the limits" : `within the ${limit} warning's margin`, verdict: "good", lost: 0 }
      : {
          label: "Speed (standby)",
          value: `${limit} exceeded by ${Math.round(over)} kt, for ${secs(st.overTrueS)}`,
          verdict: "poor",
          lost: beyond(over, 0, OVERSPEED_KT, 1, OVER_POINTS),
        }
  );
  const fos = st.falseOs;
  const side = run.plan.airData?.pfSide ?? 2;
  if (fos !== null) {
    items.push(
      fos.followed === true
        ? { label: `False OVERSPEED (ADR ${side})`, value: `followed, at ${secs(fos.t)}`, verdict: "poor", lost: FALSE_OS_POINTS, ref: "FCTM AO-034 p.276" }
        : { label: `False OVERSPEED (ADR ${side})`, value: `not followed, at ${secs(fos.t)}`, verdict: "good", lost: 0, ref: "FCTM AO-034 p.276" }
    );
  }
  if (Number.isFinite(st.minAltFt) && st.minAltFt < SPEED_MSA_FT) {
    items.push({ label: "MSA", value: `descended to ${ft(st.minAltFt)}`, verdict: "poor", lost: MSA_POINTS });
  }
  const crashed = run.crashed;
  if (crashed) items.push({ label: "Ground contact", value: "flown into the ground", verdict: "poor", lost: 100 });
  const score = scoreOf(items, crashed);
  return {
    failure: "UNRELIABLE_SPEED",
    title: drill.title,
    score,
    grade: crashed ? "Crash" : failureGrade(score),
    crashed,
    items,
  };
}
