import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { LIGHT, SPACING } from "@/components/flightgame/theme";
import { lookStyles, useLook } from "@/components/ui/scheme";
import { fetchDaily, fetchRanking, rankingAvailable, type FetchedBoard } from "@/components/ranking/api";
import { dailyBest, dailyStandingStore, syncDaily, useDailySyncError } from "@/components/ranking/daily";
import { dailyConditions } from "@/components/flightgame/landing/games";
import { Segmented } from "@/components/tester/Choice";
import { weekOf, weeklyEvent } from "@/sim/game/events";
import { utcDay } from "@/sim/game/daily";
import { bestRanked, formatG, ordinal, reviewMark, reviewNotes, standingOf, type RankingEntry } from "@/components/ranking/ranking";
import { standingStore } from "@/components/ranking/standing";
import { syncRanking, useSyncError } from "@/components/ranking/sync";
import { Card, Row, SectionLabel } from "@/components/tester/Cards";
import Sheet from "@/components/tester/Sheet";
import { useTesterProfile } from "@/components/tester/store";
import { ACTIVITIES } from "@/components/ui/activities";
import { TextLink } from "@/components/ui/Buttons";
import { gradient } from "@/components/ui/gradient";

const useMedal = lookStyles(({ HOME }) => [HOME.gold, HOME.silver, HOME.bronze]);

const day = (at: string) => {
  const d = new Date(at);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

function EntryRow({ e, first }: { e: RankingEntry; first: boolean }) {
  const { HOME } = useLook();
  const styles = useStyles();
  const medal = useMedal();
  return (
    <Row
      first={first}
      lead={
        <Text style={[styles.place, { color: e.position <= 3 ? medal[e.position - 1] : e.me ? HOME.sunlit : HOME.text2 }]} numberOfLines={1} adjustsFontSizeToFit>
          {e.position}
        </Text>
      }
      title={`${e.name}${reviewMark(e)}${e.me ? " (you)" : ""}`}
      titleTint={e.me ? HOME.sunlit : undefined}
      detail={[day(e.landedAt), e.score === null ? null : `Score ${e.score}`].filter(Boolean).join(" · ")}
      value={formatG(e.g)}
    />
  );
}

type BoardId = "challenge" | "daily";
const BOARDS: readonly BoardId[] = ["challenge", "daily"];

// The Challenge's ranking, a modal sheet from the
// Challenge's report (decided 21 Nov 2026, the user): every signed-in
// pilot's best Challenge landing, the softest touchdown first, under the
// pilot's own place. Anyone may look; signing in (iPhone and iPad) puts
// the pilot on it. Opening it sends this device's best if the server has
// yet to hear of it, then loads the board. Today's, the Daily Challenge's
// (13 Dec 2026), beside it (`board=daily` opens on it). Since 14 Dec 2026
// the same boards are the Ranking tab (`tab`, app/(tabs)/leaderboard.tsx),
// a page without the close button; the modal (app/ranking.tsx) stays for
// the report, which opens it over itself. The board comes first, the week's
// event and the crews under it (29 Dec 2026).
export default function RankingBoard({ tab = false }: { tab?: boolean }) {
  const { HOME } = useLook();
  const styles = useStyles();
  const router = useRouter();
  const account = useAccount();
  const params = useLocalSearchParams<{ board?: string }>();
  const [boardId, setBoardId] = useState<BoardId>(params.board === "daily" ? "daily" : "challenge");
  const daily = boardId === "daily";
  const [day, setDay] = useState(() => utcDay());
  const [around, setAround] = useState(false);
  const name = useTesterProfile()?.username ?? null;
  const history = landingHistoryStore.use() ?? [];
  const localBest = daily ? dailyBest(history, day) : bestRanked(history);
  const [board, setBoard] = useState<FetchedBoard | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [failure, setFailure] = useState<string | null>(null); // why the board did not load
  const challengeError = useSyncError();
  const dailyError = useDailySyncError();
  const syncError = daily ? dailyError : challengeError;
  // Clerk hands a new getToken each render: the latest is used, not watched.
  const getToken = useRef(account.getToken);
  useEffect(() => {
    getToken.current = account.getToken;
  });
  const { userId, signedIn } = account;
  // Each load numbered: one overtaken by a newer (the other board chosen
  // meanwhile, or a retry) leaves the screen alone when it ends.
  const loads = useRef(0);

  const load = useCallback(async () => {
    if (!rankingAvailable()) return;
    const n = ++loads.current;
    const current = () => n === loads.current;
    setState((s) => (s === "ready" ? s : "loading"));
    const token = () => getToken.current();
    // Never throws: a refused best is kept in useSyncError (the Daily's in
    // useDailySyncError).
    if (daily) await syncDaily({ userId, name, getToken: token });
    else await syncRanking({ userId, name, getToken: token });
    try {
      const b = daily ? await fetchDaily(day, userId ? token : null) : await fetchRanking(userId ? token : null);
      if (!daily) standingStore.set(standingOf(b, b.tokenRefused ? null : userId));
      else if (b.me && userId && !b.tokenRefused) dailyStandingStore.set({ day, userId, me: b.me, total: b.total });
      if (!current()) return;
      setBoard(b);
      setFailure(null);
      setState("ready");
    } catch (e) {
      if (!current()) return;
      // The server's reason when it gave one; offline, the connection.
      const m = (e as Error)?.message ?? "";
      setFailure(m.startsWith("The ranking did not load: ") ? m.slice("The ranking did not load: ".length) : null);
      setState("failed");
    }
  }, [userId, name, daily, day]);
  // A board of its own when the other is chosen.
  const choose = (b: BoardId) => {
    if (b === boardId) return;
    loads.current++; // the other board's load, if still running, ends unseen
    setBoard(null);
    setState("loading");
    setAround(false);
    setBoardId(b);
  };
  useFocusEffect(
    useCallback(() => {
      setDay(utcDay());
      void load();
      const clock = setInterval(() => setDay(utcDay()), 30000);
      return () => clearInterval(clock);
    }, [load])
  );

  const flyChallenge = () => router.push({ pathname: "/flightgame/play", params: { mode: daily ? "daily" : "landing" } });
  const me = board?.me ?? null;
  const nearby = board?.around;
  const nextPilot = me && nearby?.find(e => e.position === me.position - 1);
  const entries = around && nearby ? nearby : board?.entries ?? [];
  const meShown = !!me && entries.some((e) => e.me);
  // An asterisk on a pilot under review, and why under the board.
  const reviews = board ? reviewNotes(me && !meShown ? [...entries, me] : entries) : [];

  // The pilot's place, or what it takes to have one.
  let you: React.ReactNode;
  if (me) {
    you = (
      <View style={[styles.summary, gradient(LIGHT.sunset)]}>
        {[
          { value: ordinal(me.position), label: `of ${board!.total}` },
          { value: formatG(me.g), label: daily ? "Your best today" : "Your best" },
        ].map((x) => (
          <View key={x.label} style={styles.stat}>
            <Text style={styles.statValue}>{x.value}</Text>
            <Text style={styles.statLabel}>{x.label}</Text>
          </View>
        ))}
      </View>
    );
  } else if (signedIn) {
    // Why the pilot is not on it yet: the best refused (with its reason, a
    // tap tries again), the sign-in refused, or not sent yet.
    const refused = localBest && syncError?.landingId === localBest.id ? syncError.message : null;
    you = (
      <Card style={gradient(LIGHT.sunset)}>
        <Row
          first
          icon="emoji-events"
          tint={refused || board?.tokenRefused ? HOME.orange : undefined}
          title={localBest ? `Your best: ${formatG(localBest.rankingG)}${refused ? ", not sent" : ""}` : daily ? "Fly today's Daily Challenge" : "Fly the Challenge"}
          detail={
            board?.tokenRefused
              ? "Your sign-in could not be checked. Sign out and in again, in Profile's Settings."
              : refused
                ? `${refused}. Tap to try again.`
                : localBest
                  ? "It goes on the ranking as soon as the server takes it."
                  : "Your softest touchdown goes on the ranking."
          }
          onPress={refused ? () => void load() : flyChallenge}
        />
      </Card>
    );
  } else if (account.available) {
    you = (
      <Card style={gradient(LIGHT.sunset)}>
        <Row
          first
          icon="person"
          title="Sign in to be ranked"
          detail="With Apple or Google. Your username is the name others see."
          onPress={() => router.push("/account")}
        />
      </Card>
    );
  } else {
    you = (
      <Card style={gradient(LIGHT.sunset)}>
        <Row first icon="phone-iphone" title="Ranked on iPhone and iPad" detail="Pilots signed in on an iPhone or iPad are ranked; here you can look." />
      </Card>
    );
  }

  return (
    <View style={styles.fill}>
      <Sheet {...(tab ? { title: "Ranking" } : { title: "Ranking", modal: true as const, onClose: () => router.back() })}>
        <Segmented
          value={boardId}
          options={BOARDS}
          label="Ranking"
          onChange={choose}
          labelOf={(b) => (b === "daily" ? "Today" : "Challenge")}
        />
        <Text style={styles.lead}>
          {daily
            ? `Today's Daily Challenge, the same for every pilot: ${dailyConditions(day)}. The board starts again at midnight UTC.`
            : "The Challenge's softest touchdowns: each pilot's best landing, the lowest load factor first."}
        </Text>
        {!rankingAvailable() ? (
          <Card>
            <Row first icon="schedule" title="The ranking opens soon" detail="This version of the app is not connected to it yet." />
          </Card>
        ) : (
          <>
            {you}
            <SectionLabel
              detail={me && nearby ? (nextPilot ? `Next place: ${formatG(nextPilot.g)}` : "You’re leading") : undefined}
              right={me && nearby ? <TextLink title={around ? "Leaders" : "Around you"} tint={HOME.sky} onPress={() => setAround((a) => !a)} /> : undefined}
            >
              {around ? "Around you" : "Leaders"}
            </SectionLabel>
            {state === "loading" && !board ? (
              <ActivityIndicator color={HOME.text2} style={styles.spinner} />
            ) : state === "failed" && !board ? (
              <Card>
                <Row
                  first
                  icon="wifi-off"
                  tint={HOME.orange}
                  title="The ranking did not load"
                  detail={failure ? `${failure}. Tap to try again.` : "Check the connection, then tap to try again."}
                  onPress={() => void load()}
                />
              </Card>
            ) : board && board.entries.length === 0 ? (
              <Card>
                <Row
                  first
                  icon="flight-land"
                  title="No one yet"
                  detail={daily ? "Be the first today." : "Be the first: fly the Challenge."}
                  onPress={flyChallenge}
                />
              </Card>
            ) : board ? (
              <Card>
                {entries.map((e, i) => (
                  <EntryRow key={`${e.position}-${e.name}`} e={e} first={i === 0} />
                ))}
                {me && !meShown ? <EntryRow e={me} first={false} /> : null}
              </Card>
            ) : null}
            {reviews.map((n) => (
              <Text key={n} style={styles.footnote}>
                {n}
              </Text>
            ))}
            <Text style={styles.rules}>
              A landing counts with no crash, bounce or tail strike, on the runway, flown until its report. Of two as soft, the one
              ranked first is the one that got there first.
            </Text>
          </>
        )}
        <SectionLabel>This week</SectionLabel>
        <Card>
          <Row
            first
            icon={ACTIVITIES.crews.icon}
            hue={ACTIVITIES.crews.hue}
            title={weeklyEvent(weekOf(new Date(day))).title}
            detail="The week’s event, and your crews"
            onPress={() => router.push("/community")}
          />
        </Card>
      </Sheet>
    </View>
  );
}

const useStyles = lookStyles(({ HOME }) => StyleSheet.create({
  fill: {
    flex: 1,
  },
  place: {
    width: 32,
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  lead: {
    color: HOME.text2,
    fontSize: 15,
    lineHeight: 20,
    marginBottom: SPACING.xs,
  },
  // The place and the best on one card, one light over both.
  summary: {
    flexDirection: "row",
    borderRadius: HOME.cardRadius,
    borderCurve: "continuous",
    backgroundColor: HOME.card,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: SPACING.lg,
  },
  statValue: {
    color: HOME.text,
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    color: HOME.text2,
    fontSize: 15,
    marginTop: 2,
  },
  spinner: {
    marginVertical: SPACING.lg,
  },
  footnote: {
    color: HOME.text,
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: SPACING.sm,
  },
  rules: {
    color: HOME.text2,
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: SPACING.sm,
  },
}));
