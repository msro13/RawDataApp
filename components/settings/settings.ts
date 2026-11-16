// The app's settings (the Settings tab, decided 16 Nov 2026, the user): the
// flight game's difficulty and the sidestick's sensitivity, kept on the
// device (store.ts). They apply to every flight: Customize approach, the
// low visibility training and the landing challenge.
//
// Difficulty (sim/game/assist.ts): Realistic is the game as it always was,
// and the default; Easy has the aircraft ease back to the localizer and the
// glideslope when the sidestick is let go.
import {
  DEFAULT_SENSITIVITY,
  STICK_SENSITIVITIES,
  type StickSensitivity,
} from "@/components/flightgame/controls/sensitivity";
import type { Difficulty } from "@/sim/game/assist";

export type Settings = {
  difficulty: Difficulty;
  sens: StickSensitivity;
};

export const DEFAULT_SETTINGS: Settings = { difficulty: "realistic", sens: DEFAULT_SENSITIVITY };

export const DIFFICULTIES: { value: Difficulty; label: string; summary: string; points: string[] }[] = [
  {
    value: "easy",
    label: "Easy",
    summary: "The aircraft helps you stay on the approach.",
    points: [
      "Let go of the sidestick and it eases back to the localizer and the glideslope.",
      "Move the sidestick and it flies as you ask: a firm input is all yours.",
      "The flare, the landing and a go-around are always yours.",
    ],
  },
  {
    value: "realistic",
    label: "Realistic",
    summary: "The A320 as it flies: nothing brings you back to the ILS.",
    points: [
      "Let go of the sidestick and it holds the path and the bank you left.",
      "Wind and turbulence take it off the ILS until you correct.",
    ],
  },
];

export const difficultyLabel = (d: Difficulty) => DIFFICULTIES.find((x) => x.value === d)?.label ?? d;

// What each sensitivity means for the thumb.
export const SENSITIVITY_NOTE: Record<StickSensitivity, string> = {
  low: "Low: the longest thumb travel, the finest control. Best on a phone.",
  normal: "Normal: a medium thumb travel.",
  high: "High: a short thumb travel, quick to the stops.",
};

const VERSION = 1;

// The settings in a saved text, each field that does not read taking its
// default; null when there is none. `sens`: the sensitivity to start from
// when the text has none (it was part of the approach setup's choices
// until the Settings tab).
export function parseSettings(text: string | null, sens: StickSensitivity = DEFAULT_SENSITIVITY): Settings | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || o.v !== VERSION) return null;
    return {
      difficulty: DIFFICULTIES.find((d) => d.value === o.difficulty)?.value ?? DEFAULT_SETTINGS.difficulty,
      sens: STICK_SENSITIVITIES.find((s) => s.value === o.sens)?.value ?? sens,
    };
  } catch {
    return null;
  }
}

export const serializeSettings = (s: Settings) => JSON.stringify({ v: VERSION, difficulty: s.difficulty, sens: s.sens });
