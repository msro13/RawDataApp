import React from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { HOME } from "@/components/flightgame/theme";
import { pct } from "@/components/tasksharing/history";
import { changeCount } from "@/components/tasksharing/procedures";
import { useHistory, useProcedures } from "@/components/tasksharing/stores";
import { ActionCard, Card, Row, SectionLabel, Stat } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";

// The procedures' tab (Task Sharing, renamed Procedures on 13 Nov 2026):
// its screens open over the tabs. The practice in numbers is here (it was
// on Home until 16 Nov 2026).
export default function ProceduresTab() {
  const router = useRouter();
  const { phases, overrides } = useProcedures();
  const changes = changeCount(overrides);
  const runs = useHistory();
  const quizzes = runs.filter((r) => r.kind === "quiz");
  const best = quizzes.length ? Math.max(...quizzes.map(pct)) : null;
  return (
    <Sheet title="Procedures">
      <ActionCard
        icon="groups"
        title="Flight phases"
        detail={`${phases.length} phases, from the exterior inspection to parking: who does what, as CM1 and CM2`}
        onPress={() => router.push("/tasksharing")}
      />
      <SectionLabel>Train</SectionLabel>
      <Card>
        <Row
          first
          icon="touch-app"
          title="Practice"
          detail="Go through a phase item by item: say who does it, then tap to check"
          onPress={() => router.push("/tasksharing/practice")}
        />
        <Row icon="quiz" title="Quiz" detail="10 questions, the ones you missed first" onPress={() => router.push("/tasksharing/quiz")} />
      </Card>
      <SectionLabel>Your results</SectionLabel>
      <Card>
        <View style={styles.stats}>
          <Stat value={String(runs.filter((r) => r.kind === "practice").length)} caption="Practice runs" />
          <View style={styles.divider} />
          <Stat value={String(quizzes.length)} caption="Quizzes" />
          <View style={styles.divider} />
          <Stat value={best === null ? "–" : `${best}%`} caption="Best quiz" />
        </View>
        <Row icon="insights" title="Progress" detail="Every practice and quiz, phase by phase" onPress={() => router.push("/tasksharing/progress")} />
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

const styles = StyleSheet.create({
  stats: {
    flexDirection: "row",
    alignItems: "center",
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 36,
    backgroundColor: HOME.edge,
  },
});
