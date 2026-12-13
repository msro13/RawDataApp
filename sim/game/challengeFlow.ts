// The Challenge's flow as one state machine (13 Dec 2026, the plan's "Fun
// and progression" row, after the game-developer skill: game logic in an
// explicit state machine rather than flags). Until then the game screen
// kept How to land, the countdown and the report in separate flags.
//
//   brief ──start──▶ countdown ──count…──▶ flying ──touchdown──▶ landed ──report──▶ report
//     ▲                  ▲                                                          │
//     └──────────────────┴────────────────────────── retry ◀────────────────────────┘
//
// brief: How to land, the first time only. countdown: the cockpit frozen
// while 3, 2, 1 count down (1 alone after the first run of the screen, so
// flying again is quick). flying: the simulation runs; GO shows for its
// first moments (count 0). landed: from the touchdown to the report, the
// touchdown's figure stamped over the windshield once its load factor is
// in (PEAK_G_S after the wheels touch). report: the simulation stops.
//
// Pure: the screen sends the events and draws what the state says; the
// tests drive it alone.
import { PEAK_G_S } from "./landing";

export const COUNT_FIRST = 3; // the first run's countdown
export const COUNT_AGAIN = 1; // after it: one beat, then GO
export const COUNT_MS = 1000; // each number
export const GO_MS = 800; // GO, over the cockpit as it starts
export const STAMP_S = 2.6; // how long the touchdown's figure shows

export type FlowPhase = "brief" | "countdown" | "flying" | "landed" | "report";

// The touchdown's figure, stamped over the windshield.
export type Stamp = { g: number; bounced: boolean; crashed: boolean };

export type ChallengeFlow = {
  phase: FlowPhase;
  // 3, 2, 1 in the countdown; 0 while GO shows; null otherwise.
  count: number | null;
  runs: number; // runs started on this screen
  attempt: number; // bumped by every start and retry (a count the same as before still restarts its timer)
  tdT: number | null; // the game's time at the touchdown
  stamp: Stamp | null;
};

export type FlowEvent =
  | { type: "start" } // How to land's Start
  | { type: "count" } // the countdown's timer
  | { type: "touchdown"; t: number }
  | { type: "tick"; t: number; peakG: number; bounced: boolean; crashed: boolean }
  | { type: "report" }
  | { type: "retry" };

export function flowInit(briefDue: boolean): ChallengeFlow {
  const f: ChallengeFlow = { phase: "brief", count: null, runs: 0, attempt: 0, tdT: null, stamp: null };
  return briefDue ? f : countdown(f);
}

const countdown = (f: ChallengeFlow): ChallengeFlow => ({
  phase: "countdown",
  count: f.runs === 0 ? COUNT_FIRST : COUNT_AGAIN,
  runs: f.runs,
  attempt: f.attempt + 1,
  tdT: null,
  stamp: null,
});

const sameStamp = (a: Stamp | null, b: Stamp | null) =>
  a === b || (a !== null && b !== null && a.g === b.g && a.bounced === b.bounced && a.crashed === b.crashed);

// The next state; the same object when nothing changes, so a screen can
// send every frame's tick and redraw only on a change.
export function flowStep(f: ChallengeFlow, e: FlowEvent): ChallengeFlow {
  switch (e.type) {
    case "start":
      return f.phase === "brief" ? countdown(f) : f;
    case "retry":
      return countdown(f);
    case "count":
      if (f.phase === "countdown" && f.count !== null) {
        return f.count > 1 ? { ...f, count: f.count - 1 } : { ...f, phase: "flying", count: 0, runs: f.runs + 1 };
      }
      if (f.count === 0) return { ...f, count: null }; // GO's end, whatever came since
      return f;
    case "touchdown":
      return f.phase === "flying" ? { ...f, phase: "landed", tdT: e.t } : f;
    case "tick": {
      if (f.phase !== "landed" || f.tdT === null) return f;
      const since = e.t - f.tdT;
      const stamp = since >= PEAK_G_S && since < PEAK_G_S + STAMP_S ? { g: Math.round(e.peakG * 100) / 100, bounced: e.bounced, crashed: e.crashed } : null;
      // The figure is the one at the window's close: kept while it shows.
      if (stamp && f.stamp) return f;
      return sameStamp(stamp, f.stamp) ? f : { ...f, stamp };
    }
    case "report":
      return f.phase === "landed" || f.phase === "flying" ? { ...f, phase: "report", stamp: null, count: null } : f;
  }
}

// The simulation runs: from GO to the report.
export const flowFlying = (f: ChallengeFlow) => f.phase === "flying" || f.phase === "landed";
