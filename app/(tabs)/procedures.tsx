import React from "react";
import { useRouter } from "expo-router";

import { changeCount } from "@/components/tasksharing/procedures";
import { useProcedures } from "@/components/tasksharing/stores";
import { ActionCard, Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";

// Task Sharing's tab: its screens open over the tabs.
export default function ProceduresTab() {
  const router = useRouter();
  const { phases, overrides } = useProcedures();
  const changes = changeCount(overrides);
  return (
    <Sheet title="Procedures">
      <ActionCard
        icon="groups"
        title="Task Sharing"
        detail={`${phases.length} flight phases: who does what, as CM1 and CM2`}
        onPress={() => router.push("/tasksharing")}
      />
      <SectionLabel>Train</SectionLabel>
      <Card>
        <Row first icon="quiz" title="Quiz" detail="Every phase, shuffled" onPress={() => router.push("/tasksharing/quiz")} />
        <Row icon="insights" title="Progress" detail="Your practice and quiz results" onPress={() => router.push("/tasksharing/progress")} />
      </Card>
      <SectionLabel>Your airline</SectionLabel>
      <Card>
        <Row
          first
          icon="edit"
          tint="#5E5CE6"
          title="Your procedures"
          detail={changes ? `${changes} change${changes === 1 ? "" : "s"} to the Airbus default` : "The Airbus default; edit any phase to match your airline"}
          onPress={() => router.push("/tasksharing")}
        />
      </Card>
    </Sheet>
  );
}
