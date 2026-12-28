import React from "react";
import { useRouter } from "expo-router";

import { efatoLine, recordOf } from "@/components/efato/history";
import { efatoHistoryStore } from "@/components/efato/store";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import { useLook } from "@/components/ui/scheme";
import { interviewStore } from "@/components/interview/historyStore";
import { tileLine } from "@/components/interview/interview";
import { QUIZ_LENGTH } from "@/components/tasksharing/deck";
import { pct } from "@/components/tasksharing/history";
import { changeCount } from "@/components/tasksharing/procedures";
import { useHistory, useProcedures } from "@/components/tasksharing/stores";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import { Performance } from "@/components/progress/Performance";
import { summarizeResults, summaryLine } from "@/components/systemsquiz/quiz";
import { useSystemsResults } from "@/components/systemsquiz/store";
import ReviewRow from "@/components/systemsquiz/ReviewRow";
import Sheet from "@/components/tester/Sheet";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// The Train tab (14 Dec 2026, the user: Procedures "should be something
// else because I want it to include things like the command interview, the
// quiz"): every way to study, each opening over the tabs. Procedures (the
// flight phases, called Tasksharing as on Home, with how many changes the
// tester's airline has made to the default; the memory items, their
// flashcards and drills; the engine failure after take-off, flown), Test
// yourself (the quiz, the command upgrade interview, the A320 Systems
// Quiz), then the record of the practice and the quizzes.
export default function TrainTab() {
  const { HOME } = useLook();
  const router = useRouter();
  const { phases, overrides } = useProcedures();
  const changes = changeCount(overrides);
  const runs = useHistory();
  const quizzes = runs.filter((r) => r.kind === "quiz");
  const practices = runs.length - quizzes.length;
  const bestQuiz = quizzes.length ? Math.max(...quizzes.map(pct)) : null;
  const drills = failureHistoryStore.use() ?? [];
  const engineFailures = efatoHistoryStore.use() ?? [];
  const interviews = interviewStore.use() ?? [];
  const results = useSystemsResults();
  const systems = summarizeResults(results);
  return (
    <Sheet title="Train">
      <Performance practiceOnly />
      <SectionLabel>Procedures</SectionLabel>
      <Card>
        <Row
          first
          icon="groups"
          tint={HOME.sky}
          title="A350 task sharing"
          detail={`CM1 and CM2 · ${phases.length} phases · ${
            changes ? `${count(changes, "change", "changes")} for your airline` : "Adapt to your airline"
          }`}
          onPress={() => router.push("/tasksharing")}
        />
        <Row
          icon="airline-seat-recline-normal"
          tint={HOME.sky}
          title="A320 cockpit preparation"
          detail="Watch or practise the power-up flow in 3D"
          onPress={() => router.push("/cockpitprep")}
        />
        <Row
          icon="warning"
          tint={HOME.sky}
          title="A320 memory items"
          detail={
            drills.length
              ? `Flashcards and drills · ${count(drills.length, "drill", "drills")} flown`
              : "Recall the actions, then fly the drill"
          }
          onPress={() => router.push("/memoryitems")}
        />
        <Row
          icon="flight-takeoff"
          tint={HOME.sky}
          title="Engine failure after take-off"
          detail={efatoLine(recordOf(engineFailures))}
          onPress={() => router.push("/efato")}
        />
      </Card>

      <SectionLabel>Test yourself</SectionLabel>
      <Card>
        <Row
          first
          icon="quiz"
          tint={HOME.sky}
          title="A350 task sharing quiz"
          detail={bestQuiz === null ? `${QUIZ_LENGTH} questions, the ones you missed first` : `${QUIZ_LENGTH} questions · Best ${bestQuiz}%`}
          onPress={() => router.push("/tasksharing/quiz")}
        />
        <Row
          icon="flight"
          tint={HOME.sky}
          title="A320 Systems Quiz"
          detail={summaryLine(systems)}
          onPress={() => router.push("/systemsquiz")}
        />
        <ReviewRow results={results} />
        <Row
          icon="record-voice-over"
          tint={HOME.sky}
          title="Command interview"
          detail={tileLine(interviews)}
          onPress={() => router.push("/interview")}
        />
      </Card>

      <SectionLabel>Your record</SectionLabel>
      <Card>
        <Row
          first
          icon="insights"
          tint={HOME.sky}
          title="Task sharing progress"
          detail={
            runs.length
              ? `${count(practices, "practice run", "practice runs")} · ${count(quizzes.length, "quiz", "quizzes")}`
              : "Practise a phase to start your record"
          }
          onPress={() => router.push("/tasksharing/progress")}
        />
      </Card>
    </Sheet>
  );
}
