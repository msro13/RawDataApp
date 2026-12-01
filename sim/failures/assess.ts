// The debrief after a failure: each memory item with its time or what was
// done, then how the aircraft came out of it, scored as the landing report
// is (sim/game/score.ts: 100 less the points lost; a crash is 0). The bands
// are the game's estimates.
import { beyond, scoreOf, sinkItem, verdict, type ReportItem, type Verdict } from "../game/score";
import { DRILLS, precautionMiss, precautionsDone, WS_AHEAD_NOT_FLOWN, WS_AHEAD_PRECAUTIONS } from "./catalog";
import type { ItemSpec, ItemState } from "./check";
import type { FailureRun } from "./engine";
import { ALIM_FT, EXCESS_FPM, TA_MANOEUVRE_FPM, type TcasRun } from "./tcas";
import { RA_GREEN_TOP_FPM } from "../world/traffic";
import { CALLOUT_TEXT, type FailureId } from "./types";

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

export const VERDICTS: readonly Verdict[] = ["good", "fair", "poor", "info"];
