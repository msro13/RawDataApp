// The debrief after a failure: each memory item with its time or what was
// done, then how the aircraft came out of it, scored as the landing report
// is (sim/game/score.ts: 100 less the points lost; a crash is 0). The bands
// are the game's estimates.
import { beyond, scoreOf, verdict, type ReportItem, type Verdict } from "../game/score";
import { DRILLS } from "./catalog";
import type { ItemSpec, ItemState } from "./check";
import type { FailureRun } from "./engine";
import type { FailureId } from "./types";

export type FailureReport = {
  failure: FailureId; // the drill whose items were asked for
  title: string; // "WINDSHEAR"
  score: number;
  grade: string;
  crashed: boolean;
  items: ReportItem[];
};

// A wrong chip costs this much, at most twice.
const WRONG_TAP = 5;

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
        const it = reachItem(sp, st, label, "not made");
        const wrong = Math.min(run.wrongTaps, 2);
        if (wrong === 0) return it;
        return {
          ...it,
          value: `${it.value}, ${wrong} wrong`,
          verdict: it.verdict === "good" ? "fair" : it.verdict,
          lost: Math.min(sp.points ?? 0, it.lost + wrong * WRONG_TAP),
        };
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

export function failureReport(run: FailureRun): FailureReport | null {
  if (run.onsetBy === null) return null;
  const drill = DRILLS[run.onsetBy];
  const items: ReportItem[] = [];
  for (const sp of drill.items) {
    const it = itemOf(sp, run.items[sp.id], run);
    if (it) items.push(it);
  }
  items.push(heightItem(run));
  if (run.alphaProtS > 0) {
    items.push({ label: "In α-prot", value: secs(run.alphaProtS), verdict: "info", lost: 0 });
  }
  const crashed = run.crashed;
  if (crashed) items.push({ label: "Ground contact", value: "crash", verdict: "poor", lost: 100 });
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
