import React, { useCallback, useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { debriefOfEntry, sameSetup, shortResult } from "@/components/flightgame/debrief/log";
import { useApproachLog } from "@/components/flightgame/debrief/logStore";
import { HOME, SPACING } from "@/components/flightgame/theme";
import { useAccount } from "@/components/account/useAccount";
import { GAME_AIRCRAFT } from "@/components/aircraft/choice";
import { setGameAircraft, useGameAircraft } from "@/components/aircraft/store";
import { historySummary } from "@/components/flightgame/landing/history";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import type { SetupChoices } from "@/components/flightgame/setup/choices";
import { savedChoices } from "@/components/flightgame/setup/saved";
import { dailyConditions } from "@/components/flightgame/landing/games";
import ApproachCard from "@/components/home/ApproachCard";
import CareerCard from "@/components/home/CareerCard";
import ChallengeCard from "@/components/home/ChallengeCard";
import ChallengePeek from "@/components/home/ChallengePeek";
import { homeLayout } from "@/components/home/columns";
import ProgressLine from "@/components/home/ProgressLine";
import { homeCurrency, resetText, todayStatus } from "@/components/home/today";
import { interviewStore } from "@/components/interview/historyStore";
import { tileLine } from "@/components/interview/interview";
import DetentSheet from "@/components/home/DetentSheet";
import { levelRoute } from "@/components/progress/career";
import { useProgress } from "@/components/progress/useProgress";
import { dailyBest, dailyStandingStore, refreshDailyStanding, todaysStanding } from "@/components/ranking/daily";
import { bestRanked, challengeFigures, formatG } from "@/components/ranking/ranking";
import { refreshStanding, standingStore } from "@/components/ranking/standing";
import { QUIZ_LENGTH } from "@/components/tasksharing/deck";
import { pct } from "@/components/tasksharing/history";
import { useHistory } from "@/components/tasksharing/stores";
import { Card, Row, SectionLabel, Tile, Tiles } from "@/components/tester/Cards";
import { Segmented } from "@/components/tester/Segmented";
import CircleButton from "@/components/tester/CircleButton";
import { initialsOf } from "@/components/tester/CircleButton.types";
import { setSignInOffer, signInLead, signInOfferDue } from "@/components/tester/firstFlight";
import { usePilotPhoto } from "@/components/tester/photoStore";
import { useTesterProfile } from "@/components/tester/store";
import { LEVELS } from "@/data/career";
import { msToNextDay, utcDay } from "@/sim/game/daily";

// The onboarding's first flight (`start=first`): the Career's first level.
const FIRST_LEVEL = LEVELS[0].id;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// The dashboard's first page (redesigned 16 Nov 2026): the Challenge first,
// with the pilot's best, their place on the ranking and its Fly button
// (28 Nov 2026, the user: the game that brings pilots in, the easiest
// choice), then the next approach drawn on its card and flown in one tap,
// the Task Sharing quiz beside Statistics, Tasksharing (the flight phases;
// renamed 9 Dec 2026, the user) beside the Memory
// items drills (the failures, 18 Nov 2026), then the procedures and the
// feedback.
// A sheet of black glass over the airport, dragged between its heights, its
// cards in the app's black and white (11 Dec 2026, the user; in Flighty's
// colours from 18 Nov 2026); low, the Challenge in one
// line with its Fly button (28 Nov 2026, the user). On an iPad the
// Challenge and the approach side by side (8 Dec 2026, the user;
// components/home/columns.ts).
// Since 13 Dec 2026 (the plan's "Fun and progression" row, Phase 2): the
// greeting's second line the pilot's rank and run of days (ProgressLine),
// the Challenge card with the Daily Challenge's Today row, then the Career
// (CareerCard), the approach after them; on an iPad the Challenge and the
// Career side by side, the approach under them.
export default function HomeTab() {
  const router = useRouter();
  const profile = useTesterProfile();
  const photo = usePilotPhoto();
  // The replay exterior, A320 or A350, switched beside the greeting
  // (components/aircraft/choice.ts).
  const aircraft = useGameAircraft() ?? null;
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
      refreshDailyStanding({ userId, getToken: () => getToken.current() }).catch(() => {});
    }, [userId]),
  );
  const progress = useProgress();
  // The Daily Challenge's row: the day and its reset read again as Home
  // comes into view.
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(useCallback(() => setNow(new Date()), []));
  const day = utcDay(now);
  const dailyStanding = todaysStanding(dailyStandingStore.use(), userId, now);
  const today = {
    conditions: dailyConditions(day),
    status: todayStatus({
      place: dailyStanding ? { position: dailyStanding.me.position, total: dailyStanding.total } : null,
      bestG: dailyBest(landingHistory, day)?.rankingG ?? null,
    }),
    reset: resetText(msToNextDay(now)),
    onFly: () => router.push({ pathname: "/flightgame/play", params: { mode: "daily" } }),
  };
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
  const challenge = (
    <ChallengeCard figures={figures} onFly={flyChallenge} onRanking={() => router.push("/ranking")} fill={two} today={today} />
  );
  const nextLevel = progress.career.next;
  const career = (
    <CareerCard
      career={progress.career}
      onContinue={() => nextLevel && router.push(levelRoute(nextLevel.level))}
      onLevels={() => router.push("/career")}
      fill={two}
    />
  );
  const approach = <ApproachCard saved={saved} last={last} onSetup={() => router.push("/setup")} />;
  useEffect(() => {
    if (start !== "challenge" && start !== "first") return;
    router.setParams({ start: undefined });
    router.push(
      start === "first" ? { pathname: "/flightgame/play", params: { mode: "career", level: FIRST_LEVEL } } : { pathname: "/flightgame/play", params: { mode: "landing" } }
    );
  }, [start, router]);
  // Back from the first landing: the sign-in offered once, its figure on it.
  const signedIn = account.signedIn;
  const landed = landingHistoryStore.use()?.length ?? 0;
  useFocusEffect(
    useCallback(() => {
      if (signedIn || !signInOfferDue(landed)) return;
      setSignInOffer(null);
      const last = landingHistoryStore.get()?.at(-1);
      const lastG = last?.kind === "career" ? last.td?.g ?? null : null;
      const lead = last?.kind === "challenge" && last.rankingG != null
        ? formatG(last.rankingG) + " unassisted. Sign in to put your best Challenge on the board."
        : signInLead(lastG === null ? null : formatG(lastG));
      router.push({
        pathname: "/account",
        params: { title: "Join the ranking", lead },
      });
    }, [signedIn, landed, router])
  );

  return (
    <DetentSheet
      title="Home"
      right={
        profile ? (
          <CircleButton initials={initialsOf(profile.username)} photo={photo} label="Profile" onPress={() => router.navigate("/profile")} />
        ) : null
      }
      peek={
        profile ? (
          <View style={styles.hello}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                Hi, {profile.username}
              </Text>
              <Segmented compact value={aircraft} options={GAME_AIRCRAFT} label="Aircraft" onChange={setGameAircraft} />
            </View>
            <ProgressLine rank={progress.rank} run={homeCurrency(progress.currency)} onPress={() => router.navigate("/profile")} />
          </View>
        ) : null
      }
      low={<ChallengePeek figures={figures} onFly={flyChallenge} />}
      maxWidth={layout.maxWidth}
    >
      {two ? (
        <>
          <View style={styles.pair}>
            {challenge}
            {career}
          </View>
          {approach}
        </>
      ) : (
        <>
          {challenge}
          {career}
          {approach}
        </>
      )}

      <Tiles>
        <Tile
          icon="quiz"
          title="Quiz"
          detail={bestQuiz === null ? `${QUIZ_LENGTH} questions on who does what` : `${QUIZ_LENGTH} questions · Best ${bestQuiz}%`}
          onPress={() => router.push("/tasksharing/quiz")}
        />
        <Tile
          icon="bar-chart"
          title="Logbook"
          detail={
            landings.best === null
              ? "Every approach, landing and drill"
              : `${count(landings.count, "landing", "landings")} · Best ${landings.best}`
          }
          onPress={() => router.push("/logbook")}
        />
      </Tiles>
      <Tiles>
        <Tile
          icon="groups"
          title="Tasksharing"
          detail="Who does what, as CM1 and CM2"
          onPress={() => router.push("/tasksharing")}
        />
        <Tile
          icon="warning"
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
          tint={HOME.sky}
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
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  name: {
    flex: 1,
    color: HOME.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
});
