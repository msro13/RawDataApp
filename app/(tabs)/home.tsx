import React, { useCallback, useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { debriefOfEntry, sameSetup, shortResult } from "@/components/flightgame/debrief/log";
import { useApproachLog } from "@/components/flightgame/debrief/logStore";
import { HOME, HOME_CARD, SPACING } from "@/components/flightgame/theme";
import { useAccount } from "@/components/account/useAccount";
import { historySummary } from "@/components/flightgame/landing/history";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import type { SetupChoices } from "@/components/flightgame/setup/choices";
import { savedChoices } from "@/components/flightgame/setup/saved";
import ApproachCard from "@/components/home/ApproachCard";
import ChallengeCard from "@/components/home/ChallengeCard";
import ChallengePeek from "@/components/home/ChallengePeek";
import { homeLayout } from "@/components/home/columns";
import { interviewStore } from "@/components/interview/historyStore";
import { tileLine } from "@/components/interview/interview";
import DetentSheet from "@/components/home/DetentSheet";
import { bestRanked, challengeFigures } from "@/components/ranking/ranking";
import { refreshStanding, standingStore } from "@/components/ranking/standing";
import { QUIZ_LENGTH } from "@/components/tasksharing/deck";
import { pct } from "@/components/tasksharing/history";
import { useHistory } from "@/components/tasksharing/stores";
import { Card, Row, SectionLabel, Tile, Tiles } from "@/components/tester/Cards";
import CircleButton from "@/components/tester/CircleButton";
import { initialsOf } from "@/components/tester/CircleButton.types";
import { seatLine } from "@/components/tester/profile";
import { usePilotPhoto } from "@/components/tester/photoStore";
import { useTesterProfile } from "@/components/tester/store";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// The dashboard's first page (redesigned 16 Nov 2026): the Challenge first,
// with the pilot's best, their place on the ranking and its Fly button
// (28 Nov 2026, the user: the game that brings pilots in, the easiest
// choice), then the next approach drawn on its card and flown in one tap,
// the Task Sharing quiz beside Statistics, Tasksharing (the flight phases;
// renamed 9 Dec 2026, the user) beside the Memory
// items drills (the failures, 18 Nov 2026), then the procedures and the
// feedback.
// A sheet over the airport, dragged between two heights, its cards in
// Flighty's colours (18 Nov 2026, the user); low, the Challenge in one
// line with its Fly button (28 Nov 2026, the user). On an iPad the
// Challenge and the approach side by side (8 Dec 2026, the user;
// components/home/columns.ts).
export default function HomeTab() {
  const router = useRouter();
  const profile = useTesterProfile();
  const photo = usePilotPhoto();
  const runs = useHistory();
  const quizzes = runs.filter((r) => r.kind === "quiz");
  const practices = runs.length - quizzes.length;
  const bestQuiz = quizzes.length ? Math.max(...quizzes.map(pct)) : null;
  const landingHistory = landingHistoryStore.use() ?? [];
  const landings = historySummary(landingHistory);
  const account = useAccount();
  const standing = standingStore.use() ?? null;
  const figures = challengeFigures({
    localBestG: bestRanked(landingHistory)?.rankingG ?? null,
    standing,
    userId: account.userId,
  });
  // The place read again as Home comes into view, at most once a minute;
  // offline, the one kept. Clerk hands a new getToken each render: the
  // latest is used, not watched.
  const getToken = useRef(account.getToken);
  useEffect(() => {
    getToken.current = account.getToken;
  });
  const { userId } = account;
  useFocusEffect(
    useCallback(() => {
      refreshStanding({ userId, getToken: () => getToken.current() }).catch(() => {});
    }, [userId]),
  );
  const debriefs = failureHistoryStore.use() ?? [];
  const interviews = interviewStore.use() ?? [];
  const [saved, setSaved] = useState<SetupChoices | null>(null);
  // Setup may have changed the choices meanwhile.
  useFocusEffect(useCallback(() => setSaved(savedChoices()), []));
  // How the card's approach went the last time, if it was the last flown.
  const log = useApproachLog();
  const lastFlown = log.length > 0 ? log[log.length - 1] : null;
  const last =
    saved && lastFlown && sameSetup(lastFlown.setup, saved)
      ? { text: shortResult(lastFlown), tone: debriefOfEntry(lastFlown).tone }
      : null;
  const flyChallenge = () => router.push({ pathname: "/flightgame/play", params: { mode: "landing" } });
  // The onboarding ends in the Challenge, over Home (app/onboarding.tsx).
  const { start, ipad } = useLocalSearchParams<{ start?: string; ipad?: string }>();
  const window = useWindowDimensions();
  const layout = homeLayout(Platform.OS, window.width, window.height, ipad === "1");
  const two = layout.columns === 2;
  const challenge = <ChallengeCard figures={figures} onFly={flyChallenge} onRanking={() => router.push("/ranking")} fill={two} />;
  const approach = <ApproachCard saved={saved} last={last} onSetup={() => router.push("/setup")} fill={two} />;
  useEffect(() => {
    if (start !== "challenge") return;
    router.setParams({ start: undefined });
    router.push({ pathname: "/flightgame/play", params: { mode: "landing" } });
  }, [start, router]);

  return (
    <DetentSheet
      title="Home"
      right={
        profile ? (
          <CircleButton initials={initialsOf(profile.username)} photo={photo} label="Profile" onPress={() => router.push("/profile")} />
        ) : null
      }
      peek={
        profile ? (
          <View style={styles.hello}>
            <Text style={styles.name}>Hi, {profile.username}</Text>
            <Text style={styles.seat}>{[seatLine(profile), "Beta tester"].filter(Boolean).join(" · ")}</Text>
          </View>
        ) : null
      }
      low={<ChallengePeek figures={figures} onFly={flyChallenge} />}
      maxWidth={layout.maxWidth}
    >
      {two ? (
        <View style={styles.pair}>
          {challenge}
          {approach}
        </View>
      ) : (
        <>
          {challenge}
          {approach}
        </>
      )}

      <Tiles>
        <Tile
          icon="quiz"
          look={HOME_CARD.taskSharing}
          title="Quiz"
          detail={bestQuiz === null ? `${QUIZ_LENGTH} questions on who does what` : `${QUIZ_LENGTH} questions · Best ${bestQuiz}%`}
          onPress={() => router.push("/tasksharing/quiz")}
        />
        <Tile
          icon="bar-chart"
          look={HOME_CARD.statistics}
          title="Logbook"
          detail={
            landings.best === null
              ? "Every approach, landing and drill"
              : `${count(landings.count, "landing", "landings")} · Best ${landings.best}`
          }
          onPress={() => router.navigate("/approach")}
        />
      </Tiles>
      <Tiles>
        <Tile
          icon="groups"
          look={HOME_CARD.flightPhases}
          title="Tasksharing"
          detail="Who does what, as CM1 and CM2"
          onPress={() => router.push("/tasksharing")}
        />
        <Tile
          icon="warning"
          look={HOME_CARD.memoryItems}
          title="Memory items"
          detail={
            debriefs.length
              ? `${count(debriefs.length, "drill", "drills")} flown · Last ${debriefs[debriefs.length - 1].report.score}`
              : "Windshear on the approach: act from memory"
          }
          onPress={() => router.push("/memoryitems")}
        />
      </Tiles>
      <Tiles>
        <Tile
          icon="record-voice-over"
          look={HOME_CARD.interview}
          title="Command interview"
          detail={tileLine(interviews)}
          onPress={() => router.push("/interview")}
        />
      </Tiles>

      <SectionLabel>Procedures</SectionLabel>
      <Card>
        <Row
          first
          icon="insights"
          title="Progress"
          detail={
            runs.length
              ? `${count(practices, "practice run", "practice runs")} · ${count(quizzes.length, "quiz", "quizzes")}`
              : "Practise a phase to start your record"
          }
          onPress={() => router.push("/tasksharing/progress")}
        />
      </Card>

    </DetentSheet>
  );
}

const styles = StyleSheet.create({
  pair: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: SPACING.md,
  },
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
});
