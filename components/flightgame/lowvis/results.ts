// The low visibility training's results: for each scenario, how many
// approaches were flown and how many ended in the right call. The count is
// all that is kept (on the device: resultsStore.ts). Pure, tested.
import type { Verdict } from "@/sim/game/landing";
import { LOWVIS_SCENARIOS, type LowVisId } from "@/sim/game/lowvis";

export type LowVisTally = { flown: number; right: number };
export type LowVisResults = Partial<Record<LowVisId, LowVisTally>>;

const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

export function parseResults(text: string | null): LowVisResults | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || typeof o !== "object") return null;
    const out: LowVisResults = {};
    for (const { id } of LOWVIS_SCENARIOS) {
      const t = o[id];
      if (t && typeof t === "object") {
        const flown = count(t.flown);
        if (flown > 0) out[id] = { flown, right: Math.min(flown, count(t.right)) };
      }
    }
    return out;
  } catch {
    return null;
  }
}

// One more approach of a scenario: right when the call was the good one.
export function withResult(r: LowVisResults, id: LowVisId, verdict: Verdict): LowVisResults {
  const t = r[id] ?? { flown: 0, right: 0 };
  return { ...r, [id]: { flown: t.flown + 1, right: t.right + (verdict === "good" ? 1 : 0) } };
}

// All the scenarios together.
export function totalOf(r: LowVisResults): LowVisTally {
  return Object.values(r).reduce<LowVisTally>((a, t) => ({ flown: a.flown + (t?.flown ?? 0), right: a.right + (t?.right ?? 0) }), { flown: 0, right: 0 });
}

// "3 of 4 calls right"; nothing before the first approach.
export const tallyText = (t: LowVisTally | undefined) =>
  t && t.flown > 0 ? `${t.right} of ${t.flown} call${t.flown === 1 ? "" : "s"} right` : "";
