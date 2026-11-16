import React from "react";
import { useRouter } from "expo-router";

import { HOME } from "@/components/flightgame/theme";
import { changeCount } from "@/components/tasksharing/procedures";
import { useProcedures } from "@/components/tasksharing/stores";
import { ActionCard, Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";

// The procedures' tab (Task Sharing, renamed Procedures on 13 Nov 2026):
// its screens open over the tabs.
export default function ProceduresTab() {
  const router = useRouter();
  const { phases, overrides } = useProcedures();
  const changes = changeCount(overrides);
  return (
    <Sheet title="Procedures">
      <ActionCard
        icon="groups"
        title="Flight phases"
        detail={`${phases.length} phases: who does what, as CM1 and CM2`}
        onPress={() => router.push("/tasksharing")}
      />
      <SectionLabel>Train</SectionLabel>
      <Card>
        <Row first icon="quiz" title="Quiz" detail="10 questions, the ones you missed first" onPress={() => router.push("/tasksharing/quiz")} />
        <Row icon="insights" title="Progress" detail="Your practice and quiz results" onPress={() => router.push("/tasksharing/progress")} />
      </Card>
      <SectionLabel>Your airline</SectionLabel>
      <Card>
        <Row
          first
          icon="edit"
          tint={HOME.indigo}
          title="Your procedures"
          detail={changes ? `${changes} change${changes === 1 ? "" : "s"} to the Airbus default` : "The Airbus default; edit any phase to match your airline"}
          onPress={() => router.push("/tasksharing")}
        />
      </Card>
    </Sheet>
  );
}
