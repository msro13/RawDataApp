// What the app has to do, each with its one name, its icon and its hue (29
// Dec 2026, the design critique of 29 Dec: one page went by three names, and
// "Challenge" by five things). Wherever a screen lists one, it takes them
// from here, so that Home's card, Train's row and Profile's say the same.
// The engine failure's hyphen does not break over two lines.
// Pure (no React Native), so the tests can read it.
import type { Hue } from "@/components/flightgame/theme";

import type { GlyphName } from "./Glyph";

export type Activity = { title: string; short: string; icon: GlyphName; hue: Hue };

export const ACTIVITIES = {
  challenge: { title: "The Challenge", short: "Challenge", icon: "flight-land", hue: "orange" },
  daily: { title: "Daily Challenge", short: "Daily", icon: "event", hue: "pink" },
  career: { title: "Career", short: "Career", icon: "military-tech", hue: "indigo" },
  approach: { title: "Customised approach", short: "Approach", icon: "tune", hue: "blue" },
  memory: { title: "A320 memory items", short: "Memory items", icon: "warning", hue: "red" },
  efato: { title: "Engine failure after take\u2011off", short: "Engine failure", icon: "flight-takeoff", hue: "orange" },
  prep: { title: "A320 cockpit preparation", short: "Cockpit preparation", icon: "power-settings-new", hue: "teal" },
  systems: { title: "A320 Systems Quiz", short: "Systems Quiz", icon: "memory", hue: "green" },
  tasks: { title: "A350 task sharing", short: "Task sharing", icon: "people", hue: "blue" },
  tasksQuiz: { title: "A350 task sharing quiz", short: "Task sharing quiz", icon: "quiz", hue: "purple" },
  interview: { title: "Command interview", short: "Interview", icon: "record-voice-over", hue: "indigo" },
  crews: { title: "Crews", short: "Crews", icon: "groups", hue: "green" },
  replays: { title: "Replays", short: "Replays", icon: "movie", hue: "purple" },
  logbook: { title: "Logbook", short: "Logbook", icon: "menu-book", hue: "teal" },
  badges: { title: "Badges", short: "Badges", icon: "workspace-premium", hue: "indigo" },
} as const satisfies Record<string, Activity>;
export type ActivityId = keyof typeof ACTIVITIES;

// The training, the pilot's own aircraft first: what they fly at work, from
// Settings (none chosen: the A320's, which has the most).
const A320: readonly ActivityId[] = ["memory", "efato", "prep", "systems"];
const A350: readonly ActivityId[] = ["tasks", "tasksQuiz"];
export function trainingFor(aircraft: string | null | undefined): readonly ActivityId[] {
  const own = aircraft === "A350" ? [...A350, "efato" as const, ...A320.filter((a) => a !== "efato")] : [...A320, ...A350];
  return [...own, "interview"];
}
