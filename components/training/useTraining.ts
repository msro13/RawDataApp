// What Train offers and Home samples, each with where the pilot is on it and
// what opens it: one list for both, in the order of the aircraft the pilot
// flies at work (components/ui/activities.ts, trainingFor).
import { useRouter, type Href } from "expo-router";

import { efatoLine, recordOf } from "@/components/efato/history";
import { efatoHistoryStore } from "@/components/efato/store";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import { interviewStore } from "@/components/interview/historyStore";
import { tileLine } from "@/components/interview/interview";
import { summarizeResults, summaryLine, SYSTEMS_QUIZ_LENGTH } from "@/components/systemsquiz/quiz";
import { useSystemsResults } from "@/components/systemsquiz/store";
import { QUIZ_LENGTH } from "@/components/tasksharing/deck";
import { pct } from "@/components/tasksharing/history";
import { changeCount } from "@/components/tasksharing/procedures";
import { useHistory, useProcedures } from "@/components/tasksharing/stores";
import { useTesterProfile } from "@/components/tester/store";
import { trainingFor, type ActivityId } from "@/components/ui/activities";

export type Training = {
  id: ActivityId;
  detail: string; // on Train
  short: string; // on Home's shelf
  open: () => void;
};

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function useTraining(): Training[] {
  const router = useRouter();
  const profile = useTesterProfile();
  const { phases, overrides } = useProcedures();
  const changes = changeCount(overrides);
  const quizzes = useHistory().filter((r) => r.kind === "quiz");
  const bestQuiz = quizzes.length ? Math.max(...quizzes.map(pct)) : null;
  const drills = failureHistoryStore.use() ?? [];
  const engineFailures = efatoHistoryStore.use() ?? [];
  const interviews = interviewStore.use() ?? [];
  const systems = summarizeResults(useSystemsResults());

  const lines: Partial<Record<ActivityId, { detail: string; short: string; href: Href }>> = {
    memory: {
      detail: drills.length ? `Flashcards and drills · ${count(drills.length, "drill", "drills")} flown` : "Recall the actions, then fly them",
      short: drills.length ? `${count(drills.length, "drill", "drills")} flown` : "Flashcards and drills",
      href: "/memoryitems",
    },
    efato: {
      detail: efatoLine(recordOf(engineFailures)),
      short: engineFailures.length ? `${engineFailures.length} flown` : "Flown by hand",
      href: "/efato",
    },
    prep: { detail: "Watch or practise the power-up flow in 3D", short: "The power-up flow", href: "/cockpitprep" },
    systems: {
      detail: systems ? summaryLine(systems) : `${SYSTEMS_QUIZ_LENGTH} random questions from the FCOM`,
      short: systems ? `Best ${systems.bestPct}%` : `${SYSTEMS_QUIZ_LENGTH} questions`,
      href: "/systemsquiz",
    },
    tasks: {
      detail: `${phases.length} phases, as CM1 and CM2${changes ? ` · ${count(changes, "change", "changes")} for your airline` : ""}`,
      short: `${phases.length} phases of flight`,
      href: "/tasksharing",
    },
    tasksQuiz: {
      detail: bestQuiz === null ? `${QUIZ_LENGTH} questions, the ones you missed first` : `${QUIZ_LENGTH} questions · Best ${bestQuiz}%`,
      short: bestQuiz === null ? `${QUIZ_LENGTH} questions` : `Best ${bestQuiz}%`,
      href: "/tasksharing/quiz",
    },
    interview: { detail: interviews.length ? tileLine(interviews) : "Practise your upgrade panel", short: "Your upgrade panel", href: "/interview" },
  };
  return trainingFor(profile?.aircraft).flatMap((id) => {
    const line = lines[id];
    return line ? [{ id, detail: line.detail, short: line.short, open: () => router.push(line.href) }] : [];
  });
}
