// The windshield spike's state (8 Dec 2026, the user: Unity's view against
// the Three.js one on the iPhone before translating anything): which view
// the game draws, and what each has measured, for the readout (SpikeHud).
// Kept for the app's run, not on the device.
import { useSyncExternalStore } from "react";

export type WindshieldMode = "threejs" | "runway" | "nature";

export const MODES: { mode: WindshieldMode; label: string }[] = [
  { mode: "threejs", label: "Three.js" },
  { mode: "runway", label: "Unity runway" },
  { mode: "nature", label: "Unity nature" },
];

// One view's figures over the last second.
export type ViewStats = {
  fps: number; // frames drawn a second
  worstMs: number; // the longest frame in it
  detail?: string; // the renderer, the trees and triangles drawn
};

// One view's readout: its last second, the app's memory then and at most,
// the phone's heat at most while it drew (0 nominal to 3 critical, -1
// unknown) and whether Low Power Mode was on.
export type ModeRow = ViewStats & { memMB: number; peakMB: number; jsFps: number; heat: number; lowPower: boolean };

export const HEAT = ["nominal", "fair", "serious", "critical"];
export const heatName = (n: number) => HEAT[n] ?? "unknown";

// problem: the last thing from Unity the app could not read, for the panel.
type State = { mode: WindshieldMode; rows: Partial<Record<WindshieldMode, ModeRow>>; problem?: string };

let state: State = { mode: "threejs", rows: {} };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const get = () => state;

export function setWindshieldMode(mode: WindshieldMode) {
  if (mode === state.mode) return;
  state = { ...state, mode };
  emit();
}

// The view's own figures, as it sends them.
let latest: { mode: WindshieldMode; stats: ViewStats } | null = null;
export function reportViewStats(mode: WindshieldMode, stats: ViewStats) {
  latest = { mode, stats };
}

// Once a second (SpikeHud): the drawn view's last figures with the app's
// memory, the JS thread's frame rate and the phone's state, into its row.
export function sample(memMB: number, jsFps: number, heat: number, lowPower: boolean) {
  const mode = state.mode;
  const stats = latest?.mode === mode ? latest.stats : { fps: 0, worstMs: 0 };
  const prev = state.rows[mode];
  const row: ModeRow = {
    ...stats,
    memMB,
    peakMB: Math.max(prev?.peakMB ?? 0, memMB),
    jsFps,
    heat: Math.max(prev?.heat ?? -1, heat),
    lowPower: (prev?.lowPower ?? false) || lowPower,
  };
  state = { ...state, rows: { ...state.rows, [mode]: row } };
  emit();
}

export function reportUnityProblem(problem: string) {
  if (problem === state.problem) return;
  state = { ...state, problem };
  emit();
}

export function resetRows() {
  state = { ...state, rows: {}, problem: undefined };
  latest = null;
  emit();
}

export const useSpike = () => useSyncExternalStore(subscribe, get, get);
