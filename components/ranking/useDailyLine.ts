// The Daily Challenge report's line for the day's board (13 Dec 2026), live
// as the Challenge's (useReportRanking.ts): it follows the send (daily.ts,
// which RankingSync starts as the landing is kept) and the place it brings
// back, and says why a send failed; or a sign-in to be on the board, or why
// this landing does not count. Tapped, the sign-in, or the send again.
import { useEffect, useRef } from "react";
import { useRouter } from "expo-router";

import { useAccount } from "@/components/account/useAccount";
import { landingHistoryStore } from "@/components/flightgame/landing/historyStore";
import { useTesterProfile } from "@/components/tester/store";

import { dailyBest, dailySentStore, dailyStandingStore, refreshDailyStanding, syncDaily, useDailySyncError } from "./daily";
import { dailyReportLine } from "./dailyRanking";
import { needsSending } from "./ranking";

export function useDailyLine(
  report: { check: { g: number | null; why: string | null }; day: string } | null
): { line: string; onPress?: () => void } {
  const router = useRouter();
  const account = useAccount();
  const name = useTesterProfile()?.username ?? null;
  const history = landingHistoryStore.use() ?? [];
  const sent = dailySentStore.use() ?? {};
  const standing = dailyStandingStore.use() ?? null;
  const error = useDailySyncError();
  const getToken = useRef(account.getToken);
  useEffect(() => {
    getToken.current = account.getToken;
  });
  const { userId, signedIn } = account;
  const counts = report !== null && report.check.g !== null;
  // The place, if nothing is to be sent (this landing not the day's best):
  // read again unless it was in the last minute.
  useEffect(() => {
    if (counts && userId) refreshDailyStanding({ userId, getToken: () => getToken.current() }).catch(() => {});
  }, [counts, userId]);
  if (!report) return { line: "" };
  const best = dailyBest(history, report.day);
  const pending = signedIn && !!userId && !!name && needsSending(sent[report.day] ?? null, userId, best, name);
  const failed = pending && best && error?.landingId === best.id ? error.message : null;
  const mine = standing && standing.userId === userId && standing.day === report.day ? standing : null;
  const line = dailyReportLine({
    check: report.check,
    accounts: account.available,
    signedIn,
    pending,
    failed,
    me: mine?.me ?? null,
    total: mine?.total ?? 0,
  });
  if (!counts || !account.available) return { line };
  if (!signedIn) return { line, onPress: () => router.push("/account") };
  if (failed && userId && name) return { line, onPress: () => void syncDaily({ userId, name, getToken: () => getToken.current() }) };
  return { line };
}
