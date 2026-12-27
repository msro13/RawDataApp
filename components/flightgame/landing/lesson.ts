import { CUE_FLARE_FT, CUE_RETARD_FT } from "./cue";

export type Lesson = "practice" | "centre" | "approach" | "flare" | "raised" | "idle" | "hold" | "done";
export type LessonEvent =
  | { type: "stick"; y: number; x: number }
  | { type: "height"; feet: number; idle: boolean; pull: number }
  | { type: "idle"; pull: number }
  | { type: "finish" };

// A moderate pull, shown on the stick. Allow a little travel either side.
export const PULL_TARGET = 0.30;
const inTarget = (y: number) => Math.abs(y - PULL_TARGET) <= 0.06;
const afterIdle = (y: number) => inTarget(y) ? "done" : "hold";

export function advanceLesson(step: Lesson, event: LessonEvent, flareFt = CUE_FLARE_FT): Lesson {
  switch (event.type) {
    case "finish":
      return "done";
    case "stick":
      if (step === "practice" && inTarget(event.y)) return "centre";
      if (step === "centre" && Math.hypot(event.x, event.y) < 0.07) return "approach";
      if (step === "hold" && inTarget(event.y)) return "done";
      if (step === "flare" && inTarget(event.y)) return "raised";
      return step;
    case "height":
      if ((step === "approach" || step === "raised") && event.feet <= CUE_RETARD_FT)
        return event.idle ? afterIdle(event.pull) : "idle";
      if (step === "approach" && event.feet <= flareFt)
        return inTarget(event.pull) ? "raised" : "flare";
      return step;
    case "idle":
      return step === "idle" ? afterIdle(event.pull) : step;
  }
}
