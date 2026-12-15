// The report's celebration, by the landing (15 Dec 2026, the user: "depending
// on the landing score there should be a different animation. There
// shouldn't be confetti on a hard landing"). One kind for each landing,
// what it brings in one place; drawn by Flourish.tsx and ChallengeReport.tsx,
// heard by the game's sound (the applause), felt by haptics.ts. Pure;
// tested in components/__tests__/challengeFeel.test.ts.
//
//   butter   the cabin's applause, a burst of confetti, a warm halo and
//            glints round the figure, the stars, the success haptic
//   smooth   a soft halo and glints; confetti falls only for a new best or
//            an award; the success haptic
//   firm     the figure lands with a little thud; glints for a new best or
//            an award, never confetti
//   rough    a low score with a soft touchdown (long, off the centreline,
//            fast): the card comes in plainly
//   bounced  the card hops in, twice
//   hard     a hard landing (the touchdown's word): the card jolts, the
//            screen's edges flash amber, the warning haptic
//   crash    the card shakes, the edges flash red twice, the error haptic
import { FEEL } from "@/data/feel";

import { applauds } from "../feel";

// A hard landing, as the touchdown's word has it: past Firm's load factor.
const HARD_G = FEEL.words.find((w) => w.word === "Firm")!.maxG;

export type CelebrationKind = "butter" | "smooth" | "firm" | "rough" | "bounced" | "hard" | "crash";

export type Celebration = {
  kind: CelebrationKind;
  applause: boolean;
  confetti: "burst" | "rain" | null;
  glints: number; // sparkles rising round the figure
  halo: "warm" | "soft" | null; // a glow behind the figure
  motion: "pop" | "settle" | "thud" | "hop" | "jolt" | "shake" | null; // the card's way in
  flash: "caution" | "warning" | null; // the screen's edges
  haptic: "success" | "warning" | "error" | null;
};

export type Landed = {
  grade: string; // the report's: Butter, Smooth, Firm, Hard, Rough, Crash
  score: number;
  g: number;
  bounced: boolean;
  crashed: boolean;
  // A new best, a level opened or a new rank: more on a good landing,
  // nothing more on a poor one.
  celebrate: boolean;
};

export function celebrationKind(l: Landed): CelebrationKind {
  if (l.crashed) return "crash";
  if (l.g > HARD_G) return "hard"; // bounced or not
  if (l.bounced) return "bounced";
  if (l.grade === "Butter") return "butter";
  if (l.grade === "Smooth") return "smooth";
  if (l.grade === "Firm") return "firm";
  return "rough";
}

const NONE: Omit<Celebration, "kind"> = {
  applause: false,
  confetti: null,
  glints: 0,
  halo: null,
  motion: null,
  flash: null,
  haptic: null,
};

export function celebrationOf(l: Landed): Celebration {
  const kind = celebrationKind(l);
  const c = FEEL.celebration;
  switch (kind) {
    case "butter":
      return {
        ...NONE,
        kind,
        applause: applauds(l.score, l.crashed),
        confetti: "burst",
        glints: c.glints.butter,
        halo: "warm",
        motion: "pop",
        haptic: "success",
      };
    case "smooth":
      return { ...NONE, kind, confetti: l.celebrate ? "rain" : null, glints: c.glints.smooth, halo: "soft", motion: "settle", haptic: "success" };
    case "firm":
      return { ...NONE, kind, glints: l.celebrate ? c.glints.firm : 0, motion: "thud", haptic: l.celebrate ? "success" : null };
    case "rough":
      return { ...NONE, kind };
    case "bounced":
      return { ...NONE, kind, motion: "hop" };
    case "hard":
      return { ...NONE, kind, motion: "jolt", flash: "caution", haptic: "warning" };
    case "crash":
      return { ...NONE, kind, motion: "shake", flash: "warning", haptic: "error" };
  }
}
