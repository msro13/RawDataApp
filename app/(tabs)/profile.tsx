import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";
import { useApproachLog } from "@/components/flightgame/debrief/logStore";
import { failureHistoryStore } from "@/components/flightgame/failures/historyStore";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { LOG_FILTERS, logBest, logCounts, type LogFilter, type LogSources } from "@/components/flightgame/logbook/logbook";
import { SPACING, type Hue } from "@/components/flightgame/theme";
import { ACTIVITIES } from "@/components/ui/activities";
import Glyph, { type GlyphName } from "@/components/ui/Glyph";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { pct, whenText } from "@/components/tasksharing/history";
import { useHistory } from "@/components/tasksharing/stores";
import { Card, Figures, Row, SectionLabel } from "@/components/tester/Cards";
import CircleButton from "@/components/tester/CircleButton";
import { initialsOf } from "@/components/tester/CircleButton.types";
import { pilotLine } from "@/components/tester/profile";
import Sheet from "@/components/tester/Sheet";
import { photoMenu, photoPicking } from "@/components/tester/pickPhoto";
import { removePilotPhoto, setPilotPhoto, usePilotPhoto } from "@/components/tester/photoStore";
import { useTesterProfile } from "@/components/tester/store";
import { Performance } from "@/components/progress/Performance";
import BadgeCard from "@/components/progress/BadgeCard";
import RankBar from "@/components/progress/RankBar";
import { seenBadgesStore, unseen } from "@/components/progress/seenStore";
import { hasStats, pilotStats } from "@/components/progress/stats";
import { currencyLine } from "@/components/progress/streak";
import { useProgress } from "@/components/progress/useProgress";
import { scorePct, summarizeResults, summaryLine, weakestSystems } from "@/components/systemsquiz/quiz";
import { useSystemsResults } from "@/components/systemsquiz/store";
import ReviewRow from "@/components/systemsquiz/ReviewRow";
import { A320_SYSTEMS_QUESTIONS } from "@/data/a320Systems";

const LOG_ICON: Record<LogFilter, { icon: GlyphName; hue: Hue }> = {
  approaches: { icon: ACTIVITIES.approach.icon, hue: ACTIVITIES.approach.hue },
  challenge: { icon: ACTIVITIES.challenge.icon, hue: ACTIVITIES.challenge.hue },
  memory: { icon: ACTIVITIES.memory.icon, hue: ACTIVITIES.memory.hue },
};
const LOG_TITLE: Record<LogFilter, string> = { approaches: "Approaches", challenge: "Landings", memory: "Memory item drills" };
const LOG_NONE: Record<LogFilter, string> = {
  approaches: "None flown yet",
  challenge: "None flown yet",
  memory: "None flown yet",
};

// The Profile tab (14 Dec 2026, the user: "the last one should be something
// like profile, where the user can do the typical stuff that everyone does
// on a profile. Like adding your name, your photo, your statistics, data for
// every exercise or landing. And yes, maybe one of the sub tab should be the
// feedback"; a modal from Home's avatar before, which now opens this tab).
// Since 29 Dec 2026 (the user, Apple's menus): the pilot on one line, the
// photo beside the name (tapped for a menu to take or choose one,
// pickPhoto.ts), the rank and currency, the badges as the App Store shows a
// game's achievements (all of them on app/badges.tsx), the statistics
// (components/progress/stats.ts), every flight in the logbook by its three
// lists (app/logbook.tsx, each opened on its own), the A320 Systems Quiz,
// what is flown with others, then Feedback and the app's pages. What is
// changed once (the name, the aircraft and seat, the stick, the account, the
// interview's permissions, the reset) is in Settings, the gear
// (app/settings.tsx).
export default function ProfileTab() {
  const { HOME } = useLook();
  const styles = useStyles();
  const router = useRouter();
  const profile = useTesterProfile();
  const account = useAccount();
  const photo = usePilotPhoto();
  const progress = useProgress(); // the rank, currency and badges (components/progress)
  const fresh = unseen(progress.badges, seenBadgesStore.use());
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
  // request) and the crews a replay is shared with.
  const together = (
    <>
      <SectionLabel>Fly together</SectionLabel>
      <Card>
        <Row first icon={ACTIVITIES.replays.icon} hue={ACTIVITIES.replays.hue} title="Replays" detail={account.signedIn ? "Watch saved landings and choose who can see them" : "Watch landings saved on this device"} onPress={() => router.push("/replays")} />
        <Row icon={ACTIVITIES.crews.icon} hue={ACTIVITIES.crews.hue} title="Crews" detail={account.available ? "Your colleagues, their replays and a challenge every week" : "Challenge a group of colleagues"} onPress={() => router.push("/community")} />
      </Card>
    </>
  );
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
            size={76}
            onPress={() => photoPicking && photoMenu({ hasPhoto: !!photo, onPhoto: setPilotPhoto, onRemove: removePilotPhoto })}
          />
          {photoPicking ? (
            <View style={styles.badge} pointerEvents="none">
              <Glyph name="photo-camera" size={14} color={HOME.sky} />
            </View>
          ) : null}
        </View>
        <View style={styles.names}>
          <Text style={styles.name} numberOfLines={2}>{profile.username}</Text>
          {line ? <Text style={styles.line}>{line}</Text> : null}
          <Text style={styles.line}>Flying here since {since}</Text>
        </View>
      </View>

      {account.available && !account.signedIn ? (
        <Card>
          <Row
            first
            icon="account-circle"
            hue="blue"
            title="Sign in"
            detail="Join the rankings and save replays to your account. Your logbook and quizzes stay on this device."
            onPress={() => router.push("/account")}
          />
        </Card>
      ) : null}

      <Card style={styles.rank}>
        <RankBar rank={progress.rank} xp={progress.xp} />
        <Text style={styles.currency}>
          {`${currencyLine(progress.currency)} · ${progress.currency.recent} ${progress.currency.recent === 1 ? "landing" : "landings"} in 90 days`}
        </Text>
      </Card>

      <SectionLabel onPress={() => router.push("/badges")}>Badges</SectionLabel>
      <BadgeCard earned={progress.badges} fresh={fresh} onPress={() => router.push("/badges")} />

      <SectionLabel>Statistics</SectionLabel>
      <Card>
        {hasStats(statSrc) ? (
          <Figures items={pilotStats(statSrc)} />
        ) : (
          <Row first icon="insights" title="Nothing flown yet" detail="Fly the Challenge from Home: your landings, approaches, drills and quizzes add up here." />
        )}
      </Card>
      <Performance />

      <SectionLabel onPress={() => router.push("/logbook")}>Your flights</SectionLabel>
      <Card>
        {LOG_FILTERS.map((f, i) => {
          const best = logBest(logSrc, f.id);
          return (
            <Row
              key={f.id}
              first={i === 0}
              {...LOG_ICON[f.id]}
              title={LOG_TITLE[f.id]}
              detail={counts[f.id] === 0 ? LOG_NONE[f.id] : best ? `${best.value} · ${best.label}` : undefined}
              value={counts[f.id] > 0 ? String(counts[f.id]) : undefined}
              onPress={() => router.push({ pathname: "/logbook", params: { filter: f.id } })}
            />
          );
        })}
      </Card>

      {/* The A320 Systems Quiz's scores (15 Dec 2026, the user: "his scores
          will be saved in his profile"): the summary, the systems missed
          most, the last five quizzes. */}
      <SectionLabel onPress={() => router.push("/systemsquiz")}>A320 Systems Quiz</SectionLabel>
      <Card>
        {systems ? (
          <Figures
            items={[
              { label: "best", value: `${systems.bestPct}%` },
              { label: "average", value: `${systems.averagePct}%` },
              { label: systems.count === 1 ? "quiz" : "quizzes", value: String(systems.count) },
            ]}
          />
        ) : (
          <Row first icon={ACTIVITIES.systems.icon} hue={ACTIVITIES.systems.hue} title="Take the quiz" detail={summaryLine(null)} onPress={() => router.push("/systemsquiz")} />
        )}
        {systems && weakest.length ? <Text style={styles.weak}>{`Most missed: ${weakest.map((w) => w.system).join(", ")}`}</Text> : null}
        {systemsResults
          .slice(-5)
          .reverse()
          .map((r) => (
            <Row key={r.id} icon="fact-check" title={`${r.correct} of ${r.total}`} detail={whenText(r.at)} value={`${scorePct(r)}%`} />
          ))}
        <ReviewRow results={systemsResults} />
      </Card>

      {together}

      <SectionLabel>Runway 35</SectionLabel>
      <Card>
        <Row first icon="rate-review" hue="pink" title="Send feedback" onPress={() => router.push("/feedback")} />
        <Row icon="help" hue="blue" title="Support" onPress={() => router.push("/support")} />
        <Row icon="privacy-tip" hue="indigo" title="Privacy policy" onPress={() => router.push("/privacy")} />
        <Row icon="description" hue="grey" title="Terms of use" onPress={() => router.push("/terms")} />
        <Row icon="info" hue="grey" title="Version" value={Constants.expoConfig?.version ?? "–"} />
      </Card>
    </Sheet>
  );
}

const useStyles = lookStyles(({ HOME, INK }) => StyleSheet.create({
  who: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  // The avatar's camera badge, at its foot on the right.
  badge: {
    position: "absolute",
    right: -3,
    bottom: -3,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: HOME.field,
    borderWidth: 3,
    borderColor: HOME.sheet,
  },
  names: {
    flex: 1,
    gap: 1,
  },
  name: {
    color: HOME.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  line: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
  },
  rank: {
    padding: INK.margin,
    gap: SPACING.md,
  },
  currency: {
    color: HOME.text2,
    fontSize: 14,
  },
  weak: {
    color: HOME.text2,
    fontSize: 14,
    lineHeight: 19,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
  },
}));
