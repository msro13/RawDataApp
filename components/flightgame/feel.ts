// The Challenge's feel (13 Dec 2026, the plan's "Fun and progression"
// row): the windshield's jolt at the touchdown, the touchdown's word, the
// report's stars and the cabin's reaction, from the numbers in
// data/feel.ts. Pure; tested in components/__tests__/feel.test.ts.
import { FEEL, type CrowdSound } from "@/data/feel";
import type { Stamp } from "@/sim/game/challengeFlow";
import { TAIL_STRIKE } from "@/sim/game/landing";

// The eye height's change (ft) `sinceS` after a touchdown at `sinkFpm`:
// down first, as the gear compresses, then a damped bounce.
export function joltFt(sinceS: number, sinkFpm: number): number {
  const j = FEEL.jolt;
  if (sinceS <= 0 || sinceS > j.lastS) return 0;
  const amp = Math.min(j.maxFt, Math.max(j.minFt, (Math.abs(sinkFpm) / 100) * j.ftPer100Fpm));
  return -amp * Math.sin(2 * Math.PI * j.hz * sinceS) * Math.exp(-sinceS / j.tauS);
}

// What the touchdown was, in a word, by its load factor; the damage first
// (a 1.21 g touchdown on the tail was "Soft" until 28 Dec 2026, the user).
export function touchdownWord(s: Stamp): string {
  if (s.crashed) return "Crash";
  if (s.tailStrike) return TAIL_STRIKE;
  if (s.bounced) return "Bounced";
  return (FEEL.words.find((w) => s.g <= w.maxG) ?? FEEL.words[FEEL.words.length - 1]).word;
}

export function starsOf(score: number, crashed: boolean): number {
  if (crashed) return 0;
  return FEEL.stars.filter((s) => score >= s).length;
}

// What the cabin makes of the touchdown, by its word (data/feel.ts's crowd),
// a hard landing heard as one whether it bounced or not, as the report's
// celebration has it.
export function crowdOf(s: Stamp): CrowdSound | null {
  const hard = s.g > FEEL.words.find((w) => w.word === "Firm")!.maxG;
  return FEEL.crowd[touchdownWord({ ...s, bounced: s.bounced && !hard, tailStrike: s.tailStrike && !hard })] ?? null;
}
