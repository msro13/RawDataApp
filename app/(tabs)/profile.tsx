import React, { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";
import { BADGES } from "@/data/badges";
import { useApproachLog } from "@/components/flightgame/debrief/logStore";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { LOG_FILTERS, logBest, logCounts, type LogFilter, type LogSources } from "@/components/flightgame/logbook/logbook";
import { SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { pct, whenText } from "@/components/tasksharing/history";
import { useHistory } from "@/components/tasksharing/stores";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import CircleButton from "@/components/tester/CircleButton";
import { initialsOf } from "@/components/tester/CircleButton.types";
import { pilotLine } from "@/components/tester/profile";
import Sheet from "@/components/tester/Sheet";
import { photoMenu, photoPicking } from "@/components/tester/pickPhoto";
import { removePilotPhoto, setPilotPhoto, usePilotPhoto } from "@/components/tester/photoStore";
import { useTesterProfile } from "@/components/tester/store";
import { Performance } from "@/components/progress/Performance";
import BadgeGrid from "@/components/progress/BadgeGrid";
import RankBar from "@/components/progress/RankBar";
import { markSeen, seenBadgesStore, unseen } from "@/components/progress/seenStore";
import { hasStats, pilotStats } from "@/components/progress/stats";
import { currencyLine } from "@/components/progress/streak";
import { useProgress } from "@/components/progress/useProgress";
import { scorePct, summarizeResults, summaryLine, weakestSystems } from "@/components/systemsquiz/quiz";
import { useSystemsResults } from "@/components/systemsquiz/store";
import ReviewRow from "@/components/systemsquiz/ReviewRow";
import { A320_SYSTEMS_QUESTIONS } from "@/data/a320Systems";

const BADGE_COUNT = BADGES.length;

const LOG_ICON: Record<LogFilter, React.ComponentProps<typeof Row>["icon"]> = {
  approaches: "flight-land",
  challenge: "emoji-events",
  memory: "warning",
};
const LOG_TITLE: Record<LogFilter, string> = { approaches: "Approaches", challenge: "Landings", memory: "Memory item drills" };
const LOG_NONE: Record<LogFilter, string> = {
  approaches: "None yet: set one up from Home",
  challenge: "The Challenge, the Career and the Daily",
  memory: "None yet: fly one from Memory items",
};

// The Profile tab (14 Dec 2026, the user: "the last one should be something
// like profile, where the user can do the typical stuff that everyone does
// on a profile. Like adding your name, your photo, your statistics, data for
// every exercise or landing. And yes, maybe one of the sub tab should be the
// feedback"; a modal from Home's avatar before, which now opens this tab).
// The pilot (the photo, tapped for a menu to take or choose one,
// pickPhoto.ts; the name, what they fly, since when), the rank and
// currency, the statistics (components/progress/stats.ts), every flight in
// the logbook by its three lists (app/logbook.tsx, each opened on its
// own), the badges, Feedback, the app's pages. What is changed once (the
// name, the aircraft and seat, the stick, the account, the interview's
// permissions, the reset) is in Settings, the gear (app/settings.tsx).
export default function ProfileTab() {
  const { HOME } = useLook();
  const styles = useStyles();
  const router = useRouter();
  const profile = useTesterProfile();
  const account = useAccount();
  const photo = usePilotPhoto();
  // The rank, currency and badges (components/progress, 13 Dec 2026): the
  // badges new since Profile last showed them keep their dot while it is
  // in view, and are seen from then on. A tab stays mounted: it is each
  // time it comes into view, not once.
  const progress = useProgress();
  const [fresh, setFresh] = useState(() => unseen(progress.badges, seenBadgesStore.get()));
  useFocusEffect(
    useCallback(() => {
      setFresh(unseen(progress.badges, seenBadgesStore.get()));
      markSeen(progress.badges);
    }, [progress.badges]),
  );
  const approaches = useApproachLog();
  const landings = landingHistoryStore.use() ?? [];
  const failures = failureHistoryStore.use() ?? [];
  const quizzes = useHistory().filter((r) => r.kind === "quiz");
  const systemsResults = useSystemsResults();
  const systems = summarizeResults(systemsResults);
  const weakest = weakestSystems(systemsResults, A320_SYSTEMS_QUESTIONS);
  const statSrc = { landings, approaches, failures, quizBest: quizzes.length ? Math.max(...quizzes.map(pct)) : null };
  const logSrc: LogSources = { approaches, landings, failures };
  const counts = logCounts(logSrc);
  const settings = <CircleButton icon="settings" label="Settings" onPress={() => router.push("/settings")} />;
  // The saved replay library (#166, restored 21 Dec 2026 at the user's
  // request) and the crews its Friends setting shares with.
  const together = <>
      <SectionLabel>Fly together</SectionLabel>
      <Card>
        <Row first icon="movie" title="Replays" detail={account.signedIn ? "Watch saved landings and choose who can see them" : "Watch landings saved on this device"} onPress={() => router.push("/replays")} />
        <Row icon="groups" title="Friends" detail={account.available ? "Start a crew for replays and weekly challenges" : "Challenge a group of colleagues"} onPress={() => router.push("/community")} />
      </Card>
  </>;
  if (!profile) return <Sheet title="Profile" right={settings}>{together}</Sheet>;

  const since = new Date(profile.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  const line = pilotLine(profile);
  return (
    <Sheet title="Profile" right={settings}>
      <View style={styles.who}>
        <View>
          <CircleButton
            initials={initialsOf(profile.username)}
            photo={photo}
            label={photoPicking ? (photo ? "Change your photo" : "Add your photo") : profile.username}
            size={84}
            onPress={() => photoPicking && photoMenu({ hasPhoto: !!photo, onPhoto: setPilotPhoto, onRemove: removePilotPhoto })}
          />
          {photoPicking ? (
            <View style={styles.badge} pointerEvents="none">
              <MaterialIcons name="photo-camera" size={15} color={HOME.sky} />
            </View>
          ) : null}
        </View>
        <Text style={styles.name}>{profile.username}</Text>
        {line ? <Text style={styles.line}>{line}</Text> : null}
        <Text style={styles.since}>Flying here since {since}</Text>
      </View>

      <Card style={styles.rank}>
        <RankBar rank={progress.rank} xp={progress.xp} />
        <Text style={styles.currency}>
          {`${currencyLine(progress.currency)} · ${progress.currency.recent} ${progress.currency.recent === 1 ? "landing" : "landings"} in 90 days`}
        </Text>
      </Card>

      {account.available && !account.signedIn ? (
        <Card>
          <Row
            first
            icon="account-circle"
            tint={HOME.sky}
            title="Sign in"
            detail="Join the rankings and save replays to your account. Your logbook and quizzes stay on this device."
            onPress={() => router.push("/account")}
          />
        </Card>
      ) : null}

      {together}
      <SectionLabel>Statistics</SectionLabel>
      {hasStats(statSrc) ? (
        <Card style={styles.stats}>
          <View style={styles.figures}>
            {pilotStats(statSrc).map((f) => (
              <View key={f.label} style={styles.figure} accessible accessibilityLabel={`${f.value} ${f.label}`}>
                <Text style={styles.figureValue}>{f.value}</Text>
                <Text style={styles.figureLabel}>{f.label}</Text>
              </View>
            ))}
          </View>
        </Card>
      ) : (
        <Card>
          <Row first icon="insights" title="Nothing flown yet" detail="Fly the Challenge from Home: your landings, approaches, drills and quizzes add up here." />
        </Card>
      )}

      <Performance />
      <SectionLabel>Your flights</SectionLabel>
      <Card>
        {LOG_FILTERS.map((f, i) => {
          const best = logBest(logSrc, f.id);
          return (
            <Row
              key={f.id}
              first={i === 0}
              icon={LOG_ICON[f.id]}
              tint={HOME.sky}
              title={LOG_TITLE[f.id]}
              detail={counts[f.id] === 0 ? LOG_NONE[f.id] : best ? `Best ${best.value}, ${best.label}` : undefined}
              value={counts[f.id] > 0 ? String(counts[f.id]) : undefined}
              onPress={() => router.push({ pathname: "/logbook", params: { filter: f.id } })}
            />
          );
        })}
      </Card>

      {/* The A320 Systems Quiz's scores (15 Dec 2026, the user: "his scores
          will be saved in his profile"): the summary, the systems missed
          most, the last five quizzes. */}
      <SectionLabel>A320 Systems Quiz</SectionLabel>
      {systems ? (
        <Card style={styles.stats}>
          <View style={styles.figures}>
            {[
              { label: "Best", value: `${systems.bestPct}%` },
              { label: "Average", value: `${systems.averagePct}%` },
              { label: systems.count === 1 ? "Quiz" : "Quizzes", value: String(systems.count) },
            ].map((f) => (
              <View key={f.label} style={styles.figure} accessible accessibilityLabel={`${f.label} ${f.value}`}>
                <Text style={styles.figureValue}>{f.value}</Text>
                <Text style={styles.figureLabel}>{f.label}</Text>
              </View>
            ))}
          </View>
          {weakest.length ? <Text style={styles.weak}>{`Most missed in quizzes · ${weakest.map((w) => w.system).join(", ")}`}</Text> : null}
        </Card>
      ) : null}
      <Card>
        {systemsResults
          .slice(-5)
          .reverse()
          .map((r, i) => (
            <Row key={r.id} first={i === 0} icon="fact-check" title={`${r.correct} / ${r.total}`} detail={whenText(r.at)} value={`${scorePct(r)}%`} />
          ))}
        <Row
          first={systemsResults.length === 0}
          icon="flight"
          tint={HOME.sky}
          title={systems ? "Take another quiz" : "Take the quiz"}
          detail={systems ? undefined : summaryLine(null)}
          onPress={() => router.push("/systemsquiz")}
        />
        <ReviewRow results={systemsResults} />
      </Card>

      <SectionLabel>{`Badges · ${progress.badges.size} of ${BADGE_COUNT}`}</SectionLabel>
      <BadgeGrid earned={progress.badges} fresh={fresh} />

      <SectionLabel>Help us improve</SectionLabel>
      <Card>
        <Row
          first
          icon="rate-review"
          tint={HOME.sky}
          title="Feedback"
          detail="What works, what does not, the quiz questions you flagged"
          onPress={() => router.push("/feedback")}
        />
      </Card>

      <SectionLabel>About</SectionLabel>
      <Card>
        <Row first icon="privacy-tip" title="Privacy policy" onPress={() => router.push("/privacy")} />
        <Row icon="help" title="Support" onPress={() => router.push("/support")} />
        <Row icon="description" title="Terms of use" onPress={() => router.push("/terms")} />
        <Row icon="info" title="Version" value={Constants.expoConfig?.version ?? "–"} />
      </Card>
    </Sheet>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  who: {
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: -SPACING.sm,
    marginBottom: SPACING.sm,
  },
  // The avatar's camera badge, at its foot on the right.
  badge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HOME.field,
    borderWidth: 3,
    borderColor: HOME.sheet,
  },
  name: {
    color: HOME.text,
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.4,
    marginTop: SPACING.xs,
  },
  since: {
    color: HOME.text2,
    fontSize: 15,
  },
  rank: {
    padding: INK.margin,
    gap: SPACING.md,
  },
  currency: {
    color: HOME.text2,
    fontSize: 14,
  },
  line: {
    color: HOME.text,
    fontSize: 16,
    fontWeight: "500",
  },
  stats: {
    padding: INK.margin,
  },
  figures: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: SPACING.lg,
  },
  figure: {
    width: "33.33%",
    gap: 2,
  },
  figureValue: {
    color: HOME.text,
    fontSize: 24,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    letterSpacing: -0.3,
  },
  weak: {
    color: HOME.text2,
    fontSize: 14,
    marginTop: SPACING.lg,
  },
  figureLabel: {
    color: HOME.text2,
    fontSize: 13,
  },
}));
