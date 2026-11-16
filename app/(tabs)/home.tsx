import React, { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import { landingBestStore } from "@/components/flightgame/landing/best";
import { tallyText, totalOf } from "@/components/flightgame/lowvis/results";
import { lowVisResultsStore } from "@/components/flightgame/lowvis/resultsStore";
import { startParams, type SetupChoices } from "@/components/flightgame/setup/choices";
import { RUNWAY_ID, savedSummary } from "@/components/flightgame/setup/describe";
import { savedChoices } from "@/components/flightgame/setup/saved";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { DEFAULT_SETTINGS, difficultyLabel } from "@/components/settings/settings";
import { useSettings } from "@/components/settings/store";
import { pct } from "@/components/tasksharing/history";
import { useHistory } from "@/components/tasksharing/stores";
import { ActionCard, Card, Row, SectionLabel, Tile, TileRow } from "@/components/tester/Cards";
import CircleButton from "@/components/tester/CircleButton";
import { initialsOf } from "@/components/tester/CircleButton.types";
import { seatLine } from "@/components/tester/profile";
import Sheet from "@/components/tester/Sheet";
import { useTesterProfile } from "@/components/tester/store";

// The tiles' colours: iOS's dark purple, orange, green and blue.
const PURPLE = "#BF5AF2";
const ORANGE = "#FF9F0A";
const GREEN = "#30D158";
const BLUE = "#0A84FF";

// The dashboard's first page (laid out again 16 Nov 2026, the user: a
// better layout): who is flying; the one main action, Customize approach,
// with the last approach to fly again under it; the other ways to train as
// tiles two abreast, each with the tester's own figure; then the
// difficulty, the procedures' progress and the feedback.
export default function HomeTab() {
  const router = useRouter();
  const profile = useTesterProfile();
  const settings = useSettings() ?? DEFAULT_SETTINGS;
  const runs = useHistory();
  const quizzes = runs.filter((r) => r.kind === "quiz");
  const practices = runs.filter((r) => r.kind === "practice").length;
  const best = quizzes.length ? Math.max(...quizzes.map(pct)) : null;
  const last = runs.length ? runs[runs.length - 1] : null;
  const landingBest = landingBestStore.use();
  const lowVis = totalOf(lowVisResultsStore.use() ?? {});
  const [saved, setSaved] = useState<SetupChoices | null>(null);
  // Setup may have changed the choices meanwhile.
  useFocusEffect(useCallback(() => setSaved(savedChoices()), []));

  return (
    <Sheet
      title="Home"
      right={
        profile ? (
          <CircleButton initials={initialsOf(profile.username)} label="Profile" onPress={() => router.push("/profile")} />
        ) : (
          <CircleButton icon="person" label="Profile" onPress={() => router.push("/profile")} />
        )
      }
    >
      {profile ? (
        <View style={styles.hello}>
          <Text style={styles.name}>Hi, {profile.username}</Text>
          <Text style={styles.seat}>{seatLine(profile)} · Beta tester</Text>
        </View>
      ) : profile === null ? (
        <View style={styles.hello}>
          <Text style={styles.name}>Welcome</Text>
          <Pressable onPress={() => router.push("/onboarding")} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.seat}>
              No profile yet · <Text style={styles.link}>Create one</Text>
            </Text>
          </Pressable>
        </View>
      ) : null}

      <ActionCard
        icon="tune"
        title="Customize approach"
        detail={`Choose the distance, the wind and the weather, then hand-fly the A320 ILS ${RUNWAY_ID}`}
        onPress={() => router.push("/setup")}
      />
      {saved && (
        <Card>
          <Row
            first
            icon="replay"
            title="Fly the last approach again"
            detail={savedSummary(saved)}
            onPress={() => router.push({ pathname: "/flightgame/play", params: startParams(saved) })}
          />
        </Card>
      )}

      <SectionLabel>Training</SectionLabel>
      <TileRow>
        <Tile
          icon="foggy"
          tint={PURPLE}
          title="Low visibility"
          detail="An ILS in fog to the minimum: land or go around"
          foot={tallyText(lowVis) || "New"}
          onPress={() => router.push("/lowvis")}
        />
        <Tile
          icon="emoji-events"
          tint={ORANGE}
          title="Landing challenge"
          detail="2 NM final, calm and clear: land it for a score"
          foot={landingBest ? `Best ${landingBest.score} · ${landingBest.grade}` : "No score yet"}
          onPress={() => router.push({ pathname: "/flightgame/play", params: { mode: "landing" } })}
        />
      </TileRow>
      <TileRow>
        <Tile
          icon="quiz"
          tint={GREEN}
          title="Procedures quiz"
          detail="10 questions on who does what, your misses first"
          foot={best === null ? "Not taken yet" : `Best ${best}%`}
          onPress={() => router.push("/tasksharing/quiz")}
        />
        <Tile
          icon="groups"
          tint={BLUE}
          title="Flight phases"
          detail="Read and practise each phase's task sharing"
          foot={practices ? `${practices} practice run${practices === 1 ? "" : "s"}` : "Not practised yet"}
          onPress={() => router.push("/tasksharing")}
        />
      </TileRow>

      <SectionLabel>Your flying</SectionLabel>
      <Card>
        <Row
          first
          icon="speed"
          title="Difficulty"
          detail={settings.difficulty === "easy" ? "The aircraft eases back to the ILS when you let go" : "The A320 as it flies. Easy helps you stay on the ILS"}
          value={difficultyLabel(settings.difficulty)}
          onPress={() => router.navigate("/settings")}
        />
        <Row
          icon="insights"
          title="Procedures progress"
          detail={last ? `Last: ${last.kind} ${pct(last)}%` : "Practise a phase or take the quiz to start your record"}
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
  link: {
    color: HOME.accent,
    fontWeight: "600",
  },
});
