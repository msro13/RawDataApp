import React from "react";
import { useRouter } from "expo-router";

import { Performance } from "@/components/progress/Performance";
import ReviewRow from "@/components/systemsquiz/ReviewRow";
import { useSystemsResults } from "@/components/systemsquiz/store";
import { useHistory } from "@/components/tasksharing/stores";
import { Card, PlayRow, Row, SectionLabel, TintCard } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { useTraining } from "@/components/training/useTraining";
import { ACTIVITIES, type ActivityId } from "@/components/ui/activities";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// Asked and answered, each finished in a few minutes: with a button of its own.
const TESTS: readonly ActivityId[] = ["systems", "tasksQuiz", "interview"];

// The Train tab (14 Dec 2026, the user: Procedures "should be something
// else because I want it to include things like the command interview, the
// quiz"): every way to study, each opening over the tabs. Since 29 Dec 2026
// after Apple Games' Library (the user's screenshot): the procedures as wide
// cards in their icons' light, then the tests with a button to start each,
// then the record of the practice. The pilot's own aircraft's come first.
export default function TrainTab() {
  const router = useRouter();
  const training = useTraining();
  const runs = useHistory();
  const quizzes = runs.filter((r) => r.kind === "quiz").length;
  const practices = runs.length - quizzes;
  const results = useSystemsResults();
  const tests = training.filter((t) => TESTS.includes(t.id));
  return (
    <Sheet title="Train">
      {training.filter((t) => !TESTS.includes(t.id)).map((t) => (
        <TintCard key={t.id} icon={ACTIVITIES[t.id].icon} hue={ACTIVITIES[t.id].hue} title={ACTIVITIES[t.id].title} detail={t.detail} onPress={t.open} />
      ))}

      <Performance practiceOnly />

      <SectionLabel>Test yourself</SectionLabel>
      <Card>
        {tests.map((t, i) => (
          <PlayRow key={t.id} first={i === 0} icon={ACTIVITIES[t.id].icon} hue={ACTIVITIES[t.id].hue} title={ACTIVITIES[t.id].title} detail={t.detail} action="Start" onAction={t.open} />
        ))}
        <ReviewRow results={results} />
      </Card>

      <SectionLabel>Your record</SectionLabel>
      <Card>
        <Row
          first
          icon="insights"
          hue={ACTIVITIES.tasks.hue}
          title="A350 task sharing progress"
          detail={runs.length ? `${count(practices, "practice run", "practice runs")} · ${count(quizzes, "quiz", "quizzes")}` : "Practise a phase to start your record"}
          onPress={() => router.push("/tasksharing/progress")}
        />
      </Card>
    </Sheet>
  );
}
