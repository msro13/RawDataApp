// The Challenge's flow as one state machine (13 Dec 2026, the plan's "Fun
// and progression" row, after the game-developer skill: game logic in an
// explicit state machine rather than flags). Until then the game screen
// kept How to land and the report in separate flags.
//
//   brief ──start──▶ flying ──touchdown──▶ landed ──report──▶ report
//                      ▲                                        │
//                      └───────────────── retry ◀───────────────┘
//
// brief: the first landing's lesson, the first time only. flying: the
// simulation runs, at once (23 Dec 2026, the user: no countdown; a 3, 2, 1,
// GO held the cockpit still before). landed: from the touchdown to the
// report, the touchdown's figure stamped over the windshield once its load
// factor is in (PEAK_G_S after the wheels touch). report: the simulation
// stops.
//
// Pure: the screen sends the events and draws what the state says; the
// tests drive it alone.
import { PEAK_G_S } from "./landing";

export const STAMP_S = 2.6; // how long the touchdown's figure shows

export type FlowPhase = "brief" | "flying" | "landed" | "report";

// The touchdown's figure, stamped over the windshield.
export type Stamp = { g: number; bounced: boolean; crashed: boolean; tailStrike?: boolean };

export type ChallengeFlow = {
  phase: FlowPhase;
  attempt: number; // bumped by every start and retry
  tdT: number | null; // the game's time at the touchdown
  stamp: Stamp | null;
};

export type FlowEvent =
  | { type: "start" } // the lesson's stick practice done, or skipped
  | { type: "touchdown"; t: number }
  | { type: "tick"; t: number; peakG: number; bounced: boolean; crashed: boolean; tailStrike?: boolean }
  | { type: "report" }
  | { type: "retry" };

export function flowInit(briefDue: boolean): ChallengeFlow {
  const f: ChallengeFlow = { phase: "brief", attempt: 0, tdT: null, stamp: null };
  return briefDue ? f : fly(f);
}

const fly = (f: ChallengeFlow): ChallengeFlow => ({
  phase: "flying",
  attempt: f.attempt + 1,
  tdT: null,
  stamp: null,
});

const sameStamp = (a: Stamp | null, b: Stamp | null) =>
  a === b || (a !== null && b !== null && a.g === b.g && a.bounced === b.bounced && a.crashed === b.crashed && !!a.tailStrike === !!b.tailStrike);

// The next state; the same object when nothing changes, so a screen can
// send every frame's tick and redraw only on a change.
export function flowStep(f: ChallengeFlow, e: FlowEvent): ChallengeFlow {
  switch (e.type) {
    case "start":
      return f.phase === "brief" ? fly(f) : f;
    case "retry":
      return fly(f);
    case "touchdown":
      return f.phase === "flying" ? { ...f, phase: "landed", tdT: e.t } : f;
    case "tick": {
      if (f.phase !== "landed" || f.tdT === null) return f;
      const since = e.t - f.tdT;
      const stamp = since >= PEAK_G_S && since < PEAK_G_S + STAMP_S ? { g: Math.round(e.peakG * 100) / 100, bounced: e.bounced, crashed: e.crashed, ...(e.tailStrike ? { tailStrike: true } : {}) } : null;
      // The figure is the one at the window's close: kept while it shows. A
      // tail struck later, as the nose is held up in the roll, still shows.
      if (stamp && f.stamp) return stamp.tailStrike && !f.stamp.tailStrike ? { ...f, stamp: { ...f.stamp, tailStrike: true } } : f;
      return sameStamp(stamp, f.stamp) ? f : { ...f, stamp };
    }
    case "report":
      return f.phase === "landed" || f.phase === "flying" ? { ...f, phase: "report", stamp: null } : f;
  }
}

// The simulation runs: from the start to the report.
export const flowFlying = (f: ChallengeFlow) => f.phase === "flying" || f.phase === "landed";
