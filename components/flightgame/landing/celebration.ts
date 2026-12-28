// The report's celebration, by the landing (15 Dec 2026, the user: "depending
// on the landing score there should be a different animation. There
// shouldn't be confetti on a hard landing"). One kind for each landing,
// what it brings in one place; drawn by Flourish.tsx and ChallengeReport.tsx,
// heard by the game's sound (the cabin's reaction, by the load), felt by
// haptics.ts. Pure; tested in components/__tests__/challengeFeel.test.ts.
//
//   butter   a burst of confetti and glints round the figure, the light at
//            the touchdown breathing (RunwayPicture.tsx; a halo behind the
//            figure until 23 Dec 2026), the stars, the success haptic
//   smooth   glints; confetti falls only for a new best or
//            an award; the success haptic
//   firm     the figure lands with a little thud; glints for a new best or
//            an award, never confetti
//   rough    a low score with a soft touchdown (long, off the centreline,
//            fast): the card comes in plainly
//   bounced  the card hops in, twice
//   hard     a hard landing (the touchdown's word): the card jolts, the
//            screen's edges flash amber, the warning haptic
//   tail     a tail strike, however soft (28 Dec 2026, the user): the card
//            jolts, the edges flash red, the error haptic
//   crash    the card shakes, the edges flash red twice, the error haptic
//
// The cabin's sound goes by the load alone (15 Dec 2026, the user:
// "Depending on the landing load I need a different sounds"): the
// touchdown's word, data/feel.ts's crowd; a Greaser is cheered whatever
// its score.
import { FEEL, type CrowdSound } from "@/data/feel";

import { crowdOf } from "../feel";

// A hard landing, as the touchdown's word has it: past Firm's load factor.
const HARD_G = FEEL.words.find((w) => w.word === "Firm")!.maxG;

export type CelebrationKind = "butter" | "smooth" | "firm" | "rough" | "bounced" | "hard" | "tail" | "crash";

export type Celebration = {
  kind: CelebrationKind;
  crowd: CrowdSound | null; // the cabin's reaction, by the load
  confetti: "burst" | "rain" | null;
  glints: number; // sparkles rising round the figure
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
  tailStrike?: boolean;
  // A new best, a level opened or a new rank: more on a good landing,
  // nothing more on a poor one.
  celebrate: boolean;
};

export function celebrationKind(l: Landed): CelebrationKind {
  if (l.crashed) return "crash";
  if (l.tailStrike) return "tail";
  if (l.g > HARD_G) return "hard"; // bounced or not
  if (l.bounced) return "bounced";
  if (l.grade === "Butter") return "butter";
  if (l.grade === "Smooth") return "smooth";
  if (l.grade === "Firm") return "firm";
  return "rough";
}

const NONE: Omit<Celebration, "kind" | "crowd"> = {
  confetti: null,
  glints: 0,
  motion: null,
  flash: null,
  haptic: null,
};

export function celebrationOf(l: Landed): Celebration {
  return { ...look(l), crowd: crowdOf(l) };
}

function look(l: Landed): Omit<Celebration, "crowd"> {
  const kind = celebrationKind(l);
  const c = FEEL.celebration;
  switch (kind) {
    case "butter":
      return {
        ...NONE,
        kind,
        confetti: "burst",
        glints: c.glints.butter,
        motion: "pop",
        haptic: "success",
      };
    case "smooth":
      return { ...NONE, kind, confetti: l.celebrate ? "rain" : null, glints: c.glints.smooth, motion: "settle", haptic: "success" };
    case "firm":
      return { ...NONE, kind, glints: l.celebrate ? c.glints.firm : 0, motion: "thud", haptic: l.celebrate ? "success" : null };
    case "rough":
      return { ...NONE, kind };
    case "bounced":
      return { ...NONE, kind, motion: "hop" };
    case "hard":
      return { ...NONE, kind, motion: "jolt", flash: "caution", haptic: "warning" };
    case "tail":
      return { ...NONE, kind, motion: "jolt", flash: "warning", haptic: "error" };
    case "crash":
      return { ...NONE, kind, motion: "shake", flash: "warning", haptic: "error" };
  }
}
