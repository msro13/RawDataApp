// The Challenge report's line for the ranking, live (28 Nov 2026, the
// user: the report says the place, or that a sign-in puts the landing on
// the board): it follows the send (sync.ts, which RankingSync starts as the
// landing is kept) and the standing it brings back, and says why a send
// failed. Tapped, it opens the sign-in, or sends again.
import { useEffect, useRef } from "react";
import { useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { useTesterProfile } from "@/components/tester/store";

import { bestRanked, needsSending, reportRankingLine } from "./ranking";
import { refreshStanding, standingStore } from "./standing";
import { rankingSentStore, syncRanking, useSyncError } from "./sync";

export function useReportRanking(
  report: { check: { g: number | null; why: string | null }; bestBefore: number | null } | null
): { line: string; onPress?: () => void } {
  const router = useRouter();
  const account = useAccount();
  const name = useTesterProfile()?.username ?? null;
  const best = bestRanked(landingHistoryStore.use() ?? []);
  const mark = rankingSentStore.use() ?? null;
  const standing = standingStore.use() ?? null;
  const error = useSyncError();
  const getToken = useRef(account.getToken);
  useEffect(() => {
    getToken.current = account.getToken;
  });
  const { userId, signedIn } = account;
  const counts = report !== null && report.check.g !== null;
  // The place, if nothing is to be sent (this landing not the best): read
  // again unless it was in the last minute.
  useEffect(() => {
    if (counts && userId) refreshStanding({ userId, getToken: () => getToken.current() }).catch(() => {});
  }, [counts, userId]);
  if (!report) return { line: "" };
  const pending = signedIn && !!userId && !!name && needsSending(mark, userId, best, name);
  const failed = pending && best && error?.landingId === best.id ? error.message : null;
  const line = reportRankingLine({
    check: report.check,
    bestBefore: report.bestBefore,
    accounts: account.available,
    signedIn,
    pending,
    failed,
    me: standing && standing.userId === userId ? standing.me : null,
    total: standing?.total ?? 0,
  });
  if (!counts || !account.available) return { line };
  if (!signedIn) return { line, onPress: () => router.push("/account") };
  if (failed && userId && name) return { line, onPress: () => void syncRanking({ userId, name, getToken: () => getToken.current() }) };
  return { line };
}
