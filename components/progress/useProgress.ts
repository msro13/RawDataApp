// The pilot's progress, live (progress.ts): read from the four histories
// the device keeps, worked out again when one changes.
import { useMemo } from "react";

import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { interviewStore } from "@/components/interview/historyStore";
import { historyStore as runsStore } from "@/components/tasksharing/stores";

import { careerProgress, careerResults, type CareerProgress } from "./career";
import { progressOf, type Progress } from "./progress";
import type { ProgressSources } from "./xp";

// The histories as they are now, outside React (a report's before and after).
export function progressSources(): ProgressSources {
  return {
    landings: landingHistoryStore.get() ?? [],
    drills: failureHistoryStore.get() ?? [],
    runs: runsStore.get() ?? [],
    interviews: interviewStore.get() ?? [],
  };
}

export function useProgress(now?: Date): Progress {
  const landings = landingHistoryStore.use();
  const drills = failureHistoryStore.use();
  const runs = runsStore.use();
  const interviews = interviewStore.use();
  return useMemo(
    () => progressOf({ landings: landings ?? [], drills: drills ?? [], runs: runs ?? [], interviews: interviews ?? [] }, now),
    [landings, drills, runs, interviews, now]
  );
}

export function useCareer(): CareerProgress {
  const landings = landingHistoryStore.use();
  const drills = failureHistoryStore.use();
  return useMemo(() => careerProgress(careerResults(landings ?? [], drills ?? [])), [landings, drills]);
}
