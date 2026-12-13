// The badges, a type rating's patches (13 Dec 2026, the plan's "Fun and
// progression" row, Phase 2): each earned once, by flying or training well,
// worked out from the histories (components/progress/badges.ts). Their
// figures here; nothing is bought.
import type { MaterialIcons } from "@expo/vector-icons";

export type BadgeId =
  | "first"
  | "greaser"
  | "kiss"
  | "centreline"
  | "crosswind"
  | "cat1"
  | "windshear"
  | "brakes"
  | "quiz"
  | "command"
  | "current7"
  | "hundred"
  | "typeRated";

export type Badge = {
  id: BadgeId;
  title: string;
  how: string; // what earns it
  icon: keyof typeof MaterialIcons.glyphMap;
  group: "landing" | "training" | "habit";
};

export const BADGE_FIGURES = {
  greaserG: 1.05,
  kissFpm: 60,
  centreM: 0.5,
  drillScore: 75, // a drill's Good
  quizQuestions: 10,
  currentDays: 7,
  landings: 100,
  crosswindLevels: ["xw-25", "lc-3"],
  cat1Level: "lv-250",
} as const;

export const BADGES: readonly Badge[] = [
  { id: "first", title: "First landing", how: "Land the aircraft.", icon: "flight-land", group: "landing" },
  { id: "greaser", title: "Greaser", how: "Touch down at 1.05 g or less.", icon: "auto-awesome", group: "landing" },
  { id: "kiss", title: "Kiss", how: "Touch down at 60 fpm or less.", icon: "favorite", group: "landing" },
  { id: "centreline", title: "On the line", how: "Touch down within 0.5 m of the centreline.", icon: "straighten", group: "landing" },
  { id: "crosswind", title: "Crosswind 25", how: "Win a star with 25 kt across.", icon: "air", group: "landing" },
  { id: "cat1", title: "CAT I", how: "Win a star breaking out at 250 ft.", icon: "cloud", group: "landing" },
  { id: "windshear", title: "Windshear escape", how: "Score 75 in the WINDSHEAR drill.", icon: "storm", group: "training" },
  { id: "brakes", title: "Brakes recovered", how: "Score 75 in LOSS OF BRAKING.", icon: "do-not-disturb-on", group: "training" },
  { id: "quiz", title: "Ten out of ten", how: "Answer all ten of a Tasksharing quiz.", icon: "quiz", group: "training" },
  { id: "command", title: "Command ready", how: "Be recommended for command at interview.", icon: "workspace-premium", group: "training" },
  { id: "current7", title: "Current", how: "Fly seven days in a row.", icon: "event-available", group: "habit" },
  { id: "hundred", title: "Hundred landings", how: "Log 100 landings.", icon: "military-tech", group: "habit" },
  { id: "typeRated", title: "Type rated", how: "Win a star on every Career level.", icon: "badge", group: "habit" },
];
