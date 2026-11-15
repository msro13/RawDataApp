// The landing game's best score, kept on the device (components/storage).
import { createStore } from "@/components/storage/store";

export type LandingBest = { score: number; grade: string; at: string };

function parse(text: string | null): LandingBest | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    return typeof o?.score === "number" && typeof o?.grade === "string" ? { score: o.score, grade: o.grade, at: String(o.at ?? "") } : null;
  } catch {
    return null;
  }
}

export const landingBestStore = createStore<LandingBest | null>("landing-best.json", parse, null, (v) => JSON.stringify(v));

// Notes a score; true when it beats the best so far.
export function noteLandingScore(score: number, grade: string): boolean {
  const best = landingBestStore.get();
  if (best && best.score >= score) return false;
  landingBestStore.set({ score, grade, at: new Date().toISOString() });
  return true;
}
