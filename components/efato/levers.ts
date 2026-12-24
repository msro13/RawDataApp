// The two thrust levers' rules while the ECAM asks for one of them, for
// TwinLevers.tsx: which is reported at IDLE, and which goes back when let go
// of. Pure, on the UI thread; tested in components/__tests__/efato.test.ts.
import type { Side } from "@/sim/efato/technique";

// TOGETHER; APART while the ECAM asks for one; LIVE: the failed engine's at
// idle, the other the pilot's.
export type LeverMode = "TOGETHER" | "APART" | "LIVE";
export type Held = Side | "BOTH";

// Reported at IDLE. Both there, pulled back a moment before the ECAM asked:
// the failed engine's is where it is wanted.
export function atIdle(mode: LeverMode, held: Held, failed: Side, pos: number): Side | null {
  "worklet";
  if (mode !== "APART" || pos !== 0) return null;
  return held === "BOTH" ? failed : held;
}

// Goes back where it was taken from: the pilot monitoring stops it. Not the
// failed engine's from IDLE, nor the good one's pushed up: thrust is always
// the pilot's to add.
export function goesBack(mode: LeverMode, held: Held, failed: Side, from: number, pos: number): boolean {
  "worklet";
  if (mode !== "APART" || held === "BOTH") return false;
  return held === failed ? pos > 0 : pos < from;
}
