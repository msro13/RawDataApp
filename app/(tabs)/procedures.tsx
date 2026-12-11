import React from "react";
import { useRouter } from "expo-router";

import { HOME } from "@/components/flightgame/theme";
import { changeCount } from "@/components/tasksharing/procedures";
import { useProcedures } from "@/components/tasksharing/stores";
import { ActionCard, Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";

// The procedures' tab (Task Sharing, renamed Procedures on 13 Nov 2026):
// its screens open over the tabs. One way to each (1 Dec 2026, the user):
// the flight phases, called Tasksharing as on Home (9 Dec 2026, the user)
// (with how many changes the tester's airline has made
// to the Airbus default, edited there), the quiz; Progress is on Home and
// the phases' page.
export default function ProceduresTab() {
  const router = useRouter();
  const { phases, overrides } = useProcedures();
  const changes = changeCount(overrides);
  return (
    <Sheet title="Procedures">
      <ActionCard
        icon="groups"
        title="Tasksharing"
        detail={`${phases.length} phases: who does what, as CM1 and CM2 · ${
          changes ? `${changes} change${changes === 1 ? "" : "s"} for your airline` : "edit any phase to match your airline"
        }`}
        onPress={() => router.push("/tasksharing")}
      />
      <SectionLabel>Train</SectionLabel>
      <Card>
        <Row first icon="quiz" tint={HOME.sky} title="Quiz" detail="10 questions, the ones you missed first" onPress={() => router.push("/tasksharing/quiz")} />
      </Card>
    </Sheet>
  );
}
