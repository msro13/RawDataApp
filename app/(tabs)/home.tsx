import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { HOME, SPACING } from "@/components/flightgame/theme";
import { useHistory } from "@/components/tasksharing/stores";
import { pct } from "@/components/tasksharing/history";
import { ActionCard, Card, Row, SectionLabel, Stat } from "@/components/tester/Cards";
import CircleButton from "@/components/tester/CircleButton";
import { initialsOf } from "@/components/tester/CircleButton.types";
import { seatLine } from "@/components/tester/profile";
import Sheet from "@/components/tester/Sheet";
import { useTesterProfile } from "@/components/tester/store";
import { landingBestStore } from "@/components/flightgame/landing/best";

// The dashboard's first page: who is flying, the next approach, how the
// procedures practice is going.
export default function HomeTab() {
  const router = useRouter();
  const profile = useTesterProfile();
  const runs = useHistory();
  const quizzes = runs.filter((r) => r.kind === "quiz");
  const best = quizzes.length ? Math.max(...quizzes.map(pct)) : null;
  const last = runs.length ? runs[runs.length - 1] : null;
  const landingBest = landingBestStore.use();

  return (
    <Sheet
      title="Home"
      right={
        profile ? (
          <CircleButton initials={initialsOf(profile.username)} label="Profile" onPress={() => router.push("/profile")} />
        ) : null
      }
    >
      {profile && (
        <View style={styles.hello}>
          <Text style={styles.name}>Hi, {profile.username}</Text>
          <Text style={styles.seat}>{seatLine(profile)} · Beta tester</Text>
        </View>
      )}

      <ActionCard
        icon="flight-land"
        title="Fly an approach"
        detail="Set it up in three steps, then hand-fly the A320 ILS 09"
        onPress={() => router.push("/setup")}
      />

      <ActionCard
        icon="emoji-events"
        title="Landing challenge"
        detail={`2 NM final, calm and clear: land it and get a score${landingBest ? ` · Best ${landingBest.score}` : ""}`}
        onPress={() => router.push({ pathname: "/flightgame/play", params: { mode: "landing" } })}
      />

      <SectionLabel>Procedures practice</SectionLabel>
      <Card>
        <View style={styles.stats}>
          <Stat value={String(runs.filter((r) => r.kind === "practice").length)} caption="Practice runs" />
          <View style={styles.divider} />
          <Stat value={String(quizzes.length)} caption="Quizzes" />
          <View style={styles.divider} />
          <Stat value={best === null ? "–" : `${best}%`} caption="Best quiz" />
        </View>
        <Row
          icon="insights"
          title="Progress"
          detail={last ? `Last: ${last.kind} ${pct(last)}%` : "Practise a phase to start your record"}
          onPress={() => router.push("/tasksharing/progress")}
        />
      </Card>

      <SectionLabel>Testing</SectionLabel>
      <Card>
        <Row
          first
          icon="favorite"
          tint={HOME.red}
          title="Tell us what to improve"
          detail="Your feedback decides what comes next: a few questions in the Feedback tab."
          onPress={() => router.navigate("/feedback")}
        />
      </Card>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hello: {
    gap: 4,
    marginTop: -SPACING.sm,
    marginBottom: SPACING.sm,
  },
  name: {
    color: HOME.text,
    fontSize: 22,
    fontWeight: "600",
  },
  seat: {
    color: HOME.text2,
    fontSize: 15,
  },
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
