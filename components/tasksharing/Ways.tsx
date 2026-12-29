// The three ways through the A350's task sharing, at the head of its page
// (PhaseListScreen, both twins): practice, the quiz, the results.
import React from "react";
import { useRouter } from "expo-router";

import { Card, Row } from "@/components/tester/Cards";
import { ACTIVITIES } from "@/components/ui/activities";

export default function Ways() {
  const router = useRouter();
  return (
    <Card>
      <Row first icon="touch-app" hue={ACTIVITIES.tasks.hue} title="Practice" detail="Say who does it, then tap to reveal" onPress={() => router.push("/tasksharing/practice")} />
      <Row icon={ACTIVITIES.tasksQuiz.icon} hue={ACTIVITIES.tasksQuiz.hue} title="Quiz" detail="Ten questions, the ones you missed first" onPress={() => router.push("/tasksharing/quiz")} />
      <Row icon="bar-chart" hue="green" title="Progress" detail="Your results, phase by phase" onPress={() => router.push("/tasksharing/progress")} />
    </Card>
  );
}
