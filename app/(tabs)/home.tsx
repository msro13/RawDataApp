import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { debriefOfEntry, sameSetup, shortResult } from "@/components/flightgame/debrief/log";
import { useApproachLog } from "@/components/flightgame/debrief/logStore";
import { SPACING } from "@/components/flightgame/theme";
import { useAccount } from "@/components/account/useAccount";
import { ACTIVITIES } from "@/components/ui/activities";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import type { SetupChoices } from "@/components/flightgame/setup/choices";
import { savedChoices } from "@/components/flightgame/setup/saved";
import { dailyConditions } from "@/components/flightgame/landing/games";
import ApproachCard from "@/components/home/ApproachCard";
import { homeLayout } from "@/components/home/columns";
import HomeHero from "@/components/home/HomeHero";
import Liveries from "@/components/home/Liveries";
import RankingCard from "@/components/home/RankingCard";
import { dailyLine, nextHomeRefresh, resetText, todayStatus } from "@/components/home/today";
import FlightRow from "@/components/flightgame/logbook/LogRow";
import { recentRows } from "@/components/flightgame/logbook/logbook";
import { chapterOf, levelRoute } from "@/components/progress/career";
import { useProgress } from "@/components/progress/useProgress";
import { dailyBest, dailyStandingStore, refreshDailyStanding, todaysStanding } from "@/components/ranking/daily";
import { bestRanked, challengeFigures, formatG } from "@/components/ranking/ranking";
import { refreshStanding, standingStore } from "@/components/ranking/standing";
import { Card, Footnote, PlayRow, SectionLabel, Shelf, ShelfCard, shelfCardWidth } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { useTraining } from "@/components/training/useTraining";
import CircleButton from "@/components/tester/CircleButton";
import { initialsOf } from "@/components/tester/CircleButton.types";
import { setSignInOffer, signInLead, signInOfferDue } from "@/components/tester/firstFlight";
import { usePilotPhoto } from "@/components/tester/photoStore";
import { useTesterProfile } from "@/components/tester/store";
import { LEVELS } from "@/data/career";
import { msToNextDay, utcDay } from "@/sim/game/daily";

// The onboarding's first flight (`start=first`): the Career's first level.
const FIRST_LEVEL = LEVELS[0].id;

// The app's front page, since 29 Dec 2026 laid out as Apple Games' (the
// user: "menus Apple would use for its software", with their screenshots):
// one page that scrolls, its head the pilot's aircraft against the sky with
// the Challenge and its button (HomeHero; first since 28 Nov 2026, the user),
// then what is under way (the Daily Challenge and the Career's next level),
// the ranking in short, the approach the pilot sets up, their aircraft, the
// training and the latest flights. A section's heading with a chevron opens
// its page. What Train and the Logbook hold is only sampled here: a thing to
// do has one page of its own. On an iPad the cards go side by side
// (components/home/columns.ts; 8 Dec 2026, the user).
// Until then a sheet of glass dragged over colour blooms, its greeting and
// the pilot's rank on it (Profile has both).
export default function HomeTab() {
  const router = useRouter();
  const profile = useTesterProfile();
  const photo = usePilotPhoto();
  const training = useTraining();
  const landingHistory = landingHistoryStore.use() ?? [];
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
  // The competition changes at midnight UTC. A pilot can leave Home open
  // across that boundary or come back to it in another time zone.
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(useCallback(() => {
    let timer: ReturnType<typeof setTimeout>;
    const wake = () => {
      clearTimeout(timer);
      const current = new Date();
      setNow(current);
      timer = setTimeout(wake, nextHomeRefresh(current));
    };
    wake();
    const sub = AppState.addEventListener("change", state => {
      if (state === "active") wake();
      else clearTimeout(timer);
    });
    return () => { clearTimeout(timer); sub.remove(); };
  }, []));
  const day = utcDay(now);
  useFocusEffect(
    useCallback(() => {
      if (day !== utcDay()) return; // On refocus the clock can still show yesterday for one render.
      refreshStanding({ userId, getToken: () => getToken.current() }).catch(() => {});
      refreshDailyStanding({ userId, getToken: () => getToken.current() }).catch(() => {});
    }, [userId, day]),
  );
  const progress = useProgress(now);
  const dailyStanding = todaysStanding(dailyStandingStore.use(), userId, now);
  const dailyDetail = dailyLine(
    todayStatus({
      place: dailyStanding ? { position: dailyStanding.me.position, total: dailyStanding.total } : null,
      bestG: dailyBest(landingHistory, day)?.rankingG ?? null,
    }),
    progress.currency,
    resetText(msToNextDay(now))
  );
  const drills = failureHistoryStore.use() ?? [];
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
  // Start landing on the welcome screen starts the first Career flight.
  const { start, ipad } = useLocalSearchParams<{ start?: string; ipad?: string }>();
  const window = useWindowDimensions();
  const layout = homeLayout(Platform.OS, window.width, window.height, ipad === "1");
  const two = layout.columns === 2;
  const next = progress.career.next;
  const underWay = (
    <Card style={two && styles.half}>
      <PlayRow
        first
        icon={ACTIVITIES.daily.icon}
        hue={ACTIVITIES.daily.hue}
        title={ACTIVITIES.daily.title}
        detail={`${dailyConditions(day)}\n${dailyDetail}`}
        action="Fly"
        actionLabel="Fly the Daily Challenge"
        onAction={() => router.push({ pathname: "/flightgame/play", params: { mode: "daily" } })}
      />
      {next ? (
        <PlayRow
          icon={ACTIVITIES.career.icon}
          hue={ACTIVITIES.career.hue}
          title={ACTIVITIES.career.title}
          detail={`${chapterOf(next.level).title}: ${next.level.title}\n${progress.career.stars === 0 ? "From cadet to captain" : `${progress.career.stars} of ${progress.career.max} stars`}`}
          action={progress.career.stars === 0 ? "Start" : "Continue"}
          actionLabel={`${progress.career.stars === 0 ? "Start" : "Continue"} the Career`}
          onAction={() => router.push(levelRoute(next.level))}
          onPress={() => router.push("/career")}
        />
      ) : (
        <PlayRow
          icon={ACTIVITIES.career.icon}
          hue={ACTIVITIES.career.hue}
          title={ACTIVITIES.career.title}
          detail={"Signed off: every level, every star"}
          action="Levels"
          onAction={() => router.push("/career")}
        />
      )}
    </Card>
  );
  const board = <RankingCard figures={figures} leaders={standing?.leaders ?? []} onPress={() => router.navigate("/leaderboard")} />;
  const approach = <ApproachCard saved={saved} last={last} onSetup={() => router.push("/setup")} />;
  const recent = recentRows({ approaches: log, landings: landingHistory, failures: drills }, 3);
  // The cards of a shelf: two in sight on a phone, as many as fit on an iPad.
  const page = Math.min(window.width, layout.maxWidth ?? 720);
  const cardWidth = shelfCardWidth(page);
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
    <Sheet
      title="Home"
      right={profile ? <CircleButton initials={initialsOf(profile.username)} photo={photo} label="Profile" size={40} onPress={() => router.navigate("/profile")} /> : null}
      hero={(scrollY) => <HomeHero scrollY={scrollY} window={window} fresh={figures[0].kind === "none"} onFly={flyChallenge} />}
      maxWidth={layout.maxWidth}
    >
      {two ? (
        <>
          <View style={styles.pair}>
            <View style={styles.column}>
              <SectionLabel>Continue</SectionLabel>
              {underWay}
            </View>
            <View style={styles.column}>
              <SectionLabel onPress={() => router.navigate("/leaderboard")}>Ranking</SectionLabel>
              {board}
            </View>
          </View>
          <SectionLabel>Your approach</SectionLabel>
          {approach}
        </>
      ) : (
        <>
          <SectionLabel>Continue</SectionLabel>
          {underWay}
          <SectionLabel onPress={() => router.navigate("/leaderboard")}>Ranking</SectionLabel>
          {board}
          <SectionLabel>Your approach</SectionLabel>
          {approach}
        </>
      )}

      <SectionLabel>Your aircraft</SectionLabel>
      <Liveries cardWidth={cardWidth} />
      <Footnote>The A350 flies on a version of the A320 flight model: slower to answer, with an earlier flare.</Footnote>

      <SectionLabel onPress={() => router.navigate("/train")}>Train</SectionLabel>
      <Shelf>
        {training.map((t) => (
          <ShelfCard key={t.id} width={cardWidth} icon={ACTIVITIES[t.id].icon} hue={ACTIVITIES[t.id].hue} title={ACTIVITIES[t.id].short} detail={t.short} onPress={t.open} />
        ))}
      </Shelf>

      {recent.length > 0 ? (
        <>
          <SectionLabel eyebrow="From your logbook" icon="menu-book" onPress={() => router.push("/logbook")}>
            Recent flights
          </SectionLabel>
          <Card>
            {recent.map((r, i) => (
              <FlightRow
                key={`${r.kind}-${r.e.id}`}
                row={r}
                first={i === 0}
                onPress={() => (r.kind === "approach" ? router.push({ pathname: "/debrief", params: { id: r.e.id } }) : router.push({ pathname: "/logbook", params: { filter: r.kind } }))}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  pair: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: SPACING.lg,
  },
  column: {
    flex: 1,
    gap: SPACING.md,
  },
  half: {
    flex: 1,
  },
});
