import React, { useCallback, useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { debriefOfEntry, sameSetup, shortResult } from "@/components/flightgame/debrief/log";
import { useApproachLog } from "@/components/flightgame/debrief/logStore";
import { SPACING } from "@/components/flightgame/theme";
import { recordOf } from "@/components/efato/history";
import { efatoHistoryStore } from "@/components/efato/store";
import { useAccount } from "@/components/account/useAccount";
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
import DailyCard from "@/components/home/DailyCard";
import EfatoCard from "@/components/home/EfatoCard";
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
import { SectionLabel, Tile, Tiles } from "@/components/tester/Cards";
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
// Since 23 Dec 2026 (the user: a better design and experience of the main
// menu, over colour blooms): the greeting is the page's title, where "Home"
// stood over it (the tab says that), so the Challenge's buttons come up
// under it as Home opens, on an iPhone SE too; and what was a run of tiles
// and a row is two groups, Train (the quiz, the memory items, Tasksharing,
// the command interview) and Your record (the Logbook, Progress).
// Since 26 Dec 2026 (the user) the Daily Challenge is a card of its own
// under the Challenge's (DailyCard).
// Since 28 Dec 2026 (the user: "Engine failure should be second on the main
// menu") the engine failure after take-off is the second card (EfatoCard),
// the Daily Challenge the third; on an iPad both beside the Challenge, the
// Career and the approach side by side under them.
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
      refreshDailyStanding({ userId, getToken: () => getToken.current() }).catch(() => {});
    }, [userId]),
  );
  const progress = useProgress();
  // The Daily Challenge's card: the day and its reset read again as Home
  // comes into view.
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(useCallback(() => setNow(new Date()), []));
  const day = utcDay(now);
  const dailyStanding = todaysStanding(dailyStandingStore.use(), userId, now);
  const daily = (
    <DailyCard
      conditions={dailyConditions(day)}
      status={todayStatus({
        place: dailyStanding ? { position: dailyStanding.me.position, total: dailyStanding.total } : null,
        bestG: dailyBest(landingHistory, day)?.rankingG ?? null,
      })}
      reset={resetText(msToNextDay(now))}
      onFly={() => router.push({ pathname: "/flightgame/play", params: { mode: "daily" } })}
    />
  );
  const efato = <EfatoCard record={recordOf(efatoHistoryStore.use() ?? [])} onFly={() => router.push("/efato")} />;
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
    <ChallengeCard figures={figures} leaders={standing?.leaders ?? []} onFly={flyChallenge} onRanking={() => router.push("/ranking")} fill={two} />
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
  const approach = <ApproachCard saved={saved} last={last} onSetup={() => router.push("/setup")} fill={two} />;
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

  const train = [
    <Tile
      key="quiz"
      icon="quiz"
      title="Quiz"
      detail={bestQuiz === null ? `${QUIZ_LENGTH} questions on who does what` : `${QUIZ_LENGTH} questions · Best ${bestQuiz}%`}
      onPress={() => router.push("/tasksharing/quiz")}
    />,
    <Tile
      key="memory"
      icon="warning"
      title="Memory items"
      detail={
        debriefs.length
          ? `${count(debriefs.length, "drill", "drills")} flown · Last ${debriefs[debriefs.length - 1].report.score}`
          : "Flashcards, then fly the drills"
      }
      onPress={() => router.push("/memoryitems")}
    />,
    <Tile
      key="tasksharing"
      icon="groups"
      title="Tasksharing"
      detail="Who does what, as CM1 and CM2"
      onPress={() => router.push("/tasksharing")}
    />,
    <Tile
      key="interview"
      icon="record-voice-over"
      title="Command interview"
      detail={interviews.length ? tileLine(interviews) : "Practise your upgrade panel"}
      onPress={() => router.push("/interview")}
    />,
  ];

  return (
    <DetentSheet
      title={profile ? `Hi, ${profile.username}` : "Home"}
      right={
        profile ? (
          <CircleButton initials={initialsOf(profile.username)} photo={photo} label="Profile" onPress={() => router.navigate("/profile")} />
        ) : null
      }
      peek={
        profile ? (
          <View style={styles.rank}>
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
            <View style={styles.stack}>
              {efato}
              {daily}
            </View>
          </View>
          <View style={styles.pair}>
            {career}
            {approach}
          </View>
        </>
      ) : (
        <>
          {challenge}
          {efato}
          {daily}
          {career}
          {approach}
        </>
      )}

      <SectionLabel>Train</SectionLabel>
      {two ? <Tiles>{train}</Tiles> : <><Tiles>{train.slice(0, 2)}</Tiles><Tiles>{train.slice(2)}</Tiles></>}

      <SectionLabel>Your record</SectionLabel>
      <Tiles>
        <Tile
          icon="menu-book"
          title="Logbook"
          detail={
            landings.best === null
              ? "Every approach, landing and drill"
              : `${count(landings.count, "landing", "landings")} · Best ${landings.best}`
          }
          onPress={() => router.push("/logbook")}
        />
        <Tile
          icon="insights"
          title="Progress"
          detail={
            runs.length
              ? `${count(practices, "practice run", "practice runs")} · ${count(quizzes.length, "quiz", "quizzes")}`
              : "Your practice and quiz results"
          }
          onPress={() => router.push("/tasksharing/progress")}
        />
      </Tiles>
    </DetentSheet>
  );
}

const styles = StyleSheet.create({
  pair: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: SPACING.md,
  },
  // As wide as the card beside it, whose padding is its least width.
  stack: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 2 * (SPACING.lg + 4),
    gap: SPACING.md,
  },
  rank: {
    marginTop: -SPACING.sm,
    marginBottom: SPACING.sm,
  },
});
